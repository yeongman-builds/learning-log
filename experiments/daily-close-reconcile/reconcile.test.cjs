'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {reconcile} = require('./reconcile.cjs');
const pay = {id: 'synthetic-001', channel: 'card', kind: 'payment', amount: 1000};
const refund = {id: 'synthetic-002', channel: 'card', kind: 'refund', amount: 100};
test('normal: identical payment and refund in any order', () => {
  const result = reconcile([pay, refund], [refund, pay]);
  assert.equal(result.matches, true);
  assert.equal(result.netOnlyMatches, true);
});
test('edge: equal net misses a refund in the wrong channel', () => {
  const result = reconcile([pay, refund], [pay, {...refund, channel: 'cash'}]);
  assert.equal(result.netOnlyMatches, true);
  assert.equal(result.matches, false);
  assert.deepEqual(result.changedIds, [refund.id]);
  assert.deepEqual(result.differences.map(x => [x.channel, x.kind]), [['card','refund'], ['cash','refund']]);
});
test('edge: missing payment and refund can cancel out', () => {
  const result = reconcile([pay, {...refund, amount: pay.amount}], []);
  assert.equal(result.netOnlyMatches, true);
  assert.equal(result.matches, false);
  assert.deepEqual(result.missingFromReport, [pay.id, refund.id]);
});
test('failure: duplicate on either side is flagged without double-counting', () => {
  const result = reconcile([pay, pay, refund], [pay, refund, refund]);
  assert.equal(result.netOnlyMatches, true);
  assert.equal(result.matches, false);
  assert.deepEqual(result.duplicateIds, {recorded: [pay.id], reported: [refund.id]});
});
test('failure: unexpected replacement ID and invalid amount', () => {
  const result = reconcile([pay], [{...pay, id: 'synthetic-003'}]);
  assert.equal(result.matches, false);
  assert.deepEqual(result.unexpectedInReport, ['synthetic-003']);
  assert.throws(() => reconcile([pay], [{...pay, amount: 0.5}]), /invalid transaction row/);
});
