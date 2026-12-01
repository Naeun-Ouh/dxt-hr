/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 current_employee_id.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: certificates, certificate의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import {notFound} from 'next/navigation';
import {requireCapability} from '../auth/access';
import {can} from '../permissions';
import {employeeClient} from '../employees/data';
import {readRows} from '../operations/data';
import {isUuid} from '../employees/validation';
import {CERTIFICATE_COLUMNS,type Certificate} from './types';
/** certificates: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function certificates(admin=false){await requireCapability(admin?'HR_CERTIFICATE_MANAGE':'EMPLOYEE_ACCESS');const db=await employeeClient();const {data:owner,error}=await db.rpc('current_employee_id');if(error)throw new Error('직원 조회 실패');return admin?readRows<Certificate>('hr_certificate',CERTIFICATE_COLUMNS,{},'requested_at'):owner?readRows<Certificate>('hr_certificate',CERTIFICATE_COLUMNS,{employee_id:owner},'requested_at'):[];}
/** certificate: 인증된 요청의 저장 데이터를 조회해 화면에 필요한 범위로 반환한다. 조회 실패를 임의 데이터로 대체하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function certificate(id:string){const principal=await requireCapability('EMPLOYEE_ACCESS');if(!isUuid(id))notFound();const row=(await readRows<Certificate>('hr_certificate',CERTIFICATE_COLUMNS,{id}))[0];if(!row)notFound();const db=await employeeClient();const {data:owner,error}=await db.rpc('current_employee_id');if(error||(!can(principal,'HR_CERTIFICATE_MANAGE')&&row.employee_id!==owner))notFound();return row;}
