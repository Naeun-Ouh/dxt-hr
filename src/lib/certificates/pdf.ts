/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 재직·퇴직증명서 요청과 고정 PDF.
 * 입력: 아래 함수 인자와 호출부의 인증된 업무 요청. 출력: 반환 자료 또는 오류; 구체적 구조는 함수의 반환문/타입을 기준으로 함.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 pdf-lib, @pdf-lib/fontkit, node:fs/promises, node:path, ../contracts/pdf, ./types.
 * 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
 * 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
 * 변경 시 영향: certificatePdf의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 재직·퇴직증명서 요청과 고정 PDF: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {sfnt} from '../contracts/pdf';
import type {Certificate} from './types';
/** certificatePdf: 공통 형식·설정·표현을 제공한다. 변경 시 호출 화면과 회귀 테스트의 호환성을 확인한다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function certificatePdf(c:Certificate,seal:Buffer){
 if(!c.snapshot||!c.reviewed_at||!c.seal_id)throw new Error('Approved snapshot required');
 const pdf=await PDFDocument.create();pdf.registerFontkit(fontkit);
 const font=await pdf.embedFont(sfnt(await readFile(path.join(process.cwd(),'node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-korean-400-normal.woff'))),{subset:false});
 const retirement=c.certificate_type==='RETIREMENT';
 pdf.setTitle(retirement?'DXT 퇴직증명서':'DXT 재직증명서');pdf.setCreationDate(new Date(c.reviewed_at));pdf.setModificationDate(new Date(c.reviewed_at));
 let page=pdf.addPage([595.28,841.89]),y=760;
 const line=(text:string,size=11)=>{if(y<90){page=pdf.addPage([595.28,841.89]);y=760;}page.drawText(text,{x:65,y,size,font,color:rgb(.12,.15,.2)});y-=size+15;};
 const wrap=(value:string,size=11)=>{let row='';for(const char of value.replace(/[\r\n\t]/g,' ')){if(font.widthOfTextAtSize(row+char,size)>465){line(row,size);row='';}row+=char;}line(row,size);};
 wrap(retirement?'퇴 직 증 명 서':'재 직 증 명 서',25);line('');wrap(`발급번호 ${c.id}`,9);line('');
 const s=c.snapshot;
 for(const [label,value] of [['성명',s.name],['소속 / 부서',s.department||'미배정'],['직책',s.title],['입사일',s.hire_date],[retirement?'퇴사일':'재직 상태',retirement?s.resignation_date:'재직 중'],['제출처 / 용도',c.purpose]])wrap(`${label}    ${value}`);
 line('');wrap(retirement?'위 사람은 위 기간 동안 당사에 근무하고 퇴직하였음을 증명합니다.':'위 사람은 당사에 재직 중임을 증명합니다.');wrap(`발급 기준일    ${s.issue_date}`);line('');
 wrap(s.company_name,16);wrap(`대표자    ${s.representative_name}`);
 if(s.address)wrap(`주소    ${s.address}`);if(s.registration_number)wrap(`사업자등록번호    ${s.registration_number}`);
 if(y<190){page=pdf.addPage([595.28,841.89]);y=760;}
 const image=await pdf.embedPng(seal),scale=Math.min(88/image.width,88/image.height);
 page.drawImage(image,{x:430,y:y-90,width:image.width*scale,height:image.height*scale});y-=115;
 wrap('본 증명서는 승인 당시 인사정보와 회사 직인을 고정하여 발급되었습니다.',9);
 pdf.getPages().forEach((p,i)=>p.drawText(`${i+1} / ${pdf.getPageCount()}`,{x:280,y:35,size:9,font}));
 return Buffer.from(await pdf.save());
}
