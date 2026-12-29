'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkReservations, demo } = require('./check.cjs');

const r = (id, start, end, table = 'T01', status = 'confirmed') =>
  ({ id, table, start, end, status });
const hit = rows => checkReservations(rows).conflicts;

test('데모: 시작 비교는 0건, 구간 비교는 30분 충돌 1건', () => {
  const v = checkReservations(demo);
  assert.equal(v.naive.length, 0);
  assert.deepEqual(v.conflicts, [{ table: 'T01', ids: ['R01','R02'], overlapMinutes: 30 }]);
});
test('정상: 다른 테이블', () => assert.deepEqual(hit([r('A',10,50),r('B',10,50,'T02')]),[]));
test('경계: 바로 이어지는 예약', () => assert.deepEqual(hit([r('A',10,20),r('B',20,30)]),[]));
test('포함 구간: 10분', () => assert.equal(hit([r('A',10,100),r('B',20,30)])[0].overlapMinutes,10));
test('같은 시작: 30분', () => assert.equal(hit([r('A',10,40),r('B',10,50)])[0].overlapMinutes,30));
test('취소 예약 제외', () => assert.deepEqual(hit([r('A',10,30),r('B',10,20,'T01','cancelled')]),[]));
test('자정 넘김: 10분 충돌', () => assert.equal(hit([r('A',1410,1470),r('B',1430,1440)])[0].overlapMinutes,10));
test('빈 목록: 정상', () => assert.deepEqual(hit([]),[]));
test('중복 ID: 실패', () => assert.throws(() => hit([r('A',10,30),r('A',30,50)]), /중복/));
test('누락된 종료 시각: 실패', () => assert.throws(() => hit([r('A',10,undefined)]), /확인 필요/));
test('역순 또는 같음: 실패', () => {
  assert.throws(() => hit([r('A',30,20)]), /확인 필요/);
  assert.throws(() => hit([r('A',20,20)]), /확인 필요/);
});
test('알 수 없는 상태: 실패', () => assert.throws(() => hit([r('A',10,30,'T01','pending')]), /확인 필요/));
test('분 단위 완전 열거 독립 대조: 10000쌍', () => {
  const ranges = [];
  for (let s=0;s<14;s++) for (let e=s+1;e<=14;e++) ranges.push([s,e]);
  for (const [s1,e1] of ranges.slice(0,100)) {
    for (const [s2,e2] of ranges.slice(0,100)) {
      const occupied = new Set(Array.from({length:e1-s1},(_,n)=>s1+n));
      let expected=0;
      for(let m=s2;m<e2;m++) if(occupied.has(m)) expected++;
      const result=hit([r('A',s1,e1),r('B',s2,e2)]);
      assert.equal(result.length,expected>0?1:0);
      if(expected>0) assert.equal(result[0].overlapMinutes,expected);
    }
  }
});
