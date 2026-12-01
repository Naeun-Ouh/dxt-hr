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
