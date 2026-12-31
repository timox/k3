"""Build the isolated four-deck CUE trial; optional delivery uses the existing backup workflow."""
import argparse
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent
MIXXX = ROOT.parent
REPO = MIXXX.parent
PRESET = 'Mixette-K3-CUE-4.midi.xml'
SCRIPT = 'Mixette-K3-CUE-4.js'
HELP = 'Xone-K3-CUE-4.html'
SOURCE = REPO / 'xone_editor/maptrakktor.xml'
spec = importlib.util.spec_from_file_location('workflow', MIXXX / 'tools/workflow.py')
workflow = importlib.util.module_from_spec(spec)
spec.loader.exec_module(workflow)


def check_hot_reload(current, incoming):
    if ET.canonicalize(current, strip_text=True) != ET.canonicalize(incoming, strip_text=True):
        raise ValueError('Liaisons XML différentes : rechargement à chaud refusé')


def build():
    layers = ET.parse(SOURCE).getroot().findall('SurfaceMap/SurfaceLayer')
    records, rows = [], []

    def control(layer, kind, index, physical, title, explanation, callback, gesture='press', modifiers=None):
        element = next(e for e in layers[layer].findall(kind) if int(e.findtext(kind + 'Index')) == index)
        assert element.findtext('Control/Channel') == '16', 'Export attendu sur Global, résolu au canal 1'
        number = int(element.findtext('SwitchNote') if kind == 'Switch' else element.findtext('Control/MIDINumber'))
        key = 'MixetteK3CueTrial.' + callback
        record = dict(physicalNumber=physical, control=title, gesture=gesture, modifiers=modifiers or [], bindings=[key],
                      explanation=f'Couche {layer + 1}, canal MIDI 1, {"note" if kind == "Switch" else "CC"} {number} : {explanation}')
        records.append(record)
        address = (0x90 if kind == 'Switch' else 0xB0, number, key)
        if address not in rows:
            rows.append(address)
            if kind == 'Switch': rows.append((0x80, number, key))

    grid = [[22, 23, 24, 25], [26, 27, 28, 29], [30, 49, 50, 31], [32, 51, 52, 33]]
    for d in range(1, 5):
        seek = 'Maintenir le bouton supérieur de la rangée 1 et tourner l’encodeur du haut de la même colonne : un temps par cran, vers la droite pour avancer, vers la gauche pour reculer. Une boucle active se déplace en entier ; sinon le curseur de lecture se déplace. Relâcher pour retrouver la rotation normale. Aucun retour LED logiciel.'
        control(0, 'Switch', d - 1, [11, 44, 46, 14][d - 1], f'Déplacement · platine {d}', seek, f'seekHold{d}')
        control(0, 'Encoder', d - 1, d, f'Boucle / tonalité · platine {d}',
                'rotation relative : en mode boucle, longueur par puissances de deux entre ¼ et 512 temps ; adapte une boucle active correspondant à la longueur sélectionnée. En mode tonalité, ±1 demi-ton par cran, sans changer le tempo. ' + seek, f'loopTurn{d}', 'turn')
        control(0, 'Switch', 29 + d, d, f'Boucle · platine {d}',
                'appui sans SHIFT : démarre une boucle à la position actuelle avec la longueur sélectionnée (4 temps si aucune longueur disponible), ou désactive la boucle active ; conserve lecture/pause, même en mode tonalité.', f'loopPush{d}')
        control(0, 'Switch', 29 + d, d, f'Mode tonalité · platine {d}',
                'SHIFT + appui : bascule boucle / tonalité pour cette colonne, sans activer de boucle ni changer la tonalité. Retour au mode boucle au changement de piste ou de couche et au rechargement du script.', f'loopPush{d}', modifiers=['SHIFT'])
        for row, band in enumerate(['aigus', 'médiums', 'graves']):
            physical = [[5, 38, 41, 8], [6, 39, 42, 9], [7, 40, 43, 10]][row][d - 1]
            control(0, 'Analogue', row * 4 + d - 1, physical, f'EQ {band} · platine {d}',
                    'rotation absolue : règle les ' + band + ' avec reprise de position native Mixxx, également après une modification externe. SHIFT sans effet.', f'pot{row}deck{d}', 'turn')
        control(0, 'Analogue', 11 + d, 17 + d, f'Volume / vitesse · platine {d}',
                'déplacement : volume par défaut, vitesse si le switch de la rangée supérieure 2 est ON. Reprise de position native sur les deux valeurs, au changement de mode et après modification externe. Vitesse centrée au milieu, plage définie par Mixxx. SHIFT sans effet.', f'fader{d}', 'move')
        control(0, 'Switch', 3 + d, [12, 45, 47, 15][d - 1], f'Mode du fader · platine {d}',
                'appui sans SHIFT : bascule indépendamment OFF = volume, ON = vitesse. Réarme la reprise de position des deux valeurs ; relâchement ignoré. Volume au chargement du preset.', f'faderMode{d}')
        control(0, 'Switch', 3 + d, [12, 45, 47, 15][d - 1], f'Retour volume · platine {d}',
                'SHIFT + appui : quitte explicitement le mode vitesse et force le fader au volume, même si le volume est déjà actif. Réarme la reprise de position pour éviter un saut ; relâchement ignoré. Aucun changement de la valeur du tempo.', f'faderMode{d}', modifiers=['SHIFT'])
        control(0, 'Switch', 7 + d, [13, 17, 48, 16][d - 1], f'Casque / PFL · platine {d}',
                'appui : active/désactive la préécoute casque de cette platine ; relâchement ignoré. SHIFT sans effet.', f'pfl{d}')
        idx = 11 + d
        desc = [
            ('press', [], 'court : pose un hotcue normal au point du premier appui, borné entre début et fin du morceau, après 300 ms au relâchement. Premier emplacement libre parmi 1–36, aucun écrasement ; sans SHIFT.'),
            ('long_press', [], 'maintien 600 ms : supprime uniquement le dernier CUE posé ou sélectionné avec ce bouton, si sa position est inchangée ; sans sélection, aucune suppression. SHIFT ne change pas cette action.'),
            ('double_press', [], 'deux appuis courts, second dans les 300 ms après le premier relâchement, SHIFT relâché : CUE suivant dans l’ordre du morceau ; ignore les boucles, sans bouclage de liste, conserve lecture/pause.'),
            ('double_press', ['SHIFT'], 'SHIFT maintenu pendant les deux appuis courts : CUE précédent, mêmes limites. Appui court isolé avec SHIFT : aucune action.'),
        ]
        for gesture, modifiers, text in desc:
            control(0, 'Switch', idx, grid[0][d - 1], f'CUE · platine {d}', text, f'cue{d}', gesture, modifiers)
        for row, name, text in [
            (1, 'Play/Pause', 'bascule lecture/pause ; SHIFT sans effet.'),
            (2, 'Sync', 'appui : bascule Sync. SHIFT + appui : bascule le rôle leader.'),
            (3, 'Load', 'charge la piste sélectionnée seulement si cette platine ne joue pas.'),
        ]:
            control(0, 'Switch', idx + row * 4, grid[row][d - 1], f'{name} · platine {d}', text, f'row{row}deck{d}')
    for layer in range(3):
        control(layer, 'Switch', 29, 37, 'SHIFT', 'maintenir pour les gestes secondaires : double CUE précédent ; appui encodeur supérieur pour basculer boucle/tonalité ; appui bouton supérieur rangée 2 pour revenir au volume ; appui Sync pour basculer leader. Relâcher pour les gestes normaux.', 'shift')
        control(layer, 'Switch', 28, 36, 'LAYER', 'transition matérielle : annule les gestes CUE en attente. Seule la couche Base est affectée dans cet essai.', 'layer')
    for number, index, callback, title, text, gesture in [
        (34, 4, 'tree', 'Dossiers', 'rotation : parcourt les dossiers.', 'turn'),
        (35, 5, 'tracks', 'Pistes', 'rotation : parcourt la liste des pistes.', 'turn'),
        (34, 34, 'treePush', 'Dossiers', 'appui : déplie/replie le dossier sélectionné.', 'press'),
        (35, 35, 'browser', 'Pistes', 'appui : agrandit/réduit le navigateur.', 'press'),
    ]:
        control(0, 'Encoder' if gesture == 'turn' else 'Switch', index, number, title, text, callback, gesture)
    mapped = {r['physicalNumber'] for r in records}
    for number in sorted(set(range(1, 53)) - mapped):
        records.append(dict(physicalNumber=number, control='Hors essai CUE', gesture='press', modifiers=[], bindings=[], mappingStatus='unmapped',
                            explanation='Bouton supérieur rangée 1 non affecté : fonction restant à définir. Les couches Effets et Hotcues ne sont pas transposées.'))
    schema = json.loads((MIXXX / 'manifeste-schema-commentaire.json').read_text(encoding='utf8'))
    for record in records: workflow.validate(record, schema['record'])
    root = ET.Element('MixxxControllerPreset', schemaVersion='1', mixxxVersion='2.4.0+')
    info = ET.SubElement(root, 'info')
    ET.SubElement(info, 'name').text = 'Mixette K3 — ESSAI CUE quatre platines'
    ET.SubElement(info, 'description').text = 'Couche Base, colonnes 1–4 = platines 1–4, canal 1. CUE, transport, boucle/tonalité, EQ, casque et faders volume/vitesse avec reprise de position.'
    controller = ET.SubElement(root, 'controller', id='Mixette K3 CUE Trial')
    ET.SubElement(ET.SubElement(controller, 'scriptfiles'), 'file', filename=SCRIPT, functionprefix='MixetteK3CueTrial')
    controls = ET.SubElement(controller, 'controls')
    for record in records: controls.append(ET.Comment(' ' + json.dumps(record, ensure_ascii=False) + ' '))
    controls.append(ET.Comment(' Diagnostic logiciel, sans repère matériel : canal 16, CC127, valeur 1–127 = identifiant de requête ; réponse SysEx 7D 4B 33 suivie du JSON ASCII et copie dans le journal. Lecture seule. '))
    rows.append((0xBF, 127, 'MixetteK3CueTrial.report'))
    for status, number, key in rows:
        c = ET.SubElement(controls, 'control')
        for tag, text in [('group', '[Master]'), ('key', key), ('status', hex(status)), ('midino', hex(number))]: ET.SubElement(c, tag).text = text
        ET.SubElement(ET.SubElement(c, 'options'), 'script-binding')
    ET.indent(root)
    xml = ET.tostring(root, encoding='utf-8', xml_declaration=True)
    workflow.bindings(xml.decode('utf8'))
    script = (ROOT / SCRIPT).read_bytes()
    check = "const vm=require('node:vm'),d=JSON.parse(require('node:fs').readFileSync(0,'utf8')),c={};vm.createContext(c);vm.runInContext(d.script,c,{timeout:1000});for(const k of d.keys)if(typeof k.split('.').reduce((o,n)=>o&&o[n],c)!=='function')throw Error(k);"
    subprocess.run(['node', '-e', check], input=json.dumps(dict(script=script.decode('utf8'), keys=[r[2] for r in rows] + ['MixetteK3CueTrial.init', 'MixetteK3CueTrial.shutdown'])), text=True, check=True)
    outer = (MIXXX / 'help/viewer-template.html').read_text(encoding='utf8')
    match = re.search(workflow.TEMPLATE, outer, re.S)
    template = json.loads(match[2])
    template = template.replace('Xone:K3 · repères Mixxx', 'Xone:K3 · notice actuelle · quatre platines')
    groups = [
        dict(col='left', title='Encodeurs supérieurs · quatre colonnes', nums=[1, 2, 3, 4]),
        dict(col='left', title='Égalisation · quatre colonnes', nums=[5, 38, 41, 8, 6, 39, 42, 9, 7, 40, 43, 10]),
        dict(col='left', title='Boutons supérieurs · rangée 1 · déplacement', nums=[11, 44, 46, 14]),
        dict(col='left', title='Boutons supérieurs · rangée 2 · volume / vitesse', nums=[12, 45, 47, 15]),
        dict(col='left', title='Boutons supérieurs · rangée 3 · casque', nums=[13, 17, 48, 16]),
        dict(col='right', title='Faders · quatre colonnes', nums=[18, 19, 20, 21]),
        dict(col='right', title='Grille · CUE / Play-Pause / Sync / Load', nums=[n for row in grid for n in row]),
        dict(col='right', title='Navigation / LAYER / SHIFT', nums=[34, 35, 36, 37]),
    ]
    template = re.sub(r'const GROUPS = .*?;', lambda _: 'const GROUPS = ' + json.dumps(groups, ensure_ascii=False) + ';', template, count=1, flags=re.S)
    template = re.sub(r'const FX_NUMS = .*?;', 'const FX_NUMS = new Set([]);', template, count=1)
    template = template.replace("Deux platines. Aucune donnée n'est intégrée à la page : importez un fichier XML ou JSON pour afficher les commandes.", 'Couche Base, canal 1, colonnes 1–4 = platines 1–4. CUE, navigation, boucle/tonalité, EQ, casque et volume/vitesse avec reprise de position. Bouton supérieur rangée 1 maintenu + encodeur : déplacement par temps du curseur ou de la boucle active. Couches Effets/Hotcues non affectées. Encodeurs : appui boucle, rotation longueur, SHIFT + appui mode tonalité.')
    template = template.replace("'xoneK3Mapping.loadedData'", "'xoneK3CueTrial.loadedData'")
    start = template.index('    try {\n      const saved = localStorage.getItem(STORAGE_KEY);')
    end = template.index('    this._onResize', start)
    template = template[:start] + '    this.applyParsed("Essai CUE quatre platines", ' + workflow.encoded(json.dumps(dict(controls=records), ensure_ascii=False)) + ', true);\n' + template[end:]
    html = outer[:match.start(2)] + workflow.encoded(template) + outer[match.end(2):]
    html = html.replace('<title>Bundled Page</title>', '<title>Xone K3 · notice actuelle · quatre platines</title>', 1)
    html = '\n'.join(line.rstrip() for line in html.splitlines()) + '\n'
    files = {PRESET: xml, SCRIPT: script, HELP: html.encode('utf8'),
             'Xone-K3-mapping.html': ('<!doctype html><html lang="fr"><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=' + HELP + '"><title>Notice actuelle K3 · quatre platines</title><p><a href="' + HELP + '">Ouvrir la notice actuelle quatre platines</a></p></html>\n').encode('utf8'),
             'K3-CUE-controls.json': (json.dumps(dict(controls=records), ensure_ascii=False, indent=2) + '\n').encode('utf8'),
             'K3-CUE-schema.json': (MIXXX / 'manifeste-schema-commentaire.json').read_bytes(),
             'K3-CUE-README.md': (ROOT / 'README.md').read_bytes()}
    files['K3-CUE-release.json'] = (json.dumps(dict(files={name: hashlib.sha256(data).hexdigest() for name, data in files.items()}, hardwareSource=hashlib.sha256(SOURCE.read_bytes()).hexdigest()), indent=2) + '\n').encode('utf8')
    return files


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--deliver', action='store_true')
    parser.add_argument('--hot-reload', action='store_true', help='Livrer sans désactivation, seulement si le XML exécutable est inchangé')
    parser.add_argument('--destination', type=Path)
    args = parser.parse_args()
    files = build()
    destination = args.destination or Path(os.environ['LOCALAPPDATA']) / 'Mixxx/controllers'
    if args.hot_reload:
        check_hot_reload((destination / PRESET).read_text(encoding='utf8'), files[PRESET].decode('utf8'))
    out = ROOT / 'build'
    out.mkdir(exist_ok=True)
    for name, data in files.items(): (out / name).write_bytes(data)
    (ROOT / PRESET).write_bytes(files[PRESET])
    (ROOT / HELP).write_bytes(files[HELP])
    print(f'Essai construit : {out} — {len(files)} fichiers')
    if args.deliver or args.hot_reload:
        backup = workflow.deliver(files, destination)
        print(f'Copie vérifiée : {destination}\nSauvegarde : {backup}')
