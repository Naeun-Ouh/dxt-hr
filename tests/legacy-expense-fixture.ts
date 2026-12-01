/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:fs, ./expense-monthly-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: legacyMigration, legacyBatch, legacyRecord, legacyExpenseDatabase의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {readFileSync} from 'node:fs';
import {monthlyExpenseDatabase} from './expense-monthly-fixture';
import {personId} from './domain-fixture';
export const legacyMigration='supabase/migrations/20261129121938_legacy_expense_archive.sql';
export const legacyBatch='11111111-1111-4111-8111-111111114601';
export const legacyRecord={employee_id:personId,month:'2026-02-01',amount:'1234',original_amount:'1234',usage_date:null,date_precision:'MONTH',original_date:'2026.02',expense_type:'OTHER',merchant:'TEST 과거 경비',description:'TEST 업무 비용',account_category:'기타',original_account:'기타',project_id:null,notes:'TEST 익명',source_key:'a'.repeat(64),source_file:'TEST-source.xlsx',source_sheet:'경비 Raw',source_row:2,reasons:['EVIDENCE_UNVERIFIED','PAYMENT_UNVERIFIED'],vehicles:[]};
/** legacyExpenseDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function legacyExpenseDatabase(){const db=await monthlyExpenseDatabase();await db.exec(readFileSync(legacyMigration,'utf8'));await db.exec(readFileSync('supabase/migrations/20261130013859_legacy_expense_batches.sql','utf8')); return db;}
