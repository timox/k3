const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
let timer, writes = 0;
const deck = {play: 1, local_bpm: 120, rateRange: .1, rate_dir: -1, rate: 0, beat_distance: 0};
const context = {engine: {
    getValue: (group, key) => deck[key] || 0,
    setValue(group, key, value) {
        assert.equal(group, '[Channel1]');
        assert.equal(key, 'rate');
        assert(Math.abs(value) <= 1);
        deck[key] = value;
        writes++;
    },
    beginTimer(ms, callback) { timer = callback; return 1; },
    stopTimer() { timer = null; }
}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../mixxx_midi_clock/MixetteFollow.js'), 'utf8'), context);
const follow = context.MixetteFollow;
const tempo = () => deck.local_bpm * (1 + deck.rate_dir * deck.rateRange * deck.rate);
function frame(bpm, phase, skip = -1) {
    const b = Math.round(bpm*100), p = Math.round(phase*16384) % 16384;
    [b>>14,(b>>7)&127,b&127,p>>7,p&127].forEach((value,i) => {
        if (skip !== i) follow.receive(15,20+i,value);
    });
}
follow.init();
frame(128,.3,2);
frame(169,.3);
assert.equal(writes,0);
deck.beat_distance = .98;
frame(128,.02);
assert(tempo() > 128 && tempo() <= 128*1.02);
for (let i=0;i<6;i++) timer();
assert(Math.abs(tempo()-128)<1e-6);
for (const dir of [-1,1]) {
    deck.rate_dir=dir;
    deck.beat_distance=.22;
    let phase=0;
    for (let i=0;i<300;i++) {
        frame(127.45,phase);
        deck.beat_distance=(deck.beat_distance+tempo()*.04/60)%1;
        phase=(phase+127.45*.04/60)%1;
    }
    assert(Math.abs(phase-deck.beat_distance)<.014);
    assert(Math.abs(tempo()-127.45)<1e-6);
    follow.release();
}
const before=writes;
deck.sync_enabled=1;
frame(121,.4);
deck.sync_enabled=0;
deck.play=0;
frame(121,.4);
assert.equal(writes,before);
follow.shutdown();
assert.equal(timer,null);
console.log('Mixxx Link Follow OK');
