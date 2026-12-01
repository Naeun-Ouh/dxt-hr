/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 호출 employee_birth_detail, backfill_birthday_calendar.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
// Explicit one-time migration. Never print DOB, encrypted values, credentials or email content.
import { createClient } from '@supabase/supabase-js';
import { decryptValue,parseKeyring } from '../src/lib/employees/encryption';
/** main: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
async function main(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY;
 if(!url||!key)throw new Error('Server configuration required');
 const ring=parseKeyring(process.env.HR_ENCRYPTION_KEYS,process.env.HR_ENCRYPTION_ACTIVE_KEY),db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});let total=0;
 for(let offset=0;;offset+=500){const {data,error}=await db.from('employee_birth_detail').select('employee_id,birth_date_encrypted').order('employee_id').range(offset,offset+499);if(error)throw new Error('Backfill read failed');
 for(const row of data){const birth=decryptValue(row.birth_date_encrypted,`${row.employee_id}:birth`,ring);if(!/^\d{4}-\d{2}-\d{2}$/.test(birth))throw new Error('Invalid birth record');const {error}=await db.rpc('backfill_birthday_calendar',{p_id:row.employee_id,p_ciphertext:row.birth_date_encrypted,p_month:Number(birth.slice(5,7)),p_day:Number(birth.slice(8,10))});if(error)throw new Error('Backfill write failed; retry after checking concurrent edits');total++;}if(data.length<500)break;}
 console.info(`Birthday calendar backfilled: ${total} records.`);
}
main().catch(()=>{console.error('Birthday calendar backfill failed. Check server configuration and data privately.');process.exitCode=1;});
