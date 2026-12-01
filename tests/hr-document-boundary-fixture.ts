/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import {PDFDocument} from 'pdf-lib';
/** Valid synthetic PDF padded with permitted trailing whitespace; no personal data. */
/** syntheticHrPdf: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export async function syntheticHrPdf(size:number){
 const pdf=await PDFDocument.create();pdf.addPage().drawText('SYNTHETIC TRANSPORT BOUNDARY — NO PERSONAL DATA'.replace('—','-'));
 const content=Buffer.from(await pdf.save());if(size<content.length)throw new Error('Size too small');
 const bytes=Buffer.alloc(size,32);content.copy(bytes);return bytes;
}
