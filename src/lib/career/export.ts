/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 직원이 작성하는 개인 경력과 프로필.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: careerWorkbook의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 직원이 작성하는 개인 경력과 프로필: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #63, #35, #67 (공식 투입과 개인 Career 독립). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {entryText} from './validation';
import ExcelJS from 'exceljs';
import type {CareerProfile,CareerRecord} from './types';
/** careerWorkbook: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #63, #35, #67 (공식 투입과 개인 Career 독립) 및 호출부 테스트와 함께 확인한다. */
export async function careerWorkbook(people:{id:string;name:string;title:string;hire_date:string}[],profiles:CareerProfile[],careers:CareerRecord[],catalog:{id:string;name:string}[]){
 const book=new ExcelJS.Workbook(),profile=book.addWorksheet('인력 프로필'),projects=book.addWorksheet('선택 프로젝트 경력');
 profile.addRow(['이름','직책','DXT 입사일','IT 경력 시작일','학력','이전 근무','자격증','역할','기술','본인 확인 시각']);
 for(const p of people){const v=profiles.find(v=>v.employee_id===p.id);profile.addRow([p.name,p.title,p.hire_date,(v?.first_it_precision==='MONTH'?v.first_it_start?.slice(0,7):v?.first_it_start)||'미확인',v?.education.map(entryText).join('\n')||'',v?.prior_employment.map(entryText).join('\n')||'',v?.certificates.map(entryText).join('\n')||'',v?.role_tags.join(', ')||'',v?.skill_tags.join(', ')||'',v?.confirmed_at||'미확인']);}
 projects.addRow(['이름','경력 구분','프로젝트','본인 시작일','본인 종료일','직무','역할','수행 업무','기술','검토']);
 for(const c of careers)projects.addRow([people.find(p=>p.id===c.employee_id)?.name||'',c.source_kind==='DXT'?'DXT':'이전 경력',c.source_kind==='DXT'?catalog.find(p=>p.id===c.project_id)?.name||'미확인':c.prior_project_name,(c.date_precision==='MONTH'?c.start_date?.slice(0,7):c.start_date)||'미확인',(c.date_precision==='MONTH'?c.end_date?.slice(0,7):c.end_date)||'미기재',c.job_function,c.role,c.responsibilities,c.skills.join(', '),c.needs_review?'확인 필요':'본인 작성']);
 for(const sheet of book.worksheets){sheet.columns.forEach(c=>c.width=24);sheet.views=[{state:'frozen',ySplit:1}];}return book.xlsx.writeBuffer();
}
