/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, ./engine.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: exportSimulation의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import ExcelJS from 'exceljs';
import type {Report} from './engine';
/** exportSimulation: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function exportSimulation(report:Report,digest:string){
 const book=new ExcelJS.Workbook();const info=book.addWorksheet('검증 기준');
 info.addRows([['상태','DRY RUN · 실제 반영/승인 아님'],['전망 기준일',report.asOf],['서버 확인일',report.evidenceThrough],['대상연도',report.year],['검증 SHA-256',digest],['정책 근거',report.policyReference||'미확정'],['비례 반올림',report.rounding],...report.warnings.map(s=>['안내',s])]);
 const sheet=book.addWorksheet('직원별 검증');sheet.addRow(['직원','부서','입사일','근속','전년 조정','전년 사용','전년 원장잔여','대휴 원장잔여','이월 원장잔여','회계연도 기본','가산','계산 후보','미부여 후보','입사일 누적','회계연도 누적','비교 차이','검증']);
 for(const r of report.rows)sheet.addRow([r.employee.name,r.employee.department,r.employee.hire_date,r.tenure,r.recorded.granted,r.recorded.used,r.recorded.remaining,r.recorded.substitute,r.recorded.carryover,r.annualBase,r.addition,r.candidate,r.newDays,r.statutoryTotal,r.fiscalTotal,r.difference,r.excluded?'기준일 이전 미입사':r.blockers.join('\n')||'검토 가능 · 승인 아님']);
 const inputs=book.addWorksheet('입력 원본 참조');inputs.addRow(['직원 ID','직원 버전','최종 재직일','재직 근거','적용 판정','적용 근거','비례 분자','비례 분모','비례 근거','기존 부여 대사 근거','이전 누적 부여','당해 기존 부여']);for(const e of report.inputSnapshot.evidence)inputs.addRow([e.employeeId,e.employeeVersion,e.lastEmploymentDate,e.employmentSource,e.applicability,e.applicabilitySource,e.prorationNumerator,e.prorationDenominator,e.prorationSource,e.reconciliationSource,e.priorFiscalGranted,e.alreadyGranted]);
 const proof=book.addWorksheet('근거 상세');proof.addRow(['직원','기간 시작','기간 종료','구분','판정','원본 참조']);for(const r of report.rows)for(const p of r.periods){const e=r.proofs.find(e=>e.key===p.key);proof.addRow([r.employee.name,p.start,p.end,p.kind,e?.result||'UNKNOWN',e?.source||'미확정']);}
 for(const s of book.worksheets){s.views=[{state:'frozen',ySplit:1}];s.getRow(1).font={bold:true};for(const c of s.columns)c.width=22;}
 return Buffer.from(await book.xlsx.writeBuffer());
}
