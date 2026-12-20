# K-Politician Record

언론 보도에 인용된 국내 주요 정당 정치인의 공개 발언을 **원문 그대로** 정리한 공개 아카이브입니다.
옵시디언 볼트(`content/`)와 Quartz 4 정적 사이트가 한 저장소에 들어 있습니다.

- 공개 주소: <https://k-politician-record.web.app>
- 호스팅: Firebase Hosting — 프로젝트 `gen-lang-client-0634356974`, 사이트 `k-politician-record`
- 저장소: 비공개 GitHub 저장소 (볼트·소스 보관용)

> 이 사이트는 언론 보도에 인용된 공개 발언을 원문 그대로 정리하는 아카이브이며, 특정 정당·인물을 지지하거나 평가하지 않습니다. 오류·정정은 요청해 주세요.

## 구성

| 경로 | 내용 |
| --- | --- |
| `content/` | **옵시디언 볼트이자 Quartz 콘텐츠 폴더** |
| `content/index.md` | 홈 — 안내, 쟁점·인물 인덱스, 범례 |
| `content/인물/` | 인물 노트 6개 — 역할, 관련 쟁점, 발언 목록(시간순) |
| `content/쟁점/` | 쟁점 노트 6개 — 설명, 발언 시점별 비교, 시간순 발언 전체 |
| `content/발언/` | 발언 노트 46개 — 직접 인용, 기사 맥락, 출처, 인물·쟁점 링크 |
| `content/비교/` | 발언 시점별 비교 노트 6개 — 같은 쟁점의 시기별 원문 인용 |
| `content/.obsidian/` | 옵시디언 설정(그래프 색 그룹 `graph.json` 등) |
| `data/quotes.json` | 볼트를 만드는 원본 데이터(기존 미니앱 `data.json`과 같은 형식) |
| `scripts/build_vault.py` | `data/quotes.json` → `content/` 옵시디언 볼트 생성 스크립트 |
| `quartz/` | Quartz 4.5.2 소스 (MIT, <https://github.com/jackyzha0/quartz>) |
| `quartz.config.ts`, `quartz.layout.ts` | 사이트 설정(한국어, 날짜, 그래프, 검색, 백링크, 푸터 면책 문구) |
| `firebase.json`, `.firebaserc` | Firebase Hosting 배포 설정 |

노트 65개 = 홈 1 + 인물 6 + 쟁점 6 + 발언 46 + 비교 6.

### 범위(제외)

- 대통령 관련 내용은 이 볼트에서 제외했습니다: 해당 인물의 발언 8개, 그와 관련된 비교 2쌍, 인물 노트, 모든 링크.
- 남은 인물 6명: 김민석·한병도·정청래(더불어민주당), 장동혁·정점식(국민의힘), 한동훈(무소속·전 국민의힘 대표).
- 남은 발언 46개, 비교 6쌍, 쟁점 6개.
- 다른 인물의 원문 인용·기사 맥락·기사 제목 안에서 대통령을 가리키는 표현은 **원문 그대로 보존**했습니다(인용문 수정·축약 금지 원칙).

### 중립 원칙

- 기사에 직접 인용된 문구만 원문 그대로 싣고, 수정·축약하지 않습니다.
- 평가·전망·해석을 덧붙이지 않습니다. 비교 노트는 날짜·원문·출처만 나란히 두고 "판단을 대신하지 않습니다" 한 줄만 붙입니다.
- 여당·야당은 같은 형식·비중·색으로 다룹니다. 인물 순서는 같은 직책을 번갈아 놓았습니다.
- 그래프 색은 인물(초록 계열) · 쟁점(보라 계열) · 발언/비교(회청색) 세 가지 구분만 씁니다.

## 옵시디언에서 열기

이 저장소를 클론한 뒤 옵시디언에서 **`content` 폴더를 볼트로 열기** 하면 됩니다.
`content/.obsidian/graph.json`에 그래프 색 그룹이 들어 있어 그래프 뷰에서 인물·쟁점·발언·비교가 색으로 구분됩니다.

## 데이터 갱신·재빌드

```bash
# 1) 원본 데이터를 data/quotes.json에 반영한 뒤 볼트 재생성
python3 scripts/build_vault.py

# 2) Quartz 정적 사이트 빌드 (Node 22+, 의존성은 npm install)
npx quartz build            # → public/

# 3) Firebase Hosting 배포
firebase deploy --only hosting:k-politician-record --project gen-lang-client-0634356974
```

발언이 늘어나면 `scripts/build_vault.py`의 `QUOTE_TITLES`에 발언 ID별 짧은 제목만 추가하면 됩니다.
파일명 충돌, 깨진 위키링크가 있으면 스크립트가 즉시 멈추고 알려 줍니다.

## 사이트 기능

- 전역 그래프 뷰(오른쪽 그래프에서 펼치기) — 인물·쟁점 허브 중심, 검색·백링크·목차·태그 페이지
- 한국어 UI/날짜(`ko-KR`), 다크·라이트 모드, 반응형
- 홈·모든 노트 아래에 고정 면책 문구

## 라이선스

Quartz는 MIT 라이선스(<https://github.com/jackyzha0/quartz>)를 따르며, `LICENSE.txt`를 그대로 포함했습니다.
