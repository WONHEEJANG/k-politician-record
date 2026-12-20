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
| `content/` | **옵시디언 볼트이자 Quartz 콘텐츠 폴더** — 인물 6 · 쟁점 6 · 발언 108 · 비교 14 · 홈 1 = 135노트 |
| `data/quotes.json` | 원본 데이터(인물·쟁점·발언·비교) |
| `scripts/build_vault.py` | `data/quotes.json` → `content/` 볼트 + `quartz/components/home-data.json` 생성 + OG 이미지 갱신 |
| `scripts/make_og.py` | 데이터의 ‘오늘의 한 문장’(최신 발언)으로 `quartz/static/og-image.png`(1200×630) 생성 |
| `quartz/components/pages/Home.tsx` | **홈 탐색 화면**(커스텀 컴포넌트). `Content.tsx`가 slug `index`일 때 렌더 |
| `quartz/static/faces/<id>.jpg` | 4차 얼굴 맵용 인물 얼굴 사진 6장(400×400 크롭 JPEG, 120KB 이하, Wikimedia Commons 자유 라이선스 — 아래 표) |
| `quartz/components/pages/CollectionIndex.tsx` | `/인물/`·`/쟁점/` 카드 인덱스(이름·직함·발언 수·분포·대표 문장 / 쟁점 설명·인물 분포) |
| `quartz/components/pages/404.tsx` | 같은 톤의 404 페이지 |
| `quartz/components/scripts/home.inline.ts` | 홈 인터랙션(얼굴 맵 노드·연결선·쟁점 말풍선·드래그·매트릭스·타임라인·검색·월별 히트 스트립·기간 범위·전과 후·지도·URL 쿼리 공유) |
| `quartz/components/styles/home.scss` | 홈 전용 스타일 |
| `quartz/components/TopNav.tsx` | 노트 페이지 상단 공통 내비게이션 |
| `quartz/styles/custom.scss` | 종이·잉크 팔레트, 노트 페이지(발언·비교·쟁점·인물) 타이포 |
| `quartz.config.ts`, `quartz.layout.ts` | 사이트 설정(폰트·색·그래프·검색·푸터 면책 한 줄) |
| `firebase.json`, `.firebaserc` | Firebase Hosting 배포 설정 |

## 홈 탐색 화면 (4차 — 얼굴 맵)

홈(`/`)은 Quartz 기본 아티클 대신 `Home.tsx`가 그리는 탐색 화면입니다. 데이터는 빌드 시점에
`quartz/components/home-data.json`으로 생성되어 SSR HTML에 그대로 실리고, 같은 JSON으로 클라이언트
인터랙션이 동작합니다.

1. **첫 화면 = 얼굴 맵** — 얇은 상단 바(사이트명·구역 이동·검색·다크 토글) 아래, 정치인 6명의 얼굴 사진 노드가 놓인 인터랙티브 맵.
   - **얼굴 노드** — 원형 사진 + 당 색 테두리: 더불어민주당(김민석·한병도·정청래) 파랑 `#004EA2`, 국민의힘(장동혁·정점식) 빨강 `#E61E2B`, 무소속(한동훈) 먹색 점선 이중 링. 이름·직함은 사진 아래 작은 라벨.
   - **연결선(14개, 데이터에서 계산)** — 굵은 실선: 여야 인물이 같은 날 같은 쟁점에 대해 한 발언 3회 이상(`clash`, 4개) · 가는 실선: 같은 당(`party`, 4개) · 점선: 그 밖의 여야 교차 1~2회(`cross`, 6개). 선 위에 상위 쟁점 라벨(예: `추경 · 사법개혁 +2`). 선이나 라벨을 누르면 그 쟁점이 열림.
   - **노드 클릭** — 오른쪽 패널(모바일은 아래 시트)에 그 인물의 발언 18개, 사진 출처·노트 링크. 노드를 끌어 위치를 옮기면 선·라벨도 따라 움직임(마우스).
   - **쟁점 필터** — 상단 칩을 고르면 그 쟁점에 대한 각 인물의 최신 발언이 노드 옆 말풍선으로 뜨고, 관련 선만 진하게 남음. 패널에는 6명의 해당 쟁점 발언 18개가 인물별로 열림.
   - **기본 패널** — ‘오늘의 한 문장’(데이터의 최신 발언, OG 이미지와 같은 문장)과 인물 6명 바로가기.
   - **사진 출처** — 지도 아래 footer에 6명 저작자·라이선스, 인물 패널·인물 노트에도 각각 표기(아래 표).
2. **인물 × 쟁점 매트릭스** — 6×6(모든 칸 발언 3개), 칸을 누르면 그 칸의 발언이 패널에 펼쳐지고 타임라인이 필터됨
3. **발언 타임라인** — 월별 히트 스트립(달을 누르거나 드래그해 기간 범위 선택), 시작~끝 달 선택, 월별 구분, 큰 세리프 직접 인용 카드, 인물·쟁점 칩, 검색 필터, 최신 발언 강조
   - 칩·히트 스트립·매트릭스 숫자는 현재 다른 필터와 조합했을 때의 결과 수 미리보기로 바뀌고, 기간 컨트롤 옆에 기간별 결과 수가 표시됩니다.
4. **전과 후** — 비교 14쌍을 탭으로 골라 앞선 발언 ↔ 뒤따른 발언을 날짜 간격과 함께 나란히
5. **말의 지도** — SVG + d3-force 지도. 쟁점(보라)·인물(초록) 허브와 발언(회청) 노드, 클릭 시 패널, 드래그,
   발언 노드 끄기, 크게 보기(Esc 닫기)
6. **필터 공유** — 필터 상태를 주소에 반영(`/?p=김민석&t=추경·국민배당&m=2026-06~2026-09&q=…`). `m`은 한 달이면 `YYYY-MM`, 기간이면 `YYYY-MM~YYYY-MM`. 링크를 열면 같은 필터가 적용되고(맵 노드 선택·패널까지), 노트에 갔다가 홈으로 돌아와도(SPA 이동) 마지막 필터가 유지됩니다(탭 sessionStorage).
7. **인물·쟁점 모아보기** — `/인물/`·`/쟁점/` 카드 인덱스, 공유용 OG 이미지(`quartz/static/og-image.png`)

노트 페이지(발언·인물·쟁점·비교)는 같은 상단 내비게이션과 종이·잉크 톤을 쓰며, 발언 노트는 제목을
짧은 표제로 보여 주고 직접 인용을 큰 세리프로 띄웁니다.

### 사진 출처·라이선스 (4차 얼굴 맵)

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
- 그래프 색은 인물(초록 계열) · 쟁점(보라 계열) · 발언(회청색) 세 가지 구분만 씁니다. 단, 4차 얼굴 맵의 얼굴 테두리·같은 당 선은 원희 님이 명시한 시각 요소로 당을 factual하게 표시할 뿐(민주당 파랑 `#004EA2`, 국민의힘 빨강 `#E61E2B`, 무소속 먹색) 평가·점수·우열에는 쓰지 않습니다.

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
