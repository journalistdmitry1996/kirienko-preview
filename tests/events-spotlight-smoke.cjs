'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const script = fs.readFileSync(path.join(__dirname, '..', 'events.js'), 'utf8');
const make = () => ({
  hidden: true, textContent: '', children: [], value: 'all', checked: false,
  append(...children) { this.children.push(...children); },
  replaceChildren(...children) { this.children = children; },
  addEventListener() {}, setAttribute() {},
});
const future = { id: 'test', date: '2099-04-12', title: 'Синтетический концерт', city: 'Тестовый город' };
function run(ids, feed) {
  const nodes = Object.fromEntries(ids.map(id => [id, make()]));
  vm.runInNewContext(script, {
    URL, Date, Intl,
    document: {getElementById: id => nodes[id] ?? null, createElement: make},
    window: {__SITE_EVENTS__: feed},
  });
  return nodes;
}
const home = ['next-live', 'next-live-headline'];
const panel = ['showcase-events', 'events-results', 'events-city', 'events-filters', 'events-archive', 'events-count'];
let result = run(home, [{ ...future, id: 'cancelled', date: '2099-04-01', status: 'cancelled' }, future]);
assert.equal(result['next-live'].hidden, false);
assert.match(result['next-live-headline'].textContent, /Синтетический концерт$/);
assert.equal(run(home, [ { ...future, status: 'postponed' } ])['next-live'].hidden, true);
assert.equal(run(home, [])['next-live'].hidden, true);
assert.equal(run(['next-live'], [future])['next-live'].hidden, true);
result = run([...home, ...panel], [future]);
assert.equal(result['events-filters'].hidden, false);
assert.equal(result['events-count'].textContent, '1 событие');
assert.equal(result['events-results'].children.length, 1);
assert.doesNotThrow(() => run(['showcase-events'], [future]));
assert.doesNotThrow(() => run([], [future]));
console.log('PASS spotlight without events panel, filters and empty states');
