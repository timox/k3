import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('remote', Path(__file__).resolve().parents[1] / 'remote.py')
r = importlib.util.module_from_spec(spec)
spec.loader.exec_module(r)


class RemoteTests(unittest.TestCase):
    def test_agent_group_one_and_midi_channel_are_encoded_independently(self):
        self.assertEqual(r.ump(0xBF, 127, 42), '0x20BF7F2A')
        self.assertEqual(r.ump(0x90, 36, 127), '0x2090247F')
        with self.assertRaises(ValueError):
            r.ump(0x90, 36, 128)

    def test_route_preserves_existing_configuration_and_is_idempotent(self):
        original = {'virtualPorts': [], 'routes': [{'id': 'existing', 'source': 'a', 'destination': 'b'}], 'bridge': {'enabled': True, 'ports': []}, 'engineClock': {'bpm': 121}}
        result = r.with_route(original)
        self.assertEqual(len(original['routes']), 1)
        self.assertEqual(result['routes'][0], original['routes'][0])
        self.assertEqual(result['bridge'], original['bridge'])
        self.assertEqual(result['engineClock'], original['engineClock'])
        self.assertEqual(len(result['routes']), 3)
        self.assertEqual(result['routes'][1]['source'], 'midi:port:1:timox-bridge')
        self.assertEqual(result['routes'][1]['destination'], 'midi:port:5:timox-bridge')
        self.assertEqual(result['routes'][2]['source'], 'midi:port:5:timox-bridge')
        self.assertEqual(result['routes'][2]['destination'], 'midi:port:1:timox-bridge')
        self.assertEqual(result['routes'][2]['messages'], ['sysex'])
        self.assertEqual(r.with_route(result), result)
        result['routes'][1]['destination'] = 'another-port'
        with self.assertRaises(ValueError):
            r.with_route(result)

    def test_double_click_keeps_shift_around_both_clicks_and_long_press_uses_650ms(self):
        messages, delay = r.gesture('previous', 4)
        self.assertEqual(messages, ['0x20900F7F', '0x2090277F', '0x20802700', '0x2090277F', '0x20802700', '0x20800F00'])
        self.assertEqual(delay, 60)
        self.assertEqual(r.gesture('clear', 1), (['0x2090247F', '0x20802400'], 650))
        with self.assertRaises(ValueError):
            r.gesture('cue', 5)

    def test_sysex7_reply_is_reassembled_on_agent_group_only(self):
        capture = '\n'.join(['0x24BF7F2A', '0x34167D4B 0x337B2272', '0x34266571 0x75657374',
                             '0x3435223A 0x34327D00', '0x30167D4B 0x337B2272',
                             '0x30266571 0x75657374', '0x3035223A 0x34327D00'])
        self.assertEqual(r.decode_reports(capture), [{'request': 42}])
        self.assertEqual(r.decode_reports('0x30266571 0x75657374\n0x3035223A 0x34327D00'), [])

    def test_shift_release_is_attempted_even_if_cue_release_fails(self):
        releases = []
        def send(status, number, value):
            releases.append((status, number, value))
            if number == 38:
                raise OSError('CUE release failed')
        with patch.object(r.subprocess, 'run'), patch.object(r, 'send', side_effect=send):
            with self.assertRaises(OSError):
                r.send_gesture('previous', 3)
        self.assertEqual(releases, [(0x80, 38, 0), (0x80, 15, 0)])


if __name__ == '__main__':
    unittest.main()
