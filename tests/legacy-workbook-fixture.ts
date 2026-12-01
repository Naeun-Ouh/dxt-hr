/**
 * [최종 사용자 리뷰 안내]
 * 파일 목적·업무: 애플리케이션 실행과 통합 검증.
 * 입력: 각 테스트의 가상 계정·원본·날짜·금액. 출력: 기대값/거부 결과의 비교와 실패 위치.
 * 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
 * 데이터 연결: 참조 모듈 exceljs.
 * 권한·보안: 거부되어야 할 입력도 검증한다. 합성 테스트 성공은 실제 계정 권한 부여가 아니다.
 * 예외 처리: 거부·경계값은 테스트별 기대값으로 판정; 실패를 무시하거나 기대값을 임의 완화하지 않는다.
 * 변경 시 영향: legacyWorkbookFixture의 호출부·표시/저장 형식와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
 */
/**
 * [업무 안내 · Issue #67]
 * 애플리케이션 실행과 통합 검증: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다.
 * 관련 정책: #35, #67 및 docs/PERMISSIONS.md. 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
 */
import ExcelJS from 'exceljs';
// Sanitized reconstruction of the actual workbook layout confirmed by PR #11's review:
// https://github.com/Naeun-Ouh/dxt-hr/pull/11#issuecomment-5919541444
// The original binary is not available locally; do not claim this is that binary.
/** legacyWorkbookFixture: 가상 입력의 정상 결과와 권한·오류 결과를 비교한다. 운영 원본이나 실제 지급을 사용하지 않는다. 관련 변경은 #35, #67 및 docs/PERMISSIONS.md 및 호출부 테스트와 함께 확인한다. */
export function legacyWorkbookFixture() {
 const book=new ExcelJS.Workbook();
 const summary=book.addWorksheet('지출결의서');
 const headings=['일자','업체명','품목','계정과목','합계','증빙종류','비고'];
 summary.getRow(11).values=headings;
 summary.getRow(12).values=[1,'','주유비','차량유지비',100720,'개인카드'];
 summary.getRow(13).values=[1,'','통행비','차량유지비',48000,'개인카드'];
 summary.getRow(15).values=headings;
 summary.getRow(16).values=[];
 const travel=book.addWorksheet('주유비,통행비');
 const vehicleHeadings=['프로젝트명/출장명','출발지','도착지','편도 주유비','횟수','총 금액',null,null,'프로젝트명/출장명','출발지','도착지','편도 통행비','횟수','총 금액'];
 travel.getRow(5).values=vehicleHeadings;
 for(let row=6;row<=13;row++) {
  travel.getCell(`F${row}`).value={formula:`D${row}*D${row}`,result:0};
  travel.getCell(`N${row}`).value={formula:`K${row}*L${row}`,result:0};
 }
 travel.mergeCells('A16:N16');travel.getCell('A16').value='SAMPLE';
 travel.getRow(17).values=vehicleHeadings;
 travel.getRow(18).values=['Samsung BioLogics','구로역','삼성바이오로직스',5036,20,{formula:'D18*E18',result:100720},null,null,'Samsung BioLogics','구로역','삼성바이오로직스',2400,20,{formula:'L18*M18',result:48000}];
 return book;
}
