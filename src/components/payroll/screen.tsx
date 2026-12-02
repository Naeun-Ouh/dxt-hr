/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 별도 권한으로 보호되는 급여·상여·인상 기록.
 * 입력: 컴포넌트 인자와 사용자의 폼·검색·선택. 출력: 화면과 업무 요청; 실제 저장 권한은 서버에서 재검사.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 employee.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: PayrollScreen의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 별도 권한으로 보호되는 급여·상여·인상 기록: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다.
 * 관련 정책: #67, #35 (별도 급여 권한·실제 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** CEO만 진입한다. 기존 직원 Master를 재사용한다. */
import {payrollData} from '@/lib/payroll/data';
import {requireCapability} from '@/lib/auth/access';
import {employeeClient,type SearchParams} from '@/lib/employees/data';
import {can} from '@/lib/permissions';
import {PayrollWorkspace} from './workspace';
/** PayrollScreen: 허용된 업무 데이터로 화면과 입력을 구성한다. 화면에 숨기는 것만으로 접근을 허용하거나 차단하지 않는다. 관련 변경은 #67, #35 (별도 급여 권한·실제 지급 금지) 및 호출부 테스트와 함께 확인한다. */
export async function PayrollScreen({query}:{query:SearchParams}){
 const principal=await requireCapability('PAYROLL_READ');const period=typeof query.period==='string'?query.period:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit'}).format(new Date()).slice(0,7);
 const rows=await payrollData(period);const db=await employeeClient();const end=new Date(Date.UTC(Number(period.slice(0,4)),Number(period.slice(5,7)),0)).toISOString().slice(0,10);
 const [employees,assignments,projects]=await Promise.all([db.from('employee').select('id,name').order('name'),db.from('project_assignment').select('id,employee_id,project_id,start_date,end_date,role,status').lte('start_date',end).gte('end_date',period+'-01'),db.from('project').select('id,name')]);
 if(employees.error||assignments.error||projects.error)throw Error('직원·공식 투입 참고 조회 실패');
 const references=(assignments.data||[]).map(a=>({...a,project_name:projects.data?.find(p=>p.id===a.project_id)?.name||'프로젝트'}));
 return <PayrollWorkspace rows={rows} people={employees.data||[]} assignments={references} period={period} manage={can(principal,'PAYROLL_MANAGE')}/>;
}
