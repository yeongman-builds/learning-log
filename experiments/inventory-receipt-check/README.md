# Stockout alerts: count receipts, not orders / 재고 부족 알림: 발주와 입고 구분

## Run / 실행
Run `node experiment.mjs` in this folder. No dependencies. / 이 폴더에서 `node experiment.mjs`를 실행합니다. 별도 설치는 필요 없습니다.

## Comparison / 비교
All values are fictional. Alert when on-hand stock is below 6. / 아래 숫자는 모두 예시입니다. 현재고 6개 미만이면 부족으로 표시합니다.

| Case / 상황 | Naive / 단순 합산 | Receipt-based / 입고 기준 |
|---|---|---|
| Start with 4; order 8, receive none / 현재고 4, 발주 8, 미입고 | 12, alert clears incorrectly / 잘못 해제 | 4, alert stays / 유지 |
| Receive 1, replay the same receipt / 1개 입고 기록 재처리 | 6, alert clears incorrectly / 잘못 해제 | 5, alert stays / 유지 |

Time cutoff excludes later receipts. Conflicting duplicate IDs, excess receipts and unknown orders go to manual review. Exactly 6 clears the alert. / 기준 시각 이후 입고는 제외합니다. 번호가 같지만 내용이 다른 기록, 발주량 초과, 미확인 발주는 사람이 확인합니다. 정확히 6개면 부족이 아닙니다.

Result: 10/10 passed in Node.js. / Node.js 검증 결과: 10/10 통과.

The 10 cases cover ordering, partial and multiple delivery events, the time and quantity boundaries, duplicate replay and three review cases. / 정상·경계·검토 보류를 포함한 가상 사례 10개를 재현합니다.

## Limits and reference / 한계와 참고
One item and one order; no sales, waste, reservations, stock updates or real alerts. This is not field validation. / 품목 1개·발주 1건만 다룹니다. 판매·폐기·예약 계산, 재고 갱신이나 실제 알림 발송은 하지 않습니다. 현장 검증이 아닙니다.

[Microsoft Learn: stock on hand vs. projected availability](https://learn.microsoft.com/en-gb/dynamics365/business-central/inventory-how-availability-overview)
