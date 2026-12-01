/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 node:test, node:assert/strict, node:fs, ../src/lib/permissions, @electric-sql/pglite.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { can, parseMembership } from "../src/lib/permissions";
import { PGlite } from "@electric-sql/pglite";
test("membership schema rejects escalation and enforces own-row RLS and one designated admin", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth; create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql as $$ select current_setting('request.jwt.claim.sub', true)::uuid $$;
      grant usage on schema auth to authenticated; grant execute on function auth.uid() to authenticated;`);
    await db.exec(readFileSync("supabase/migrations/202609300001_foundation.sql", "utf8"));
    const ids = Array.from({ length: 5 }, (_, i) => `00000000-0000-4000-8000-00000000000${i}`);
    for (const id of ids) await db.query("insert into auth.users values ($1)", [id]);
    const insert = (index: number, roles: string[], grants: string[]) => db.query("insert into public.app_memberships (user_id,display_name,roles,capabilities) values ($1,'Test',$2,$3)", [ids[index], roles, grants]);
    await insert(0, ["ADMIN"], ["PRIVATE_HR_ACCESS"]);
    await assert.rejects(insert(1, ["ADMIN"], ["PRIVATE_HR_ACCESS"]));
    await insert(1, ["CEO"], []);
    const ceoRow = await db.query("select display_name,status,roles,capabilities from public.app_memberships where user_id = $1", [ids[1]]);
    assert(can(parseMembership(ids[1], ceoRow.rows[0])!, "PRIVATE_HR_ACCESS"));
    // CEO role access coexists with the designated ADMIN without weakening its limit.
    await assert.rejects(insert(3, ["ADMIN"], ["PRIVATE_HR_ACCESS"]));
    await insert(3, ["ADMIN"], []);
    await assert.rejects(db.query("update public.app_memberships set capabilities = array['PRIVATE_HR_ACCESS'] where user_id = $1", [ids[3]]));
    for (const role of ["EMPLOYEE", "TEAM_LEADER", "DIVISION_HEAD", "EXPENSE_ADMIN", "IT_ADMIN"]) {
      await assert.rejects(insert(2, [role], ["PRIVATE_HR_ACCESS"]));
    }
    await assert.rejects(insert(2, ["EMPLOYEE"], ["WINDOWS_KEY_REVEAL"]));
    await assert.rejects(insert(2, ["UNKNOWN"], []));
    await assert.rejects(insert(2, [], []));
    await insert(2, ["EMPLOYEE"], []);
    await db.exec(`set role authenticated; set request.jwt.claim.sub = '${ids[2]}';`);
    const result = await db.query<{ user_id: string }>("select user_id from public.app_memberships");
    assert.deepEqual(result.rows, [{ user_id: ids[2] }]);
    await assert.rejects(db.exec("update public.app_memberships set roles = array['CEO']"));
    await assert.rejects(db.exec("delete from public.app_memberships"));
    await assert.rejects(insert(4, ["CEO"], []));
    await db.exec("reset role; set role anon;");
    await assert.rejects(db.exec("select * from public.app_memberships"));
  } finally { await db.close(); }
});
