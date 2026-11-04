var MixetteClock = {};

MixetteClock.sendMidi = function(status, data1, data2) {
    try {
        midi.sendShortMsg(status, data1, data2);
        if (this.lastSendError) {
            print('MixetteClock: TX rétablie sur ' + this.portId);
            this.lastSendError = null;
        }
    } catch (error) {
        var message = String(error);
        if (message !== this.lastSendError) {
            print('MixetteClock: erreur TX sur ' + this.portId + ': ' + message);
            this.lastSendError = message;
        }
    }
};

MixetteClock.sendNote = function(note, velocity) {
    this.sendMidi(0x90 + MixetteClockConfig.midiChannel, note, velocity);
};

MixetteClock.sendCc = function(cc, value) {
    this.sendMidi(0xb0 + MixetteClockConfig.midiChannel, cc, value);
};

MixetteClock.findLeader = function() {
    var leader = 0;
    for (var deck = 1; deck <= 4; deck++) {
        if (engine.getValue('[Channel' + deck + ']', 'sync_leader') > 0) {
            if (leader !== 0) {
                print('MixetteClock: plusieurs leaders Mixxx ; aucun leader publié');
                return 0;
            }
            leader = deck;
        }
    }
    return leader;
};

MixetteClock.sendBpm = function(force) {
    if (this.leader === 0) return;
    if (!this.leaderHasGrid()) return;
    var bpm = engine.getValue('[InternalClock]', 'bpm');
    if (!Number.isFinite(bpm) || bpm < MixetteClockConfig.minimumBpm || bpm > MixetteClockConfig.maximumBpm) {
        if (bpm !== this.rejectedBpm) {
            print('MixetteClock: BPM rejeté (' + bpm + '), limite ' + MixetteClockConfig.maximumBpm);
            this.rejectedBpm = bpm;
        }
        this.lastBpm = null;
        return;
    }
    this.rejectedBpm = null;
    var encoded = Math.round(bpm * MixetteClockConfig.bpmScale);
    if (!force && encoded === this.lastBpm) return;
    this.lastBpm = encoded;
    this.sendCc(MixetteClockConfig.bpmMsbCc, (encoded >> 7) & 0x7f);
    this.sendCc(MixetteClockConfig.bpmLsbCc, encoded & 0x7f);
};

MixetteClock.leaderHasGrid = function() {
    if (this.leader === 0) return false;
    var deckBpm = engine.getValue('[Channel' + this.leader + ']', 'bpm');
    if (!Number.isFinite(deckBpm) || deckBpm <= 0) {
        if (this.missingGridLeader !== this.leader) {
            print('MixetteClock: grille de temps absente sur la platine ' + this.leader);
            this.missingGridLeader = this.leader;
        }
        return false;
    }
    this.missingGridLeader = null;
    return true;
};

MixetteClock.onLeaderChanged = function() {
    var next = this.findLeader();
    if (next === this.leader) return;
    this.leader = next;
    this.lastBpm = null;
    this.missingGridLeader = null;
    this.previousBeatDistance = engine.getValue('[InternalClock]', 'beat_distance');
    this.sendBpm(true);
    this.sendCc(MixetteClockConfig.leaderCc, next);
    this.sendNote(MixetteClockConfig.playNote,
            next > 0 && engine.getValue('[Channel' + next + ']', 'play') > 0
                ? MixetteClockConfig.onVelocity : 0);
    print('MixetteClock: leader=' + next);
};

MixetteClock.onPlayChanged = function(value, group) {
    if (group !== '[Channel' + this.leader + ']') return;
    this.sendNote(MixetteClockConfig.playNote, value > 0 ? MixetteClockConfig.onVelocity : 0);
};

MixetteClock.onBeatDistanceChanged = function(value) {
    var previous = this.previousBeatDistance;
    this.previousBeatDistance = value;
    if (this.leader === 0 || !this.leaderHasGrid() || !Number.isFinite(value) || !Number.isFinite(previous)) return;
    if (previous - value >= MixetteClockConfig.beatWrapMinimumDrop) {
        this.sendNote(MixetteClockConfig.beatNote, MixetteClockConfig.onVelocity);
    }
};

MixetteClock.heartbeat = function() {
    this.sendCc(MixetteClockConfig.heartbeatCc, MixetteClockConfig.onVelocity);
    this.heartbeatCount++;
    if (this.heartbeatCount % 20 === 0) {
        print('MixetteClock: TX heartbeat=' + this.heartbeatCount
            + ' leader=' + this.leader + ' bpm=' + engine.getValue('[InternalClock]', 'bpm')
            + ' port=' + this.portId);
    }
    this.sendCc(MixetteClockConfig.leaderCc, this.leader);
    if (this.leader > 0) {
        this.sendBpm(true);
        this.sendNote(MixetteClockConfig.playNote,
                engine.getValue('[Channel' + this.leader + ']', 'play') > 0
                    ? MixetteClockConfig.onVelocity : 0);
    }
};

MixetteClock.init = function(_id, _debugging) {
    this.shutdown();
    print('MixetteClock: init port=' + _id);
    this.portId = _id;
    this.heartbeatCount = 0;
    this.lastSendError = null;
    this.connections = [];
    this.leader = 0;
    this.lastBpm = null;
    this.rejectedBpm = null;
    this.missingGridLeader = null;
    this.previousBeatDistance = engine.getValue('[InternalClock]', 'beat_distance');
    this.sendNote(MixetteClockConfig.presenceNote, MixetteClockConfig.onVelocity);
    this.connections.push(engine.makeConnection('[InternalClock]', 'bpm', this.sendBpm.bind(this, false)));
    this.connections.push(engine.makeConnection('[InternalClock]', 'beat_distance', this.onBeatDistanceChanged.bind(this)));
    for (var deck = 1; deck <= 4; deck++) {
        var group = '[Channel' + deck + ']';
        this.connections.push(engine.makeConnection(group, 'sync_leader', this.onLeaderChanged.bind(this)));
        this.connections.push(engine.makeConnection(group, 'bpm', this.sendBpm.bind(this, false)));
        this.connections.push(engine.makeConnection(group, 'play', this.onPlayChanged.bind(this)));
    }
    this.timer = engine.beginTimer(MixetteClockConfig.heartbeatMs, this.heartbeat.bind(this));
    this.onLeaderChanged();
};

MixetteClock.shutdown = function() {
    if (this.timer !== undefined && this.timer !== null) {
        engine.stopTimer(this.timer);
        this.timer = null;
    }
    if (this.connections) {
        this.connections.forEach(function(connection) {
            if (connection && typeof connection.disconnect === 'function') connection.disconnect();
        });
        this.connections = [];
    }
    if (this.leader !== undefined) {
        this.sendNote(MixetteClockConfig.presenceNote, 0);
        this.leader = undefined;
        print('MixetteClock: shutdown');
    }
};
