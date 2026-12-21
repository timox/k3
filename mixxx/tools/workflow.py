"""Validate, build and deliver the K3 preset and its generated help (stdlib only)."""
import argparse
from datetime import datetime
import hashlib
from html import escape
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PRESET = 'Mixette-K3.mixxx-pilot_2026-11-04_v1.midi.xml'
SCRIPT = 'Mixette-K3.mixxx-pilot.js'
HELP = 'Xone-K3-mapping-deux-platines.html'
VIEWER = 'help/viewer-template.html'
SCHEMA = 'manifeste-schema-commentaire.json'
TEMPLATE = r'(<script type="__bundler/template">)(.*?)(</script>)'


def encoded(value):
    return json.dumps(value, ensure_ascii=False).replace('<', '\\u003c')


def validate(value, schema, where='commentaire'):
    types = {'object': dict, 'array': list, 'integer': int, 'string': str}
    if type(value) is not types[schema['type']]:
        raise ValueError(f'{where}: type {schema["type"]} attendu')
    if isinstance(value, dict):
        for key in schema.get('required', []):
            if key not in value:
                raise ValueError(f'{where}: champ manquant {key}')
        props = schema.get('properties', {})
        if schema.get('additionalProperties') is False and value.keys() - props.keys():
            raise ValueError(f'{where}: champ inconnu')
        for key in value.keys() & props.keys():
            validate(value[key], props[key], f'{where}.{key}')
    elif isinstance(value, list):
        if len(value) < schema.get('minItems', 0):
            raise ValueError(f'{where}: liste vide interdite')
        for item in value:
            if 'values' in schema and item not in schema['values']:
                raise ValueError(f'{where}: valeur inconnue {item}')
            if 'items' in schema:
                validate(item, schema['items'], where)
    elif isinstance(value, str):
        if len(value.strip()) < schema.get('minLength', 0):
            raise ValueError(f'{where}: texte vide')
        if 'values' in schema and value not in schema['values']:
            raise ValueError(f'{where}: valeur inconnue {value}')
    elif value < schema.get('minimum', value):
        raise ValueError(f'{where}: valeur trop petite')


def comments(xml, schema):
    result = []
    for text in re.findall(r'<!--(.*?)-->', xml, re.S):
        if text.strip().startswith('{'):
            try:
                record = json.loads(text)
            except json.JSONDecodeError as error:
                raise ValueError(f'Commentaire JSON invalide: {error}') from error
            validate(record, schema)
            result.append(record)
    if not result:
        raise ValueError('Aucun commentaire structuré : aide vide interdite')
    return result


def bindings(xml):
    root = ET.fromstring(xml)
    if root.tag != 'MixxxControllerPreset':
        raise ValueError('Ce XML n’est pas un preset Mixxx')
    result, seen = [], set()
    for el in root.findall('.//controls/control'):
        row = {key: el.findtext(key, '') for key in ('key', 'status', 'midino')}
        status, note = int(row['status'], 0), int(row['midino'], 0)
        if not 0x80 <= status <= 0xEF or not 0 <= note <= 127 or not row['key']:
            raise ValueError(f'Liaison MIDI invalide: {row}')
        identity = (status, note)
        if identity in seen:
            raise ValueError(f'Collision MIDI: {row}')
        seen.add(identity)
        result.append(row)
    if not result:
        raise ValueError('Preset sans liaison MIDI')
    return result


def validate_script(script, keys):
    # Evaluate declarations, never init: no MIDI or Mixxx engine is invoked.
    check = '''const vm=require('node:vm');
const {script,keys}=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const context={}; vm.createContext(context); vm.runInContext(script,context,{timeout:1000});
for(const key of [...keys,'MixetteK3Pilot.init','MixetteK3Pilot.shutdown']) {
 const value=key.split('.').reduce((obj,name)=>obj && obj[name],context);
 if(typeof value!=='function') throw Error('Callback absent: '+key);
}'''
    result = subprocess.run(['node', '-e', check], input=json.dumps({'script': script, 'keys': keys}),
                            text=True, capture_output=True)
    if result.returncode:
        raise ValueError(f'JavaScript invalide ou callback absent:\n{result.stderr}')


def build(root=ROOT):
    xml = (root / PRESET).read_text(encoding='utf-8')
    script = (root / SCRIPT).read_text(encoding='utf-8')
    schema = json.loads((root / SCHEMA).read_text(encoding='utf-8'))
    records, rows = comments(xml, schema['record']), bindings(xml)
    scriptfiles = ET.fromstring(xml).findall('.//scriptfiles/file')
    if [(e.get('filename'), e.get('functionprefix')) for e in scriptfiles] != [(SCRIPT, 'MixetteK3Pilot')]:
        raise ValueError('Le preset doit charger le script livré sous MixetteK3Pilot')
    keys = sorted({row['key'] for row in rows})
    validate_script(script, keys)
    documented = set()
    for record in records:
        if not 1 <= record['physicalNumber'] <= 52:
            raise ValueError('Repère absent du schéma (1 à 52)')
        if record.get('mappingStatus') == 'unmapped':
            if record['bindings']:
                raise ValueError('Un contrôle non affecté ne peut référencer un callback')
        elif not record['bindings']:
            raise ValueError('Une fiche affectée doit référencer au moins un callback')
        for key in record.get('bindings', []):
            if key not in keys:
                raise ValueError(f'Commentaire lié à un callback absent du XML: {key}')
            documented.add(key)
    missing = [row for row in rows if row['key'] not in documented]
    if missing:
        raise ValueError('Aide incomplète : ' + ', '.join(sorted({row['key'] for row in missing})))
    absent = set(range(1, 53)) - {record['physicalNumber'] for record in records}
    if absent:
        raise ValueError('Contrôles absents de l’aide : ' + ', '.join(map(str, sorted(absent))))
    manifest = {'source': PRESET, 'controls': records, 'bindings': rows,
                'undocumentedBindings': missing}
    html = (root / VIEWER).read_text(encoding='utf-8')
    match = re.search(TEMPLATE, html, re.S)
    if not match:
        raise ValueError('Template du visualiseur introuvable')
    template = json.loads(match[2])
    template = template.replace('Xone:K3 · repères Mixxx', 'ARCHIVE · Xone:K3 · deux platines')
    template = template.replace("Deux platines. Aucune donnée n'est intégrée à la page : importez un fichier XML ou JSON pour afficher les commandes.",
        f'Canal MIDI 1 — deux platines. {len(records)} gestes décrits, '
        f'{len(documented)}/{len(keys)} callbacks documentés sur {len(rows)} liaisons MIDI. '
        '52 contrôles repérés, dont 5 sans affectation Mixxx. '
        + escape(schema['record']['properties']['modifiers']['description']))
    template = template.replace('liaisons MIDI brutes (sans commentaire associé)', 'liaisons MIDI brutes (liste complète)')
    template = template.replace('<head>', '<head><title>Xone:K3 — aide du mapping livré</title>', 1)
    start = template.index('    try {\n      const saved = localStorage.getItem(STORAGE_KEY);')
    end = template.index('    this._onResize', start)
    # Each generated release starts from its own XML, never stale browser edits.
    template = template[:start] + ('    const K3_EMBEDDED_PRESET = ' + encoded(xml) + ';\n'
        '    this.applyParsed(' + encoded(PRESET) + ', K3_EMBEDDED_PRESET, false);\n') + template[end:]
    needle = '    this.setState(s => {\n      // Merge with whatever'
    if template.count(needle) != 1:
        raise ValueError('Point d’insertion des liaisons brutes introuvable')
    template = template.replace(needle,
        "    if (!isJson && /<MixxxControllerPreset/.test(text)) {\n"
        "      rawBindings = [...new DOMParser().parseFromString(text, 'application/xml').querySelectorAll('controls > control')].map(el => ({\n"
        "        key: el.querySelector('key')?.textContent || '', status: el.querySelector('status')?.textContent || '', midino: el.querySelector('midino')?.textContent || ''\n"
        "      }));\n    }\n" + needle)
    html = html[:match.start(2)] + encoded(template) + html[match.end(2):]
    report = ['# Couverture documentaire K3 — générée', '',
              f'{len(rows)} liaisons MIDI ; {len(keys)} callbacks ; {len(records)} fiches commentées.',
              f'{len(documented)} callbacks explicitement documentés ; {len(keys) - len(documented)} à documenter.', '',
              'Une liaison sans fiche reste fonctionnelle mais son geste n’est pas expliqué.',
              'Le champ bindings relie explicitement une fiche aux callbacks XML ; aucune association par proximité.', '',
              '| Callback sans fiche | Status | Note / CC |', '| --- | --- | --- |']
    report += [f'| {r["key"]} | {r["status"]} | {r["midino"]} |' for r in missing]
    files = {PRESET: (root / PRESET).read_bytes(), SCRIPT: (root / SCRIPT).read_bytes(),
             HELP: html.encode('utf-8'), SCHEMA: (root / SCHEMA).read_bytes(),
             'K3-controls.json': (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode('utf-8'),
             'K3-coverage.md': ('\n'.join(report) + '\n').encode('utf-8')}
    release = {'files': {name: hashlib.sha256(data).hexdigest() for name, data in files.items()},
               'source': PRESET, 'comments': len(records), 'bindings': len(rows)}
    files['K3-release.json'] = (json.dumps(release, indent=2) + '\n').encode('utf-8')
    return files


def deliver(files, destination):
    destination = Path(destination)
    destination.mkdir(parents=True, exist_ok=True)
    # Keep old files outside the controllers root so Mixxx will not list backup presets.
    backup = Path(tempfile.mkdtemp(prefix=datetime.now().strftime('%Y%m%d-%H%M%S-'),
                                   dir=_backup_root(destination)))
    staged = backup / 'staged'
    staged.mkdir()
    existed = set()
    for name, data in files.items():
        if Path(name).name != name or (destination / name).is_symlink():
            raise ValueError(f'Chemin de livraison interdit: {name}')
        if (destination / name).exists():
            shutil.copyfile(destination / name, backup / name)
            existed.add(name)
        (staged / name).write_bytes(data)
    attempted = []
    try:
        for name, data in files.items():
            attempted.append(name)
            shutil.copyfile(staged / name, destination / name)
            if (destination / name).read_bytes() != data:
                raise OSError(f'Copie différente de la source: {name}')
    except Exception:
        for name in reversed(attempted):
            if name in existed:
                shutil.copyfile(backup / name, destination / name)
            else:
                (destination / name).unlink(missing_ok=True)
        raise
    return backup


def _backup_root(destination):
    path = destination.parent / 'K3-backups'
    path.mkdir(exist_ok=True)
    return path


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['check', 'build', 'deliver'])
    parser.add_argument('--destination', type=Path, help='Dossier controllers de test ou personnalisé')
    args = parser.parse_args()
    files = build()
    release = json.loads(files['K3-release.json'])
    print(f'Validé : {release["bindings"]} liaisons, {release["comments"]} commentaires ; callbacks présents.')
    manifest = json.loads(files['K3-controls.json'])
    print(f'À documenter : {len({r["key"] for r in manifest["undocumentedBindings"]})} callbacks (K3-coverage.md).')
    if args.command == 'check':
        return
    output = ROOT / 'build'
    output.mkdir(exist_ok=True)
    for name, data in files.items():
        (output / name).write_bytes(data)
    (ROOT / HELP).write_bytes(files[HELP])
    print(f'Livrable complet : {output}')
    if args.command == 'deliver':
        destination = args.destination
        if destination is None:
            if 'LOCALAPPDATA' not in os.environ:
                parser.error('LOCALAPPDATA absent : fournir --destination')
            destination = Path(os.environ['LOCALAPPDATA']) / 'Mixxx' / 'controllers'
        backup = deliver(files, destination)
        print(f'{len(files)} fichiers copiés et vérifiés : {destination}\nSauvegarde : {backup}')
        print('Recharger le contrôleur historique et ouvrir Xone-K3-mapping-deux-platines.html.')


if __name__ == '__main__':
    main()
