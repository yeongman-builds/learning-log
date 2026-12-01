const docs = [["password","비밀번호 재설정은 계정 설정의 보안 메뉴에서 시작합니다."],["email","이메일 주소 변경은 기존 주소와 새 주소의 확인이 필요합니다."],["export","데이터 내보내기는 관리 메뉴에서 ZIP 파일을 생성합니다."],["delete","계정 삭제는 관리 메뉴에서 신청하며 보관 기간이 지나면 되돌릴 수 없습니다."],["refund","구독 환불은 결제 후 14일 안에 지원팀에 요청합니다."],["cancel","구독 해지는 다음 결제 전에 구독 설정에서 완료합니다."],["delivery","배송지 변경은 주문이 출고되기 전에 가능합니다."],["invoice","청구서 재발급은 결제 내역에서 PDF로 내려받습니다."],["access","접근 권한은 팀 관리자만 부여할 수 있습니다."],["report","오류 신고는 지원 메뉴에서 화면과 발생 시각을 첨부합니다."],["receipt","영수증은 결제 내역에서 전자 증빙으로 내려받을 수 있습니다."]];
const queries = [["password","비밀번호 재설정 방법"],["email","이메일주소를 변경하려면?"],["export","데이터내보내기 어디서 해요?"],["delete","계정을 삭제하고 싶어요"],["refund","구독을 환불받으려면 어떻게 해요?"],["cancel","구독해지는 어디서 하나요?"],["delivery","배송지를 변경하고 싶습니다"],["invoice","청구서를 재발급받고 싶어요"],["access","접근 권한 부여"],["report","오류신고할 때 뭘 보내나요?"],["receipt","영수증 다시 받기"],["cancel","다음 달부터 자동결제 끄기"],["cancel","정기 이용을 그만하고 싶어요"],[null,"프린터가 종이를 자꾸 물어요"],[null,"신규 채용 지원 방법"],[null,"내일 비가 오나요?"]];
const normalize = value => value.normalize("NFC").toLowerCase();
const words = value => new Set(normalize(value).match(/[\p{L}\p{N}]+/gu) ?? []);
function bigrams(value) {
  const chars = [...normalize(value).replace(/[^\p{L}\p{N}]/gu, "")];
  return new Set(chars.slice(1).map((char, index) => chars[index] + char));
}
function similarity(left, right) {
  if (!left.size || !right.size) return 0;
  const shared = [...left].filter(term => right.has(term)).length;
  return shared / Math.sqrt(left.size * right.size);
}
for (const tokenize of [words, bigrams]) {
  const indexed = docs.map(([id, sentence]) => [id, tokenize(sentence)]);
  const rows = queries.map(([expected, query]) => {
    const terms = tokenize(query);
    const scores = indexed.map(([id, tokens]) => ({
      id, score: similarity(terms, tokens),
    })).sort((left, right) => right.score - left.score);
    const [first, second] = scores;
    const actual = first.score > 0 && first.score - second.score > 1e-12
      ? first.id : null;
    return {query, expected, actual};
  });
  const inScope = rows.filter(row => row.expected !== null);
  const outOfScope = rows.filter(row => row.expected === null);
  const countCorrect = subset => subset.filter(row => row.actual === row.expected).length;
  console.log(tokenize.name, countCorrect(inScope), inScope.length,
    countCorrect(outOfScope), outOfScope.length);
  console.table(rows.filter(row => row.expected !== row.actual));
}
