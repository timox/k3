import importlib.util
from pathlib import Path
import tempfile
import unittest
import xml.etree.ElementTree as ET

spec = importlib.util.spec_from_file_location('skin_order', Path(__file__).resolve().parents[1] / 'tools/skin_order.py')
skin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(skin)


class SkinOrderTests(unittest.TestCase):
    def test_variant_reorders_whole_channels_and_redirects_only_its_overrides(self):
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder)
            (source / 'mixer').mkdir()
            (source / 'skin.xml').write_text('<skin><Template src="skins:LateNight/waveforms_container.xml"/><manifest><title>LateNight</title></manifest><Template src="skins:LateNight/mixer.xml"/><Template src="skins:LateNight/decks/deck.xml"/></skin>')
            (source / 'mixer.xml').write_text('<Template><Template src="skins:LateNight/mixer/mixer_4decks.xml"/></Template>')
            path = source / 'mixer/mixer_4decks.xml'
            path.write_text('<Template>' + ''.join(
                f'<Template src="skins:LateNight/mixer/channel_4decks.xml"><SetVariable name="ChanNum">{n}</SetVariable><SetVariable name="xfaderLeft">style{n}</SetVariable></Template>'
                for n in [3, 1, 2, 4]) + '</Template>')
            panels = ''.join(f'<WidgetGroup><Children><Template src="skins:LateNight/waveform.xml"><SetVariable name="ChanNum">{n}</SetVariable></Template></Children></WidgetGroup>' for n in (3, 1, 2, 4))
            (source / 'waveforms_container.xml').write_text(f'<Template><WidgetGroup><Layout>vertical</Layout><Children>{panels}</Children></WidgetGroup></Template>')
            before = path.read_bytes()
            files = skin.build(source)
            self.assertEqual(len(files), 4)
            root = ET.fromstring(files['mixer/mixer_4decks.xml'])
            waves = ET.fromstring(files['waveforms_container.xml'])
            self.assertEqual(waves.findtext('WidgetGroup/Layout'), 'vertical')
            self.assertEqual([x.text for x in waves.iter('SetVariable')], list('1234'))
            self.assertIn(b'skin:waveforms_container.xml', files['skin.xml'])
            channels = root.findall('Template')
            self.assertEqual([x.findtext('SetVariable') for x in channels], ['1', '2', '3', '4'])
            self.assertEqual([x.findall('SetVariable')[1].text for x in channels], ['style1', 'style2', 'style3', 'style4'])
            self.assertIn(b'skin:mixer.xml', files['skin.xml'])
            self.assertIn(b'skins:LateNight/decks/deck.xml', files['skin.xml'])
            self.assertIn(b'skin:mixer/mixer_4decks.xml', files['mixer.xml'])
            self.assertFalse(any(b'skins:LateNight1234/' in data for data in files.values()))
            self.assertEqual(path.read_bytes(), before)
            path.write_text('<Template/>')
            with self.assertRaises(ValueError):
                skin.build(source)


if __name__ == '__main__':
    unittest.main()
