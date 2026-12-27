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
        assert(['rate','play','rateRange'].includes(key));
        assert(Math.abs(value) <= 1);
        if (key === 'rateRange') deck.rate *= deck.rateRange / value; // Mixxx preserves the speed ratio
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
function unreachableTarget(send) {
    deck.beat_distance = 0;
    send(126,.25);
    assert(Math.abs(tempo()-128.52)<1e-6);
    send(190,0);
    assert(Math.abs(tempo()-126)<1e-6);
    send(190,0);
    for (let i=0;i<8;i++) timer();
    assert(Math.abs(tempo()-126)<1e-6);
}
follow.init();
frame(128,.3,2);
frame(169,.3);
assert.equal(writes,0);
unreachableTarget(frame);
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

// Exercise the same parser and deck in both directions. No reflected Link
// frame or script-applied bend may be reinterpreted as a DJ gesture.
const sent = [];
const reports = [];
context.midi = {sendShortMsg: (...packet) => (packet[1] >= 40 ? reports : sent).push(packet)};
const peer = context.MixettePeer;
const peerFrame = (bpm, phase, transport = 2) => {
    frame(bpm, phase);
    peer.receive(15, 25, transport);
};
deck.play = 1;
deck.rate = 0;
deck.rate_dir = -1;
peer.init();
assert.deepEqual(sent.shift(), [0xBE, 30, 1]);
assert.equal(reports.pop()[2],1);
reports.length = 0;
// Change tempo 1 ms after a frame, leaving 9 ms at the previous speed.
// Keep Link and deck phase continuous across jumps, including beat wrap.
let linkPhase = 0;
deck.beat_distance = 0;
for (const bpm of [120, 166, 99, 120, 153]) {
    const previous = tempo();
    for (let ms = 0; ms < 8000; ms += 10) {
        linkPhase = (linkPhase + (ms === 0 ? previous + 9*bpm : 10*bpm)/60000) % 1;
        deck.beat_distance = (deck.beat_distance + tempo()*10/60000) % 1;
        peerFrame(bpm, linkPhase);
        deck.bpm = tempo();
        if (ms % 100 === 90) timer();
        const error = linkPhase - deck.beat_distance;
        assert(Math.abs(error - Math.round(error))*60000/bpm < 7);
        if (ms >= 5000) assert(Math.abs(deck.bpm - bpm) < 1e-6);
    }
}
assert(sent.every(packet => packet[1] === 30)); // presence only, no tempo echo
sent.length = reports.length = 0;
follow.release();
deck.bpm = 121.25;
deck.beat_distance = .96875;
peerFrame(125,.03125);
assert.equal(deck.rateRange,.5);
for(let i=0;i<4;i++) timer();
assert.deepEqual(reports.splice(0),[0,97,84,0,94,93,0,72,0].map((v,i)=>[0xBE,40+i,v]));
assert.deepEqual(sent.splice(0),[[0xBE,30,1]]);
follow.release();
unreachableTarget(peerFrame);
assert.equal(reports[6][2],6);
assert.equal(reports[13][2],1);
assert.deepEqual(sent.splice(0), [[0xBE,30,1],[0xBE,30,1]]);
for (let i=0; i<20; ++i) {
    peerFrame(123 + i/10, .02*i);
    if (i%2 === 0) timer();
}
assert.deepEqual(sent.splice(0), [[0xBE,30,1],[0xBE,30,1]]);
deck.rate = -0.1;
peerFrame(124,0);
assert.deepEqual(sent.splice(0), [[0xBE,26,0],[0xBE,27,98],[0xBE,28,56]]);
peerFrame(126,.2);
peerFrame(126,.4);
assert.equal(sent.length,0);
const beforeScratch = writes;
deck.scratch2_enable = 1;
peerFrame(126,.7);
deck.rate = .35;
peerFrame(126,.8);
assert.equal(writes,beforeScratch);
deck.scratch2_enable = 0;
peerFrame(126,.9);
assert.equal(writes,beforeScratch+1);
assert.equal(sent.length,0);
deck.play = 0;
const paused = writes;
peerFrame(120,.6);
assert.equal(writes,paused);
deck.play = 1;
peerFrame(132,0);
for (let i=0;i<6;i++) timer();
assert.equal(deck.rateRange,.1);
const incomplete = writes;
[0,97,84].forEach((value,i) => peer.receive(15,20+i,value));
for (let i=0;i<6;i++) timer();
[0,0,2].forEach((value,i) => peer.receive(15,23+i,value));
assert.equal(writes,incomplete);
peer.shutdown();
assert.deepEqual(sent.pop(),[0xBE,30,0]);
sent.length=0;

context.engine.getSetting = name => {
    assert.equal(name, 'shareTransport');
    return true;
};
peer.init();
assert.deepEqual(sent.shift(),[0xBE,30,9]);
peerFrame(125,.4,1);
peerFrame(125,.5,0);
assert.equal(deck.play,0);
peerFrame(125,.6,0);
const transportWrites = [];
const write = context.engine.setValue;
context.engine.setValue = (group,key,value) => {
    transportWrites.push(key);
    write(group,key,value);
};
peerFrame(190,0,1); // outside the deck's ±50% range
assert.equal(follow.status,6);
assert.equal(deck.play,0);
peerFrame(125,.95,0);
assert.deepEqual(transportWrites,[]);
deck.beat_distance = 0;
peerFrame(125,0,1);
assert.deepEqual(transportWrites,['rate','play']);
assert.equal(deck.play,1);
assert(Math.abs(tempo()-125)<1e-6);
peerFrame(125,.02,1);
assert.deepEqual(transportWrites,['rate','play','rate']);
context.engine.setValue = write;
peerFrame(125,.3,0);
peerFrame(125,.4,0);
assert.equal(sent.length,0);
deck.play=1;
peerFrame(125,.7,0);
assert.deepEqual(sent.splice(0),[[0xBE,29,1]]);
peerFrame(125,.8,1);
peerFrame(125,.9,1);
assert.equal(sent.length,0);
peer.shutdown();
assert.deepEqual(sent,[[0xBE,30,0]]);
assert.equal(deck.rateRange,.1);
peer.init();
deck.beat_distance = .03125;
peerFrame(139,.96875);
assert.equal(follow.status,0);
assert.equal(follow.phaseCode,7168);
deck.rateRange = .16;
peerFrame(114,0);
assert.equal(follow.status,8);
peer.shutdown();
assert.equal(deck.rateRange,.16);
console.log('Mixxx Link Peer OK');

const mapping = fs.readFileSync(path.join(__dirname, '../mixxx_midi_clock/MixettePeer.midi.xml'), 'utf8');
assert.match(mapping, /variable="shareTransport" type="boolean" default="false"/);
assert.match(mapping, /filename="MixetteFollow.js" functionprefix="MixettePeer"/);
assert.deepEqual([...mapping.matchAll(/<key>MixettePeer.receive<\/key>\s*<status>0xBF<\/status><midino>(0x..)<\/midino>/g)].map(m=>Number(m[1])), [20,21,22,23,24,25]);
