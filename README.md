# K-Politician Record

언론 보도에 인용된 국내 주요 정당 정치인의 공개 발언을 **원문 그대로** 정리한 공개 기록.
옵시디언 볼트(`content/`)와 Quartz 4 정적 사이트가 한 저장소에 들어 있습니다.

- 공개 주소: <https://k-politician-record.web.app>
- 호스팅: Firebase Hosting — 프로젝트 `gen-lang-client-0634356974`, 사이트 `k-politician-record`
- 저장소: GitHub 저장소 `WONHEEJANG/k-politician-record` (볼트·소스 보관용)

> 언론 보도에 인용된 공개 발언을 원문 그대로 정리한 아카이브. 오류·정정은 요청해 주세요.

## 구성

| 경로 | 내용 |
| --- | --- |
| `content/` | **옵시디언 볼트이자 Quartz 콘텐츠 폴더** — 인물 22 · 쟁점 6 · 키워드 15 · 발언 267 · 비교 40 · 홈 1 = 351노트 + 별도 탐색 페이지 4(`매트릭스`·`타임라인`·`전과 후`·`지도`) |
| `data/quotes.json` | 원본 데이터(인물·쟁점·키워드·발언·비교) |
| `scripts/build_vault.py` | `data/quotes.json` → `content/` 볼트 + `quartz/components/home-data.json` 생성 + OG 이미지 갱신 |
| `scripts/make_og.py` | 데이터의 ‘오늘의 한 문장’(최신 발언)으로 `quartz/static/og-image.png`(1200×630) 생성 |
| `quartz/components/pages/Home.tsx` | **홈 화면(6차 구조·7차 스타일·10차 22명 무대)**(커스텀 컴포넌트) — 가운데 키워드 구름 15개 + 좌우 3열에 정치인 22명 얼굴. `Content.tsx`가 slug `index`일 때 렌더 |
| `quartz/components/pages/HomeChrome.tsx` | 홈·탐색 페이지 공용 상단 바(`HomeTop`), 하단 링크·사진 출처(`HomeFoot`), 데이터 타입·헬퍼 |
| `quartz/components/pages/Explore.tsx` | 별도 탐색 페이지 4종 — `/매트릭스`(인물 22 × 키워드 15, 가로 스크롤)·`/타임라인`·`/전과-후`·`/지도` |
| `quartz/static/faces/<id>.jpg` | 얼굴 링용 인물 얼굴 사진 22장(400×400 크롭 JPEG, 120KB 이하, Wikimedia Commons 자유 라이선스 — 아래 표) |
| `quartz/components/pages/CollectionIndex.tsx` | `/인물/`·`/쟁점/` 카드 인덱스(이름·직함·발언 수·분포·대표 문장 / 쟁점 설명·인물 분포) |
| `quartz/components/pages/404.tsx` | 같은 톤의 404 페이지 |
| `quartz/components/scripts/home.inline.ts` | 홈·탐색 인터랙션(키워드 클릭 → 선·인용 말풍선·사람별 발언 펼침, 사람 펼침, 검색, 매트릭스·타임라인·전과 후·지도, URL 쿼리 공유) |
| `quartz/components/styles/home.scss` | 홈 전용 스타일 |
| `quartz/components/TopNav.tsx` | 노트 페이지 상단 공통 내비게이션 |
| `quartz/styles/custom.scss` | 종이·잉크 팔레트, 노트 페이지(발언·비교·쟁점·인물) 타이포 |
| `quartz.config.ts`, `quartz.layout.ts` | 사이트 설정(폰트·색·그래프·검색·푸터 면책 한 줄) |
| `firebase.json`, `.firebaserc` | Firebase Hosting 배포 설정 |

## 홈 탐색 화면 (6차 구조 · 7차 인쇄 신문 스타일 · 8차 보정 · 10차 얼굴 22명)

홈(`/`)은 Quartz 기본 아티클 대신 `Home.tsx`가 그리는 탐색 화면입니다. 데이터는 빌드 시점에
`quartz/components/home-data.json`으로 생성되어 SSR HTML에 그대로 실리고, 같은 JSON으로 클라이언트
인터랙션이 동작합니다.

1. **첫 화면 = 가운데 키워드 구름 + 좌우에 얼굴 22명** — 상단 바(사이트명·탐색 내비·검색·다크 토글) 아래,
   화면 한가운데에 **키워드 15개가 발언 수에 비례하는 글자 크기로 모인 구름**이 있고, 정치인 22명의 얼굴이 그 좌우를 3열씩 감쌉니다.
   - **키워드 구름** — `대법원장 탄핵`(45) · `검찰개혁`(41) · `AI`(35) · `사전투표·선관위`(33) · `반도체`(33) · `예산`(33) · `부동산`(31) · `사법개혁`(26) · `종부세`(26) · `선거제도`(21) · `추경`(19) · `국민배당`(14) · `공수처·특검`(13) · `개헌`(9) · `대미투자`(5). 글자 크기는 `11 + √(발언 수) × 5.6`px(21~45px, 신문 헤드라인식 극단 대비)로, 각 단어 옆에 작은 발언 수가 붙습니다. 가장 큰 키워드는 기본 ‘현재 키워드’로 진한 글씨입니다.
   - **얼굴 노드 22명 (데스크톱 84px · 모바일 58px)** — 원형 사진 + 두꺼운 당 색 링(사진은 흑백, 호버·선택·연결 시 컬러): 더불어민주당 파랑 `#004EA2`(김민석·박찬대·한병도·진성준·정청래·박지원·이언주·정동영·김부겸), 조국혁신당 `#0073CF`(조국·황운하), 국민의힘 빨강 `#E61E2B`(장동혁·김기현·정점식·오세훈·안철수·나경원·양향자·김태흠), 개혁신당 주황 `#FF7210`(이준석·천하람), 무소속 먹색 점선(한동훈). 데스크톱은 왼쪽 3열(안쪽 21.8%·가운데 13.4%·바깥 5%)에 민주당·조국혁신당 11명, 오른쪽 3열(78.2%·86.6%·95%)에 국민의힘·개혁신당·무소속 11명이 4줄을 채우고, 모바일은 좌우 열 7명씩 + 위 가운데 3명 + 아래 가운데 두 줄 5명입니다.
   - **첫 상태** — 클릭 전에는 선·말풍선·목록 없이 키워드 구름과 얼굴 22명만 조용히 보입니다(설명문 없음).
2. **키워드 클릭 → 연결·말풍선·발언 목록** — 키워드를 누르면 그 단어가 먹색 박스로 반전되고,
   - 키워드에서 그 키워드에 대해 **말한 사람들**에게만 먹색 선이 뻗습니다(당 색은 얼굴 링에만)(22명 중 말한 사람 수만큼; 말한 사람이 없는 인물은 흐리게).
   - 말한 사람마다 얼굴 아래에 그 키워드에 대한 **최신 원문 인용 한 문장**(날짜·추가 발언 수 `+n`) 말풍선이 붙습니다.
   - 아래에 **사람별 발언 목록**이 펼쳐집니다. 각 사람은 이름·직함·발언 수와 최신 발언 한 문장을 보여 주고,
     얼굴·말풍선·이름을 누르면 그 사람의 해당 키워드 **발언 전체**(원문·맥락·기사 링크·발언 노트 링크)와
     인물·키워드 노트 링크가 펼쳐집니다.
   - 같은 키워드를 다시 누르거나 Esc·무대의 빈 곳·바깥을 누르면 접힙니다. 다른 키워드를 누르면 그 키워드로 바로 바뀝니다.
   - 모바일 390에서도 키워드 구름과 얼굴 22명이 세로 무대(390×820) 안에 들어오고(스크롤 가능), 탭하면 선·아래 발언 목록이 열립니다(말풍선은 좁은 화면에서 생략하고 아래 목록이 같은 인용을 보여 줍니다).
3. **검색** — 상단 검색창(`/` 키로 포커스)에 입력하면 무대가 접히고 검색 결과(최대 12건 + 전체 건수)가
   마스트헤드 바로 아래 첫 화면에 나타나며, ‘타임라인에서 다 보기’로 전체 결과를 이어 봅니다.
   Esc·지우기로 검색어를 비우면 원래 홈으로 돌아옵니다. 홈 검색어는 `?q=`로 공유됩니다.
4. **별도 탐색 페이지** — 상단 내비와 탐색 탭으로 이동합니다.
   - `/매트릭스` — 인물 22 × 키워드 15(발언이 있는 칸에 숫자, 빈칸 허용) 가로 스크롤 표(인물 첫 열은 왼쪽 고정), 칸을 누르면 그 발언이 옆 패널에 열림
   - `/타임라인` — 월별 히트 스트립·기간 범위·인물 22명·쟁점 칩·검색 필터, 월별 타임라인(267개, 2024년 2월~2026년 12월), 최신 발언 강조
   - `/전과-후` — 비교 40쌍을 탭으로 골라 앞선 발언 ↔ 뒤따른 발언을 날짜 간격과 함께 나란히
   - `/지도` — SVG + d3-force 말의 지도(쟁점·인물·발언 노드, 클릭 패널, 드래그, 발언 노드 끄기, 크게 보기)
5. **URL 공유** — 홈에서 키워드를 열면 `/?t=대법원장+탄핵`, 사람을 펼치면 `&p=김민석`이 붙고,
   링크를 열면 그 키워드가 열리고 그 사람이 펼쳐집니다(예: `/?t=국민배당&p=안철수`). 타임라인 필터는 `/타임라인?p=…&t=…&m=2026-06~2026-09&q=…`
   (`m`은 한 달이면 `YYYY-MM`, 기간이면 `YYYY-MM~YYYY-MM`)로 공유되고, SPA 이동 중 마지막 필터는 sessionStorage에 유지됩니다.
6. **인물·쟁점·키워드 모아보기** — `/인물/`·`/쟁점/`·`/키워드/` 카드 인덱스, 공유용 OG 이미지(`quartz/static/og-image.png`).
   기존 노트 URL은 그대로 살아 있습니다.

노트 페이지(발언·인물·쟁점·키워드·비교)는 같은 상단 내비게이션과 종이·잉크 톤을 쓰며, 발언 노트는 제목을
짧은 표제로 보여 주고 직접 인용을 큰 세리프로 띄웁니다.

### 7차 — 인쇄 신문·아카이브 스타일 재디자인

구조·기능·데이터는 6차 그대로 두고 비주얼만 전면 교체했습니다. 종이 미색(`#f7f3ea`) 괘선 배경,
먹색 헤어라인 룰, 큰 세리프 제호 마스트헤드(이중 룰 섹션 인덱스 바), 키워드 구름은 세리프 900
헤드라인(호버 형광펜·선택 시 먹색 반전), 얼굴은 당 색 링 + 흑백→컬러, 이름표는 신문 캡션식,
인용 말풍선은 이중 룰 박스입니다. 파스텔 카드·알약 라운드·그라데이션·그림자는 걷어냈고,
탐색·노트 페이지와 다크 모드(먹색 반전)도 같은 언어를 씁니다.
말풍선은 128×59px로 줄이고 얼굴 행 간격을 넓혀(20/50/80%), 1440×900에서 전 키워드 클릭 시
얼굴·활성 키워드·말풍선끼리 겹침 0을 실측했습니다.

### 8차 — 낮은 뷰포트·검색·노트 스크롤·모바일 보정

- 낮은 창(1366×768·1440×820)에서도 무대 최소 너비를 보장해 말풍선 겹침 0(세로 스크롤 허용).
- 홈 검색 중에는 무대를 접어 결과가 첫 화면에 바로 보입니다.
- 노트 페이지가 로드 직후 스크롤된 상태로 열리던 문제(Explorer 활성 항목 `scrollIntoView`)를
  고쳐 제목부터 보입니다.
- 모바일 390에서 키워드 탭 영역 최소 32px·글자 최소 14px, 직함 최소 11px,
  `/매트릭스` 인물 첫 열 왼쪽 고정.

### 9차 — 사람 ↔ 키워드 양방향 필터 · 연결선 정리 · 모바일 하단 패널

- 얼굴을 누르면 인물 기준(그 사람이 말한 키워드만 형광펜, 아래 패널에 그 사람 발언), 키워드를 누르면 키워드 기준으로 동작합니다.
- 하단 패널 머리의 `{이름} 전체 기록 →`·`키워드 노트 →` 링크를 밑줄 대신 화면과 같은 잉크 테두리 알약 버튼으로 정리했습니다(10차에서 마감).

### 10차 — 인물 22명·과거 발언(2024~2025) 확장 · 얼굴 22명 무대 · 하단 링크 마감

- **인물 14 → 22명**: 박지원·이언주·정동영·김부겸(더불어민주당), 나경원·양향자·김태흠(국민의힘), 황운하(조국혁신당) 8명을 더했습니다. 얼굴 사진은 모두 Wikimedia Commons 자유 라이선스 원본에서 400×400으로 크롭했습니다(아래 표).
- **발언 171 → 267개**: 2024년 8개·2025년 68개·2026년 191개. 14명 기존 인물과 신규 8명 모두에 2024~2025년 발언을 보강해 `2024-02-26 ~ 2026-12-20` 범위의 타임라인이 됐습니다.
- **전과 후 17 → 40쌍**: 같은 인물·같은 쟁점의 과거↔현재(또는 앞선↔뒤따른) 발언을 날짜 간격과 함께 나란히 둡니다(최대 858일 간격). 같은 인물·쟁점에 비교가 두 쌍 이상이면 파일명 뒤에 앞선 발언 날짜를 붙여 구분합니다(`scripts/build_vault.py`).
- **22명 무대**: 데스크톱(1440×900)은 얼굴 84px·좌우 3열 × 4줄·행 간격 24.87%, 무대 비율 1200/812, 말풍선 96px(구름과 26px 이상 여백). 모바일(390×844)은 무대 390×820에 좌우 열 7명 + 가운데 5명, 모바일 키워드 글자는 `clamp(14px, fs×0.5, 25px)`로 줄였습니다. 직함이 긴 조국·정동영은 모바일 이름표만 96px로 넓혀 두 줄에 넣습니다.
- **9차 마감**: 데스크톱에서 인물을 골라도 말풍선이 키워드 구름 상단에 붙지 않도록(구름 왼쪽 경계와 26px 이상, 아래 줄 얼굴과 겹침 0), `{이름} 전체 기록 →` 링크를 알약 버튼으로 다듬었습니다.
- 실측 검증(Playwright): 1440×900·390×844에서 초기·키워드 15개 각각·인물 22명 각각 상태 모두 얼굴↔얼굴·이름표↔이름표·이름표↔얼굴·말풍선↔얼굴/이름표/키워드 겹침 0, 무대 밖 이탈 0, 가로 넘침 0, 콘솔 에러 0.

### 사진 출처·라이선스 (얼굴 링 22명 — 6차 14명 + 10차 8명)

모두 Wikimedia Commons의 해당 인물 실제 사진 파일을 받아 얼굴 중심 400×400 JPEG로 크롭·축소(120KB 이하)한 것입니다.

| 인물 | 파일 (`quartz/static/faces/`) | Commons 원본 | 저작자 | 라이선스 |
| --- | --- | --- | --- | --- |
| 김민석 | `kim.jpg` | [Kim Min-seok in April 2026.jpg](https://commons.wikimedia.org/wiki/File:Kim_Min-seok_in_April_2026.jpg) | Saeima | CC BY-SA 4.0 |
| 한병도 | `hanb.jpg` | [Han Byung-do's Portrait (2026.5).jpg](https://commons.wikimedia.org/wiki/File:Han_Byung-do%27s_Portrait_(2026.5).jpg) | 델리민주 [더불어민주당] | CC BY 4.0 |
| 정청래 | `jeongcr.jpg` | [Jung Chung-rae's Portrait (2026.6).png](https://commons.wikimedia.org/wiki/File:Jung_Chung-rae%27s_Portrait_(2026.6).png) | 델리민주 [더불어민주당] | CC BY 4.0 |
| 장동혁 | `jang.jpg` | [Jang Dong-hyeok's Portrait (2026.5).png](https://commons.wikimedia.org/wiki/File:Jang_Dong-hyeok%27s_Portrait_(2026.5).png) | 국민의힘TV | CC BY 4.0 |
| 정점식 | `jeong.jpg` | [Jeong Jeom-sig 20240516.jpg](https://commons.wikimedia.org/wiki/File:Jeong_Jeom-sig_20240516.jpg) | 제주특별자치도청 | KOGL 제1유형(출처 표시) |
| 한동훈 | `hanhd.jpg` | [Han dong hoon 2026.png](https://commons.wikimedia.org/wiki/File:Han_dong_hoon_2026.png) | 엠바고 | CC BY 4.0 |
| 이준석 | `ljs.jpg` | [Lee Jun-seok's Portait (2024.11) (cropped).jpg](https://commons.wikimedia.org/wiki/File:Lee_Jun-seok%27s_Portait_(2024.11)_(cropped).jpg) | 대한민국 국회 | KOGL 제1유형(출처 표시) |
| 조국 | `cho.jpg` | [Cho Kuk's Portrait (2024.12).jpg](https://commons.wikimedia.org/wiki/File:Cho_Kuk%27s_Portrait_(2024.12).jpg) | Korea Newswire (뉴스1) | CC BY 3.0 |
| 오세훈 | `oh.jpg` | [오세훈 서울시장 (cropped).jpg](https://commons.wikimedia.org/wiki/File:%EC%98%A4%EC%84%B8%ED%9B%88_%EC%84%9C%EC%9A%B8%EC%8B%9C%EC%9E%A5_(cropped).jpg) | 서울특별시 | CC BY 4.0 |
| 천하람 | `cheon.jpg` | [천하람.jpg](https://commons.wikimedia.org/wiki/File:%EC%B2%9C%ED%95%98%EB%9E%8C.jpg) | 해당 저작자(Commons 파일) | CC BY 3.0 |
| 박찬대 | `park.jpg` | [Park Chan-dae's Portrait (2024).jpg](https://commons.wikimedia.org/wiki/File:Park_Chan-dae%27s_Portrait_(2024).jpg) | 대한민국 국회 | KOGL 제1유형(출처 표시) |
| 진성준 | `jin.jpg` | [Jin Seong-jun 20250416.jpg](https://commons.wikimedia.org/wiki/File:Jin_Seong-jun_20250416.jpg) | 경기도 | KOGL 제1유형(출처 표시) |
| 김기현 | `kimg.jpg` | [Kim Gi-hyeon 2014-07-01.jpg](https://commons.wikimedia.org/wiki/File:Kim_Gi-hyeon_2014-07-01.jpg) | 울산광역시 총무과 | KOGL 제1유형(출처 표시) |
| 안철수 | `ahn.jpg` | [Ahn Cheol-soo April 2025 (crop).png](https://commons.wikimedia.org/wiki/File:Ahn_Cheol-soo_April_2025_(crop).png) | 국민의힘TV | CC BY 3.0 |
| 박지원 | `parkji.jpg` | [Park Ji-won's Portrait (2026.5).png](https://commons.wikimedia.org/wiki/File:Park_Ji-won%27s_Portrait_(2026.5).png) | 델리민주 [더불어민주당] | CC BY 4.0 |
| 이언주 | `eunju.jpg` | [이언주 20231011.jpg](https://commons.wikimedia.org/wiki/File:%EC%9D%B4%EC%96%B8%EC%A3%BC_20231011.jpg) | 서울의소리 Voice of Seoul News | CC BY 3.0 |
| 정동영 | `jdy.jpg` | [Chung Dong-young 20250203.jpg](https://commons.wikimedia.org/wiki/File:Chung_Dong-young_20250203.jpg) | 대한민국 국회 | KOGL 제1유형(출처 표시) |
| 김부겸 | `kbk.jpg` | [Kim Boo-kyum - 20170119 k (cropped).jpg](https://commons.wikimedia.org/wiki/File:Kim_Boo-kyum_-_20170119_k_(cropped).jpg) | 염태희 | CC BY-SA 4.0 |
| 나경원 | `na.jpg` | [Korea Special Olympics Na Kyung-Won 10.jpg](https://commons.wikimedia.org/wiki/File:Korea_Special_Olympics_Na_Kyung-Won_10.jpg) | Republic of Korea | CC BY-SA 2.0 |
| 양향자 | `yang.jpg` | [Yang Hyang-ja's Portrait (2025).jpg](https://commons.wikimedia.org/wiki/File:Yang_Hyang-ja%27s_Portrait_(2025).jpg) | 국민의힘TV | CC BY 3.0 |
| 김태흠 | `kimth.jpg` | [Kim Tae-heum 20230720.jpg](https://commons.wikimedia.org/wiki/File:Kim_Tae-heum_20230720.jpg) | 대전광역시 | KOGL 제1유형(출처 표시) |
| 황운하 | `hwang.jpg` | [황운하 의원.jpg](https://commons.wikimedia.org/wiki/File:%ED%99%A9%EC%9A%B4%ED%95%98_%EC%9D%98%EC%9B%90.jpg) | 서울의소리 Voice of Seoul News | CC BY 3.0 |

사진 메타데이터는 `scripts/build_vault.py`의 `PERSON_PHOTOS`에 있어 빌드마다 `home-data.json`·인물 노트에
출처가 함께 들어갑니다. 사진을 바꿀 때는 같은 표와 `PERSON_PHOTOS`를 함께 갱신하세요.

### 범위(제외)

- 대통령 관련 내용은 이 볼트에서 제외했습니다(인물·발언·비교·노트·링크 모두 미포함).
- 인물 22명: 김민석·박찬대·한병도·진성준·정청래·박지원·이언주·정동영·김부겸(더불어민주당), 조국·황운하(조국혁신당), 장동혁·김기현·정점식·오세훈·안철수·나경원·양향자·김태흠(국민의힘), 이준석·천하람(개혁신당), 한동훈(무소속·전 국민의힘 대표).
- 발언 267개(2024년 8 · 2025년 68 · 2026년 191, 원문 확인한 기사·보도·공식 연설문만), 비교 40쌍, 쟁점 6개, 키워드 15개, 출처 URL 231곳(언론사 72곳).
- 인물 × 키워드 매트릭스에 빈칸을 허용하고, 인물마다 3~22개의 발언을 원문 확인해 싣습니다(2024~2025년 과거 발언 포함).
- 출처 URL 상태 점검(10차): 231개 중 229개 HTTP 200, 한경 1건은 자동 요청 차단(403)으로 web_fetch로 원문 확인, 기존 humblefactory 1건은 응답 없음(이전 회차와 동일).
- 다른 인물의 원문 인용·기사 맥락·기사 제목 안에서 대통령을 가리키는 표현은 **원문 그대로 보존**했습니다(인용문 수정·축약 금지 원칙).

### 중립 원칙

- 기사에 직접 인용된 문구만 원문 그대로 싣고, 수정·축약하지 않습니다.
- 평가·전망·해석을 덧붙이지 않습니다. 비교는 날짜·원문·기사 맥락·출처만 나란히 둡니다.
- 여당·야당은 같은 형식·비중·색으로 다룹니다. 인물 순서는 같은 직책을 번갈아 놓았습니다.
- 그래프 색은 인물(초록 계열) · 쟁점(보라 계열) · 발언(회청색) 세 가지 구분만 씁니다. 단, 홈 얼굴 링의 얼굴 테두리·키워드에서 뻗는 선은 당을 사실대로 표시할 뿐(민주당 `#004EA2`, 국민의힘 `#E61E2B`, 개혁신당 `#FF7210`, 조국혁신당 `#0073CF`, 무소속 먹색 점선) 평가·점수·우열에는 쓰지 않습니다.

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

- 발언이 늘어나면 `scripts/build_vault.py`의 `QUOTE_TITLES`에 발언 ID별 짧은 제목만 추가하면 됩니다. 발언의 `keywords` 배열은 `data/quotes.json`의 `keywords`(id·name·short·desc) 중 하나 이상을 가리켜야 합니다.
- `scripts/make_og.py`는 `data/quotes.json`에서 날짜가 가장 늦은 발언(같은 날이면 id가 큰 순)을 골라
  `quartz/static/og-image.png`를 다시 그립니다. 홈 히어로의 ‘오늘의 한 문장’도 `home-data.json`의 `today`로 같은 발언을 씁니다.
  한글 폰트는 `/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf`·`NotoSerifCJKkr-Regular.ttf`를 씁니다(Pillow 필요).
- 파일명 충돌, 깨진 위키링크가 있으면 스크립트가 즉시 멈추고 알려 줍니다.
- `quartz/components/home-data.json`은 생성 파일이지만 저장소에 함께 커밋해 `npx quartz build`만으로도 빌드되게 둡니다.

## 라이선스

Quartz는 MIT 라이선스(<https://github.com/jackyzha0/quartz>)를 따르며, `LICENSE.txt`를 그대로 포함했습니다.
