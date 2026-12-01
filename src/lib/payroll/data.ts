/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 payroll_record.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: payrollData의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 서버에서 별도 급여 권한을 재확인한 다음 해당 월 암호문만 복호화한다. 개인별 정보는 로그에 남기지 않는다. */
import 'server-only';
import {requireCapability} from '../auth/access';
import {employeeClient} from '../employees/data';
import {decryptHr} from '../employees/crypto-server';
import {PAYROLL_COLUMNS,type PayrollRecord,type PayrollValues,type PayrollView} from './types';
/** payrollData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function payrollData(period:string):Promise<PayrollView[]>{
 await requireCapability('PAYROLL_READ','/admin/payroll');
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw Error('귀속월을 확인하세요.');
 const db=await employeeClient();const {data,error}=await db.from('payroll_record').select(PAYROLL_COLUMNS).eq('period',period+'-01').order('created_at').limit(1001);
 if(error||!data||data.length>1000)throw Error('급여 기록 조회 범위를 확인하세요.');
 return (data as PayrollRecord[]).map(({encrypted_payload,...row})=>({...row,values:JSON.parse(decryptHr(encrypted_payload,`${row.id}:payroll`)) as PayrollValues}));
}
