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
