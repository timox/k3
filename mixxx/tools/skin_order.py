"""Build a separate LateNight1234 skin from the installed LateNight resources."""
import argparse
import os
from pathlib import Path
import re
import shutil
import tempfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
NAME = 'LateNight1234'
SOURCE = Path(os.environ.get('ProgramFiles', 'C:/Program Files')) / 'Mixxx/skins/LateNight'


def build(source=SOURCE):
    paths = ['skin.xml', 'mixer.xml', 'mixer/mixer_4decks.xml']
    texts = {name: (source / name).read_text(encoding='utf8') for name in paths}
    pattern = r'<Template src="skins:LateNight/mixer/channel_4decks.xml">.*?</Template>'
    blocks = re.findall(pattern, texts[paths[2]], re.S)
    order = [ET.fromstring(block).findtext("SetVariable[@name='ChanNum']") for block in blocks]
    if order != ['3', '1', '2', '4']:
        raise ValueError(f'Structure LateNight inattendue : {order}, adaptation refusée')
    ordered = iter(blocks[order.index(str(n))] for n in range(1, 5))
    texts[paths[2]] = re.sub(pattern, lambda _: next(ordered), texts[paths[2]], flags=re.S)
    # Move whole waveform panels so deck colours and visibility follow each channel.
    wavefile = 'waveforms_container.xml'
    waves = ET.parse(source / wavefile, parser=ET.XMLParser(target=ET.TreeBuilder(insert_comments=True)))
    for group in waves.iter('WidgetGroup'):
        children = group.find('Children')
        if children is None:
            continue
        channels = [panel.findtext("Children/Template[@src='skins:LateNight/waveform.xml']/SetVariable[@name='ChanNum']") for panel in children]
        if channels == ['3', '1', '2', '4']:
            children[:] = [children[channels.index(str(n))] for n in range(1, 5)]
            group.find('Layout').text = 'vertical'
            break
    else:
        raise ValueError('Disposition des formes d’onde LateNight inattendue')
    texts[wavefile] = ET.tostring(waves.getroot(), encoding='unicode')
    for name, old, new in [
        ('skin.xml', 'skins:LateNight/waveforms_container.xml', 'skin:waveforms_container.xml'),
        ('skin.xml', '<title>LateNight</title>', f'<title>{NAME}</title>'),
        ('skin.xml', 'skins:LateNight/mixer.xml', 'skin:mixer.xml'),
        ('mixer.xml', 'skins:LateNight/mixer/mixer_4decks.xml', 'skin:mixer/mixer_4decks.xml'),
    ]:
        if texts[name].count(old) != 1:
            raise ValueError(f'Référence LateNight inattendue dans {name} : {old}')
        texts[name] = texts[name].replace(old, new)
    for text in texts.values():
        ET.fromstring(text)
    return {name: text.encode('utf8') for name, text in texts.items()}


def write(files, destination):
    for name, data in files.items():
        path = destination / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
        if path.read_bytes() != data:
            raise IOError(f'Copie différente : {path}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--install', action='store_true')
    args = parser.parse_args()
    files = build()
    output = ROOT / 'skins' / NAME
    write(files, output)
    print(f'Variante construite : {output}')
    if args.install:
        destination = Path(os.environ['LOCALAPPDATA']) / 'Mixxx/skins' / NAME
        if destination.exists():
            backups = destination.parents[1] / 'K3-backups'
            backups.mkdir(exist_ok=True)
            backup = Path(tempfile.mkdtemp(prefix='skin-', dir=backups)) / NAME
            shutil.copytree(destination, backup)
            print(f'Sauvegarde : {backup}')
        write(files, destination)
        print(f'Installation vérifiée : {destination}')
