/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
export type CareerRecord={id:string;employee_id:string;project_id:string|null;prior_project_name:string;source_kind:'DXT'|'PRIOR';start_date:string|null;end_date:string|null;job_function:string;role:string;responsibilities:string;skills:string[];needs_review:boolean;version:number};
export type CareerProfile={employee_id:string;first_it_start:string|null;education:string[];prior_employment:string[];certificates:string[];role_tags:string[];skill_tags:string[];version:number;updated_at:string;update_requested_at:string|null;confirmed_at:string|null};
export const CAREER_FIELDS='id,employee_id,project_id,prior_project_name,source_kind,start_date,end_date,job_function,role,responsibilities,skills,needs_review,version';
export const PROFILE_FIELDS='employee_id,first_it_start,education,prior_employment,certificates,role_tags,skill_tags,version,updated_at,update_requested_at,confirmed_at';
export const profileArrays=['education','prior_employment','certificates','role_tags','skill_tags'] as const;
export const profileLabels={education:'학력',prior_employment:'이전 근무 이력',certificates:'자격증',role_tags:'역할 태그',skill_tags:'기술 태그'};
/** elapsedMonths: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export function elapsedMonths(start:string|null,today:string){if(!start||!/^\d{4}-\d{2}-\d{2}$/.test(start)||!/^\d{4}-\d{2}-\d{2}$/.test(today)||start>today)return null;const a=new Date(start+'T00:00:00Z'),b=new Date(today+'T00:00:00Z');if(Number.isNaN(a.valueOf())||Number.isNaN(b.valueOf()))return null;return (b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth()-(b.getUTCDate()<a.getUTCDate()?1:0);}
