#!/usr/bin/env python3
"""Valide le mapping MiniLab mkII sans brancher le MiniLab.

Cinq contrôles, tous vérifiables hors matériel :

  1. le XML parse et déclare bien le script JS ;
  2. chaque `key` du XML pointe vers une fonction réellement définie dans le JS ;
  3. aucun couple (status, midino) n'est lié deux fois ;
  4. chaque numéro MIDI du XML figure dans la table `MixetteMiniLab.MIDI` du JS
     — c'est le contrôle qui compte, puisque cette table est l'endroit unique
     où l'on déplace une affectation ;
  5. chaque numéro physique du plan (1 à 39) a au moins un commentaire JSON.

Ce qui exige le matériel n'est pas testé ici : que le MiniLab envoie
effectivement ces numéros (voir MCC-PRESET.md) et que la trame SysEx des LED
soit la bonne.

Usage :
    python check_mapping.py                 # chemins par défaut
    python check_mapping.py <xml> <js>
"""

import json
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

HERE = Path(__file__).resolve().parent
DEFAULT_XML = HERE.parent / "minilab" / "Mixette-MiniLab-mkII.midi.xml"
DEFAULT_JS = HERE.parent / "minilab" / "Mixette-MiniLab-mkII.js"

PHYSICAL_RANGE = range(1, 40)
PREFIX = "MixetteMiniLab."


class Report:
    def __init__(self):
        self.errors = []
        self.notes = []

    def error(self, message):
        self.errors.append(message)

    def note(self, message):
        self.notes.append(message)

    def ok(self):
        return not self.errors


def js_functions(source):
    """Noms définis comme `MixetteMiniLab.<nom> = function`."""
    return set(re.findall(r"MixetteMiniLab\.(\w+)\s*=\s*function", source))


def js_midi_table(source):
    """Numéros déclarés dans MixetteMiniLab.MIDI, par champ."""
    match = re.search(r"MixetteMiniLab\.MIDI\s*=\s*\{(.*?)\n\};", source, re.S)
    if not match:
        return None
    body = match.group(1)
    table = {}
    for field, value in re.findall(r"(\w+)\s*:\s*(\[[^\]]*\]|0x[0-9a-fA-F]+|\d+)", body):
        if value.startswith("["):
            numbers = [int(n, 0) for n in re.findall(r"0x[0-9a-fA-F]+|\d+", value)]
        else:
            numbers = [int(value, 0)]
        table[field] = numbers
    return table


def xml_bindings(root, report):
    """(key, status, midino) de chaque <control> du preset."""
    bindings = []
    for control in root.iter("control"):
        key = (control.findtext("key") or "").strip()
        status_text = (control.findtext("status") or "").strip()
        midino_text = (control.findtext("midino") or "").strip()
        if not key:
            report.error("un <control> n'a pas de <key>")
            continue
        try:
            status = int(status_text, 0)
            midino = int(midino_text, 0)
        except ValueError:
            report.error("numéros illisibles pour %s : status=%r midino=%r"
                         % (key, status_text, midino_text))
            continue
        bindings.append((key, status, midino))
    return bindings


def xml_comments(path, report):
    """Objets JSON contenus dans les commentaires XML."""
    text = path.read_text(encoding="utf-8")
    records = []
    for raw in re.findall(r"<!--(.*?)-->", text, re.S):
        stripped = raw.strip()
        if not stripped.startswith("{"):
            continue
        try:
            records.append(json.loads(stripped))
        except json.JSONDecodeError as error:
            report.error("commentaire JSON illisible : %s" % error)
    return records


def check(xml_path, js_path):
    report = Report()

    if not xml_path.exists():
        report.error("XML introuvable : %s" % xml_path)
        return report
    if not js_path.exists():
        report.error("JS introuvable : %s" % js_path)
        return report

    # 1. le XML parse, et déclare le script
    try:
        root = ET.parse(xml_path).getroot()
    except ET.ParseError as error:
        report.error("XML invalide : %s" % error)
        return report

    declared = [f.get("filename") for f in root.iter("file")]
    if js_path.name not in declared:
        report.error("le XML ne charge pas %s (il déclare %s)"
                     % (js_path.name, declared or "rien"))

    source = js_path.read_text(encoding="utf-8")
    defined = js_functions(source)
    bindings = xml_bindings(root, report)
    report.note("%d liaisons MIDI, %d fonctions définies" % (len(bindings), len(defined)))

    # 2. chaque key existe dans le JS
    for key, _, _ in bindings:
        if not key.startswith(PREFIX):
            report.error("clé hors préfixe : %s" % key)
            continue
        name = key[len(PREFIX):]
        if name not in defined:
            report.error("%s est lié dans le XML mais n'existe pas dans le JS" % key)

    # 3. pas de doublon status + midino
    seen = {}
    for key, status, midino in bindings:
        slot = (status, midino)
        if slot in seen:
            report.error("0x%02x/0x%02x lié deux fois : %s et %s"
                         % (status, midino, seen[slot], key))
        else:
            seen[slot] = key

    # 4. les numéros du XML sont ceux de la table du JS
    table = js_midi_table(source)
    if table is None:
        report.error("table MixetteMiniLab.MIDI introuvable dans le JS")
    else:
        known = set()
        for numbers in table.values():
            known.update(numbers)
        for key, status, midino in bindings:
            if midino not in known:
                report.error("0x%02x (%s) n'est dans aucun champ de MixetteMiniLab.MIDI"
                             % (midino, key))

    # 5. couverture du plan physique
    records = xml_comments(xml_path, report)
    documented = {r.get("physicalNumber") for r in records}
    missing = [n for n in PHYSICAL_RANGE if n not in documented]
    if missing:
        report.error("numéros physiques sans commentaire : %s"
                     % ", ".join(str(n) for n in missing))
    extra = sorted(n for n in documented if n not in PHYSICAL_RANGE)
    if extra:
        report.error("numéros physiques hors plan (1-39) : %s"
                     % ", ".join(str(n) for n in extra))
    report.note("%d commentaires JSON couvrant %d numéros physiques"
                % (len(records), len(documented)))

    for record in records:
        for field in ("physicalNumber", "control", "explanation"):
            if field not in record:
                report.error("commentaire sans %s : %s" % (field, record))

    return report


def main(argv):
    xml_path = Path(argv[1]) if len(argv) > 1 else DEFAULT_XML
    js_path = Path(argv[2]) if len(argv) > 2 else DEFAULT_JS

    report = check(xml_path, js_path)
    for note in report.notes:
        print("  %s" % note)
    for error in report.errors:
        print("ERREUR  %s" % error)

    if report.ok():
        print("OK — mapping cohérent.")
        return 0
    print("%d erreur(s)." % len(report.errors))
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))
