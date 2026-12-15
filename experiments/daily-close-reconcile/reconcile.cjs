'use strict';
const allowed = new Set(['card', 'cash']);
function aggregate(rows) {
  if (!Array.isArray(rows)) throw new TypeError('rows must be an array');
  const ids = new Set(), duplicateIds = new Set(), totals = new Map();
  for (const {id, channel, kind, amount} of rows) {
    if (typeof id !== 'string' || !id.trim() || !allowed.has(channel) ||
        !['payment', 'refund'].includes(kind) || !Number.isSafeInteger(amount) || amount <= 0) {
      throw new TypeError('invalid transaction row');
    }
    if (ids.has(id)) { duplicateIds.add(id); continue; }
    ids.add(id);
    const sums = totals.get(channel) ?? {payment: 0n, refund: 0n};
    sums[kind] += BigInt(amount);
    totals.set(channel, sums);
  }
  return {ids, duplicateIds: [...duplicateIds].sort(), totals};
}
function reconcile(recorded, reported) {
  const a = aggregate(recorded), b = aggregate(reported);
  const missingFromReport = [...a.ids].filter(id => !b.ids.has(id)).sort();
  const unexpectedInReport = [...b.ids].filter(id => !a.ids.has(id)).sort();
  const channels = [...new Set([...a.totals.keys(), ...b.totals.keys()])].sort();
  const sum = ({totals}) => [...totals.values()].reduce((net, {payment, refund}) => net + payment - refund, 0n);
  const differences = channels.flatMap(channel => ['payment', 'refund'].flatMap(kind => {
    const recorded = a.totals.get(channel)?.[kind] ?? 0n;
    const reported = b.totals.get(channel)?.[kind] ?? 0n;
    return recorded === reported ? [] : [{channel, kind, recorded: String(recorded), reported: String(reported)}];
  }));
  const byId = new Map(recorded.map(row => [row.id, row]));
  const changedIds = [...new Set(reported.filter(row => {
    const other = byId.get(row.id);
    return other && ['channel', 'kind', 'amount'].some(key => other[key] !== row[key]);
  }).map(row => row.id))].sort();
  const duplicateIds = {recorded: a.duplicateIds, reported: b.duplicateIds};
  return {
    netOnlyMatches: sum(a) === sum(b),
    matches: ![differences, changedIds, missingFromReport, unexpectedInReport, ...Object.values(duplicateIds)].some(items => items.length),
    differences, missingFromReport, unexpectedInReport, changedIds, duplicateIds,
  };
}
if (require.main === module) {
  const recorded = [
    {id: 'synthetic-001', channel: 'card', kind: 'payment', amount: 1000},
    {id: 'synthetic-002', channel: 'cash', kind: 'payment', amount: 500},
    {id: 'synthetic-003', channel: 'card', kind: 'refund', amount: 100},
  ];
  const reported = recorded.map(row => row.id === 'synthetic-003' ? {...row, channel: 'cash'} : row);
  console.log(JSON.stringify(reconcile(recorded, reported), null, 2));
}
module.exports = {reconcile};
