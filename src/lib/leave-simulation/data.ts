/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 휴가 신청·승인·원장·근무일.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 server-only, ../auth/access, ../operations/data, ../leave/data, ./engine.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: simulationData의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 휴가 신청·승인·원장·근무일: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {requireCapability} from '../auth/access';
import {readRows} from '../operations/data';
import {leaveRpc} from '../leave/data';
import type {Person,Entry} from './engine';
/** simulationData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #4, #35, #67 (원장·출근 근거·미확정 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function simulationData(){
 await requireCapability('LEAVE_MANAGE');
 const [employees,organizations,ledger,evidenceThrough]=await Promise.all([
  readRows<Omit<Person,'department'>&{department_id:string|null}>('employee','id,name,department_id,hire_date,employment_status,version',{},'id'),
  readRows<{id:string;name:string}>('organization','id,name',{},'id'),
  readRows<Entry>('leave_ledger','id,employee_id,year,bucket,event_type,amount_delta,source_id,occurred_at',{},'id'),leaveRpc<string>('leave_today'),
 ]);
 const names=new Map(organizations.map(o=>[o.id,o.name]));
 return {evidenceThrough,people:employees.map(p=>({id:p.id,name:p.name,department:p.department_id?names.get(p.department_id)||'부서 확인 필요':'미지정',hire_date:p.hire_date,employment_status:p.employment_status,version:p.version})),ledger};
}
