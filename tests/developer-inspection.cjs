const { test } = require('node:test');
const assert = require('node:assert/strict');
const { inspectSelection } = require('../.test-build/developer-inspection.cjs');
const G = require('../.test-build/geometry.cjs');
const { createBoolean } = require('../.test-build/boolean-groups.cjs');
function rect(id, x, y, width = 40, height = 30) {
  return {
    id,
    name: id,
    type: 'rectangle',
    points: G.points('rectangle', x, y, width, height),
    fill: '#123456',
    stroke: '#abcdef',
    strokeWidth: 2,
    opacity: 60,
    join: 'round',
    cut: 0,
  };
}
test('inspection keeps source coordinates and exports bounds including stroke', () => {
  const a = rect('A', -20, 50),
    b = rect('B', 40, 60);
  const before = JSON.stringify([a, b]);
  const result = inspectSelection([a, b], new Set(['A', 'B']));
  assert.deepEqual(result.bounds, { x: -20, y: 50, width: 100, height: 40 });
  assert.deepEqual(result.spacing, { horizontal: 20, vertical: -20 });
  assert.equal(result.layers[0].opacity, 0.6);
  assert.match(result.svg, /viewBox="-21 49 102 42"/);
  assert.match(result.css, /width: 102px/);
  const tokens = JSON.parse(result.tokens);
  assert.equal(Object.keys(tokens.color).length, 2);
  assert.equal(JSON.stringify([a, b]), before);
});
test('hidden layers and empty selections do not produce exportable assets', () => {
  const a = rect('A', 0, 0);
  a.hidden = true;
  const result = inspectSelection([a], new Set(['A']));
  assert.equal(result.bounds, null);
  assert.equal(result.svg, '');
  assert.equal(result.css, '');
  assert.deepEqual(result.layers, []);
});
test('boolean sources remain attached in group export and can be exported individually', () => {
  const shapes = [rect('A', 0, 0), rect('B', 20, 0)];
  const group = createBoolean(shapes, new Set(['A', 'B']), 'difference', 'Cut');
  const before = JSON.stringify(shapes);
  const groupResult = inspectSelection(shapes, new Set([group.id, 'A']));
  assert.equal(groupResult.layers.length, 1);
  assert.match(groupResult.svg, /data-boolean=/);
  const childResult = inspectSelection(shapes, new Set(['A']));
  assert.match(childResult.svg, /aria-label="A"/);
  assert.doesNotMatch(childResult.svg, /aria-label="Cut"/);
  assert.equal(JSON.stringify(shapes), before);
  group.hidden = true;
  assert.equal(inspectSelection(shapes, new Set(['A'])).layers.length, 0);
});
test('disabled paint does not become a color token and names stay data', () => {
  const a = rect('A', 0, 0);
  a.name = '<img src=x onerror=alert(1)>';
  a.noFill = true;
  a.noStroke = true;
  const result = inspectSelection([a], new Set(['A']));
  assert.deepEqual(JSON.parse(result.tokens).color, {});
  assert.match(result.svg, /&lt;img/);
  assert.equal(result.layers[0].name, a.name);
});
