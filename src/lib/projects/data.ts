/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 대표자 전용 공식 프로젝트·계약·투입 정보.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id, project_extension, can_read_career.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: projectData, careerData, projectExtensions, employeeCareerData, canViewEmployeeCareer의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 대표자 전용 공식 프로젝트·계약·투입 정보: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { canReadCareerFor } from './access';
import { requireCapability } from '../auth/access';
import { employeeClient, EMPLOYEE_COLUMNS } from '../employees/data';
import type { Employee, Organization } from '../employees/types';
import { ASSIGNMENT_COLUMNS, CAREER_COLUMNS, EXTENSION_COLUMNS, PROJECT_COLUMNS, type Assignment, type Career, type Extension, type Project } from './types';
// Page through PostgREST rather than silently truncating resource coverage at its row limit.
/** allRows: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
async function allRows<T>(table: string, columns: string, employeeId?: string): Promise<T[]> {
 const client = await employeeClient(), rows: T[] = [];
 for (let offset=0;;offset+=500) {
  let request = client.from(table).select(columns).order('id').range(offset,offset+499);
  if (employeeId) request = request.eq('employee_id',employeeId);
  const {data,error} = await request;
  if (error) throw new Error('Project service unavailable');
  rows.push(...data as T[]);
  if (data.length<500) return rows;
 }
}
/** projectData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function projectData(_manage = false) {
 void _manage; // Retain existing callers; every official-data request is now CEO-only.
 const principal = await requireCapability('PROJECT_MANAGE');
 const client = await employeeClient();
 const {data: selfId, error} = await client.rpc('current_employee_id');
 if (error) throw new Error('Employee link unavailable');
 const [projects, assignments, employees, organizations] = await Promise.all([
  allRows<Project>('project',PROJECT_COLUMNS),allRows<Assignment>('project_assignment',ASSIGNMENT_COLUMNS),
  allRows<Employee>('employee',EMPLOYEE_COLUMNS),allRows<Organization>('organization','id,name,parent_id,type,version'),
 ]);
 return { principal, selfId: selfId as string | null, projects, assignments, employees, organizations };
}
/** careerData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function careerData() {
 const data = await projectData();
 // Own authoring screens must never include rows newly visible through team read scope.
 const careers = data.selfId ? await allRows<Career>('career',CAREER_COLUMNS,data.selfId) : [];
 return {...data, assignments: data.assignments.filter(a=>a.employee_id===data.selfId), careers};
}
/** projectExtensions: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function projectExtensions(id: string) {
 await requireCapability('PROJECT_MANAGE');
 const {data,error} = await (await employeeClient()).from('project_extension').select(EXTENSION_COLUMNS).eq('project_id',id).order('changed_at',{ascending:false});
 if (error) throw new Error('Project history unavailable');
 return data as Extension[];
}

/** employeeCareerData: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function employeeCareerData(id: string) {
 const data = await projectData();
 const target = data.employees.find(e=>e.id===id), self = data.employees.find(e=>e.id===data.selfId);
 if (!target || !canReadCareerFor(data.principal,self,target)) return null;
 const careers = await allRows<Career>('career',CAREER_COLUMNS,id);
 return {...data, careers};
}

/** canViewEmployeeCareer: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function canViewEmployeeCareer(id: string) {
 await requireCapability('EMPLOYEE_ACCESS');
 const {data,error}=await (await employeeClient()).rpc('can_read_career',{p_employee:id});
 return !error && data===true;
}
