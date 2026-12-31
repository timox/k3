const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function fixture() {
    let time = 0, nextTimer = 1;
    const values = new Map(), timers = new Map(), connections = [], calls = [], sysex = [], logs = [], takeover = [], ignored = [];
    const put = (d, key, value) => values.set(`[Channel${d}]${key}`, value);
    for (let d = 1; d <= 4; d++) {
        put(d, 'track_loaded', 1); put(d, 'track_samples', 10000); put(d, 'playposition', 0.1);
    }
    const engine = {
        getValue: (g, k) => values.get(g + k) ?? (k.endsWith('_position') ? -1 : 0),
        setParameter: (g, k, v) => {calls.push([g, k, v]); values.set(g + k, v);},
        softTakeover: (g, k, enabled) => takeover.push([g, k, enabled]),
        softTakeoverIgnoreNextValue: (g, k) => ignored.push([g, k]),
        setValue(g, k, v) {
            calls.push([g, k, v]); values.set(g + k, v);
            const match = k.match(/^hotcue_(\d+)_(setcue|clear|goto)$/);
            if (!match || !v) return;
            const prefix = 'hotcue_' + match[1];
            if (match[2] === 'setcue') {
                values.set(g + prefix + '_type', 1); values.set(g + prefix + '_status', 1);
                values.set(g + prefix + '_position', engine.getValue(g, 'playposition') * engine.getValue(g, 'track_samples'));
            } else if (match[2] === 'clear') {
                values.set(g + prefix + '_type', 0); values.set(g + prefix + '_status', 0); values.set(g + prefix + '_position', -1);
            } else values.set(g + 'playposition', engine.getValue(g, prefix + '_position') / engine.getValue(g, 'track_samples'));
        },
        beginTimer: (ms, callback) => {const id = nextTimer++; timers.set(id, {at: time + ms, callback}); return id;},
        stopTimer: id => timers.delete(id),
        makeConnection: (g, key, callback) => {const c = {g, key, callback, disconnect() {this.disconnected = true;}}; connections.push(c); return c;},
    };
    const advance = ms => {
        const until = time + ms;
        while (true) {
            const due = [...timers].filter(([, t]) => t.at <= until).sort((a, b) => a[1].at - b[1].at)[0];
            if (!due) break;
            time = due[1].at; timers.delete(due[0]); due[1].callback();
        }
        time = until;
    };
    const context = {engine, Date: {now: () => time}, console: {log: text => logs.push(text), warn: () => {}}, midi: {sendSysexMsg: data => sysex.push(Array.from(data))}};
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../Mixette-K3-CUE-4.js'), 'utf8'), context);
    const k = context.MixetteK3CueTrial;
    k.init(); calls.length = 0;
    const press = d => k.cue(d, 127, 0x90);
    const release = d => k.cue(d, 0, 0x80);
    const click = d => {press(d); advance(40); release(d);};
    const double = d => {click(d); advance(80); click(d);};
    const cue = (d, slot, position, type = 1) => {
        put(d, `hotcue_${slot}_position`, position); put(d, `hotcue_${slot}_type`, type); put(d, `hotcue_${slot}_status`, 1);
    };
    return {k, engine, put, cue, calls, connections, timers, sysex, logs, takeover, ignored, advance, press, release, click, double};
}

test('four volume/rate faders switch independently and rearm native pickup on both targets', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {
        const g = `[Channel${d}]`;
        assert.ok(f.takeover.some(x => x[0] === g && x[1] === 'volume' && x[2]));
        assert.ok(f.takeover.some(x => x[0] === g && x[1] === 'rate' && x[2]));
        f.k['fader' + d](0, 15 + d, 64);
        assert.deepEqual(f.calls.at(-1), [g, 'volume', 64 / 127]);
        f.k['faderMode' + d](0, 43 + d, 0, 0x80);
        assert.equal(f.k.faderRate[d - 1], false);
        f.k['faderMode' + d](0, 43 + d, 127, 0x90);
        assert.ok(f.ignored.some(x => x[0] === g && x[1] === 'volume'));
        assert.ok(f.ignored.some(x => x[0] === g && x[1] === 'rate'));
        f.k['fader' + d](0, 15 + d, 100);
        assert.deepEqual(f.calls.at(-1), [g, 'rate', 0.5 + 36 / 126]);
        f.k['fader' + d](0, 15 + d, 64);
        assert.deepEqual(f.calls.at(-1), [g, 'rate', 0.5]);
        f.k['faderMode' + d](0, 43 + d, 127, 0x90);
    }
    f.k.faderMode1(0, 44, 127, 0x90);
    assert.deepEqual(Array.from(f.k.faderRate), [true, false, false, false]);
});

test('SHIFT plus fader-mode button always exits to volume, even if volume is already active', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {
        f.k.shift(0, 15, 127, 0x90);
        f.k['faderMode' + d](0, 43 + d, 127, 0x90);
        assert.equal(f.k.faderRate[d - 1], false);
        f.k.shift(0, 15, 0, 0x80);
        f.k['faderMode' + d](0, 43 + d, 127, 0x90);
        assert.equal(f.k.faderRate[d - 1], true);
        f.k.shift(0, 15, 127, 0x90);
        f.k['faderMode' + d](0, 43 + d, 127, 0x90);
        f.k['faderMode' + d](0, 43 + d, 0, 0x80);
        assert.equal(f.k.faderRate[d - 1], false);
        assert.deepEqual(f.ignored.slice(-2), [[`[Channel${d}]`, 'volume'], [`[Channel${d}]`, 'rate']]);
        f.k['fader' + d](0, 15 + d, 90);
        assert.deepEqual(f.calls.at(-1), [`[Channel${d}]`, 'volume', 90 / 127]);
        f.k.shift(0, 15, 0, 0x80);
    }
});

test('upper pots address high/mid/low EQ with pickup and PFL only toggles on presses', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {
        for (let row = 0; row < 3; row++) {
            const g = `[EqualizerRack1_[Channel${d}]_Effect1]`, key = 'parameter' + (3 - row);
            assert.ok(f.takeover.some(x => x[0] === g && x[1] === key && x[2]));
            f.k[`pot${row}deck${d}`](0, 3 + row * 4 + d, 127);
            assert.deepEqual(f.calls.at(-1), [g, key, 1]);
            f.k[`pot${row}deck${d}`](0, 3 + row * 4 + d, 64);
            assert.deepEqual(f.calls.at(-1), [g, key, 0.5]);
        }
        f.k['pfl' + d](0, 39 + d, 127, 0x90);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'pfl'), 1);
        f.k['pfl' + d](0, 39 + d, 0, 0x80);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'pfl'), 1);
        f.k['pfl' + d](0, 39 + d, 127, 0x90);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'pfl'), 0);
    }
});

test('upper encoders start and leave loops on each deck without changing playback', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {
        f.put(d, 'play', d % 2);
        f.k['loopPush' + d](0, 51 + d, 0, 0x80);
        assert.equal(f.calls.length, 0);
        f.k['loopPush' + d](0, 51 + d, 127, 0x90);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'beatloop_size'), 4);
        assert.ok(f.calls.some(c => c[0] === `[Channel${d}]` && c[1] === 'beatloop_activate' && c[2] === 1));
        f.put(d, 'loop_enabled', 1);
        f.k['loopPush' + d](0, 51 + d, 127, 0x90);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'loop_enabled'), 0);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'play'), d % 2);
        f.calls.length = 0;
    }
});

test('upper encoder length follows relative steps, clamps limits and ignores empty decks', () => {
    const f = fixture();
    f.k.loopTurn1(0, 0, 1); assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 8);
    f.k.loopTurn1(0, 0, 127); assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 4);
    f.k.loopTurn1(0, 0, 2); assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 16);
    f.k.loopTurn1(0, 0, 63); assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 512);
    f.k.loopTurn1(0, 0, 65); assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 0.25);
    f.calls.length = 0;
    f.k.loopTurn1(0, 0, 0); f.k.loopTurn1(0, 0, 64);
    f.put(2, 'track_loaded', 0);
    f.k.loopTurn2(0, 1, 1); f.k.loopPush2(0, 53, 127, 0x90);
    assert.equal(f.calls.length, 0);
});

test('SHIFT push toggles independent key modes; normal push still controls loops', () => {
    const f = fixture();
    f.k.shift(0, 15, 127, 0x90);
    f.k.loopPush2(0, 53, 127, 0x90);
    f.k.loopPush2(0, 53, 0, 0x80);
    assert.equal(f.calls.length, 0);
    f.k.shift(0, 15, 0, 0x80);
    f.k.loopTurn2(0, 1, 2);
    assert.equal(f.calls.filter(c => c[0] === '[Channel2]' && c[1] === 'pitch_up' && c[2] === 1).length, 2);
    f.k.loopTurn2(0, 1, 127);
    assert.ok(f.calls.some(c => c[1] === 'pitch_down' && c[2] === 1));
    assert.equal(f.calls.some(c => c[1] === 'beatloop_size'), false);
    f.k.loopTurn1(0, 0, 1);
    assert.equal(f.engine.getValue('[Channel1]', 'beatloop_size'), 8);
    f.k.loopPush2(0, 53, 127, 0x90);
    assert.ok(f.calls.some(c => c[0] === '[Channel2]' && c[1] === 'beatloop_activate' && c[2] === 1));
    f.k.shift(0, 15, 127, 0x90); f.k.loopPush2(0, 53, 127, 0x90); f.k.shift(0, 15, 0, 0x80);
    f.k.loopTurn2(0, 1, 127);
    assert.equal(f.engine.getValue('[Channel2]', 'beatloop_size'), 2);
    f.k.shift(0, 15, 127, 0x90); f.k.loopPush2(0, 53, 127, 0x90); f.k.shift(0, 15, 0, 0x80);
    f.connections.find(c => c.g === '[Channel2]').callback();
    f.k.loopTurn2(0, 1, 1);
    assert.equal(f.engine.getValue('[Channel2]', 'beatloop_size'), 4);
});

test('short press waits for double click and marks the press position without moving playback', () => {
    const f = fixture();
    f.press(1); f.advance(40); f.release(1);
    assert.equal(f.calls.length, 0);
    f.put(1, 'playposition', 0.2); f.advance(300);
    assert.equal(f.engine.getValue('[Channel1]', 'hotcue_1_position'), 1000);
    assert.equal(f.engine.getValue('[Channel1]', 'playposition'), 0.2);
});

test('a cue created in preroll or past the end stays inside the track', () => {
    for (const [position, cuePosition] of [[-0.1, 0], [1.1, 10000]]) {
        const f = fixture(); f.put(4, 'playposition', position);
        f.click(4); f.advance(310);
        assert.equal(f.engine.getValue('[Channel4]', 'hotcue_1_position'), cuePosition);
        assert.equal(f.engine.getValue('[Channel4]', 'playposition'), position);
    }
});

test('double click navigates by track position, skips loops, and never creates a cue', () => {
    const f = fixture();
    f.cue(1, 1, 3000); f.cue(1, 4, 1500, 4); f.cue(1, 8, 2000);
    f.double(1); f.advance(400);
    assert.equal(f.engine.getValue('[Channel1]', 'playposition'), 0.2);
    assert.equal(f.calls.some(c => c[1].endsWith('_setcue')), false);
    f.double(1);
    assert.equal(f.engine.getValue('[Channel1]', 'playposition'), 0.3);
    f.double(1);
    assert.equal(f.engine.getValue('[Channel1]', 'playposition'), 0.3);
});

test('SHIFT held on both clicks selects previous cue and preserves play state', () => {
    const f = fixture();
    f.cue(4, 2, 500); f.cue(4, 9, 2500); f.put(4, 'playposition', 0.4); f.put(4, 'play', 1);
    f.k.shift(0, 15, 127, 0x90); f.double(4);
    assert.equal(f.engine.getValue('[Channel4]', 'playposition'), 0.25);
    assert.equal(f.engine.getValue('[Channel4]', 'play'), 1);
    f.double(4);
    assert.equal(f.engine.getValue('[Channel4]', 'playposition'), 0.05);
});

test('long press clears only the cue selected by this button, once, without a new cue', () => {
    const f = fixture(); f.cue(2, 7, 2000); f.double(2);
    f.calls.length = 0; f.press(2); f.advance(610); f.release(2); f.advance(400);
    assert.equal(f.engine.getValue('[Channel2]', 'hotcue_7_status'), 0);
    assert.equal(f.calls.filter(c => c[1] === 'hotcue_7_clear' && c[2] === 1).length, 1);
    assert.equal(f.calls.some(c => c[1].endsWith('_setcue')), false);
});

test('long press without selection and full cue bank never erase existing markers', () => {
    const f = fixture();
    for (let n = 1; n <= 36; n++) f.cue(3, n, 2000 + n);
    f.press(3); f.advance(610); f.release(3); f.click(3); f.advance(310);
    assert.equal(f.calls.some(c => /_(clear|setcue)$/.test(c[1])), false);
});

test('four decks keep clicks independent and accept Note On velocity zero as release', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {f.press(d); f.k.cue(d, 0, 0x90);}
    f.advance(310);
    for (let d = 1; d <= 4; d++) assert.equal(f.engine.getValue(`[Channel${d}]`, 'hotcue_1_type'), 1);
});

test('track load, layer change and shutdown cancel pending destructive or delayed actions', () => {
    const f = fixture(); f.click(1); f.press(2);
    f.connections.find(c => c.g === '[Channel1]' && c.key === 'track_loaded').callback(1);
    f.k.layer(0, 12, 127, 0x90); f.advance(1000);
    assert.equal(f.calls.length, 0);
    f.click(4); f.k.shutdown(); f.advance(1000);
    assert.equal(f.calls.length, 0);
    assert.equal(f.timers.size, 0);
    assert.ok(f.connections.every(c => c.disconnected));
});

test('changed SHIFT between clicks and a held second press cannot become accidental navigation', () => {
    const f = fixture(); f.cue(1, 5, 2000);
    f.click(1); f.k.shift(0, 15, 127, 0x90); f.click(1); f.advance(310);
    assert.equal(f.calls.some(c => c[1].endsWith('_goto')), false);
    const g = fixture(); g.cue(1, 5, 2000);
    g.click(1); g.advance(80); g.press(1); g.advance(650); g.release(1); g.advance(350);
    assert.equal(g.calls.some(c => /_(goto|setcue)$/.test(c[1])), false);
});

test('a replaced selection is never cleared and a duplicate cue is not created', () => {
    const f = fixture(); f.cue(1, 5, 2000); f.double(1);
    f.put(1, 'hotcue_5_position', 2500); f.calls.length = 0;
    f.press(1); f.advance(650); f.release(1);
    assert.equal(f.calls.some(c => c[1].endsWith('_clear')), false);
    const g = fixture(); g.cue(2, 9, 1000); g.click(2); g.advance(310);
    assert.equal(g.calls.some(c => c[1].endsWith('_setcue')), false);
});

test('transport addresses all four decks, ignores releases and refuses loading a playing deck', () => {
    const f = fixture();
    for (let d = 1; d <= 4; d++) {
        f.k['row1deck' + d](0, 0, 127, 0x90);
        f.k['row1deck' + d](0, 0, 0, 0x80);
        assert.equal(f.engine.getValue(`[Channel${d}]`, 'play'), 1);
        f.k['row3deck' + d](0, 0, 127, 0x90);
    }
    assert.equal(f.calls.some(c => c[1] === 'LoadSelectedTrack'), false);
    f.k.shift(0, 15, 127, 0x90);
    f.k.row2deck4(0, 0, 127, 0x90);
    assert.equal(f.engine.getValue('[Channel4]', 'sync_leader'), 1);
});

test('shutdown remains safe when Mixxx cannot connect a deck control', () => {
    const f = fixture(); f.k.shutdown();
    f.engine.makeConnection = () => undefined;
    f.k.init();
    assert.doesNotThrow(() => f.k.shutdown());
});

test('diagnostic request returns correlated MIDI and log state without writing engine controls', () => {
    const f = fixture(); f.cue(4, 8, 3200); f.put(4, 'play', 1);
    f.k.report(15, 127, 42, 0xBF);
    assert.equal(f.calls.length, 0);
    const message = f.sysex[0];
    assert.deepEqual(message.slice(0, 4), [0xF0, 0x7D, 0x4B, 0x33]);
    assert.equal(message.at(-1), 0xF7);
    assert.ok(message.slice(1, -1).every(byte => byte >= 0 && byte < 128));
    const state = JSON.parse(String.fromCharCode(...message.slice(4, -1)));
    assert.equal(state.request, 42);
    assert.equal(state.decks.length, 4);
    assert.equal(state.decks[3].playing, 1);
    assert.deepEqual(state.decks[3].cues, [{slot: 8, type: 1, position: 3200}]);
    assert.deepEqual(JSON.parse(f.logs[0].split('K3_CUE_STATE ')[1]), state);
});

test('diagnostic request ignores unrelated MIDI and zero values', () => {
    const f = fixture();
    for (const [n, v, s] of [[126, 1, 0xBF], [127, 0, 0xBF], [127, 1, 0xB0], [127, 1, 0x9F]]) f.k.report(15, n, v, s);
    assert.equal(f.sysex.length, 0);
    assert.equal(f.logs.length, 0);
});

test('row one holds seek on its own deck and moves an active loop', () => {
    const f = fixture();
    f.k.seekHold2(0, 49, 127, 0x90);
    f.k.loopTurn2(0, 1, 2);
    assert.deepEqual(f.calls.at(-1), ['[Channel2]', 'beatjump', 2]);
    f.k.loopTurn1(0, 0, 1);
    assert.equal(f.calls.at(-1)[1], 'beatloop_size');
    f.put(2, 'loop_enabled', 1);
    f.k.loopTurn2(0, 1, 127);
    assert.deepEqual(f.calls.at(-1), ['[Channel2]', 'loop_move', -1]);
    f.k.seekHold2(0, 49, 0, 0x80);
    f.k.loopTurn2(0, 1, 1);
    assert.equal(f.calls.at(-1)[1], 'beatloop_size');
});
