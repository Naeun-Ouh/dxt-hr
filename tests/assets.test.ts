/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 장비 보유·인계와 비밀 계정 정보.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, ./asset-transfer-fixture, node:assert/strict, node:crypto, ./asset-fixture, ./domain-fixture.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 장비 보유·인계와 비밀 계정 정보: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import test from 'node:test';
import { assetTransferDatabase as assetDatabase } from './asset-transfer-fixture';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { assetId,otherAssetId,licenseId,accountId,assetValues,productKey,password } from './asset-fixture';
import { asUser,personId,ring } from './domain-fixture';
import { colleagueId } from './project-fixture';
import { idFor } from './e2e/fixtures';
import { decryptValue,encryptValue } from '../src/lib/employees/encryption';
import { assetInput,vaultInput } from '../src/lib/assets/validation';
test('asset ownership and history follow atomic transfer, return and stale update protection',async()=>{const db=await assetDatabase();try{
 assert.deepEqual((await asUser(db,'employee',tx=>tx.query('select id from asset'))).rows,[{id:assetId}]);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select id from asset where id=$1',[otherAssetId]))).rows.length,0);
 assert.equal((await asUser(db,'leader',tx=>tx.query('select id from asset'))).rows.length,0);
 for(const role of ['employee','leader','expense','division'])await assert.rejects(asUser(db,role,tx=>tx.query('select save_asset($1,$2,1)',[assetId,assetValues])));
 await asUser(db,'it',tx=>tx.query('select save_asset($1,$2,1)',[assetId,{...assetValues,current_holder_id:colleagueId}]));
 assert.equal((await asUser(db,'employee',tx=>tx.query('select id from asset'))).rows.length,0);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select id from asset_assignment'))).rows.length,1);
 assert.equal((await asUser(db,'expense',tx=>tx.query('select id from asset'))).rows.length,2);
 await assert.rejects(asUser(db,'it',tx=>tx.query('select save_asset($1,$2,1)',[assetId,assetValues])));
 await asUser(db,'it',tx=>tx.query('select save_asset($1,$2,2)',[assetId,{...assetValues,status:'AVAILABLE',current_holder_id:null}]));
 const history=await db.query<{returned_at:unknown}>('select * from asset_assignment where asset_id=$1',[assetId]);assert.equal(history.rows.length,2);assert.ok(history.rows.every(r=>r.returned_at));
 assert.equal((await db.query('select * from asset_event where asset_id=$1',[assetId])).rows.length,3);
 await assert.rejects(asUser(db,'it',tx=>tx.query('select delete_asset($1,3)',[assetId])));
 await assert.rejects(asUser(db,'employee',tx=>tx.query("update asset set current_holder_id=$1 where id=$2",[personId,otherAssetId])));
 await assert.rejects(asUser(db,'it',tx=>tx.query("delete from asset_assignment where asset_id=$1",[assetId])));
 const fresh=randomUUID();await asUser(db,'it',tx=>tx.query('select save_asset($1,$2,0)',[fresh,{...assetValues,serial_number:'DELETE-TEST',status:'AVAILABLE',current_holder_id:null}]));await asUser(db,'it',tx=>tx.query('select delete_asset($1,1)',[fresh]));
 }finally{await db.close();}});
test('vault capability matrix, encrypted storage, audited reveals, forged kinds and explicit grants',async()=>{const db=await assetDatabase();try{
 for(const role of ['employee','leader','expense','division','inactive','unprovisioned']){assert.equal((await asUser(db,role,tx=>tx.query('select id from vault_entry'))).rows.length,0);for(const [id,kind] of [[licenseId,'windows'],[accountId,'account']])await assert.rejects(asUser(db,role,tx=>tx.query('select reveal_vault_entry($1,$2)',[id,kind])));}
 for(const role of ['admin','ceo','designated']){assert.equal((await asUser(db,role,tx=>tx.query('select id from vault_entry'))).rows.length,2);await assert.rejects(asUser(db,role,tx=>tx.query('select reveal_vault_entry($1,$2)',[licenseId,'windows'])));await assert.rejects(asUser(db,role,tx=>tx.query('select reveal_vault_entry($1,$2)',[accountId,'account'])));}
 for(const role of ['it','combined'])for(const [id,kind,secret] of [[licenseId,'windows',productKey],[accountId,'account',password]]){
 const r=await asUser(db,role,tx=>tx.query<{value:string}>('select reveal_vault_entry($1,$2) value',[id,kind]));assert.notEqual(r.rows[0].value,secret);assert.equal(decryptValue(r.rows[0].value,`vault:${kind}:${id}`,ring),secret);assert.throws(()=>decryptValue(r.rows[0].value,`vault:${kind}:${randomUUID()}`,ring));}
 for(const role of ['employee','it','admin'])await assert.rejects(asUser(db,role,tx=>tx.query('select * from vault_secret')));
 await assert.rejects(asUser(db,'it',tx=>tx.query('select reveal_vault_entry($1,$2)',[licenseId,'account'])));
 await assert.rejects(asUser(db,'it',tx=>tx.query('select reveal_vault_entry($1,$2)',[randomUUID(),'windows'])));
 await db.query("update app_memberships set capabilities=array['WINDOWS_KEY_REVEAL','ACCOUNT_PASSWORD_REVEAL'] where user_id=$1",[idFor('admin')]);
 await asUser(db,'admin',tx=>tx.query('select reveal_vault_entry($1,$2)',[licenseId,'windows']));
 await db.query("update app_memberships set capabilities='{}' where user_id=$1",[idFor('admin')]);await assert.rejects(asUser(db,'admin',tx=>tx.query('select reveal_vault_entry($1,$2)',[licenseId,'windows'])));
 const audit=JSON.stringify((await db.query('select * from audit_log')).rows);assert.ok(!audit.includes(productKey)&&!audit.includes(password));assert.equal((await db.query("select * from audit_log where action='REVEAL' and entity_type like 'vault_%'")).rows.length,5);
 const stored=JSON.stringify((await db.query('select * from vault_entry')).rows);assert.ok(!stored.includes(productKey)&&!stored.includes(password));
 }finally{await db.close();}});
test('secret edit preserves ciphertext when blank, rejects plaintext and stale updates, supports migration and delete',async()=>{const db=await assetDatabase();try{
 const before=(await db.query<{ciphertext:string}>('select ciphertext from vault_secret where entry_id=$1',[accountId])).rows[0].ciphertext;
 await asUser(db,'admin',tx=>tx.query('select save_vault_entry($1,$2,$3,null,1)',[accountId,'account',{name:'Gmail updated',login_id:'office@example.test'}]));
 assert.equal((await db.query<{ciphertext:string}>('select ciphertext from vault_secret where entry_id=$1',[accountId])).rows[0].ciphertext,before);
 await assert.rejects(asUser(db,'it',tx=>tx.query('select save_vault_entry($1,$2,$3,$4,2)',[accountId,'account',{name:'x'},'plaintext'])));
 const cipher=encryptValue('new-secret',`vault:account:${accountId}`,ring);
 await asUser(db,'it',tx=>tx.query('select save_vault_entry($1,$2,$3,$4,2)',[accountId,'account',{name:'Updated',login_id:'x'},cipher]));
 await assert.rejects(asUser(db,'it',tx=>tx.query('select delete_vault_entry($1,$2,2)',[accountId,'account'])));
 await asUser(db,'it',tx=>tx.query('select delete_vault_entry($1,$2,3)',[accountId,'account']));assert.equal((await db.query('select * from vault_secret where entry_id=$1',[accountId])).rows.length,0);
 }finally{await db.close();}});
test('inactive holders stay visible for return without blocking employment changes',async()=>{const db=await assetDatabase();try{
 await db.query("update employee set employment_status='INACTIVE' where id=$1",[personId]);
 assert.equal((await asUser(db,'employee',tx=>tx.query('select * from asset'))).rows.length,0);
 await asUser(db,'it',tx=>tx.query('select save_asset($1,$2,1)',[assetId,{...assetValues,status:'REPAIR'}]));
 await asUser(db,'it',tx=>tx.query('select save_asset($1,$2,2)',[assetId,{...assetValues,status:'AVAILABLE',current_holder_id:null}]));
 await assert.rejects(asUser(db,'it',tx=>tx.query('select save_asset($1,$2,3)',[assetId,assetValues])));
 }finally{await db.close();}});
test('asset and vault input validation preserves password bytes and rejects malformed values',()=>{
 const form=(values:Record<string,string>)=>{const f=new FormData();Object.entries(values).forEach(([k,v])=>f.set(k,v));return f;};
 assert.throws(()=>assetInput(form({...assetValues,current_holder_id:''})));
 assert.throws(()=>assetInput(form({...assetValues,type:'KEYBOARD'})));
 assert.throws(()=>vaultInput(form({name:'x',secret:'bad-key'}),'windows',true));
 assert.throws(()=>vaultInput(form({name:'x',login_id:'x',secret:'a',url:'javascript:alert(1)'}),'account',true));
 assert.equal(vaultInput(form({name:'x',login_id:'x',secret:'  password  '}),'account',true).secret,'  password  ');
});
