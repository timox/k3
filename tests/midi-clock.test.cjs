const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const callbacks = new Map(), values = new Map(), sent = [];
const context = {
    midi: {sendShortMsg(status, a, b) {
        assert.equal(a, 0);
        assert.equal(b, 0);
        sent.push(status);
    }},
    engine: {
        getValue: (group, key) => values.get(group + key) || 0,
        makeConnection(group, key, fn) {
            assert(!callbacks.has(group + key));
            callbacks.set(group + key, fn);
            return {disconnect: () => callbacks.delete(group + key)};
        }
    }
};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../mixxx_midi_clock/MixetteMidiClock.js'), 'utf8'), context);
const clock = context.MixetteMidiClock;
const set = (key, value, deck = 1) => {
    const group = '[Channel' + deck + ']';
    values.set(group + key, value);
    callbacks.get(group + key)(value, group, key);
};
const phase = value => set('beat_distance', value);
const expect = (...messages) => assert.deepEqual(sent.splice(0), messages);
const start = 0xfa, tick = 0xf8, stop = 0xfc;
clock.init();
clock.init();
set('play', 1);
set('sync_leader', 1);
phase(0.45);
expect();
set('bpm', 120);
phase(0.55);
phase(0.99);
set('beat_distance', 0, 2);
expect(start);
for (const bpm of [120, 129.8, 158, 170]) {
    set('bpm', bpm);
    const frames = 48000 * 60 / bpm;
    for (let frame = 0; frame < frames * 4; frame += 128) phase((frame / frames) % 1);
    expect(...Array(96).fill(tick));
    console.log(bpm, 'BPM, 4 beats, 96 F8');
}
set('play', 0);
phase(0);
expect(stop);
set('play', 1);
phase(0.005);
phase(0.15); // several subdivisions missed, only one new message
phase(0.14);
phase(0.15);
set('sync_leader', 1, 2);
expect(start, tick, tick, stop);
set('sync_leader', 0, 2);
set('bpm', 0);
expect(start, stop);
set('bpm', 125);
clock.shutdown();
clock.shutdown();
expect(start, stop);
assert.equal(callbacks.size, 0);
