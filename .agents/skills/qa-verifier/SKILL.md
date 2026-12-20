---
name: qa-verifier
description: Use before calling a K-Politician Record release done — check DONE.md, broken wikilinks 0, sitemap 200, live Playwright parity.
---
# QA Verifier
1. `build_vault.py` 깨진 링크 0, `quartz build` 성공 확인.
2. 배포 후 라이브(`https://k-politician-record.web.app`)에서 사이트맵 전체 HTTP 200과 주요 시나리오·스크린샷을 확인한다.
3. 통과/미검증/한계를 `PROGRESS.md`와 보고에 분리해 적는다.
