import importlib.util
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('workflow', ROOT / 'tools' / 'workflow.py')
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)


class WorkflowTests(unittest.TestCase):
    def test_real_sources_and_embedded_help(self):
        self.assertEqual(w.HELP, 'Xone-K3-mapping-deux-platines.html')
        self.assertIn('url=cue-trial/Xone-K3-CUE-4.html', (ROOT / 'Xone-K3-mapping.html').read_text(encoding='utf8'))
        files = w.build(ROOT)
        manifest = json.loads(files['K3-controls.json'])
        self.assertEqual({c['physicalNumber'] for c in manifest['controls']}, set(range(1, 53)))
        self.assertEqual(manifest['undocumentedBindings'], [])
        self.assertEqual({c['physicalNumber'] for c in manifest['controls'] if c.get('mappingStatus') == 'unmapped'}, {36, 49, 50, 51, 52})
        self.assertEqual(len(manifest['bindings']), 84)
        self.assertIn(b'K3_EMBEDDED_PRESET', files[w.HELP])
        self.assertIn(b'rawBindings =', files[w.HELP])
        self.assertEqual(files[w.SCRIPT], (ROOT / w.SCRIPT).read_bytes())
        self.assertEqual(files[w.PRESET], (ROOT / w.PRESET).read_bytes())

    def test_bad_comments_and_enum_are_rejected(self):
        schema = json.loads((ROOT / w.SCHEMA).read_text(encoding='utf-8'))['record']
        with self.assertRaises(ValueError):
            w.comments('<!-- {broken} -->', schema)
        with self.assertRaises(ValueError):
            w.comments('<!-- {"physicalNumber":1,"control":"X","explanation":"x","gesture":"unknown","bindings":["MixetteK3Pilot.x"]} -->', schema)

    def test_comment_change_regenerates_help_and_release_checksums(self):
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in (w.PRESET, w.SCRIPT, w.VIEWER, w.SCHEMA):
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_bytes((ROOT / name).read_bytes())
            xml = root / w.PRESET
            xml.write_text(xml.read_text(encoding='utf-8').replace('ENC-A', 'ENC-A-TEST'), encoding='utf-8')
            files = w.build(root)
            self.assertIn(b'ENC-A-TEST', files[w.HELP])
            self.assertIn(b'ENC-A-TEST', files['K3-controls.json'])
            for name, digest in json.loads(files['K3-release.json'])['files'].items():
                self.assertEqual(hashlib.sha256(files[name]).hexdigest(), digest)

    def test_a_missing_help_entry_blocks_build(self):
        import re
        with tempfile.TemporaryDirectory() as temp:
            root = Path(temp)
            for name in (w.PRESET, w.SCRIPT, w.VIEWER, w.SCHEMA):
                (root / name).parent.mkdir(parents=True, exist_ok=True)
                (root / name).write_bytes((ROOT / name).read_bytes())
            xml = root / w.PRESET
            xml.write_text(re.sub(r'<!--(.*?)-->', lambda m: '' if json.loads(m[1]).get('bindings') == ['MixetteK3Pilot.libraryTracks'] else m[0], xml.read_text(encoding='utf-8'), flags=re.S), encoding='utf-8')
            with self.assertRaisesRegex(ValueError, 'libraryTracks'):
                w.build(root)

    def test_missing_callback_and_duplicate_midi_are_rejected(self):
        with self.assertRaises(ValueError):
            w.validate_script('var MixetteK3Pilot={};', ['MixetteK3Pilot.absent'])
        xml = '<MixxxControllerPreset><controller><controls>{}</controls></controller></MixxxControllerPreset>'
        binding = '<control><key>MixetteK3Pilot.x</key><status>0x90</status><midino>0x24</midino></control>'
        with self.assertRaises(ValueError):
            w.bindings(xml.format(binding * 2))

    def test_delivery_backups_and_preserves_other_presets(self):
        with tempfile.TemporaryDirectory() as temp:
            dest = Path(temp) / 'controllers'
            dest.mkdir()
            (dest / 'a').write_bytes(b'old')
            (dest / 'unrelated.midi.xml').write_bytes(b'keep')
            backup = w.deliver({'a': b'new', 'b': b'help'}, dest)
            self.assertEqual((backup / 'a').read_bytes(), b'old')
            self.assertEqual((dest / 'a').read_bytes(), b'new')
            self.assertEqual((dest / 'b').read_bytes(), b'help')
            self.assertEqual((dest / 'unrelated.midi.xml').read_bytes(), b'keep')

    def test_failed_delivery_restores_previous_files(self):
        with tempfile.TemporaryDirectory() as temp:
            dest = Path(temp) / 'controllers'
            dest.mkdir()
            (dest / 'a').write_bytes(b'old')
            original = w.shutil.copyfile
            def failing_copy(source, target):
                if Path(source).parent.name == 'staged' and Path(target).name == 'b':
                    raise OSError('simulated copy failure')
                return original(source, target)
            with patch.object(w.shutil, 'copyfile', side_effect=failing_copy):
                with self.assertRaises(OSError):
                    w.deliver({'a': b'new', 'b': b'help'}, dest)
            self.assertEqual((dest / 'a').read_bytes(), b'old')
            self.assertFalse((dest / 'b').exists())


if __name__ == '__main__':
    unittest.main()
