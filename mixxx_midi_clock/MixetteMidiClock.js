// Mixxx 2.4+ MIDI output. System Real-Time messages have no MIDI channel.
// sendShortMsg takes two padding arguments even for one-byte messages.
var MixetteMidiClock = {
    connections: [],
    leader: null,
    phase: 0,
    running: false
};

MixetteMidiClock.stop = function() {
    this.leader = null;
    if (this.running) {
        this.running = false;
        midi.sendShortMsg(0xFC, 0, 0);
    }
};

MixetteMidiClock.update = function() {
    var leader = null;
    for (var deck = 1; deck <= 4; ++deck) {
        var group = '[Channel' + deck + ']';
        if (engine.getValue(group, 'sync_leader') > 0) {
            if (leader) {
                this.stop();
                return;
            }
            leader = group;
        }
    }
    if (!leader || !(engine.getValue(leader, 'play') > 0) ||
            !(engine.getValue(leader, 'bpm') > 0)) {
        this.stop();
        return;
    }
    if (this.leader === leader) return;
    this.stop();
    this.leader = leader;
    this.lastTick = -1;
    this.phase = engine.getValue(leader, 'beat_distance');
    // Arm now. The first clock after Start will be a whole beat.
    midi.sendShortMsg(0xFA, 0, 0);
    this.running = true;
};

MixetteMidiClock.onPhase = function(phase, group) {
    if (group !== this.leader) return;
    if (!this.running || !(phase >= 0 && phase <= 1)) return;
    if (phase === 1) phase = 0;
    var previous = this.phase;
    this.phase = phase;
    var tick = Math.floor(phase * 24);
    if (previous - phase > 0.5) {
        this.lastTick = -1;
    } else if (phase < previous || phase - previous > 0.5 ||
            (this.lastTick < 0 && (previous !== 0 || tick !== 0))) {
        return;
    }
    if (tick <= this.lastTick) return;
    this.lastTick = tick;
    // One callback can submit at most one clock. Never replay skipped pulses.
    midi.sendShortMsg(0xF8, 0, 0);
};

MixetteMidiClock.shutdown = function() {
    this.connections.forEach(function(connection) { connection.disconnect(); });
    this.connections = [];
    this.stop();
};

MixetteMidiClock.init = function() {
    this.shutdown();
    var update = this.update.bind(this);
    for (var deck = 1; deck <= 4; ++deck) {
        var group = '[Channel' + deck + ']';
        this.connections.push(engine.makeConnection(group, 'sync_leader', update));
        this.connections.push(engine.makeConnection(group, 'play', update));
        this.connections.push(engine.makeConnection(group, 'bpm', update));
        this.connections.push(engine.makeConnection(group, 'beat_distance', this.onPhase.bind(this)));
    }
    this.update();
};
