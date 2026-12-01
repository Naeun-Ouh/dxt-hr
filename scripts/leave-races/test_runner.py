# [최종 사용자 리뷰 안내]
# 파일 목적·업무: test_runner.py의 실행·검증.
# 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
# 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
# 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
# 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
# 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
# 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
# [업무 안내 · Issue #67]
# 휴가 신청·승인·원장·근무일: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
# 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
"""Offline harness safety tests; these are NOT PostgreSQL race evidence."""
import importlib.util
from pathlib import Path
import unittest
import subprocess
import sys
spec=importlib.util.spec_from_file_location('race_runner',Path(__file__).with_name('run.py'))
runner=importlib.util.module_from_spec(spec);spec.loader.exec_module(runner)
class Safety(unittest.TestCase):
 # test_names_and_ports_fail_closed: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 입력 오류 시 기존 결과를 확정하지 않는다.
 def test_names_and_ports_fail_closed(self):
  runner.validate_target('dxt_leave_race_synthetic',55432)
  for name in ['postgres','production','dxt_leave_race_','dxt_leave_race_a;drop database postgres','postgres://localhost/db','dxt_leave_race_'+'a'*41]:
   with self.assertRaises(ValueError):runner.validate_target(name,55432)
  for port in [0,543,65536]:
   with self.assertRaises(ValueError):runner.validate_target('dxt_leave_race_test',port)
 # test_literal_quotes: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 입력 오류 시 기존 결과를 확정하지 않는다.
 def test_literal_quotes(self):
  self.assertEqual(runner.literal("a'b"),"'a''b'")
 # test_barrier_handles_multiple_buffered_rows: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 입력 오류 시 기존 결과를 확정하지 않는다.
 def test_barrier_handles_multiple_buffered_rows(self):
  p=subprocess.Popen([sys.executable,'-c',"print('ignored');print('FIRST_MUTATED')"],stdout=subprocess.PIPE,text=True)
  try:runner.Harness.line(object(),p,'FIRST_MUTATED')
  finally:p.wait(timeout=5);p.stdout.close()
 # test_bootstrap_references_exist: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다. 입력 오류 시 기존 결과를 확정하지 않는다.
 def test_bootstrap_references_exist(self):
  for line in Path(__file__).with_name('bootstrap.sql').read_text().splitlines():
   if line.startswith('\\ir '):self.assertTrue((Path(__file__).parent/line[4:]).resolve().is_file())
if __name__=='__main__':unittest.main()
