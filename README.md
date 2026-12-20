# K-Politician Record

언론 보도에 인용된 국내 주요 정당 정치인의 공개 발언을 **원문 그대로** 정리한 공개 기록.
옵시디언 볼트(`content/`)와 Quartz 4 정적 사이트가 한 저장소에 들어 있습니다.

- 공개 주소: <https://k-politician-record.web.app>
- 호스팅: Firebase Hosting — 프로젝트 `gen-lang-client-0634356974`, 사이트 `k-politician-record`
- 저장소: 비공개 GitHub 저장소 (볼트·소스 보관용)

> 언론 보도에 인용된 공개 발언을 원문 그대로 정리한 아카이브. 오류·정정은 요청해 주세요.

## 구성

| 경로 | 내용 |
| --- | --- |
| `content/` | **옵시디언 볼트이자 Quartz 콘텐츠 폴더** — 인물 6 · 쟁점 6 · 발언 108 · 비교 14 · 홈 1 = 135노트 + 별도 탐색 페이지 4(`매트릭스`·`타임라인`·`전과 후`·`지도`) |
| `data/quotes.json` | 원본 데이터(인물·쟁점·발언·비교) |
| `scripts/build_vault.py` | `data/quotes.json` → `content/` 볼트 + `quartz/components/home-data.json` 생성 + OG 이미지 갱신 |
| `scripts/make_og.py` | 데이터의 ‘오늘의 한 문장’(최신 발언)으로 `quartz/static/og-image.png`(1200×630) 생성 |
| `quartz/components/pages/Home.tsx` | **5차 홈 화면**(커스텀 컴포넌트) — 가운데 큰 키워드 + 둘레에 얼굴 6명. `Content.tsx`가 slug `index`일 때 렌더 |
| `quartz/components/pages/HomeChrome.tsx` | 홈·탐색 페이지 공용 상단 바(`HomeTop`), 하단 링크·사진 출처(`HomeFoot`), 데이터 타입·헬퍼 |
| `quartz/components/pages/Explore.tsx` | 별도 탐색 페이지 4종 — `/매트릭스`·`/타임라인`·`/전과-후`·`/지도` (4차의 매트릭스·타임라인·전과 후·말의 지도를 그대로 보존) |
| `quartz/static/faces/<id>.jpg` | 5차 얼굴 링용 인물 얼굴 사진 6장(400×400 크롭 JPEG, 120KB 이하, Wikimedia Commons 자유 라이선스 — 아래 표) |
| `quartz/components/pages/CollectionIndex.tsx` | `/인물/`·`/쟁점/` 카드 인덱스(이름·직함·발언 수·분포·대표 문장 / 쟁점 설명·인물 분포) |
| `quartz/components/pages/404.tsx` | 같은 톤의 404 페이지 |
| `quartz/components/scripts/home.inline.ts` | 홈·탐색 인터랙션(키워드 클릭 → 선·인용 말풍선·사람별 발언 펼침, 사람 펼침, 검색, 매트릭스·타임라인·전과 후·지도, URL 쿼리 공유) |
| `quartz/components/styles/home.scss` | 홈 전용 스타일 |
| `quartz/components/TopNav.tsx` | 노트 페이지 상단 공통 내비게이션 |
| `quartz/styles/custom.scss` | 종이·잉크 팔레트, 노트 페이지(발언·비교·쟁점·인물) 타이포 |
| `quartz.config.ts`, `quartz.layout.ts` | 사이트 설정(폰트·색·그래프·검색·푸터 면책 한 줄) |
| `firebase.json`, `.firebaserc` | Firebase Hosting 배포 설정 |

## 홈 탐색 화면 (5차 — 키워드 중심)

홈(`/`)은 Quartz 기본 아티클 대신 `Home.tsx`가 그리는 탐색 화면입니다. 데이터는 빌드 시점에
`quartz/components/home-data.json`으로 생성되어 SSR HTML에 그대로 실리고, 같은 JSON으로 클라이언트
인터랙션이 동작합니다.

1. **첫 화면 = 가운데 큰 키워드 + 둘레에 얼굴 6명** — 상단 바(사이트명·탐색 내비·검색·다크 토글) 아래,
   화면 한가운데에 선택된 쟁점 키워드(`대법원장 탄핵`)가 크게 놓이고 정치인 6명의 얼굴이 원형으로 둘러쌉니다.
   - **얼굴 노드** — 원형 사진 + 당 색 테두리: 더불어민주당(김민석·한병도·정청래) 파랑 `#004EA2`, 국민의힘(장동혁·정점식) 빨강 `#E61E2B`, 무소속(한동훈) 먹색 점선 이중 링. 왼쪽에 여당 3명, 오른쪽에 야당 2명·무소속 1명.
   - **다른 키워드 5개** — 가운데 키워드를 뺀 나머지 5개 쟁점이 위쪽에 작은 글자 칩으로 조용히 놓입니다. 칩을 누르면 가운데 키워드가 그 쟁점으로 바뀝니다(열려 있으면 연결·말풍선·발언 목록도 함께 바뀜).
   - **첫 상태** — 클릭 전에는 선·말풍선·목록 없이 키워드와 얼굴만 둘러싼 조용한 화면입니다.
2. **가운데 키워드 클릭 → 연결·발언 펼침** — 키워드를 누르면 키워드가 먹색으로 바뀌고,
   - 키워드에서 얼굴 6명으로 당 색 선이 뻗습니다(짧은 dash 애니메이션, 6개).
   - 각 얼굴 옆에 그 쟁점에 대한 그 사람의 **최신 원문 인용 한 문장**(날짜 포함) 말풍선 카드가 붙습니다(6개).
   - 아래에 **사람별 발언 목록**이 펼쳐집니다. 각 사람은 이름·직함·발언 수(3)와 최신 발언 한 문장을 보여 주고,
     얼굴·말풍선·이름을 누르면 그 사람의 해당 쟁점 **발언 3건 전체**(원문·맥락·기사 링크·발언 노트 링크)와
     인물·쟁점 노트 링크가 펼쳐집니다.
   - 키워드를 다시 누르거나 무대의 빈 곳·바깥을 누르거나 Esc를 누르면 접힙니다. 다른 키워드 칩으로 바꾸면
     연결·말풍선·발언 목록이 그 쟁점으로 바뀝니다.
   - 모바일 390에서도 키워드·얼굴 6개가 첫 화면에 들어오고, 탭하면 선·아래 발언 목록이 열립니다(말풍선 카드는 좁은 화면에서 생략하고 아래 목록이 같은 인용을 보여 줍니다).
3. **검색** — 상단 검색창(`/` 키로 포커스)에 입력하면 홈 아래에 검색 결과(최대 12건 + 전체 건수)가 나타나고,
   ‘타임라인에서 다 보기’로 전체 결과를 이어 봅니다. 홈 검색어는 `?q=`로 공유됩니다.
4. **별도 탐색 페이지** — 첫 화면에서 조밀한 표·설명을 걷어내고, 4차의 네 구역을 상단 내비와 탐색 탭으로 옮겨 그대로 보존했습니다.
   - `/매트릭스` — 인물 × 쟁점 6×6(모든 칸 발언 3개), 칸을 누르면 그 발언 3건이 옆 패널에 열림
   - `/타임라인` — 월별 히트 스트립·기간 범위·인물·쟁점 칩·검색 필터, 월별 타임라인, 최신 발언 강조
   - `/전과-후` — 비교 14쌍을 탭으로 골라 앞선 발언 ↔ 뒤따른 발언을 날짜 간격과 함께 나란히
   - `/지도` — SVG + d3-force 말의 지도(쟁점·인물·발언 노드, 클릭 패널, 드래그, 발언 노드 끄기, 크게 보기)
5. **URL 공유** — 홈에서 키워드를 열면 `/?t=대법원장+탄핵`, 사람을 펼치면 `&p=김민석`이 붙고,
   링크를 열면 그 키워드가 열리고 그 사람이 펼쳐집니다. 타임라인 필터는 `/타임라인?p=…&t=…&m=2026-06~2026-09&q=…`
   (`m`은 한 달이면 `YYYY-MM`, 기간이면 `YYYY-MM~YYYY-MM`)로 공유되고, SPA 이동 중 마지막 필터는 sessionStorage에 유지됩니다.
6. **인물·쟁점 모아보기** — `/인물/`·`/쟁점/` 카드 인덱스, 공유용 OG 이미지(`quartz/static/og-image.png`).
   기존 노트 135개(발언·인물·쟁점·비교)의 URL은 그대로 살아 있습니다.

노트 페이지(발언·인물·쟁점·비교)는 같은 상단 내비게이션과 종이·잉크 톤을 쓰며, 발언 노트는 제목을
짧은 표제로 보여 주고 직접 인용을 큰 세리프로 띄웁니다.

### 사진 출처·라이선스 (5차 얼굴 링)

모두 Wikimedia Commons의 해당 인물 실제 사진 파일을 받아 얼굴 중심 400×400 JPEG로 크롭·축소(120KB 이하)한 것입니다.

| 인물 | 파일 (`quartz/static/faces/`) | Commons 원본 | 저작자 | 라이선스 |
| --- | --- | --- | --- | --- |
| 김민석 | `kim.jpg` | [Kim Min-seok in April 2026.jpg](https://commons.wikimedia.org/wiki/File:Kim_Min-seok_in_April_2026.jpg) | Saeima | CC BY-SA 4.0 |
| 한병도 | `hanb.jpg` | [Han Byung-do's Portrait (2026.5).jpg](https://commons.wikimedia.org/wiki/File:Han_Byung-do%27s_Portrait_(2026.5).jpg) | 델리민주 [더불어민주당] | CC BY 4.0 |
| 정청래 | `jeongcr.jpg` | [Jung Chung-rae's Portrait (2026.6).png](https://commons.wikimedia.org/wiki/File:Jung_Chung-rae%27s_Portrait_(2026.6).png) | 델리민주 [더불어민주당] | CC BY 4.0 |
| 장동혁 | `jang.jpg` | [Jang Dong-hyeok's Portrait (2026.5).png](https://commons.wikimedia.org/wiki/File:Jang_Dong-hyeok%27s_Portrait_(2026.5).png) | 국민의힘TV | CC BY 4.0 |
| 정점식 | `jeong.jpg` | [Jeong Jeom-sig 20240516.jpg](https://commons.wikimedia.org/wiki/File:Jeong_Jeom-sig_20240516.jpg) | 제주특별자치도청 | KOGL 제1유형(출처 표시) |
| 한동훈 | `hanhd.jpg` | [Han dong hoon 2026.png](https://commons.wikimedia.org/wiki/File:Han_dong_hoon_2026.png) | 엠바고 | CC BY 4.0 |

사진 메타데이터는 `scripts/build_vault.py`의 `PERSON_PHOTOS`에 있어 빌드마다 `home-data.json`·인물 노트에
출처가 함께 들어갑니다. 사진을 바꿀 때는 같은 표와 `PERSON_PHOTOS`를 함께 갱신하세요.

### 범위(제외)

- 대통령 관련 내용은 이 볼트에서 제외했습니다: 해당 인물의 발언 8개, 그와 관련된 비교 2쌍, 인물 노트, 모든 링크.
- 남은 인물 6명: 김민석·한병도·정청래(더불어민주당), 장동혁·정점식(국민의힘), 한동훈(무소속·전 국민의힘 대표).
- 남은 발언 108개, 비교 14쌍, 쟁점 6개. 6명 × 6쟁점 36칸이 모두 3건씩으로 채워져 있습니다.
- 다른 인물의 원문 인용·기사 맥락·기사 제목 안에서 대통령을 가리키는 표현은 **원문 그대로 보존**했습니다(인용문 수정·축약 금지 원칙).

### 중립 원칙

- 기사에 직접 인용된 문구만 원문 그대로 싣고, 수정·축약하지 않습니다.
- 평가·전망·해석을 덧붙이지 않습니다. 비교는 날짜·원문·기사 맥락·출처만 나란히 둡니다.
- 여당·야당은 같은 형식·비중·색으로 다룹니다. 인물 순서는 같은 직책을 번갈아 놓았습니다.
- 그래프 색은 인물(초록 계열) · 쟁점(보라 계열) · 발언(회청색) 세 가지 구분만 씁니다. 단, 5차 얼굴 링의 얼굴 테두리·키워드에서 뻗는 선은 원희 님이 명시한 시각 요소로 당을 factual하게 표시할 뿐(민주당 파랑 `#004EA2`, 국민의힘 빨강 `#E61E2B`, 무소속 먹색) 평가·점수·우열에는 쓰지 않습니다.

## 옵시디언에서 열기

이 저장소를 클론한 뒤 옵시디언에서 **`content` 폴더를 볼트로 열기** 하면 됩니다.
`content/.obsidian/graph.json`에 그래프 색 그룹이 들어 있어 그래프 뷰에서 인물·쟁점·발언·비교가 색으로 구분됩니다.
웹 홈은 같은 데이터로 만든 탐색 화면이고, 볼트 노트 자체는 Quartz가 그대로 페이지로 빌드합니다.

## 데이터 갱신·재빌드

```bash
# 1) 원본 데이터를 data/quotes.json에 반영한 뒤 볼트 + 홈 데이터 재생성 (+ OG 이미지 자동 갱신)
python3 scripts/build_vault.py          # OG만 건너뛰려면 --no-og

# 1b) OG 이미지만 따로 다시 만들기
python3 scripts/make_og.py

# 2) Quartz 정적 사이트 빌드 (Node 22+, 의존성은 npm install)
npx quartz build            # → public/

# 3) Firebase Hosting 배포
npx firebase deploy --only hosting:k-politician-record --project gen-lang-client-0634356974
```

- 발언이 늘어나면 `scripts/build_vault.py`의 `QUOTE_TITLES`에 발언 ID별 짧은 제목만 추가하면 됩니다.
- `scripts/make_og.py`는 `data/quotes.json`에서 날짜가 가장 늦은 발언(같은 날이면 id가 큰 순)을 골라
  `quartz/static/og-image.png`를 다시 그립니다. 홈 히어로의 ‘오늘의 한 문장’도 `home-data.json`의 `today`로 같은 발언을 씁니다.
  한글 폰트는 `/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf`·`NotoSerifCJKkr-Regular.ttf`를 씁니다(Pillow 필요).
- 파일명 충돌, 깨진 위키링크가 있으면 스크립트가 즉시 멈추고 알려 줍니다.
- `quartz/components/home-data.json`은 생성 파일이지만 저장소에 함께 커밋해 `npx quartz build`만으로도 빌드되게 둡니다.

## 라이선스

Quartz는 MIT 라이선스(<https://github.com/jackyzha0/quartz>)를 따르며, `LICENSE.txt`를 그대로 포함했습니다.
