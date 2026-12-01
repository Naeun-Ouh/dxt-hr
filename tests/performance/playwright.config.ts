/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 @playwright/test, node:path, node:os, ../../playwright.config.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {defineConfig} from '@playwright/test';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import base from '../../playwright.config';
export default defineConfig({...base,testDir:'.',testMatch:'*.perf.ts',timeout:180000,outputDir:join(tmpdir(),'dxt-performance-artifacts'),reporter:'list',use:{...base.use,trace:'off'},webServer:(Array.isArray(base.webServer)?base.webServer:[]).map(server=>({...server,cwd:resolve(__dirname,'../..'),timeout:120000,env:{...server.env,DXT_PERF_HARNESS:'1'}}))});
