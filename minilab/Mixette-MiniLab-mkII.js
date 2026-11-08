// Mixette MiniLab mkII — pilote Mixxx deux platines.
//
// Le contrat avec le MIDI Control Center est dans MCC-PRESET.md. Toute la
// numérotation MIDI est rassemblée dans MixetteMiniLab.MIDI ci-dessous :
// c'est le seul endroit à modifier si une affectation bouge, et c'est la
// table que relit minilab_help/check_mapping.py.

var MixetteMiniLab = {};

// --- numérotation MIDI (canal 1 = 0 en interne) ------------------------------

MixetteMiniLab.MIDI = {
    channel: 0,
    // Encodeurs 1-8 (rangée haute) puis 9-16 (rangée basse), Relative #1.
    encoders: [0x66, 0x67, 0x68, 0x69, 0x6a, 0x6b, 0x6c, 0x6d,
               0x6e, 0x6f, 0x70, 0x71, 0x72, 0x73, 0x74, 0x75],
    shiftCc: 0x76,              // clic encodeur 1, Switched / Gate
    loadCc: 0x77,               // clic encodeur 9, Switched / Gate
    padsBankA: [36, 37, 38, 39, 40, 41, 42, 43],
    padsBankB: [44, 45, 46, 47, 48, 49, 50, 51],
    modCc: 1                    // ruban de modulation
};

// --- sensibilités des encodeurs relatifs ------------------------------------
//
// Un cran envoie « 64 + delta ». La valeur du paramètre Mixxx est lue puis
// réécrite à chaque cran : la position vient toujours de Mixxx, jamais d'une
// copie locale, donc aucun saut possible — y compris si la souris a bougé le
// même réglage entre deux crans.

MixetteMiniLab.SENS = {
    eq: 1 / 64,
    volume: 1 / 64,
    filter: 1 / 64,
    rate: 1 / 192,
    pregain: 1 / 64,
    key: 1 / 48,
    crossfader: 1 / 48,
    headMix: 1 / 48
};

// --- LED des pads -----------------------------------------------------------
//
// Trame SysEx Arturia, NON vérifiée sur l'appareil : laissée inactive par
// défaut. Les couleurs de repos viennent du preset MCC et le mapping est
// pleinement fonctionnel sans qu'une seule LED soit pilotée. Procédure de
// vérification dans MCC-PRESET.md.

MixetteMiniLab.padLeds = false;
MixetteMiniLab.PAD_SYSEX_HEAD = [0xf0, 0x00, 0x20, 0x6b, 0x7f, 0x42, 0x02, 0x00, 0x10];
MixetteMiniLab.PAD_SYSEX_FIRST = 0x70;
// Octet de couleur : bit 0 = rouge, bit 2 = vert, bit 4 = bleu.
MixetteMiniLab.COLOR = {
    off: 0x00, red: 0x01, green: 0x04, yellow: 0x05,
    blue: 0x10, magenta: 0x11, cyan: 0x14, white: 0x7f
};

// --- état -------------------------------------------------------------------

MixetteMiniLab.shift = false;
MixetteMiniLab.dipBase = [null, null];   // volume mémorisé pendant une coupure

// --- utilitaires ------------------------------------------------------------

MixetteMiniLab.deck = function(number) {
    return '[Channel' + number + ']';
};

MixetteMiniLab.eqRack = function(number) {
    return '[EqualizerRack1_[Channel' + number + ']_Effect1]';
};

MixetteMiniLab.filterRack = function(number) {
    return '[QuickEffectRack1_[Channel' + number + ']]';
};

// Relative #1 : 65..127 = +1..+63, 1..63 = -63..-1, 64 = immobile.
MixetteMiniLab.delta = function(value) {
    return value - 64;
};

MixetteMiniLab.pressed = function(value, status) {
    return (status & 0xf0) === 0x90 && value > 0;
};

MixetteMiniLab.clamp = function(value) {
    return Math.max(0, Math.min(1, value));
};

MixetteMiniLab.pulse = function(group, key) {
    engine.setValue(group, key, 1);
    engine.setValue(group, key, 0);
};

MixetteMiniLab.toggle = function(group, key) {
    engine.setValue(group, key, engine.getValue(group, key) ? 0 : 1);
};

// Lit, décale, réécrit : l'accumulateur, c'est Mixxx lui-même.
MixetteMiniLab.nudge = function(group, key, delta, sensitivity) {
    var current = engine.getParameter(group, key);
    if (!isFinite(current)) return;
    engine.setParameter(group, key, MixetteMiniLab.clamp(current + delta * sensitivity));
};

MixetteMiniLab.trace = function(message) {
    if (typeof print === 'function') print('MixetteMiniLab: ' + message);
};

// --- encodeurs : colonne = paramètre, rangée = platine ----------------------

MixetteMiniLab.turn = function(row, column, delta) {
    if (!delta) return;
    if (column === 0) {
        if (row === 1) MixetteMiniLab.browse(delta);
        else MixetteMiniLab.crossfader(delta);
        return;
    }
    MixetteMiniLab.deckTurn(row, column, delta);
};

MixetteMiniLab.deckTurn = function(deck, column, delta) {
    var group = MixetteMiniLab.deck(deck);
    var shift = MixetteMiniLab.shift;
    switch (column) {
    case 1:
        MixetteMiniLab.nudge(MixetteMiniLab.eqRack(deck), 'parameter3', delta, MixetteMiniLab.SENS.eq);
        break;
    case 2:
        MixetteMiniLab.nudge(MixetteMiniLab.eqRack(deck), 'parameter2', delta, MixetteMiniLab.SENS.eq);
        break;
    case 3:
        MixetteMiniLab.nudge(MixetteMiniLab.eqRack(deck), 'parameter1', delta, MixetteMiniLab.SENS.eq);
        break;
    case 4:
        MixetteMiniLab.nudge(MixetteMiniLab.filterRack(deck), 'super1', delta, MixetteMiniLab.SENS.filter);
        break;
    case 5:
        if (shift) MixetteMiniLab.nudge(group, 'pregain', delta, MixetteMiniLab.SENS.pregain);
        else MixetteMiniLab.volume(deck, delta);
        break;
    case 6:
        if (shift) MixetteMiniLab.nudge(group, 'pitch', delta, MixetteMiniLab.SENS.key);
        else MixetteMiniLab.nudge(group, 'rate', delta, MixetteMiniLab.SENS.rate);
        break;
    case 7:
        if (shift) MixetteMiniLab.pulse(group, delta > 0 ? 'beatjump_size_double' : 'beatjump_size_halve');
        else MixetteMiniLab.pulse(group, delta > 0 ? 'loop_double' : 'loop_halve');
        break;
    }
};

// Le volume passe par la coupure quand elle est engagée, sinon le ruban
// écraserait le réglage de l'encodeur au relâché.
MixetteMiniLab.volume = function(deck, delta) {
    var index = deck - 1;
    if (MixetteMiniLab.dipBase[index] === null) {
        MixetteMiniLab.nudge(MixetteMiniLab.deck(deck), 'volume', delta, MixetteMiniLab.SENS.volume);
        return;
    }
    MixetteMiniLab.dipBase[index] =
        MixetteMiniLab.clamp(MixetteMiniLab.dipBase[index] + delta * MixetteMiniLab.SENS.volume);
    MixetteMiniLab.applyDip(deck);
};

MixetteMiniLab.browse = function(delta) {
    if (MixetteMiniLab.shift) {
        engine.setParameter('[Library]', 'focused_widget', 2);
        engine.setValue('[Library]', 'MoveVertical', delta);
        return;
    }
    engine.setParameter('[Library]', 'focused_widget', 3);
    engine.setValue('[Playlist]', 'SelectTrackKnob', delta);
};

MixetteMiniLab.crossfader = function(delta) {
    if (MixetteMiniLab.shift) {
        MixetteMiniLab.nudge('[Master]', 'headMix', delta, MixetteMiniLab.SENS.headMix);
        return;
    }
    MixetteMiniLab.nudge('[Master]', 'crossfader', delta, MixetteMiniLab.SENS.crossfader);
};

// --- clics d'encodeur -------------------------------------------------------

MixetteMiniLab.shiftInput = function(channel, control, value) {
    var down = value > 0;
    if (down === MixetteMiniLab.shift) return;
    MixetteMiniLab.shift = down;
    // Le SHIFT choisit la platine du ruban : sans lui, une coupure engagée
    // resterait collée sur la platine qu'on vient de quitter.
    MixetteMiniLab.releaseDips();
};

MixetteMiniLab.loadPush = function(channel, control, value) {
    if (value === 0) return;
    if (MixetteMiniLab.shift) {
        engine.setParameter('[Library]', 'focused_widget', 2);
        MixetteMiniLab.pulse('[Library]', 'GoToItem');
        return;
    }
    var target = engine.getValue('[Channel1]', 'play') ? 2 : 1;
    MixetteMiniLab.pulse(MixetteMiniLab.deck(target), 'LoadSelectedTrack');
};

// --- pads -------------------------------------------------------------------

// Banque 1 : hotcues 1-4 platine 1 (haut), 1-4 platine 2 (bas).
MixetteMiniLab.hotcuePad = function(index, value, status) {
    if (!MixetteMiniLab.pressed(value, status)) return;
    var deck = index < 4 ? 1 : 2;
    var hotcue = (index % 4) + 1;
    MixetteMiniLab.pulse(MixetteMiniLab.deck(deck),
        'hotcue_' + hotcue + '_' + (MixetteMiniLab.shift ? 'clear' : 'activate'));
};

// Banque 2 : PLAY · CUE · SYNC · LOOP, platine 1 (haut) puis 2 (bas).
MixetteMiniLab.transportPad = function(index, value, status) {
    var deck = index < 4 ? 1 : 2;
    var slot = index % 4;
    var group = MixetteMiniLab.deck(deck);
    var down = MixetteMiniLab.pressed(value, status);

    // Le CUE est le seul pad momentané : il doit suivre l'appui et le relâché.
    if (slot === 1 && !MixetteMiniLab.shift) {
        engine.setValue(group, 'cue_default', down ? 1 : 0);
        return;
    }
    if (!down) return;

    switch (slot) {
    case 0:
        if (MixetteMiniLab.shift) MixetteMiniLab.pulse(group, 'rate_set_zero');
        else MixetteMiniLab.toggle(group, 'play');
        break;
    case 1:
        MixetteMiniLab.pulse(group, 'start_stop');
        break;
    case 2:
        MixetteMiniLab.toggle(group, MixetteMiniLab.shift ? 'sync_leader' : 'sync_enabled');
        break;
    case 3:
        MixetteMiniLab.pulse(group, MixetteMiniLab.shift ? 'reloop_toggle' : 'beatloop_activate');
        break;
    }
};

// --- rubans -----------------------------------------------------------------

// Ruban de modulation : coupure progressive. Au repos (0) le volume revient
// exactement là où l'encodeur l'avait laissé.
MixetteMiniLab.modStrip = function(channel, control, value) {
    var deck = MixetteMiniLab.shift ? 1 : 2;
    var index = deck - 1;
    if (value === 0) {
        MixetteMiniLab.releaseDip(deck);
        return;
    }
    if (MixetteMiniLab.dipBase[index] === null) {
        MixetteMiniLab.dipBase[index] = engine.getParameter(MixetteMiniLab.deck(deck), 'volume');
    }
    MixetteMiniLab.dipAmount = value / 127;
    MixetteMiniLab.applyDip(deck, value / 127);
};

MixetteMiniLab.applyDip = function(deck, amount) {
    var index = deck - 1;
    if (MixetteMiniLab.dipBase[index] === null) return;
    if (amount === undefined) amount = MixetteMiniLab.dipAmount || 0;
    engine.setParameter(MixetteMiniLab.deck(deck), 'volume',
        MixetteMiniLab.clamp(MixetteMiniLab.dipBase[index] * (1 - amount)));
};

MixetteMiniLab.releaseDip = function(deck) {
    var index = deck - 1;
    if (MixetteMiniLab.dipBase[index] === null) return;
    engine.setParameter(MixetteMiniLab.deck(deck), 'volume', MixetteMiniLab.dipBase[index]);
    MixetteMiniLab.dipBase[index] = null;
};

MixetteMiniLab.releaseDips = function() {
    MixetteMiniLab.releaseDip(1);
    MixetteMiniLab.releaseDip(2);
};

// Le ruban de pitch n'est volontairement pas assigné : le tempo est sur
// l'encodeur de la colonne 7. Il n'a donc aucune liaison dans le XML — en
// ajouter une demande de l'attention, voir MCC-PRESET.md §Ruban de pitch.

// --- LED --------------------------------------------------------------------

MixetteMiniLab.setPadColor = function(pad, color) {
    if (!MixetteMiniLab.padLeds) return;
    if (typeof midi === 'undefined' || !midi || typeof midi.sendSysexMsg !== 'function') return;
    midi.sendSysexMsg(MixetteMiniLab.PAD_SYSEX_HEAD.concat(
        [MixetteMiniLab.PAD_SYSEX_FIRST + pad, color, 0xf7]));
};

MixetteMiniLab.allPadsOff = function() {
    for (var pad = 0; pad < 16; pad++) MixetteMiniLab.setPadColor(pad, MixetteMiniLab.COLOR.off);
};

// --- cycle de vie -----------------------------------------------------------

MixetteMiniLab.init = function(id) {
    MixetteMiniLab.shift = false;
    MixetteMiniLab.dipBase = [null, null];
    MixetteMiniLab.dipAmount = 0;
    MixetteMiniLab.allPadsOff();
    MixetteMiniLab.trace('init ' + id + ' (LED pads ' + (MixetteMiniLab.padLeds ? 'actives' : 'inactives') + ')');
};

MixetteMiniLab.shutdown = function() {
    MixetteMiniLab.releaseDips();
    MixetteMiniLab.allPadsOff();
    MixetteMiniLab.trace('shutdown');
};

// --- points d'entrée appelés par le XML -------------------------------------

MixetteMiniLab.enc1 = function(c, n, v) { MixetteMiniLab.turn(1, 0, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc2 = function(c, n, v) { MixetteMiniLab.turn(1, 1, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc3 = function(c, n, v) { MixetteMiniLab.turn(1, 2, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc4 = function(c, n, v) { MixetteMiniLab.turn(1, 3, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc5 = function(c, n, v) { MixetteMiniLab.turn(1, 4, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc6 = function(c, n, v) { MixetteMiniLab.turn(1, 5, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc7 = function(c, n, v) { MixetteMiniLab.turn(1, 6, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc8 = function(c, n, v) { MixetteMiniLab.turn(1, 7, MixetteMiniLab.delta(v)); };

MixetteMiniLab.enc9 = function(c, n, v) { MixetteMiniLab.turn(2, 0, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc10 = function(c, n, v) { MixetteMiniLab.turn(2, 1, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc11 = function(c, n, v) { MixetteMiniLab.turn(2, 2, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc12 = function(c, n, v) { MixetteMiniLab.turn(2, 3, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc13 = function(c, n, v) { MixetteMiniLab.turn(2, 4, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc14 = function(c, n, v) { MixetteMiniLab.turn(2, 5, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc15 = function(c, n, v) { MixetteMiniLab.turn(2, 6, MixetteMiniLab.delta(v)); };
MixetteMiniLab.enc16 = function(c, n, v) { MixetteMiniLab.turn(2, 7, MixetteMiniLab.delta(v)); };

MixetteMiniLab.padA1 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(0, v, s); };
MixetteMiniLab.padA2 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(1, v, s); };
MixetteMiniLab.padA3 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(2, v, s); };
MixetteMiniLab.padA4 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(3, v, s); };
MixetteMiniLab.padA5 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(4, v, s); };
MixetteMiniLab.padA6 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(5, v, s); };
MixetteMiniLab.padA7 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(6, v, s); };
MixetteMiniLab.padA8 = function(c, n, v, s) { MixetteMiniLab.hotcuePad(7, v, s); };

MixetteMiniLab.padB1 = function(c, n, v, s) { MixetteMiniLab.transportPad(0, v, s); };
MixetteMiniLab.padB2 = function(c, n, v, s) { MixetteMiniLab.transportPad(1, v, s); };
MixetteMiniLab.padB3 = function(c, n, v, s) { MixetteMiniLab.transportPad(2, v, s); };
MixetteMiniLab.padB4 = function(c, n, v, s) { MixetteMiniLab.transportPad(3, v, s); };
MixetteMiniLab.padB5 = function(c, n, v, s) { MixetteMiniLab.transportPad(4, v, s); };
MixetteMiniLab.padB6 = function(c, n, v, s) { MixetteMiniLab.transportPad(5, v, s); };
MixetteMiniLab.padB7 = function(c, n, v, s) { MixetteMiniLab.transportPad(6, v, s); };
MixetteMiniLab.padB8 = function(c, n, v, s) { MixetteMiniLab.transportPad(7, v, s); };
