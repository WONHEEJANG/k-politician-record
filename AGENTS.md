# AGENTS.md — K-Politician Record

한국 정치인 공개 발언 아카이브 (Quartz 4.5.2 정적 사이트 + 옵시디언 볼트).
라이브: https://k-politician-record.web.app · 레포: WONHEEJANG/k-politician-record (main)

## 명령
- 볼트·데이터 빌드: `python3 scripts/build_vault.py` (노트·`home-data.json`·OG 이미지 생성)
- 정적 사이트 빌드: `NODE_OPTIONS=--max-old-space-size=2560 npx quartz build --concurrency 1`
- 로컬 확인: cleanUrls 지원 정적 서버(`/workspace/tmp/krecord-1/serve.py` 방식, 단순 `http.server` 사용 시 clean URL 깨짐)
- 배포: `export PATH=/workspace/tools/node/bin:$PATH && /workspace/.npm/_npx/7750544ccf494d8b/node_modules/.bin/firebase deploy --only hosting:k-politician-record --project gen-lang-client-0634356974`

## 지켜야 할 것
- **중립·원문·출처 원칙**: 대통령(이재명) 제외, 평가·낙인 금지, 모든 발언은 `web_fetch`로 원문을 확인한 직접 인용 + 출처 URL만 `data/quotes.json`에 추가.
- 당 색(민주당 `#004EA2`, 국민의힘 `#E61E2B`, 개혁신당 `#FF7210`, 조국혁신당 `#0073CF`, 무소속 먹색 점선)은 사실 식별용으로만 사용.
- 구조 유지: 홈은 가운데 키워드 구름 + 둘레 얼굴 맵 + 클릭 시 연결선·말풍선·사람별 발언, 탐색 페이지 4종(`/매트릭스` `/타임라인` `/전과-후` `/지도`).
- UI 변경은 Playwright(1440×900 · 390×844)로 확인: 가로 넘침 0, 콘솔 에러 0, 말풍선·얼굴·활성 키워드 겹침 0.
- 긴 작업 전 `docs/agent/DONE.example.md`를 `DONE.md`로 복사해 검증 조건을 적는다.
- 커밋 전 `git status`, push 전 `git pull --rebase`.

## 역할 스킬
- `.agents/skills/architect/SKILL.md` · `builder/SKILL.md` · `ui-reviewer/SKILL.md` · `qa-verifier/SKILL.md`
