// Characterize the final callbacks so the help follows the loaded script.
const assert = require('node:assert/strict');
const {test} = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../Mixette-K3.mixxx-pilot.js'), 'utf8');

function mapping() {
    const calls = [];
    const values = new Map();
    let time = 1000;
    const context = {
        Date: {now: () => time},
        engine: {
            setValue: (g, k, v) => {calls.push([g, k, v]); values.set(g + k, v);},
            setParameter: (g, k, v) => {calls.push([g, k, v]); values.set(g + k, v);},
            getValue: (g, k) => values.get(g + k) || 0,
            getParameter: (g, k) => values.get(g + k) || 0,
            beginTimer: () => 1,
            stopTimer: () => {},
        },
        midi: {sendShortMsg: () => {}},
    };
    vm.createContext(context);
    vm.runInContext(source, context);
    return {k: context.MixetteK3Pilot, calls, advance: ms => {time += ms;}};
}

test('Tone changes only A/D rotations; their push still controls loop/cue', () => {
    const {k, calls} = mapping();
    k.pad1_0(0, 36, 127, 0x90);
    k.encoderTurn1(0, 0, 1);
    assert.ok(calls.some(c => c[1] === 'pitch_up'));
    k.loopToggle1(0, 52, 127, 0x90);
    assert.ok(calls.some(c => c[1] === 'beatloop_4_toggle'));
    assert.equal(calls.some(c => c[1] === 'keylock'), false);
});

test('H1 toggles scrub; H2 with SHIFT clears hotcue 2', () => {
    const {k, calls} = mapping();
    k.shiftInput(0, 15, 127, 0x90);
    k.hotcue1_1(0, 37, 127, 0x90);
    assert.equal(k.fastSeek[0], true);
    assert.equal(calls.length, 0);
    k.hotcue1_2(0, 33, 127, 0x90);
    assert.ok(calls.some(c => c[1] === 'hotcue_2_clear'));
    k.seekFader1(0, 17, 64);
    assert.equal(calls.some(c => c[1] === 'playposition'), false);
    k.seekFader1(0, 17, 65);
    assert.ok(calls.some(c => c[1] === 'playposition'));
});

test('SHIFT plus FX slot 3 switches selection mode; next press selects an effect', () => {
    const {k, calls} = mapping();
    k.shiftInput(0, 15, 127, 0x90);
    k.fxButton1_3(0, 41, 127, 0x90);
    assert.equal(k.fxMode[0], true);
    assert.equal(calls.length, 0);
    k.shiftInput(0, 15, 0, 0x80);
    k.fxButton1_1(0, 49, 127, 0x90);
    assert.ok(calls.some(c => c[1] === 'next_effect'));
});

test('SYNC single short press is idle; double toggles leader; long toggles sync on release', () => {
    const {k, calls, advance} = mapping();
    k.pad1_2(0, 28, 127, 0x90); advance(50);
    k.pad1_2(0, 28, 0, 0x80);
    assert.equal(calls.length, 0);
    advance(100); k.pad1_2(0, 28, 127, 0x90); advance(50);
    k.pad1_2(0, 28, 0, 0x80);
    assert.ok(calls.some(c => c[1] === 'sync_leader'));
    calls.length = 0;
    advance(400); k.pad1_2(0, 28, 127, 0x90); advance(600);
    assert.equal(calls.length, 0);
    k.pad1_2(0, 28, 0, 0x80);
    assert.ok(calls.some(c => c[1] === 'sync_enabled'));
});

test('lower encoders browse tree/tracks; load chooses deck 2 if deck 1 plays', () => {
    const {k, calls} = mapping();
    k.libraryTree(0, 20, 1);
    k.libraryTracks(0, 21, 127);
    assert.ok(calls.some(c => c[0] === '[Library]' && c[1] === 'MoveVertical' && c[2] === 1));
    assert.ok(calls.some(c => c[0] === '[Playlist]' && c[1] === 'SelectTrackKnob' && c[2] === -1));
    k.pad1_1(0, 32, 127, 0x90);
    k.libraryLoad(0, 14, 127, 0x90);
    assert.ok(calls.some(c => c[0] === '[Channel2]' && c[1] === 'LoadSelectedTrack'));
});
