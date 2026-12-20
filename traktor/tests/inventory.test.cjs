const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'Xone-K3-Traktor-inventaire.html'), 'utf8');
const template = JSON.parse(html.match(/<script type="__bundler\/template">([\s\S]*?)<\/script>/)[1]);
const script = template.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];

test('all layers cover 52 positions and switching clears stale edits', () => {
    class DCLogic {
        setState(change) { Object.assign(this.state, typeof change === 'function' ? change(this.state) : change); }
    }
    const context = {DCLogic};
    vm.createContext(context);
    vm.runInContext(script + '\nglobalThis.component = new Component();', context, {timeout: 1000});
    const c = context.component;
    for (let layer = 0; layer < 3; layer++) {
        c.state.edits = {1: {title: 'stale'}};
        c.selectLayer(layer);
        assert.equal(Object.keys(c.state.edits).length, 0);
        assert.equal(new Set(c.state.importedControls.map(r => r.physicalNumber)).size, 52);
        assert.ok(c.state.importedControls.every(r => r.layer === layer));
        const view = c.renderVals();
        assert.equal(view.markers.length, 52);
        assert.equal([...view.leftGroups, ...view.rightGroups].flatMap(g => g.entries).length, 52);
    }
    c.selectLayer(1);
    assert.match(c.buildNumData()[6].lines[0].text, /Dry\/Wet/);
    assert.match(c.buildNumData()[31].title, /Keylock.*B/);
    c.selectLayer(2);
    assert.match(c.buildNumData()[22].title, /Hotcue/);
    assert.equal(c.buildNumData()[22].lines[1].isShift, true);
});

test('MIDI addresses and documentary status survive in the JSON inventory', () => {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'K3-Traktor-inventaire.json'), 'utf8'));
    assert.equal(data.controls.length, 198);
    assert.ok(data.controls.every(r => r.sourceStatus.includes('TSI non confirmé')));
    const find = (layer, number, gesture) => data.controls.find(r => r.layer === layer && r.physicalNumber === number && r.gesture === gesture);
    assert.equal(find(0, 34, 'turn').midi.number, 20);
    assert.equal(find(1, 37, 'press').midi.number, 19);
    assert.equal(find(2, 35, 'turn').midi.number, 69);
    assert.equal(find(2, 9, 'turn').midi.number, 55);
});
