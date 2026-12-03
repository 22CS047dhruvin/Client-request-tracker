const test = require('node:test');
const assert = require('node:assert');
const { daysUntil, getUrgency, addUrgency, sortByPriority } = require('../urgency');

const TODAY = '2026-12-03';

const makeRequest = (overrides) => ({
  id: 1,
  status: 'new',
  is_urgent: false,
  deadline: '2026-12-30',
  ...overrides,
});

test('daysUntil counts whole days', () => {
  assert.strictEqual(daysUntil('2026-12-03', TODAY), 0);
  assert.strictEqual(daysUntil('2026-12-04', TODAY), 1);
  assert.strictEqual(daysUntil('2026-12-01', TODAY), -2);
});

test('daysUntil works across month and year boundaries', () => {
  assert.strictEqual(daysUntil('2027-01-01', '2026-12-31'), 1);
  assert.strictEqual(daysUntil('2026-03-01', '2026-02-28'), 1);
});

test('past deadline is overdue', () => {
  assert.strictEqual(getUrgency(makeRequest({ deadline: '2026-12-02' }), TODAY), 'overdue');
});

test('deadline today, tomorrow and in 2 days is due soon', () => {
  assert.strictEqual(getUrgency(makeRequest({ deadline: '2026-12-03' }), TODAY), 'soon');
  assert.strictEqual(getUrgency(makeRequest({ deadline: '2026-12-04' }), TODAY), 'soon');
  assert.strictEqual(getUrgency(makeRequest({ deadline: '2026-12-05' }), TODAY), 'soon');
});

test('deadline in 3 or more days is not urgent', () => {
  assert.strictEqual(getUrgency(makeRequest({ deadline: '2026-12-06' }), TODAY), null);
});

test('done requests are never overdue or due soon', () => {
  assert.strictEqual(
    getUrgency(makeRequest({ status: 'done', deadline: '2026-12-01' }), TODAY),
    null
  );
  assert.strictEqual(
    getUrgency(makeRequest({ status: 'done', deadline: '2026-12-04' }), TODAY),
    null
  );
});

test('sortByPriority orders overdue, flagged, due soon, normal, done', () => {
  const items = [
    addUrgency(makeRequest({ id: 1, deadline: '2026-12-30' }), TODAY),
    addUrgency(makeRequest({ id: 2, deadline: '2026-12-04' }), TODAY),
    addUrgency(makeRequest({ id: 3, deadline: '2026-12-28', is_urgent: true }), TODAY),
    addUrgency(makeRequest({ id: 4, deadline: '2026-12-01' }), TODAY),
    addUrgency(makeRequest({ id: 5, deadline: '2026-12-01', status: 'done' }), TODAY),
  ];
  const ids = sortByPriority(items).map((r) => r.id);
  assert.deepStrictEqual(ids, [4, 3, 2, 1, 5]);
});

test('sortByPriority puts the earlier deadline first within the same group', () => {
  const items = [
    addUrgency(makeRequest({ id: 1, deadline: '2026-12-25' }), TODAY),
    addUrgency(makeRequest({ id: 2, deadline: '2026-12-20' }), TODAY),
  ];
  const ids = sortByPriority(items).map((r) => r.id);
  assert.deepStrictEqual(ids, [2, 1]);
});