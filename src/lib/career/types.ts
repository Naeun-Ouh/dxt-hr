/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 이 형식을 사용하는 조회·폼 값. 출력: 필드/상태 정의와 표시 이름; 형식 선언 자체가 런타임 검증을 대신하지 않음.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
 * 권한·보안: 이 파일의 표시·타입·설정만으로 권한을 부여하지 않는다. 서버 검사와 DB 행 격리를 유지한다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: CareerRecord, CareerProfile, CAREER_FIELDS, PROFILE_FIELDS, profileArrays, profileLabels, elapsedMonths의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import type {ProfileEntry} from './validation';
export type CareerRecord={id:string;employee_id:string;project_id:string|null;prior_project_name:string;source_kind:'DXT'|'PRIOR';start_date:string|null;end_date:string|null;job_function:string;role:string;responsibilities:string;date_precision?:'DAY'|'MONTH';archived_at?:string|null;customer_name?:string;skills:string[];needs_review:boolean;version:number};
export type CareerProfile={employee_id:string;first_it_start:string|null;first_it_precision?:'DAY'|'MONTH';education:(string|ProfileEntry)[];prior_employment:(string|ProfileEntry)[];certificates:(string|ProfileEntry)[];role_tags:string[];skill_tags:string[];version:number;updated_at:string;update_requested_at:string|null;confirmed_at:string|null};
export const CAREER_FIELDS='id,employee_id,project_id,prior_project_name,source_kind,start_date,end_date,job_function,role,responsibilities,skills,needs_review,version,date_precision,archived_at,customer_name';
export const PROFILE_FIELDS='employee_id,first_it_start,education,prior_employment,certificates,role_tags,skill_tags,version,updated_at,update_requested_at,confirmed_at,first_it_precision';
export const profileArrays=['education','prior_employment','certificates','role_tags','skill_tags'] as const;
export const profileLabels={education:'학력',prior_employment:'이전 근무 이력',certificates:'자격증',role_tags:'역할 태그',skill_tags:'기술 태그'};
/** elapsedMonths: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function elapsedMonths(start:string|null,today:string){if(!start||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(today)||start>today)return null;const a=new Date(start+'T00:00:00Z'),b=new Date(today+'T00:00:00Z');if(Number.isNaN(a.valueOf())||Number.isNaN(b.valueOf()))return null;return (b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth()-(b.getUTCDate()<a.getUTCDate()?1:0);}
