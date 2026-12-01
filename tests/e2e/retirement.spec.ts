/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, ./fixtures.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
/** 퇴사 직원의 로그인 복구 없이 관리자가 기존 증명서 흐름으로 요청·검토한다. */
import {test,expect} from '@playwright/test';import {loginAs} from './fixtures';
test('retirement request uses existing certificate queue and cannot be requested by employees',async({page,context})=>{
 await loginAs(context,'admin');await page.goto('/admin/certificates');await page.getByRole('button',{name:'퇴직증명서 요청 등록'}).click();await page.getByRole('combobox',{name:'퇴사 직원',exact:true}).selectOption('10000000-0000-4000-8000-000000000067');await page.getByLabel('제출처 / 용도',{exact:true}).fill('Issue67 TEST 퇴직 제출');await page.getByRole('button',{name:'요청하기'}).click();await expect(page.getByRole('dialog')).not.toBeVisible();const row=page.getByRole('row').filter({hasText:'Issue67 TEST 퇴직 제출'});await expect(row).toContainText('[퇴직]');await row.getByRole('button',{name:'검토'}).click();await page.screenshot({path:'docs/screenshots/issue67-retirement.png',fullPage:true});
 await loginAs(context,'employee');await page.goto('/certificates/me');await expect(page.getByRole('button',{name:'퇴직증명서 요청 등록'})).toHaveCount(0);await expect(page.getByText('Issue67 TEST 퇴직 제출')).toHaveCount(0);
});
