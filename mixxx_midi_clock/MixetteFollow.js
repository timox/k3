// Set deck to 1, 2, 3 or 4. Follow is receive-only. Peer settings are below.
var MixetteFollow = {
    deck: 1,
    advanceMs: 0,  // Positive values compensate for a late Mixxx output.
    init: function() { MixetteFollow.start(false); },
    start: function(peer) {
        this.peer = peer;
        this.savedRange = null;
        this.rangeFailed = false;
        this.previousRate = null;
        this.previousPlay = null;
        this.remotePlay = null;
        this.pendingPlay = null;
        this.error = 0;
        this.partialAge = 0;
        this.presenceTicks = 0;
        this.target = 0;
        this.data = [];
        this.age = 0;
        this.base = null;
        this.timer = engine.beginTimer(100, function() {
            var m = MixetteFollow;
            if (m.data.length && ++m.partialAge >= 2) m.data = [];
            if (++m.age === 6) m.disconnect();
            if (m.peer && ++m.presenceTicks === 4) {
                m.presenceTicks = 0;
                MixettePeer.presence();
            }
        });
        if (peer && this.timer) MixettePeer.presence();
    },
    release: function() {
        this.data = [];
        this.previousRate = this.previousPlay = this.remotePlay = this.pendingPlay = null;
        this.releaseRate();
    },
    releaseRate: function() {
        var g = this.group;
        if (this.base !== null && engine.getValue(g,'play') && !engine.getValue(g,"scratch2_enable") && !engine.getValue(g,"sync_enabled") && Math.abs(engine.getValue(g,'rate') - this.last) < 0.0001)
        {
            engine.setValue(g,'rate',this.base);
            this.previousRate = null;
        }
        this.base = null;
        this.error = 0;
    },
    disconnect: function() {
        this.release();
        if (this.savedRange !== null) {
            var g = '[Channel' + this.deck + ']';
            // Leave an explicit user change alone.
            if (this.savedRange !== 0.5 && engine.getValue(g,'rateRange') === 0.5) {
                engine.setValue(g,'rateRange',this.savedRange);
                if (engine.getValue(g,'rateRange') !== this.savedRange)
                    console.log('Mixette Link Peer: failed to restore rateRange on ' + g);
            }
            this.savedRange = null;
        }
        this.rangeFailed = false;
    },
    shutdown: function() {
        if (this.timer) engine.stopTimer(this.timer);
        this.timer = 0;
        if (this.peer) midi.sendShortMsg(0xBE, 30, 0);
        this.peer = false;
        this.disconnect();
    },
    receive: function(channel, control, value) {
        var m = MixetteFollow;
        if (channel !== 15 || (m.peer && !m.timer)) return;
        if (control === 20) { m.data = []; m.partialAge = 0; }
        if (control !== 20 + m.data.length) { m.data = []; return; }
        m.data.push(value);
        if (control !== (m.peer ? 25 : 24)) return;
        var d = m.data;
        m.data = [];
        if (m.peer && d[5] > 2) return;
        m.age = 0;
        m.track((d[0]*16384 + d[1]*128 + d[2])/100, (128*d[3]+d[4])/16384, d[5]);
    },
    track: function(bpm, phase, transport) {
        var g = '[Channel' + this.deck + ']';
        this.target = bpm;
        this.status = 0;
        var local = engine.getValue(g,'local_bpm');
        var range = engine.getValue(g,'rateRange'), dir = engine.getValue(g,'rate_dir');
        var pos = engine.getValue(g,'beat_distance');
        if (engine.getValue(g,'scratch2_enable')) this.status = 3;
        else if (engine.getValue(g,'sync_enabled')) this.status = 4;
        else if (!(local > 0 && range > 0 && Math.abs(dir) === 1 && pos >= 0 && pos <= 1)) this.status = 5;
        else if (!(bpm >= 20 && bpm <= 300)) this.status = 1;
        if (this.status) { this.release(); return; }
        var play = engine.getValue(g,'play') ? 1 : 0;
        if (this.peer) {
            if (this.savedRange === null) {
                this.savedRange = range;
                if (range !== 0.5) {
                    engine.setValue(g,'rateRange',0.5);
                    range = engine.getValue(g,'rateRange');
                }
            }
            if (range !== 0.5 || this.rangeFailed) {
                this.rangeFailed = true;
                this.status = 8;
                this.base = null;
                this.release();
                return;
            }
        }
        var launch = false;
        var rate = engine.getValue(g,'rate');
        if (this.peer) {
            if (MixettePeer.shareTransport && transport <= 1) {
                // TimoxVasio holds CC25 at Stop until the Link launch timestamp.
                // Consume this edge once, even if the deck cannot accept the rate.
                launch = !play && this.remotePlay === 0 && transport === 1;
                play = MixettePeer.transport(g, play, transport);
            }
            // Compare the actual slider with our last applied rate, never with
            // the changing effective BPM or the incoming phase correction.
            if (this.previousRate !== null && this.previousPlay === play && play &&
                    this.previousLocal === local && this.previousRange === range && this.previousDir === dir &&
                    Math.abs(rate - this.previousRate) > 0.0001) {
                var wanted = Math.round(local * (1 + dir * range * rate) * 100);
                if (wanted >= 2000 && wanted <= 30000) {
                    MixettePeer.sendBpm(26, wanted / 100);
                    bpm = wanted / 100;
                    this.base = null;
                }
            }
            this.previousLocal = local;
            this.previousRange = range;
            this.previousDir = dir;
            this.previousPlay = play;
            this.previousRate = rate;
        }
        if (!play && !launch) { this.status = 2; this.base = null; return; }
        var base = (bpm/local - 1)/(dir*range);
        if (Math.abs(base) > 1.000001) { this.status = 6; this.releaseRate(); return; }
        base = Math.max(-1, Math.min(1, base));
        // Raw Link minus deck, before advance, filtering or bend. Positive = deck late.
        var difference = phase - pos;
        this.phaseCode = (Math.round(difference * 16384) + 24576) % 16384;
        var e = difference + this.advanceMs*bpm/60000;
        e -= Math.round(e);
        // Circular low-pass filter, then limit phase correction to 2%.
        if (this.base === null) this.error = e;
        var delta = e - this.error;
        this.error += 0.2*(delta-Math.round(delta));
        this.error -= Math.round(this.error);
        // Match Mixxx BpmControl::calcSyncAdjustment (0.01 beat).
        var bend = Math.abs(this.error) <= 0.01 ? 0 : Math.max(-0.02,Math.min(0.02,this.error*0.18));
        this.group = g;
        this.base = base;
        this.last = Math.max(-1,Math.min(1,base + bend*bpm/local/(dir*range)));
        engine.setValue(g,'rate',this.last);
        // A rejected or delayed engine write must never become a local tempo proposal.
        this.previousRate = Math.abs(engine.getValue(g,'rate') - this.last) < 0.0001 ? this.last : null;
        if (this.previousRate === null) this.status = 7;
        else if (launch) {
            // Set the tempo before Play, leaving the operator's cue position untouched.
            this.pendingPlay = 1;
            engine.setValue(g,'play',1);
        }
    }
};

// Enabled only by the Mixette Link Peer preset. Start/Stop is opt-in.
// The first complete frame establishes the baseline without starting a deck.
var MixettePeer = {
    shareTransport: false,
    init: function() {
        // Mixxx 2.5+ owns the setting. Mixxx 2.4 uses the script option above.
        if (typeof engine.getSetting === 'function') {
            var shared = engine.getSetting('shareTransport');
            if (typeof shared !== 'boolean') throw new Error('Install the matching MixettePeer.midi.xml');
            MixettePeer.shareTransport = shared;
        }
        MixetteFollow.start(true);
    },
    shutdown: function() { MixetteFollow.shutdown(); },
    receive: MixetteFollow.receive,
    presence: function() {
        var deck = MixetteFollow.deck;
        if (!(deck >= 1 && deck <= 4)) return;
        midi.sendShortMsg(0xBE,30,deck + (this.shareTransport ? 8 : 0));
        // Read the deck's effective tempo on the heartbeat, never as a tempo proposal.
        var m = MixetteFollow;
        var measured = engine.getValue('[Channel' + deck + ']', 'bpm');
        var stale = !m.target || m.age >= 6;
        this.sendBpm(40, stale ? 0 : m.target);
        this.sendBpm(43, measured);
        var status = stale ? 1 : m.status;
        midi.sendShortMsg(0xBE,46,status);
        if (status === 0) {
            midi.sendShortMsg(0xBE,47,m.phaseCode >> 7);
            midi.sendShortMsg(0xBE,48,m.phaseCode & 127);
        }
    },
    sendBpm: function(cc, bpm) {
        var value = bpm > 0 && bpm <= 999 ? Math.round(bpm*100) : 0;
        midi.sendShortMsg(0xBE,cc,value >> 14);
        midi.sendShortMsg(0xBE,cc+1,(value >> 7) & 127);
        midi.sendShortMsg(0xBE,cc+2,value & 127);
    },
    transport: function(group, play, remote) {
        var m = MixetteFollow;
        if (m.remotePlay !== null && remote !== m.remotePlay) {
            // A network transition takes precedence over a simultaneous local action.
            m.pendingPlay = null;
            if (!remote && play) {
                m.pendingPlay = 0;
                engine.setValue(group,'play',0);
            }
        } else if (m.pendingPlay === null && m.previousPlay !== null && play !== m.previousPlay) {
            midi.sendShortMsg(0xBE,29,play);
        }
        m.remotePlay = remote;
        if (play === m.pendingPlay) m.pendingPlay = null;
        return m.pendingPlay === 0 ? 0 : play;
    }
};
