"""Send trial gestures over TimoxVasio group 5 and read correlated Mixxx diagnostics."""
import argparse
from datetime import datetime
import json
from pathlib import Path
import random
import re
import subprocess
import tempfile
import time
from urllib.request import Request, urlopen
from urllib.error import HTTPError

ROOT = Path(__file__).resolve().parent
API = 'http://127.0.0.1:52525/api/v1/midi'
ENDPOINT = r'\\?\swd#midisrv#midiu_apppub_timox-bridge#{e7cce071-3c03-423f-88d3-f1045d02552b}'
PORT = 'midi:port:5:timox-bridge'
AGENT_PORT = 'midi:port:1:timox-bridge'
ROUTES = [dict(id='codex-mixxx-requests', source=AGENT_PORT, destination=PORT, enabled=True,
               action='allow', channels=[1, 16], messages=['noteOn', 'noteOff', 'ordinaryControlChange']),
          dict(id='codex-mixxx-replies', source=PORT, destination=AGENT_PORT, enabled=True,
               action='allow', messages=['sysex'])]


def ump(status, number, value):
    if not 0x80 <= status <= 0xEF or not 0 <= number < 128 or not 0 <= value < 128:
        raise ValueError('Message MIDI de canal invalide')
    return f'0x{0x20000000 | status << 16 | number << 8 | value:08X}'


def with_route(configuration):
    result = json.loads(json.dumps(configuration))
    for route in ROUTES:
        existing = next((r for r in result['routes'] if r['id'] == route['id']), None)
        if existing is not None:
            if any(existing.get(k) != v for k, v in route.items()):
                raise ValueError(f'La route {route["id"]} existe avec une autre configuration')
        else:
            result['routes'].append(dict(route))
    return result


def api(url=API + '?observe=1', data=None):
    request = Request(url, data=None if data is None else json.dumps(data).encode(),
                      headers={'Content-Type': 'application/json'}, method='GET' if data is None else 'PUT')
    try:
        with urlopen(request, timeout=15) as response:
            return json.load(response)
    except HTTPError as error:
        raise RuntimeError(f'TimoxVasio HTTP {error.code}: {error.read().decode("utf8", errors="replace")}') from error


def send(status, number, value):
    subprocess.run(['midi', 'endpoint', 'send-message', ump(status, number, value),
                    '--endpoint-id', ENDPOINT, '--no-wait'], check=True, capture_output=True, text=True, timeout=10)


def gesture(action, deck):
    if action not in ['cue', 'next', 'previous', 'clear'] or deck not in range(1, 5):
        raise ValueError('Geste ou platine invalide')
    note = 35 + deck
    messages = [ump(0x90, note, 127), ump(0x80, note, 0)]
    if action in ['next', 'previous']:
        messages *= 2
    if action == 'previous':
        messages = [ump(0x90, 15, 127)] + messages + [ump(0x80, 15, 0)]
    return messages, 650 if action == 'clear' else 60


def send_gesture(action, deck):
    messages, delay = gesture(action, deck)
    out = ROOT / 'build'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='midi-', dir=out) as folder:
        packet_file = Path(folder) / 'gesture.ump'
        packet_file.write_text('\n'.join(messages) + '\n', encoding='ascii')
        try:
            subprocess.run(['midi', 'endpoint', 'send-message-file', str(packet_file), '--endpoint-id', ENDPOINT,
                            '--pause', str(delay), '--no-wait'], check=True, capture_output=True, text=True, timeout=10)
        finally:
            try:
                send(0x80, 35 + deck, 0)
            finally:
                if action == 'previous':
                    send(0x80, 15, 0)
    if action == 'cue':
        time.sleep(0.35)


def decode_reports(text):
    reports, buffer = [], None
    for line in text.splitlines():
        if line.startswith('#'):
            continue
        words = re.findall(r'0x[0-9A-Fa-f]{8}', line)
        if len(words) != 2:
            continue
        first, second = (int(word, 16) for word in words)
        if first >> 24 != 0x30:
            continue
        status, count = (first >> 20) & 15, (first >> 16) & 15
        if status > 3 or count > 6:
            buffer = None
            continue
        if status in [0, 1]:
            buffer = bytearray()
        if buffer is None:
            continue
        data = first.to_bytes(4, 'big')[2:] + second.to_bytes(4, 'big')
        if any(byte >= 128 for byte in data[:count]):
            buffer = None
            continue
        buffer.extend(data[:count])
        if status in [0, 3]:
            if buffer[:3] == b'\x7d\x4b\x33':
                try:
                    state = json.loads(buffer[3:].decode('ascii'))
                    if isinstance(state, dict):
                        reports.append(state)
                except (UnicodeDecodeError, json.JSONDecodeError):
                    pass
            buffer = None
    return reports


def query():
    out = ROOT / 'build'
    out.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='reply-', dir=out) as folder:
        capture = Path(folder) / 'reply.ump'
        monitor = subprocess.Popen(['midi', 'endpoint', 'monitor', ENDPOINT, '--capture-to-file', str(capture),
                                    '--capture-format', 'ump', '--no-decode-messages'], stdin=subprocess.DEVNULL,
                                   stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
                                   creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
        try:
            deadline = time.monotonic() + 5
            while not capture.exists():
                if monitor.poll() is not None:
                    raise RuntimeError('Moniteur MIDI arrêté : ' + monitor.stderr.read().decode(errors='replace'))
                if time.monotonic() > deadline:
                    raise TimeoutError('Le moniteur MIDI ne démarre pas')
                time.sleep(0.05)
            request = random.randint(1, 127)
            send(0xBF, 127, request)
            deadline = time.monotonic() + 5
            while time.monotonic() < deadline:
                for state in decode_reports(capture.read_text(encoding='utf8', errors='replace')):
                    if state.get('request') == request:
                        return state
                time.sleep(0.1)
            raise TimeoutError('Mixxx ne répond pas : vérifier routes Gr 1/5 et rechargement du preset de diagnostic')
        finally:
            if monitor.poll() is None:
                monitor.terminate()
            monitor.communicate(timeout=3)


def setup_route():
    state = api()
    for port_id in [AGENT_PORT, PORT]:
        port = next((p for p in state['ports'] if p['id'] == port_id), None)
        if not port or not port.get('online'):
            raise ValueError(f'Port TimoxVasio absent ou hors ligne : {port_id}')
    original = state['configuration']
    updated = with_route(original)
    if updated == original:
        return 'Route dédiée déjà présente'
    backup = ROOT / 'build' / ('timox-midi-before-' + datetime.now().strftime('%Y%m%d-%H%M%S-%f') + '.json')
    backup.parent.mkdir(exist_ok=True)
    backup.write_text(json.dumps(original, ensure_ascii=False, indent=2) + '\n', encoding='utf8')
    if api()['configuration'] != original:
        raise RuntimeError('La configuration a changé pendant la préparation ; relancer la commande')
    applied = api(API + '/configuration', updated)
    routes = applied['configuration']['routes']
    if any(old not in routes for old in original['routes']):
        raise RuntimeError(f'Route existante modifiée par le serveur ; sauvegarde : {backup}')
    if not all(any(r['id'] == expected['id'] for r in routes) for expected in ROUTES):
        raise RuntimeError(f'Route non appliquée ; sauvegarde : {backup}')
    return f'Routes Gr 1 vers Gr 5 (commandes), Gr 5 vers Gr 1 (SysEx) enregistrées ; sauvegarde : {backup}'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['setup-route', 'query', 'browser', 'cue', 'next', 'previous', 'clear'])
    parser.add_argument('--deck', type=int, choices=range(1, 5), default=1)
    args = parser.parse_args()
    if args.action == 'setup-route':
        print(setup_route())
    else:
        if args.action == 'browser':
            send(0x90, 14, 127)
            send(0x80, 14, 0)
        elif args.action != 'query':
            send_gesture(args.action, args.deck)
        print(json.dumps(query(), ensure_ascii=False, indent=2))
