// Set deck to 1, 2, 3 or 4. Playback stays under DJ control.
var MixetteFollow = {
    deck: 1,
    advanceMs: 0,  // Positive values compensate for a late Mixxx output.
    init: function() {
        this.data = [];
        this.age = 0;
        this.base = null;
        this.timer = engine.beginTimer(100, function() {
            if (++MixetteFollow.age === 6) MixetteFollow.release();
        });
    },
    release: function() {
        var g = this.group;
        if (this.base !== null && !engine.getValue(g,"sync_enabled") && Math.abs(engine.getValue(g,'rate') - this.last) < 0.0001)
            engine.setValue(g,'rate',this.base);
        this.base = null;
        this.error = 0;
    },
    shutdown: function() {
        if (this.timer) engine.stopTimer(this.timer);
        this.timer = 0;
        this.release();
    },
    receive: function(channel, control, value) {
        var m = MixetteFollow;
        if (control === 20) m.data = [];
        if (control !== 20 + m.data.length) { m.data = []; return; }
        m.data.push(value);
        if (control !== 24) return;
        var d = m.data;
        m.data = [];
        m.age = 0;
        m.track((d[0]*16384 + d[1]*128 + d[2])/100, (128*d[3]+d[4])/16384);
    },
    track: function(bpm, phase) {
        var g = '[Channel' + this.deck + ']';
        var local = engine.getValue(g,'local_bpm');
        var range = engine.getValue(g,'rateRange'), dir = engine.getValue(g,'rate_dir');
        var pos = engine.getValue(g,'beat_distance');
        if (!engine.getValue(g,'play') || engine.getValue(g,'sync_enabled') ||
                !(local > 0 && range > 0 && Math.abs(dir) === 1 && pos >= 0 && pos <= 1) ||
                !(bpm >= 20 && bpm <= 300)) { this.release(); return; }
        var base = (bpm/local - 1)/(dir*range);
        if (Math.abs(base) > 1.000001) { this.release(); return; }
        var e = phase + this.advanceMs*bpm/60000 - pos;
        e -= Math.round(e);
        // Circular low-pass filter, then limit phase correction to 2%.
        if (this.base === null) this.error = e;
        var delta = e - this.error;
        this.error += 0.2*(delta-Math.round(delta));
        this.error -= Math.round(this.error);
        var bend = Math.abs(this.error)<0.012 ? 0 : Math.max(-0.02,Math.min(0.02,this.error*0.18));
        this.group = g;
        this.base = base;
        this.last = Math.max(-1,Math.min(1,base + bend*bpm/local/(dir*range)));
        engine.setValue(g,'rate',this.last);
    }
};
