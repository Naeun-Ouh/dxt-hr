#!/bin/sh
# [최종 사용자 리뷰 안내]
# 파일 목적·업무: disposable.sh의 실행·검증.
# 입력: 실행 인자·환경과 지정 파일. 출력: 점검/변환 결과; 운영 적용 여부는 실행 절차와 별도 승인으로 제한.
# 회사 정책: docs/BUSINESS_RULES.md 및 기존 파일의 Issue 근거를 적용. 미확정 값을 실제 원본/승인으로 간주하지 않음.
# 데이터 연결: 직접 DB 연결 명세는 없음; 아래 정의와 호출부를 함께 확인.
# 권한·보안: docs/PERMISSIONS.md의 호출자 범위와 서버/DB 검사를 유지한다. 오류 해결을 위해 권한을 넓히지 않는다.
# 예외 처리: 누락·잘못된 값의 처리는 아래 검증/오류 분기를 따른다. 비밀정보를 오류 메시지나 로그에 추가하지 않는다.
# 변경 시 영향: 이 파일을 읽거나 실행하는 호출부와 관련 테스트를 함께 확인. SQL/원본 이력은 별도 설명 문서와 대조.
# [업무 안내 · Issue #67]
# 휴가 신청·승인·원장·근무일: 명시적으로 실행한 점검·변환 작업을 담당한다. 운영 적용은 별도 승인 범위다.
# 관련 정책: #4, #35, #67 (원장·출근 근거·미확정 지급 금지). 오류·예외는 호출자에게 전달하며 접근 범위를 넓혀 해결하지 않는다.
# A fresh local cluster only; never accepts DATABASE_URL or an existing data directory.
set -eu
export LC_ALL=C LANG=C
unset PGHOST PGHOSTADDR PGPORT PGDATABASE PGUSER PGPASSWORD PGPASSFILE PGSERVICE PGSERVICEFILE PGOPTIONS PGSSLMODE PGTARGETSESSIONATTRS
: "${DXT_PG_BIN:?Set DXT_PG_BIN to a PostgreSQL 15+ bin directory}"
mode=${1:-main}
report_dir=${2:?Supply a new report directory}
case "$mode" in main|benefits) ;; *) echo 'Mode must be main or benefits' >&2; exit 2;; esac
[ ! -e "$report_dir" ] || { echo 'Report directory already exists' >&2; exit 2; }
mkdir -p "$report_dir"
report_dir=$(cd "$report_dir" && pwd)
script_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo=$(CDPATH= cd -- "$script_dir/../.." && pwd)
export PATH="$DXT_PG_BIN:$PATH"
cluster=$(mktemp -d /private/tmp/dxt-leave-races.XXXXXX)
# Explicit distinct local test port; never connect to a preexisting service on collision.
port=55438
started=0
cleanup() { if [ "$started" = 1 ]; then pg_ctl -D "$cluster/data" -m fast -w stop >> "$report_dir/server.log" 2>&1; fi; }
trap cleanup EXIT HUP INT TERM
initdb -D "$cluster/data" -U postgres -A trust --locale=C -E UTF8 > "$report_dir/init.log" 2>&1
pg_ctl -D "$cluster/data" -l "$report_dir/server.log" -o "-h 127.0.0.1 -p $port -k $cluster" -w start
started=1
psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE dxt_leave_race_disposable;" -c "COMMENT ON DATABASE dxt_leave_race_disposable IS 'DXT_DISPOSABLE_LEAVE_RACE_DATABASE';" > "$report_dir/bootstrap.log"
psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d dxt_leave_race_disposable -v ON_ERROR_STOP=1 -f "$script_dir/bootstrap.sql" >> "$report_dir/bootstrap.log" 2>&1
if [ "$mode" = benefits ]; then
 sha=2bd5e0c9fc284a49f555055b8393d867d8084fb1
 git -C "$repo" show "$sha:supabase/migrations/20261126045159_leave_benefit_review_apply.sql" > "$cluster/benefit.sql"
 psql -X -w -h 127.0.0.1 -p "$port" -U postgres -d dxt_leave_race_disposable -v ON_ERROR_STOP=1 -f "$cluster/benefit.sql" >> "$report_dir/bootstrap.log" 2>&1
 python3 "$script_dir/run.py" --database dxt_leave_race_disposable --port "$port" --ack-disposable DXT_DISPOSABLE_LEAVE_RACE_DATABASE --benefits-sha "$sha" --benefits-migration "$cluster/benefit.sql" --report "$report_dir/result.json"
else
 python3 "$script_dir/run.py" --database dxt_leave_race_disposable --port "$port" --ack-disposable DXT_DISPOSABLE_LEAVE_RACE_DATABASE --report "$report_dir/result.json"
fi
printf 'Stopped disposable cluster retained for inspection: %s\n' "$cluster"
