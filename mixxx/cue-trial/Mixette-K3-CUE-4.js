var MixetteK3CueTrial = {};
MixetteK3CueTrial.states = [];
MixetteK3CueTrial.connections = [];
MixetteK3CueTrial.shifted = false;
MixetteK3CueTrial.faderRate = [false, false, false, false];
MixetteK3CueTrial.group = function(d) { return '[Channel' + d + ']'; };
MixetteK3CueTrial.eqGroup = function(d) { return '[EqualizerRack1_[Channel' + d + ']_Effect1]'; };
MixetteK3CueTrial.centered = function(v) { return v <= 64 ? v / 128 : 0.5 + (v - 64) / 126; };
MixetteK3CueTrial.pickupTargets = function(d) {
    var g = MixetteK3CueTrial.group(d), eq = MixetteK3CueTrial.eqGroup(d);
    return [[g, 'volume'], [g, 'rate'], [eq, 'parameter1'], [eq, 'parameter2'], [eq, 'parameter3']];
};
MixetteK3CueTrial.rearmPickup = function(d) {
    MixetteK3CueTrial.pickupTargets(d).forEach(function(t) {engine.softTakeoverIgnoreNextValue(t[0], t[1]);});
};
MixetteK3CueTrial.pressed = function(v, s) { return (s & 0xF0) === 0x90 && v > 0; };
MixetteK3CueTrial.pulse = function(g, key) { engine.setValue(g, key, 1); engine.setValue(g, key, 0); };
MixetteK3CueTrial.reset = function(d) {
    var st = MixetteK3CueTrial.states[d - 1];
    if (st) {
        if (st.longTimer) engine.stopTimer(st.longTimer);
        if (st.clickTimer) engine.stopTimer(st.clickTimer);
    }
    MixetteK3CueTrial.states[d - 1] = {down: false, pending: false, selected: null, keyMode: false, seekHeld: false};
};
MixetteK3CueTrial.init = function() {
    MixetteK3CueTrial.shifted = false;
    MixetteK3CueTrial.faderRate = [false, false, false, false];
    [1, 2, 3, 4].forEach(function(d) {
        MixetteK3CueTrial.reset(d);
        MixetteK3CueTrial.pickupTargets(d).forEach(function(t) {engine.softTakeover(t[0], t[1], true);});
        var connection = engine.makeConnection(MixetteK3CueTrial.group(d), 'track_loaded', function() {
            MixetteK3CueTrial.reset(d); MixetteK3CueTrial.rearmPickup(d);
        });
        if (connection) MixetteK3CueTrial.connections.push(connection);
        else console.warn('K3 CUE : connexion impossible pour la platine ' + d + ', vérifier les quatre platines.');
    });
};
MixetteK3CueTrial.shutdown = function() {
    [1, 2, 3, 4].forEach(MixetteK3CueTrial.reset);
    MixetteK3CueTrial.connections.forEach(function(c) { c.disconnect(); });
    MixetteK3CueTrial.connections = [];
    MixetteK3CueTrial.shifted = false;
};
MixetteK3CueTrial.selection = function(d) {
    var selected = MixetteK3CueTrial.states[d - 1].selected, g = MixetteK3CueTrial.group(d);
    if (selected && engine.getValue(g, 'hotcue_' + selected.slot + '_type') === 1 &&
            engine.getValue(g, 'hotcue_' + selected.slot + '_position') === selected.position) return selected;
    return null;
};
MixetteK3CueTrial.mark = function(d, position) {
    var g = MixetteK3CueTrial.group(d), free = 0;
    // shortcut: scans slots 1–36, extend if a later Mixxx exposes more numbered cues.
    for (var n = 1; n <= 36; n++) {
        if (engine.getValue(g, 'hotcue_' + n + '_type') === 1 &&
                Math.abs(engine.getValue(g, 'hotcue_' + n + '_position') - position) < 1) {
            MixetteK3CueTrial.states[d - 1].selected = {slot: n, position: engine.getValue(g, 'hotcue_' + n + '_position')};
            return;
        }
        if (!free && !engine.getValue(g, 'hotcue_' + n + '_status')) free = n;
    }
    if (!free) { console.log('K3 CUE : aucun emplacement libre (1–36).'); return; }
    MixetteK3CueTrial.pulse(g, 'hotcue_' + free + '_setcue');
    // Preserve the position at the first press despite the double-click waiting period.
    engine.setValue(g, 'hotcue_' + free + '_position', position);
    MixetteK3CueTrial.states[d - 1].selected = {slot: free, position: engine.getValue(g, 'hotcue_' + free + '_position')};
};
MixetteK3CueTrial.navigate = function(d, backwards, position) {
    var g = MixetteK3CueTrial.group(d), selected = MixetteK3CueTrial.selection(d), best = null;
    var anchor = selected ? selected.position : position;
    for (var n = 1; n <= 36; n++) {
        if (engine.getValue(g, 'hotcue_' + n + '_type') !== 1) continue;
        var p = engine.getValue(g, 'hotcue_' + n + '_position');
        if (p < 0 || (backwards ? p >= anchor : p <= anchor)) continue;
        if (!best || (backwards ? p > best.position : p < best.position)) best = {slot: n, position: p};
    }
    if (!best) return;
    MixetteK3CueTrial.pulse(g, 'hotcue_' + best.slot + '_goto');
    MixetteK3CueTrial.states[d - 1].selected = best;
};
MixetteK3CueTrial.cue = function(d, v, s) {
    var st = MixetteK3CueTrial.states[d - 1], g = MixetteK3CueTrial.group(d);
    if (MixetteK3CueTrial.pressed(v, s)) {
        if (st.down || !engine.getValue(g, 'track_loaded')) return;
        var samples = engine.getValue(g, 'track_samples');
        if (!(samples > 0)) return;
        st.second = st.pending && st.firstShift === MixetteK3CueTrial.shifted;
        if (st.clickTimer) engine.stopTimer(st.clickTimer);
        st.clickTimer = 0; st.pending = false;
        if (!st.second) {st.firstShift = MixetteK3CueTrial.shifted; st.position = Math.max(0, Math.min(samples, engine.getValue(g, 'playposition') * samples));}
        st.down = true; st.long = false;
        st.longTimer = engine.beginTimer(600, function() {
            st.longTimer = 0; st.long = true;
            var selected = MixetteK3CueTrial.selection(d);
            if (selected) {
                MixetteK3CueTrial.pulse(g, 'hotcue_' + selected.slot + '_clear');
                st.selected = null;
            }
        }, true);
        return;
    }
    if (((s & 0xF0) !== 0x80 && !((s & 0xF0) === 0x90 && v === 0)) || !st.down) return;
    st.down = false;
    if (st.longTimer) engine.stopTimer(st.longTimer);
    st.longTimer = 0;
    if (st.long) return;
    if (st.second && st.firstShift === MixetteK3CueTrial.shifted) {
        MixetteK3CueTrial.navigate(d, st.firstShift, st.position);
        return;
    }
    st.pending = true;
    st.clickTimer = engine.beginTimer(300, function() {
        st.clickTimer = 0; st.pending = false;
        if (!st.firstShift) MixetteK3CueTrial.mark(d, st.position);
    }, true);
};
MixetteK3CueTrial.shift = function(c, n, v, s) { MixetteK3CueTrial.shifted = MixetteK3CueTrial.pressed(v, s); };
MixetteK3CueTrial.layer = function(c, n, v, s) {
    if (!MixetteK3CueTrial.pressed(v, s)) return;
    [1, 2, 3, 4].forEach(function(d) {MixetteK3CueTrial.reset(d); MixetteK3CueTrial.rearmPickup(d);});
    MixetteK3CueTrial.shifted = false;
};
MixetteK3CueTrial.transport = function(d, row, v, s) {
    if (!MixetteK3CueTrial.pressed(v, s)) return;
    var g = MixetteK3CueTrial.group(d);
    if (row === 3) {
        if (!engine.getValue(g, 'play')) {MixetteK3CueTrial.reset(d); MixetteK3CueTrial.pulse(g, 'LoadSelectedTrack');}
        return;
    }
    var key = row === 1 ? 'play' : (MixetteK3CueTrial.shifted ? 'sync_leader' : 'sync_enabled');
    engine.setValue(g, key, engine.getValue(g, key) ? 0 : 1);
};
MixetteK3CueTrial.loopPush = function(d, v, s) {
    if (!MixetteK3CueTrial.pressed(v, s)) return;
    var st = MixetteK3CueTrial.states[d - 1], g = MixetteK3CueTrial.group(d);
    if (MixetteK3CueTrial.shifted) {st.keyMode = !st.keyMode; return;}
    if (!engine.getValue(g, 'track_loaded')) return;
    if (engine.getValue(g, 'loop_enabled')) engine.setValue(g, 'loop_enabled', 0);
    else {
        if (!(engine.getValue(g, 'beatloop_size') > 0)) engine.setValue(g, 'beatloop_size', 4);
        MixetteK3CueTrial.pulse(g, 'beatloop_activate');
    }
};
MixetteK3CueTrial.fader = function(d, v) {
    var rateMode = MixetteK3CueTrial.faderRate[d - 1];
    engine.setParameter(MixetteK3CueTrial.group(d), rateMode ? 'rate' : 'volume', rateMode ? MixetteK3CueTrial.centered(v) : v / 127);
};
MixetteK3CueTrial.faderMode = function(d, v, s) {
    if (!MixetteK3CueTrial.pressed(v, s)) return;
    MixetteK3CueTrial.faderRate[d - 1] = !MixetteK3CueTrial.shifted && !MixetteK3CueTrial.faderRate[d - 1];
    var g = MixetteK3CueTrial.group(d);
    engine.softTakeoverIgnoreNextValue(g, 'volume');
    engine.softTakeoverIgnoreNextValue(g, 'rate');
};
MixetteK3CueTrial.pot = function(d, row, v) {
    engine.setParameter(MixetteK3CueTrial.eqGroup(d), 'parameter' + (3 - row), MixetteK3CueTrial.centered(v));
};
MixetteK3CueTrial.pfl = function(d, v, s) {
    if (!MixetteK3CueTrial.pressed(v, s)) return;
    var g = MixetteK3CueTrial.group(d);
    engine.setValue(g, 'pfl', engine.getValue(g, 'pfl') ? 0 : 1);
};
MixetteK3CueTrial.loopTurn = function(d, v) {
    var delta = v < 64 ? v : v - 128, g = MixetteK3CueTrial.group(d);
    if (!delta || v === 64 || !engine.getValue(g, 'track_loaded')) return;
    if (MixetteK3CueTrial.states[d - 1].seekHeld) {
        engine.setValue(g, engine.getValue(g, 'loop_enabled') ? 'loop_move' : 'beatjump', delta);
        return;
    }
    if (MixetteK3CueTrial.states[d - 1].keyMode) {
        for (var i = 0; i < Math.abs(delta); i++) MixetteK3CueTrial.pulse(g, delta > 0 ? 'pitch_up' : 'pitch_down');
    } else {
        var size = engine.getValue(g, 'beatloop_size');
        if (!(size > 0)) size = 4;
        var exponent = Math.max(-2, Math.min(9, Math.round(Math.log(size) / Math.LN2) + delta));
        engine.setValue(g, 'beatloop_size', Math.pow(2, exponent));
    }
};
MixetteK3CueTrial.tree = function(c, n, v) {
    var delta = v < 64 ? v : v - 128;
    if (delta) engine.setValue('[Playlist]', 'SelectPlaylist', delta);
};
MixetteK3CueTrial.treePush = function(c, n, v, s) {
    if (MixetteK3CueTrial.pressed(v, s)) MixetteK3CueTrial.pulse('[Playlist]', 'ToggleSelectedSidebarItem');
};
MixetteK3CueTrial.tracks = function(c, n, v) {
    var delta = v < 64 ? v : v - 128;
    if (delta) engine.setValue('[Playlist]', 'SelectTrackKnob', delta);
};
MixetteK3CueTrial.browser = function(c, n, v, s) {
    if (MixetteK3CueTrial.pressed(v, s)) engine.setValue('[Skin]', 'show_maximized_library', engine.getValue('[Skin]', 'show_maximized_library') ? 0 : 1);
};
MixetteK3CueTrial.report = function(c, n, v, s) {
    if (s !== 0xBF || n !== 127 || v < 1 || v > 127) return;
    var state = {request: v, shifted: MixetteK3CueTrial.shifted, browser: engine.getValue('[Skin]', 'show_maximized_library'), decks: []};
    [1, 2, 3, 4].forEach(function(d) {
        var g = MixetteK3CueTrial.group(d), cues = [];
        for (var slot = 1; slot <= 36; slot++) {
            var type = engine.getValue(g, 'hotcue_' + slot + '_type');
            if (type) cues.push({slot: slot, type: type, position: engine.getValue(g, 'hotcue_' + slot + '_position')});
        }
        state.decks.push({deck: d, loaded: engine.getValue(g, 'track_loaded'), playing: engine.getValue(g, 'play'),
            position: engine.getValue(g, 'playposition'), samples: engine.getValue(g, 'track_samples'), selected: MixetteK3CueTrial.selection(d), cues: cues,
            keyMode: MixetteK3CueTrial.states[d - 1].keyMode, pitch: engine.getValue(g, 'pitch_adjust'),
            faderMode: MixetteK3CueTrial.faderRate[d - 1] ? 'rate' : 'volume', volume: engine.getValue(g, 'volume'),
            rate: engine.getValue(g, 'rate'), pfl: engine.getValue(g, 'pfl'),
            eq: [3, 2, 1].map(function(band) {return engine.getValue(MixetteK3CueTrial.eqGroup(d), 'parameter' + band);}),
            loop: {enabled: engine.getValue(g, 'loop_enabled'), size: engine.getValue(g, 'beatloop_size'),
                start: engine.getValue(g, 'loop_start_position'), end: engine.getValue(g, 'loop_end_position')}});
    });
    var text = JSON.stringify(state), bytes = [0xF0, 0x7D, 0x4B, 0x33];
    for (var i = 0; i < text.length; i++) bytes.push(text.charCodeAt(i));
    bytes.push(0xF7);
    midi.sendSysexMsg(bytes);
    console.log('K3_CUE_STATE ' + text);
};
[1, 2, 3, 4].forEach(function(d) {
    MixetteK3CueTrial['fader' + d] = function(c, n, v) { MixetteK3CueTrial.fader(d, v); };
    MixetteK3CueTrial['faderMode' + d] = function(c, n, v, s) { MixetteK3CueTrial.faderMode(d, v, s); };
    MixetteK3CueTrial['pfl' + d] = function(c, n, v, s) { MixetteK3CueTrial.pfl(d, v, s); };
    [0, 1, 2].forEach(function(row) {
        MixetteK3CueTrial['pot' + row + 'deck' + d] = function(c, n, v) { MixetteK3CueTrial.pot(d, row, v); };
    });
    MixetteK3CueTrial['loopPush' + d] = function(c, n, v, s) { MixetteK3CueTrial.loopPush(d, v, s); };
    MixetteK3CueTrial['seekHold' + d] = function(c, n, v, s) {
        MixetteK3CueTrial.states[d - 1].seekHeld = MixetteK3CueTrial.pressed(v, s);
    };
    MixetteK3CueTrial['loopTurn' + d] = function(c, n, v) { MixetteK3CueTrial.loopTurn(d, v); };
    MixetteK3CueTrial['cue' + d] = function(c, n, v, s) { MixetteK3CueTrial.cue(d, v, s); };
    [1, 2, 3].forEach(function(row) {
        MixetteK3CueTrial['row' + row + 'deck' + d] = function(c, n, v, s) { MixetteK3CueTrial.transport(d, row, v, s); };
    });
});
