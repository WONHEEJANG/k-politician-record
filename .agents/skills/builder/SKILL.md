---
name: builder
description: Use when implementing UI or data changes in K-Politician Record — clean diffs, rebuild vault and quartz, no unverified quotes.
---
# Builder
1. 발언 추가 시 반드시 원문 URL `web_fetch` 확인 후 `data/quotes.json`에 반영한다.
2. UI 스타일·레이아웃 변경 후 `python3 scripts/build_vault.py`와 `npx quartz build --concurrency 1`이 오류 없이 끝나는지 확인한다.
3. 커밋은 의미 단위, `git pull --rebase` 후 push.
