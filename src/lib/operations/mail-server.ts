/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 입퇴사·공지·경조사 운영.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 server-only, ./service, ./mail.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: runCompanyMail의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 입퇴사·공지·경조사 운영: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import 'server-only';
import { operationsService } from './service';
import { dispatchMail,type MailClaim,type MailConfig,type MailStore } from './mail';
// Deliberate code-level stop: credentials/environment flags cannot reactivate v1 mail.
const COMPANY_MAIL_ACTIVE=false;
/** runCompanyMail: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function runCompanyMail(familyId?:string){
 if(!COMPANY_MAIL_ACTIVE)return {sent:0,uncertain:0,configured:false,disabled:true};
 const client=operationsService();
 const rpc=async(name:string,args:Record<string,unknown>)=>{const {data,error}=await client.rpc(name,args);if(error)throw new Error('Mail delivery state unavailable');return data;};
 const store:MailStore={enqueue:async id=>{await rpc('enqueue_company_mail',{p_family_only:id||null,p_birthdays:!id});},claim:async id=>await rpc('claim_company_mail',{p_family_only:id||null}) as MailClaim|null,finish:async(mail,id,uncertain)=>{await rpc('finish_company_mail',{p_id:mail.id,p_token:mail.token,p_message_id:id,p_uncertain:uncertain});}};
 const values=[process.env.GMAIL_CLIENT_ID,process.env.GMAIL_CLIENT_SECRET,process.env.GMAIL_REFRESH_TOKEN,process.env.GMAIL_SENDER];
 const config:MailConfig|undefined=values.every(Boolean)?{clientId:values[0]!,clientSecret:values[1]!,refreshToken:values[2]!,sender:values[3]!}:undefined;
 return dispatchMail(store,config,fetch,familyId);
}
