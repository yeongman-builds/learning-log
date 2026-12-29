'use strict';
const fs = require('node:fs');

function validate(rows) {
  if (!Array.isArray(rows)) throw new TypeError('예약 목록은 배열이어야 합니다.');
  const seen = new Set();
  for (const [i, r] of rows.entries()) {
    if (!r || typeof r !== 'object' || Array.isArray(r) ||
        typeof r.id !== 'string' || !r.id.trim() ||
        typeof r.table !== 'string' || !r.table.trim() ||
        !['confirmed', 'cancelled'].includes(r.status) ||
        !Number.isInteger(r.start) || !Number.isInteger(r.end) ||
        r.start < 0 || r.start >= 1440 || r.end <= r.start || r.end > 2880) {
      throw new Error('확인 필요: 잘못된 예약 행 ' + (i + 1));
    }
    if (seen.has(r.id)) throw new Error('확인 필요: 중복 예약 ID ' + r.id);
    seen.add(r.id);
  }
  return rows.filter(r => r.status === 'confirmed');
}

function conflicts(rows, method) {
  const active = validate(rows);
  const result = [];
  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i], b = active[j];
      if (a.table !== b.table) continue;
      const start = Math.max(a.start, b.start);
      const end = Math.min(a.end, b.end);
      const hit = method === 'start-only' ? a.start === b.start : start < end;
      if (hit) result.push({ table: a.table, ids: [a.id, b.id].sort(),
        overlapMinutes: end - start });
    }
  }
  return result.sort((a,b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'en'));
}

function checkReservations(rows) {
  return { naive: conflicts(rows, 'start-only'), conflicts: conflicts(rows, 'interval') };
}

const demo = [
  { id: 'R01', table: 'T01', start: 720, end: 810, status: 'confirmed' },
  { id: 'R02', table: 'T01', start: 780, end: 840, status: 'confirmed' },
  { id: 'R03', table: 'T02', start: 780, end: 840, status: 'confirmed' },
  { id: 'R04', table: 'T01', start: 840, end: 900, status: 'confirmed' },
  { id: 'R05', table: 'T01', start: 780, end: 810, status: 'cancelled' }
];

if (require.main === module) {
  try {
    const rows = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : demo;
    console.log(JSON.stringify(checkReservations(rows), null, 2));
  } catch (err) {
    console.error(err.message);
    process.exitCode = 1;
  }
}

module.exports = { checkReservations, demo };
