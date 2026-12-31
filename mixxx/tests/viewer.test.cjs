const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function viewer() {
    const outer = fs.readFileSync(path.join(__dirname, '../help/viewer-template.html'), 'utf8');
    const html = JSON.parse(outer.match(/<script type="__bundler\/template">([\s\S]*?)<\/script>/)[1]);
    const script = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
    class DCLogic {setState(update) {Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);}}
    const context = {DCLogic}; vm.createContext(context);
    vm.runInContext(script + ';globalThis.Viewer = Component;', context);
    const component = new context.Viewer();
    component.state.importedControls = [
        {physicalNumber: 1, control: 'Boucle', explanation: 'Tourner pour la longueur', gesture: 'turn'},
        {physicalNumber: 22, control: 'CUE', explanation: 'Poser un repère', gesture: 'press'},
        {physicalNumber: 22, control: 'CUE', explanation: 'Précédent', gesture: 'double_press', modifiers: ['SHIFT']},
    ];
    return {component, html};
}

test('reader searches commands, explanations and physical numbers without losing imported data', () => {
    const {component: c} = viewer();
    c.updateSearch('précédent');
    assert.deepEqual(Array.from(c.visibleNumbers()), [22]);
    c.updateSearch('#1'); assert.deepEqual(Array.from(c.visibleNumbers()), [1]);
    c.updateSearch('boucle'); assert.deepEqual(Array.from(c.visibleNumbers()), [1]);
    c.updateSearch('absent'); assert.equal(c.renderVals().noResults, true);
    c.updateSearch(''); assert.equal(c.visibleNumbers().length, 2);
    assert.equal(c.state.importedControls.length, 3);
});

test('large reader preserves gestures and SHIFT and navigates only through search results', () => {
    const {component: c, html} = viewer();
    c.select(22);
    let v = c.renderVals();
    assert.equal(v.readerTitle, 'CUE'); assert.equal(v.readerNum, 22);
    assert.equal(v.readerLines[1].label, 'SHIFT + Double appui');
    c.stepSelection(-1); assert.equal(c.state.selected, 1);
    c.stepSelection(1); assert.equal(c.state.selected, 22);
    c.stepSelection(1); assert.equal(c.state.selected, 22);
    c.updateSearch('boucle'); c.stepSelection(1); assert.equal(c.state.selected, 1);
    assert.ok(html.includes('class="k3-reader"'));
    assert.ok(html.includes('font-size:16px;line-height:1.6'));
});

test('card selection locates its modifier and diagram selection zooms the photo', () => {
    const {component: c} = viewer();
    c.select(22);
    const active = () => c.renderVals().markers.filter(m => m.markerClass).map(m => m.num);
    assert.deepEqual(Array.from(active()), [22, 37]);
    c.renderVals().markers.find(m => m.num === 1).onClick();
    assert.match(c.renderVals().photoStyle, /scale/);
    assert.deepEqual(Array.from(active()), [1]);
    c.select(1);
    assert.doesNotMatch(c.renderVals().photoStyle, /scale/);
});
