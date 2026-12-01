/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export interface Interval { start_date: string; end_date: string }
// Inclusive, UTC-normalized dates; this is interval coverage, not a utilization denominator.
/** coveredPeriods: 입력 자료를 업무 규칙으로 계산·검증한다. 원본이 없으면 임의의 정상값을 만들지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function coveredPeriods(intervals: Interval[], year: number) {
 if (!Number.isInteger(year) || year < 1900 || year > 9999) throw new Error('Invalid year');
 const first = `${year}-01-01`, last = `${year}-12-31`;
 const sorted = intervals.map(i => ({ start_date: i.start_date < first ? first : i.start_date, end_date: i.end_date > last ? last : i.end_date }))
  .filter(i => i.start_date <= i.end_date).sort((a,b) => a.start_date.localeCompare(b.start_date));
 const periods: Interval[] = [];
 for (const interval of sorted) {
  const previous = periods.at(-1);
  if (previous && Date.parse(interval.start_date) <= Date.parse(previous.end_date) + 86400000) {
   if (interval.end_date > previous.end_date) previous.end_date = interval.end_date;
  } else periods.push({...interval});
 }
 return { periods, days: periods.reduce((sum,i) => sum + (Date.parse(i.end_date)-Date.parse(i.start_date))/86400000+1,0) };
}
