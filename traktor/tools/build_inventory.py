"""Build a review inventory from the supplied PDF legend and Xone XML; never edit presets."""
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parent
SOURCE = next(ROOT.rglob('Traktor 4.xml'))
LAYERS = ['1 · Base / mixage', '2 · Effets', '3 · Hotcues']
# Physical numbers stay identical to the existing Mixxx viewer, never PDF legend numbers.
POTS = [[5, 38, 41, 8], [6, 39, 42, 9], [7, 40, 43, 10]]
BUTTONS = [[11, 44, 46, 14], [12, 45, 47, 15], [13, 17, 48, 16]]
GRID = [[22, 23, 24, 25], [26, 27, 28, 29], [30, 49, 50, 31], [32, 51, 52, 33]]
FADERS = [18, 19, 20, 21]
records = []
layers = ET.parse(SOURCE).getroot().findall('SurfaceMap/SurfaceLayer')


def add(layer, number, title, text, gesture='press', shift=False):
    position = None
    for kind, matrix in [('Analogue', POTS), ('Switch', BUTTONS), ('Switch', GRID)]:
        for row, numbers in enumerate(matrix):
            if number in numbers:
                index = row * 4 + numbers.index(number)
                if matrix is GRID:
                    index += 12
                position = (kind, index)
    if number in FADERS:
        position = ('Analogue', 12 + FADERS.index(number))
    if 1 <= number <= 4:
        position = ('Encoder', number - 1) if gesture == 'turn' else ('Switch', 29 + number)
    if number in [34, 35]:
        position = ('Encoder', number - 30) if gesture == 'turn' else ('Switch', number)
    if number in [36, 37]:
        position = ('Switch', number - 8)
    assert position is not None, number
    kind, index = position
    element = next(e for e in layers[layer].findall(kind) if int(e.findtext(kind + 'Index')) == index)
    midi_number = element.findtext('SwitchNote') if kind == 'Switch' else element.findtext('Control/MIDINumber')
    address = f"{kind}Index {index} · {'note' if kind == 'Switch' else 'CC'} {midi_number} · canal MIDI 1 (export Channel={element.findtext('Control/Channel')} : Global)."
    records.append(dict(layer=layer, physicalNumber=number, control=title, gesture=gesture,
                        modifiers=['SHIFT'] if shift else [], sourceStatus='PDF : intention, TSI non confirmé',
                        midi=dict(kind=kind, index=index, number=int(midi_number), channel=int(element.findtext('Control/Channel'))),
                        explanation=f'{text} [{address}]'))


for layer in range(3):
    for col in range(4):
        deck = f'colonne {col + 1} — platine à confirmer'
        if layer in [0, 2]:
            add(layer, col + 1, 'Boucle · ' + deck, 'PDF : rotation pour choisir la taille de boucle ; sens non précisé.', 'turn')
            add(layer, col + 1, 'Boucle · ' + deck, 'PDF : appui pour activer ; « appuyer deux fois pour sortir ». Séquence exacte à confirmer.')
            for row, band in enumerate(['aigus', 'médiums', 'graves']):
                add(layer, POTS[row][col], 'EQ ' + band + ' · ' + deck, 'PDF : règle les ' + band + '.', 'turn')
            add(layer, FADERS[col], 'Volume · ' + deck, 'PDF : volume de la platine.', 'move')
        else:
            add(layer, col + 1, 'Sélection Mixer FX · ' + deck, 'PDF : rotation pour sélectionner le Mixer FX ; sens et liste non précisés.', 'turn')
            add(layer, col + 1, 'Poussoir encodeur · ' + deck, 'PDF : aucune fonction sur ce poussoir.')
            add(layer, POTS[0][col], 'Intensité Mixer FX · ' + deck, 'PDF : intensité du Mixer FX.', 'turn')
            add(layer, BUTTONS[0][col], 'Activation Mixer FX · ' + deck, 'PDF : active le Mixer FX ; maintien/bascule à confirmer.')
            add(layer, FADERS[col], 'Fader · ' + deck, 'PDF : aucune fonction indiquée ; absence de liaison TSI non établie.', 'move')
        if layer == 0:
            for row, text in enumerate(['Accélération temporaire maintenue.', 'Ralentissement temporaire maintenu.', 'Bascule écoute casque.']):
                add(layer, BUTTONS[row][col], ['Tempo +', 'Tempo −', 'Casque'][row] + ' · ' + deck, 'PDF : ' + text)
            for row, text in enumerate(['Appui court : pose un point CUE.', 'Lecture / pause (Play/Pause).', 'Active Sync.', 'Charge la piste sélectionnée.']):
                add(layer, GRID[row][col], ['Cue', 'Play/Pause', 'Sync', 'Load'][row] + ' · ' + deck, ('Précision utilisateur : ' if row in [0, 1] else 'PDF : ') + text)
            add(layer, GRID[0][col], 'CUE · suppression · ' + deck, 'Cible Mixxx validée : appui long pour supprimer le CUE courant. Essai quatre platines : 600 ms, uniquement le dernier CUE posé ou sélectionné avec ce bouton.', 'long_press')
            add(layer, GRID[0][col], 'CUE suivant · ' + deck, 'Cible Mixxx validée : double appui sans SHIFT pour aller au CUE suivant. Essai : fenêtre 300 ms, sans retour circulaire et sans modifier lecture/pause.', 'double_press')
            add(layer, GRID[0][col], 'CUE précédent · ' + deck, 'Cible Mixxx validée : SHIFT maintenu pendant le double appui pour aller au CUE précédent. Reverse et usage de l’encodeur supérieur rejetés.', 'double_press', shift=True)
            add(layer, GRID[2][col], 'Sync + SHIFT · ' + deck, 'PDF : désigne la platine comme Master.', shift=True)
        elif layer == 2:
            for row, text in enumerate(['Écoute casque.', 'Lecture inversée avec Flux ; maintien/bascule non précisé.', 'Lecture / arrêt.']):
                add(layer, BUTTONS[row][col], ['Casque', 'Flux reverse', 'Play'][row] + ' · ' + deck, 'PDF : ' + text)
            for row in range(4):
                add(layer, GRID[row][col], f'Hotcue rangée {row + 1} · ' + deck, 'PDF : pose un hotcue ; déclenchement et numéro exact dans le TSI à confirmer. Quatre hotcues annoncés par platine.')
                add(layer, GRID[row][col], f'Effacement hotcue rangée {row + 1} · ' + deck, 'PDF : SHIFT + appui efface le hotcue.', shift=True)
        else:
            for row, unit in [(1, 1), (2, 2)]:
                parameter = 'Dry/Wet' if col == 0 else f'paramètre {col}'
                add(layer, POTS[row][col], f'Unité FX {unit} · {parameter}', 'PDF : règle ' + parameter + ' de cette unité.', 'turn')
                action = 'On/Off' if col == 0 else f'bouton {col}'
                add(layer, BUTTONS[row][col], f'Unité FX {unit} · {action}', 'PDF : ' + action + (' ; souvent reset, selon effet.' if col == 1 else ' ; comportement selon effet.'))
            for row in range(2):
                add(layer, GRID[row][col], f'Routage FX {row + 1} · ' + deck, f'PDF : affecte l’unité FX {row + 1} à la platine ; bascule/maintien à confirmer.')
            for row, unit in [(2, 1), (3, 2)]:
                if col < 2:
                    add(layer, GRID[row][col], f'Sélection unité FX {unit}', 'PDF : sélection ' + ('gauche' if col == 0 else 'droite') + ' ; sélection de slot/effet à confirmer.')
                else:
                    label = ('A', 'B') if row == 2 else ('C', 'D')
                    add(layer, GRID[row][col], 'Keylock · platine ' + label[col - 2], 'PDF : activation du verrouillage de tonalité ; maintien/bascule à confirmer.')
    for number in [34, 35]:
        if layer == 0:
            add(layer, number, 'Navigation ' + ('dossiers' if number == 34 else 'pistes'), 'PDF : rotation pour parcourir ' + ('les dossiers.' if number == 34 else 'les pistes.'), 'turn')
            add(layer, number, 'Navigation ' + ('dossiers' if number == 34 else 'pistes'), 'PDF : appui pour ' + ('déplier/replier un dossier.' if number == 34 else 'agrandir le navigateur.'))
        else:
            for gesture in ['turn', 'press']:
                add(layer, number, 'Navigation inférieure', 'PDF : non renseigné sur cette couche ; ne pas supposer que la fonction de base est conservée.', gesture)
    add(layer, 36, 'LAYER', 'Bouton visible sur le schéma. Cycle, maintien et retour couleur à confirmer sur le matériel ; ce document ne commande pas le K3.')
    add(layer, 37, 'SHIFT', 'Modificateur utilisé dans la légende pour les gestes secondaires. Traitement exact par le TSI et relâchement à vérifier.')

for layer in range(3):
    assert {r['physicalNumber'] for r in records if r['layer'] == layer} == set(range(1, 53))
    for kind in ['Analogue', 'Encoder']:
        addresses = [e.findtext('Control/MIDINumber') for e in layers[layer].findall(kind)]
        assert len(addresses) == len(set(addresses))

outer = (REPO / 'mixxx/help/viewer-template.html').read_text(encoding='utf8')
pattern = r'(<script type="__bundler/template">)(.*?)(</script>)'
match = re.search(pattern, outer, re.S)
template = json.loads(match[2])
template = template.replace('Xone:K3 · repères Mixxx', 'Xone:K3 · inventaire Traktor à valider')
template = template.replace("Deux platines. Aucune donnée n'est intégrée à la page : importez un fichier XML ou JSON pour afficher les commandes.",
    'Trois couches, quatre voies annoncées. Fonctions transcrites du PDF ; MIDI lu dans Traktor 4.xml. Les liaisons exécutées du TSI ne sont pas confirmées. Les repères restent ceux du visualiseur Mixxx.')
template = template.replace("const STORAGE_KEY = 'xoneK3Mapping.loadedData';", "const STORAGE_KEY = 'xoneK3TraktorInventory.loadedData';\nconst INVENTORY = " + json.dumps(records, ensure_ascii=False).replace('<', '\\u003c') + ';')
start = template.index('    try {\n      const saved = localStorage.getItem(STORAGE_KEY);')
end = template.index('    this._onResize', start)
template = template[:start] + "    this.selectLayer(0);\n" + template[end:]
template = template.replace('  toggleBindings() {', '''  selectLayer(layer) {
    this.setState({ importedControls: INVENTORY.filter(c => c.layer === layer), importedName: ['Base / mixage', 'Effets', 'Hotcues'][layer] + ' — PDF + export Xone, TSI à confirmer', edits: {}, selected: null, editMode: false, editingNum: null, draft: null, rawBindings: [], showBindings: false });
  }
  toggleBindings() {''')
template = template.replace('      leftGroups: groups.filter', '      layerBase: () => this.selectLayer(0),\n      layerFx: () => this.selectLayer(1),\n      layerCues: () => this.selectLayer(2),\n      leftGroups: groups.filter')
navigation = '''<nav aria-label="Couche Traktor" style="display:flex;gap:12px;flex-wrap:wrap;margin:12px 0;font:14px system-ui">
<button sc-camel-on-click="{{layerBase}}">1 · Base / mixage</button>
<button sc-camel-on-click="{{layerFx}}">2 · Effets</button>
<button sc-camel-on-click="{{layerCues}}">3 · Hotcues</button>
<span>Validés pour Mixxx : Navigation / LAYER / SHIFT et grille rangées 2, 3, 4. Presets inchangés.</span>
</nav>
<details style="font:14px/1.5 system-ui;margin:12px 0"><summary>Points à valider avant transposition Mixxx</summary>
<ul><li>Nouveaux exports du 20 décembre : 24 boutons diffèrent entre maptrakktor.xml et xonemap-mixxxp.xml ; sous Global=1, 13 paires de boutons de la couche 0 Mixxx entrent en collision. Voir le rapport dans xone_editor/COMPARAISON_MAPPING_XONE.md. Aucun alignement appliqué.</li>
<li>Ordre des platines entre les quatre colonnes non indiqué explicitement dans le PDF.</li>
<li>« Deux appuis pour sortir de boucle » : double appui temporel ou deux pressions successives ?</li>
<li>Navigation et SHIFT des couches 2 et 3 : fonctionnement non documenté complètement.</li>
<li>Faders de la couche Effets : aucune fonction indiquée.</li>
<li>Mixer FX et unités FX Traktor : équivalents Mixxx à choisir, sans supposer une correspondance exacte.</li>
<li>Orientation des deux encodeurs inférieurs à confirmer : le schéma Mixxx et une ancienne capture divergent.</li>
<li>Ancien export mapXoneeditiork3.xml : couche index 2, AnalogueIndex 7 et 14 partagent CC62. Ce défaut est absent du nouvel export xonemap-mixxxp.xml.</li>
<li>Ancien export mapXoneeditiork3.xml : couche index 0, AnalogueIndex 11 configuré sur Channel=1. Les deux nouveaux exports utilisent Global pour ce contrôle. Les couleurs LED diffèrent encore.</li>
<li>TSI principal et Backup 1 de tailles différentes : sauvegarde non présumée équivalente.</li></ul></details>'''
template = template.replace('  <main style=', navigation + '\n  <main style=', 1)
start = template.index('const GROUPS = [')
end = template.index('\nconst MARKERS', start)
groups = [dict(col='left', title='Encodeurs supérieurs · colonnes 1 à 4', nums=[1, 2, 3, 4])]
for row in range(3):
    groups.append(dict(col='left', title=f'Potentiomètres · rangée {row + 1}', nums=POTS[row]))
    groups.append(dict(col='right', title=f'Boutons supérieurs · rangée {row + 1}', nums=BUTTONS[row]))
groups += [dict(col='left', title='Faders · colonnes 1 à 4', nums=FADERS), dict(col='left', title='Navigation / LAYER / SHIFT', nums=[34, 35, 36, 37])]
groups += [dict(col='right', title=f'Grille · rangée {i + 1}', nums=row) for i, row in enumerate(GRID)]
template = template[:start] + 'const GROUPS = ' + json.dumps(groups) + ';\n' + template[end:]
template = template.replace('Exporter le XML', 'Exporter les fiches XML')
template = template.replace('Canal MIDI 1 · CC et notes distincts des repères. 49–52 : nouveaux repères des quatre boutons centraux auparavant omis. Les fiches « Non affecté » ne créent aucun mapping.',
    'Canal MIDI 1 confirmé par l’utilisateur ; Channel=16 désigne Global dans l’export. CC et notes distincts des repères. Les 52 repères sont repris du visualiseur Mixxx ; ils ne sont pas les numéros de légende du PDF Traktor. Les couleurs dessinées ne prouvent aucun retour LED.')
template = template.replace('<head>', '<head><title>K3 — inventaire Traktor à valider</title>', 1)
encoded = json.dumps(template, ensure_ascii=False).replace('<', '\\u003c')
output = outer[:match.start(2)] + encoded + outer[match.end(2):]
output = '\n'.join(line.rstrip() for line in output.splitlines()) + '\n'
(ROOT / 'Xone-K3-Traktor-inventaire.html').write_text(output, encoding='utf8')
(ROOT / 'K3-Traktor-inventaire.json').write_text(json.dumps(dict(source=str(SOURCE.relative_to(ROOT)), layers=LAYERS, controls=records), ensure_ascii=False, indent=2) + '\n', encoding='utf8')
print(f'Inventaire généré : {len(records)} fiches, 52 repères × 3 couches. Presets inchangés.')
