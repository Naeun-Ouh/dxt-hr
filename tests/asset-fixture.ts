/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { readFileSync } from 'node:fs';
import { expenseDatabase } from './expense-fixture';
import { asUser,personId,ring } from './domain-fixture';
import { colleagueId } from './project-fixture';
import { encryptValue } from '../src/lib/employees/encryption';
export const assetId='90000000-0000-4000-8000-000000000001',otherAssetId='90000000-0000-4000-8000-000000000002';
export const licenseId='91000000-0000-4000-8000-000000000001',accountId='91000000-0000-4000-8000-000000000002';
export const productKey='AAAAA-BBBBB-CCCCC-DDDDD-2PQGP',password='fixture-only-password-42';
export const assetValues={type:'NOTEBOOK',manufacturer:'Apple',model:'MacBook Pro 14 M3',serial_number:'C02X9K2A',status:'IN_USE',current_holder_id:personId};
/** assetDatabase: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function assetDatabase(){const db=await expenseDatabase();await db.exec(readFileSync('supabase/migrations/202610010007_assets.sql','utf8'));
 await asUser(db,'it',async tx=>{
  await tx.query('select save_asset($1,$2,0)',[assetId,assetValues]);
  await tx.query('select save_asset($1,$2,0)',[otherAssetId,{...assetValues,model:'동료 전용 ThinkPad',serial_number:'PRIVATE-SERIAL-002',current_holder_id:colleagueId}]);
  for(const [id,kind,secret,values] of [[licenseId,'windows',productKey,{name:'Windows 11 Pro',device_asset_id:assetId,assigned_employee_id:personId,key_suffix:'2PQGP'}],[accountId,'account',password,{name:'Gmail 공용',login_id:'dxt.office@example.test',url:'https://mail.google.com',memo:'회사 공용 메일'}]] as const)
   await tx.query('select save_vault_entry($1,$2,$3,$4,0)',[id,kind,values,encryptValue(secret,`vault:${kind}:${id}`,ring)]);
 });return db;}
