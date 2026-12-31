import hashlib
import importlib.util
import json
import re
from pathlib import Path
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('cue_builder', ROOT / 'build.py')
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)


class CueBuildTests(unittest.TestCase):
    def test_default_notice_opens_current_version_and_groups_cover_four_columns(self):
        files = b.build()
        self.assertIn(b'Xone-K3-CUE-4.html', files['Xone-K3-mapping.html'])
        template = json.loads(re.search(b.workflow.TEMPLATE, files[b.HELP].decode(), re.S)[2])
        groups = json.loads(re.search(r'const GROUPS = (.*?);', template, re.S)[1])
        numbers = [n for group in groups for n in group['nums']]
        self.assertEqual(sorted(numbers), list(range(1, 53)))
        eq = next(group for group in groups if group['title'] == 'Égalisation · quatre colonnes')
        self.assertEqual(len(eq['nums']), 12)
        self.assertNotIn('Effets · trois slots par platine', template)
        self.assertIn('SHIFT + appui : quitte explicitement', template)

    def test_upper_encoders_use_verified_export_addresses(self):
        files = b.build()
        rows = ET.fromstring(files[b.PRESET]).findall('.//controls/control')
        for deck in range(1, 5):
            for callback, expected in [(f'loopTurn{deck}', {(0xB0, deck - 1)}),
                                       (f'seekHold{deck}', {(0x90, 47 + deck), (0x80, 47 + deck)}),
                                       (f'loopPush{deck}', {(0x90, 51 + deck), (0x80, 51 + deck)}),
                                       (f'fader{deck}', {(0xB0, 15 + deck)}),
                                       (f'faderMode{deck}', {(0x90, 43 + deck), (0x80, 43 + deck)}),
                                       (f'pfl{deck}', {(0x90, 39 + deck), (0x80, 39 + deck)})]:
                self.assertEqual({(int(c.findtext('status'), 0), int(c.findtext('midino'), 0))
                                  for c in rows if c.findtext('key') == 'MixetteK3CueTrial.' + callback}, expected)
            for row in range(3):
                self.assertEqual({(int(c.findtext('status'), 0), int(c.findtext('midino'), 0))
                                  for c in rows if c.findtext('key') == f'MixetteK3CueTrial.pot{row}deck{deck}'},
                                 {(0xB0, 3 + row * 4 + deck)})

    def test_hot_reload_accepts_comment_changes_and_rejects_midi_binding_changes(self):
        original = '<MixxxControllerPreset><!-- old --><control><status>0x90</status><midino>36</midino></control></MixxxControllerPreset>'
        b.check_hot_reload(original, original.replace('old', 'new'))
        with self.assertRaises(ValueError):
            b.check_hot_reload(original, original.replace('<midino>36', '<midino>37'))

    def test_trial_binds_all_four_physical_cue_buttons_on_channel_one(self):
        files = b.build()
        xml = ET.fromstring(files[b.PRESET])
        rows = xml.findall('.//controls/control')
        for deck, note in [(1, 36), (2, 37), (3, 38), (4, 39)]:
            addresses = {(int(c.findtext('status'), 0), int(c.findtext('midino'), 0))
                         for c in rows if c.findtext('key') == f'MixetteK3CueTrial.cue{deck}'}
            self.assertEqual(addresses, {(0x90, note), (0x80, note)})
        diagnostics = [c for c in rows if c.findtext('key') == 'MixetteK3CueTrial.report']
        self.assertEqual([(int(c.findtext('status'), 0), int(c.findtext('midino'), 0)) for c in diagnostics], [(0xBF, 127)])
        self.assertTrue(all(int(c.findtext('status'), 0) & 15 == 0 for c in rows if c not in diagnostics))
        records = json.loads(files['K3-CUE-controls.json'])['controls']
        self.assertEqual({r['physicalNumber'] for r in records}, set(range(1, 53)))
        self.assertTrue(b'notice actuelle' in files[b.HELP])
        self.assertEqual(len(files), 8)
        for name, digest in json.loads(files['K3-CUE-release.json'])['files'].items():
            self.assertEqual(hashlib.sha256(files[name]).hexdigest(), digest)


if __name__ == '__main__':
    unittest.main()
