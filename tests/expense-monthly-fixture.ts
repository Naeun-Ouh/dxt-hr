/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {readFileSync} from 'node:fs';
import {assetTransferDatabase} from './asset-transfer-fixture';
/** monthlyExpenseDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #26, #62, #67 (월별 증빙·지급 잠금·LEGACY 원본 보존) 및 호출부 테스트와 함께 확인한다. */
export async function monthlyExpenseDatabase(){
 const db=await assetTransferDatabase();
 for(const name of ['20261120124228_expense_grid_workspace.sql','20261120135814_restore_expense_payment_edit_window.sql','20261123141334_expense_monthly_attachments.sql','20261124125833_expense_payment_cards.sql'])await db.exec(readFileSync('supabase/migrations/'+name,'utf8'));
 return db;
}
