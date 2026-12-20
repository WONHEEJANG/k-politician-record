#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-Politician Record — data.json에서 옵시디언 볼트(Quartz content/)를 재생성한다.

사용법:
    python3 scripts/build_vault.py
    python3 scripts/build_vault.py --data data/quotes.json --out content

data/quotes.json(기존 미니앱 data.json과 같은 형식)을 읽어:
  content/index.md
  content/인물/<이름>.md
  content/쟁점/<쟁점>.md
  content/발언/YYYY-MM-DD <인물> <짧은 제목>.md
  content/비교/<인물> <쟁점>.md
  content/.obsidian/graph.json 등
을 새로 쓴다.

- 기존 데이터의 인용문·출처는 그대로 옮기고 새로 지어내지 않는다.
- 대통령 관련 내용(해당 인물의 발언·비교·인물 노트와 그 링크)은 이 볼트에서 제외한다.
- 평가·전망·해석을 덧붙이지 않고, 사실(인용·날짜·출처·맥락)만 정리한다.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)

SITE_NAME = "K-Politician Record"
SITE_DESC_TEMPLATE = "여야 주요 정치인 {p}명의 공개 발언 {n}개를 언론 보도 원문 그대로 모은 기록."
DISCLAIMER = "언론 보도에 인용된 공개 발언을 원문 그대로 정리한 아카이브. 오류·정정은 요청해 주세요."
# 이번 볼트에서 제외할 인물(대통령 관련 내용 전체)
EXCLUDED_PERSON_IDS = {"lee"}

# 홈 매트릭스의 열 머리글에 쓰는 짧은 쟁점 이름
TOPIC_COLS = {
    "judicial": "대법원장 탄핵",
    "election": "사전투표·선관위",
    "realestate": "부동산·종부세",
    "ai": "AI·반도체",
    "fiscal": "추경·국민배당",
    "prosecution": "검찰개혁",
}

# 홈(탐색 화면)이 빌드 시점에 읽는 데이터 파일. build()가 매번 새로 쓴다.
HOME_DATA_PATH = os.path.join(REPO, "quartz", "components", "home-data.json")

# 4차 얼굴 맵 — 인물별 당(색 테두리용)과 얼굴 사진. 사진은 Wikimedia Commons의 자유 라이선스
# 파일을 받아 400×400 얼굴 크롭 JPEG(120KB 이하)로 저장한 것(quartz/static/faces/<id>.jpg).
# 원희 님이 명시한 시각 요소(당 색)로만 쓰고 평가·점수에는 쓰지 않는다.
PERSON_PARTY = {
    "kim": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "hanb": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "jeongcr": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "park": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "jin": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "jang": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "jeong": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "oh": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "kimg": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "ahn": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "ljs": {"party": "개혁신당", "short": "개혁신당", "color": "#FF7210", "cls": "rp"},
    "cheon": {"party": "개혁신당", "short": "개혁신당", "color": "#FF7210", "cls": "rp"},
    "cho": {"party": "조국혁신당", "short": "조국혁신당", "color": "#0073CF", "cls": "rkp"},
    "hanhd": {"party": "무소속", "short": "무소속", "color": "#3B372E", "cls": "ind"},
    # 10차 신규 8명
    "parkji": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "eunju": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "jdy": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "kbk": {"party": "더불어민주당", "short": "민주당", "color": "#004EA2", "cls": "dp"},
    "na": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "yang": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "kimth": {"party": "국민의힘", "short": "국민의힘", "color": "#E61E2B", "cls": "ppp"},
    "hwang": {"party": "조국혁신당", "short": "조국혁신당", "color": "#0073CF", "cls": "rkp"},
}

PERSON_PHOTOS = {
    "kim": {
        "file": "Kim Min-seok in April 2026.jpg",
        "author": "Saeima",
        "license": "CC BY-SA 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Kim_Min-seok_in_April_2026.jpg",
        "date": "2026-04-27",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "hanb": {
        "file": "Han Byung-do's Portrait (2026.5).jpg",
        "author": "델리민주 [더불어민주당]",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Han_Byung-do%27s_Portrait_(2026.5).jpg",
        "date": "2026-05-19",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "jang": {
        "file": "Jang Dong-hyeok's Portrait (2026.5).png",
        "author": "국민의힘TV",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Jang_Dong-hyeok%27s_Portrait_(2026.5).png",
        "date": "2026-05",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "jeong": {
        "file": "Jeong Jeom-sig 20240516.jpg",
        "author": "제주특별자치도청",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Jeong_Jeom-sig_20240516.jpg",
        "date": "2024-05-16",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "jeongcr": {
        "file": "Jung Chung-rae's Portrait (2026.6).png",
        "author": "델리민주 [더불어민주당]",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Jung_Chung-rae%27s_Portrait_(2026.6).png",
        "date": "2026-06-04",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "hanhd": {
        "file": "Han dong hoon 2026.png",
        "author": "엠바고",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Han_dong_hoon_2026.png",
        "date": "2026-06-04",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "ljs": {
        "file": "Lee Jun-seok's Portait (2024.11) (cropped).jpg",
        "author": "대한민국 국회 (National Assembly of South Korea)",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Lee_Jun-seok%27s_Portait_(2024.11)_(cropped).jpg",
        "date": "2024-11-10",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "cho": {
        "file": "Cho Kuk's Portrait (2024.12).jpg",
        "author": "Korea Newswire (뉴스1)",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Cho_Kuk%27s_Portrait_(2024.12).jpg",
        "date": "2024-12-04",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "oh": {
        "file": "오세훈 서울시장 (cropped).jpg",
        "author": "서울특별시 (Seoul Metropolitan Government)",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:%EC%98%A4%EC%84%B8%ED%9B%88_%EC%84%9C%EC%9A%B8%EC%8B%9C%EC%9E%A5_(cropped).jpg",
        "date": "2024-06-24",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "cheon": {
        "file": "천하람.jpg",
        "author": "해당 저작자 (Commons 파일 참조)",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:%EC%B2%9C%ED%95%98%EB%9E%8C.jpg",
        "date": "2023-02-22",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "park": {
        "file": "Park Chan-dae's Portrait (2024).jpg",
        "author": "대한민국 국회 (National Assembly of South Korea)",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Park_Chan-dae%27s_Portrait_(2024).jpg",
        "date": "2024-10-04",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "jin": {
        "file": "Jin Seong-jun 20250416.jpg",
        "author": "경기도 (Gyeonggi Province)",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Jin_Seong-jun_20250416.jpg",
        "date": "2025-04-16",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "kimg": {
        "file": "Kim Gi-hyeon 2014-07-01.jpg",
        "author": "울산광역시 총무과",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Kim_Gi-hyeon_2014-07-01.jpg",
        "date": "2014-07-01",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "ahn": {
        "file": "Ahn Cheol-soo April 2025 (crop).png",
        "author": "국민의힘TV",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Ahn_Cheol-soo_April_2025_(crop).png",
        "date": "2025-04-26",
        "edit": "얼굴 크롭·400×400 축소",
    },
    # 10차 신규 8명
    "parkji": {
        "file": "Park Ji-won's Portrait (2026.5).png",
        "author": "델리민주 [더불어민주당]",
        "license": "CC BY 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Park_Ji-won%27s_Portrait_(2026.5).png",
        "date": "2026-05",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "eunju": {
        "file": "이언주 20231011.jpg",
        "author": "서울의소리 Voice of Seoul News",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:이언주_20231011.jpg",
        "date": "2023-10-11",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "jdy": {
        "file": "Chung Dong-young 20250203.jpg",
        "author": "대한민국 국회",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Chung_Dong-young_20250203.jpg",
        "date": "2025-02-03",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "na": {
        "file": "Korea Special Olympics Na Kyung-Won 10.jpg",
        "author": "Republic of Korea",
        "license": "CC BY-SA 2.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Korea_Special_Olympics_Na_Kyung-Won_10.jpg",
        "date": "2013-01-04",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "yang": {
        "file": "Yang Hyang-ja's Portrait (2025).jpg",
        "author": "국민의힘TV",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Yang_Hyang-ja%27s_Portrait_(2025).jpg",
        "date": "2025-04-19",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "kimth": {
        "file": "Kim Tae-heum 20230720.jpg",
        "author": "대전광역시",
        "license": "KOGL 제1유형(출처 표시)",
        "licenseUrl": "https://www.kogl.or.kr/info/licenseType1.do",
        "page": "https://commons.wikimedia.org/wiki/File:Kim_Tae-heum_20230720.jpg",
        "date": "2023-07-20",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "hwang": {
        "file": "황운하 의원.jpg",
        "author": "서울의소리 Voice of Seoul News",
        "license": "CC BY 3.0",
        "licenseUrl": "https://creativecommons.org/licenses/by/3.0/",
        "page": "https://commons.wikimedia.org/wiki/File:황운하_의원.jpg",
        "date": "2022-08-24",
        "edit": "얼굴 크롭·400×400 축소",
    },
    "kbk": {
        "file": "Kim Boo-kyum - 20170119 k (cropped).jpg",
        "author": "염태희",
        "license": "CC BY-SA 4.0",
        "licenseUrl": "https://creativecommons.org/licenses/by-sa/4.0/",
        "page": "https://commons.wikimedia.org/wiki/File:Kim_Boo-kyum_-_20170119_k_(cropped).jpg",
        "date": "2011-12-08",
        "edit": "얼굴 크롭·400×400 축소",
    },
}

# 선 위 쟁점 라벨에 쓰는 짧은 이름
MAP_LINE_TOPIC_LABEL = {
    "judicial": "사법개혁",
    "election": "선거제도",
    "realestate": "부동산",
    "ai": "AI·반도체",
    "fiscal": "추경",
    "prosecution": "검찰개혁",
}


def build_map_edges(persons: list[dict], quotes: list[dict], topics: list[dict]) -> list[dict]:
    """얼굴 맵의 연결선 — 데이터에서만 계산한다.

    - party: 같은 당(가는 실선)
    - clash: 여야 인물이 같은 날 같은 쟁점에 대해 한 발언이 3회 이상(굵은 실선)
    - cross: 그 밖의 여야 인물이 같은 날 같은 쟁점에 대해 한 발언 1~2회(점선)
    각 선에는 쟁점별 횟수를 붙이고, 라벨은 상위 두 쟁점 + 나머지 수로 줄인다.
    """
    import itertools
    from collections import Counter

    topic_order = {t["id"]: i for i, t in enumerate(topics)}
    pids = [p["id"] for p in persons]
    st = {
        pid: {(q["date"], q["topic"]) for q in quotes if q["person"] == pid}
        for pid in pids
    }
    edges: list[dict] = []
    for a, b in itertools.combinations(pids, 2):
        cnt = Counter(t for dt, t in (st[a] & st[b]))
        total = sum(cnt.values())
        same_party = PERSON_PARTY[a]["party"] == PERSON_PARTY[b]["party"]
        if same_party:
            kind = "party"
            tids = [t["id"] for t in topics]
            label = PERSON_PARTY[a]["short"]
        else:
            if total == 0:
                continue
            kind = "clash" if total >= 3 else "cross"
            ordered = sorted(cnt.items(), key=lambda kv: (-kv[1], topic_order[kv[0]]))
            tids = [tid for tid, _ in ordered]
            names = [MAP_LINE_TOPIC_LABEL[tid] for tid, _ in ordered]
            if len(names) <= 2:
                label = " · ".join(names)
            else:
                label = " · ".join(names[:2]) + f" +{len(names) - 2}"
        edges.append(
            {
                "id": f"{a}-{b}",
                "a": a,
                "b": b,
                "kind": kind,
                "count": total,
                "topics": tids,
                "label": label,
                "primary": tids[0] if kind != "party" else "",
            }
        )
    # 굵은 선 → 점선 → 같은 당 순으로 그려 겹치는 선이 뒤로 가게
    rank = {"party": 0, "cross": 1, "clash": 2}
    edges.sort(key=lambda e: (rank[e["kind"]], -e["count"], e["id"]))
    return edges


def slug_of(sub: str, file_base: str) -> str:
    """Quartz slugify와 같은 규칙(공백만 '-'로)으로 노트의 URL slug를 만든다."""
    return sub + "/" + re.sub(r"\s", "-", file_base)

# 화면에 노출하는 인물 순서 — 같은 직책을 여당·야당 번갈아 놓아 비중을 같게 한다.
PERSON_DISPLAY_ORDER = ["kim", "jang", "park", "oh", "hanb", "jeong", "jeongcr", "na", "parkji", "kimg", "jin", "ahn", "eunju", "kimth", "jdy", "yang", "cho", "hwang", "ljs", "cheon", "kbk", "hanhd"]

# 발언 노트 파일명에 쓸 짧은 제목(날짜·인물과 함께 파일명이 된다). 원문 인용을 압축한 표제.
QUOTE_TITLES = {
    "lee-01": "노코멘트 의견 없다",
    "lee-02": "내란 규명 되돌아볼 때",
    "lee-03": "선관위 원포인트 개헌",
    "lee-04": "여야 합의가 대전제",
    "lee-05": "핵심 지역 집값 하락",
    "lee-06": "부동산 세금은 투기 교정",
    "lee-07": "3500억달러 대미 투자",
    "lee-08": "보완수사는 최소한만",
    "kim-01": "위법 덩어리 대법원장",
    "kim-02": "선관위 외부 견제와 감시",
    "kim-03": "선관위 개혁 논의 동참",
    "kim-04": "부동산 정책 일관성",
    "kim-05": "국민배당 K-보너스 검토",
    "kim-06": "확정적으로 말한 것은 아니다",
    "kim-07": "초과세수로 국민 소득 늘려야",
    "kim-08": "반도체 전국 확산 프로젝트",
    "kim-09": "보완수사권 폐지 정부 입장 최종 정리",
    "kim-10": "검찰청 시대 막 내려",
    "kim-11": "역사적 사명감으로 무거운 결단",
    "kim-12": "헌정질서 지켜야 할 책임을 져버렸다",
    "kim-13": "권역마다 가장 잘할 수 있는 산업",
    "kim-14": "매우 신중하게 접근해야",
    "kim-15": "대미 투자는 외교이자 경제안보",
    "hanb-01": "탄핵 대상은 조희대 한 사람",
    "hanb-02": "수장 개인의 헌법적 책임",
    "hanb-03": "사전투표 폐지는 억지 주장",
    "hanb-04": "선관위 제도 원점 재검토",
    "hanb-05": "예산 늦추면 민생도 늦어진다",
    "hanb-06": "검찰개혁에 타협 없다",
    "hanb-07": "메가프로젝트 국가 전략 사업",
    "hanb-08": "윤석열 정권처럼 일하지 않았다",
    "hanb-09": "당청 간 엇박자는 없다",
    "hanb-10": "예산이라는 큰 산을 넘었으니",
    "hanb-11": "악질적 흑색선전에 법적 대응",
    "hanb-12": "범죄자 천국이 될 리 없고",
    "hanb-13": "사법부의 수장은 무엇을 했느냐",
    "jang-01": "방탄 탄핵",
    "jang-02": "실무진 의견과 사전투표 폐지",
    "jang-03": "사전투표 폐지 적극 추진",
    "jang-04": "집값 올려놓고 세금 뜯어가",
    "jang-05": "종부세 찔끔 완화",
    "jang-06": "일자리이지 배당이 아니다",
    "jang-07": "대미투자 460조원 넘는다",
    "jang-08": "검찰 해체는 범죄자 천국",
    "jang-09": "오로지 탈옥부만 있을 뿐",
    "jang-10": "즉각 기각 결정을 내리기 바란다",
    "jang-11": "기업의 사활이 걸린 프로젝트",
    "jang-12": "자꾸 구미를 외면하고 있다",
    "jang-13": "100조원 넘는 쌈짓돈",
    "jang-14": "24일 뒤면 검찰청이 사라진다",
    "jeong-01": "사법부와 헌법을 탄핵",
    "jeong-02": "권력이 내미는 노비문서",
    "jeong-03": "개헌보다 특검",
    "jeong-04": "106조 빚 내서 104조 저축",
    "jeong-05": "분노를 포퓰리즘으로 무마",
    "jeong-06": "호남 반도체 속도전 들러리",
    "jeong-07": "수사 시스템 사망 선고",
    "jeong-08": "신속하게 결론을 내려달라",
    "jeong-09": "사전선거제도 전면 폐지",
    "jeong-10": "총선에서 살려달라는 뒤늦은 연기",
    "jeong-11": "종부세 반란 쇼 4일천하",
    "jeong-12": "관치개입 자백 발언",
    "jeong-13": "검찰 보완수사권 완전 폐지",
    "hanhd-01": "KGB 스탈린식 공소장",
    "hanhd-02": "민주공화정에 대한 공격",
    "hanhd-03": "조기축구나 해야지",
    "hanhd-04": "사전투표 폐지 오랜 생각",
    "hanhd-05": "득보다 실이 큰 제도",
    "hanhd-06": "규제 일관성에 대한 신뢰",
    "hanhd-07": "정부 신뢰와 널뛰기 정책",
    "hanhd-08": "보완수사권 폐지와 핑퐁 지옥",
    "hanhd-09": "선관위 무능은 부패",
    "hanhd-10": "더 걷어놓고 다시 나눠주며 생색",
    "hanhd-11": "정치가 아니라 산업의 논리로",
    "hanhd-12": "이전투구는 당신들끼리",
    "hanhd-13": "미래세대에 큰 짐을 지우는 착취",
    "hanhd-14": "예산안과 미래대응기금 전면 재검토",
    "hanhd-15": "내일부터 지옥문이 열린다",
    "jeongcr-01": "매불쇼 탄핵 인용 발언",
    "jeongcr-02": "탄핵 인용 취지 해명",
    "jeongcr-03": "부정선거론과 민심의 괴리",
    "jeongcr-04": "못 할 것 없다",
    "jeongcr-05": "보완수사권 완전 폐지가 정답",
    "jeongcr-06": "미래대응기금보다 현재대응기금",
    "jeongcr-07": "부동산 감독원 설립",
    "jeongcr-08": "서남권 클러스터 핵심동력",
    "jeongcr-10": "부정선거 음모론은 반헌법적",
    "jeongcr-11": "실거주 우대정책은 지켜져야",
    "jeongcr-12": "호남 기업 제품을 쓰도록 해야",
    "jeongcr-13": "주식으로 도탄에 빠진 국민들의 눈물",
    "jeongcr-14": "검찰 독점적 권력 역사 뒤안길로",
    "kim-16": "원포인트 개헌 본격 논의",
    "kim-17": "종부세 공제 조정 깊은 숙의",
    "kim-18": "일단 폐지하고 보완책 찾는 불가피성",
    "hanb-14": "특검 결과에 승복하라",
    "hanb-15": "신축 매입임대로 공급 공백 메워",
    "hanb-16": "AI 패권 확보 여당 뒷받침",
    "hanb-17": "과감한 증액 필요성",
    "hanb-18": "타협하면 검찰권력 본질 그대로",
    "jang-15": "선관위 해체 수준 개혁",
    "jang-16": "대출 총량규제 보호 장치",
    "jang-17": "추경예산 냄새를 피우고 있다",
    "jang-18": "검찰 해체 원점 재검토",
    "jeong-14": "흐지부지 넘겨서는 안 된다",
    "jeong-15": "사실상 징벌적 증세",
    "jeong-16": "정치 이벤트로 밀어붙일 사안 아니다",
    "jeong-17": "미래 약탈 예산 전액 삭감",
    "jeong-18": "최소한의 안전핀",
    "hanhd-16": "AI로 대장동 하려 하느냐",
    "hanhd-17": "마이너스 통장으로 생활비 쓰기",
    "hanhd-18": "국민을 생체실험 대상처럼 보는 정권",
    "jeongcr-09": "즉시 본회의에서 탄핵해야",
    "jeongcr-15": "부동산 감독원을 설립",
    "jeongcr-16": "전북에 반도체 소부장 공장",
    "jeongcr-17": "안 되면 다수결 표결 처리",
    "jeongcr-18": "진료는 의사 약은 약사에게",
    # 6차 — 이준석
    "ljs-01": "법정은 권력의 대기실",
    "ljs-02": "법전보다 권력의 표정",
    "ljs-03": "법관 탄핵의 실질적 요건",
    "ljs-04": "특검 추천은 개혁신당이",
    "ljs-05": "사전투표 폐지와 참정권 제약",
    "ljs-06": "종부세는 폐지해야 하는 것 아니냐",
    "ljs-08": "황금알 낳는 거위를 치킨 튀겨먹는",
    "ljs-09": "대미 투자 약속과 환율",
    # 6차 — 조국
    "cho-01": "실점을 사법개혁으로 만회하자",
    "cho-02": "제2, 제3의 조희대가 등장",
    "cho-03": "탄핵은 파사, 사법개혁은 현정",
    "cho-04": "구법 적용은 위헌·위법",
    "cho-05": "호남 AI 반도체엔 물과 전기",
    "cho-06": "한국형 녹색대전환의 모범 사례",
    "cho-07": "수사와 기소의 분리",
    "cho-08": "지방분권 원포인트 개헌",
    # 6차 — 오세훈
    "oh-01": "사법부까지 장악하겠다는 것",
    "oh-02": "헌법 정신을 유린한 사실상의 내란",
    "oh-03": "일권 국가로 전락",
    "oh-04": "대통령에 대한 세 가지 요구",
    "oh-05": "대출 제한·세금 중과는 효과 없다",
    "oh-06": "참정권 침해이자 헌정 유린",
    "oh-07": "권한만 있고 책임은 없는 조직",
    "oh-08": "강남 3구는 내리고 그 외는 오르고",
    # 6차 — 천하람
    "cheon-01": "2년 전 계엄과 같은 헌법 파괴",
    "cheon-02": "260쪽 탄핵안은 시간 끌기",
    "cheon-03": "비상계엄 못지않은 미친 짓",
    "cheon-04": "사법 3법은 복수 정치",
    "cheon-05": "이게 무슨 전쟁 추경이냐",
    "cheon-06": "중국인 짐 캐리 서비스에 300억",
    "cheon-07": "이런 분들이 무슨 마귀입니까",
    "cheon-08": "권한은 없애고 책임도 없애",
    # 6차 — 박찬대
    "park-01": "미래가 만들어지는 곳은 지역",
    "park-02": "지역의 미래까지 뒷받침하는 기금",
    "park-03": "부동산 위축과 지방세 수입",
    "park-04": "AI는 이미 잘하는 산업에 먼저",
    "park-05": "반도체 후공정 경쟁력",
    "park-06": "지방교부세 41조 감소",
    "park-07": "지방교부세로 지급하는 방안",
    "park-08": "미래에 대한 투자가 있어야",
    # 6차 — 진성준
    "jin-01": "헌법을 수호할 의지가 없고",
    "jin-02": "7월 보유세 인상 가능성",
    "jin-03": "보유세 강화·거래세 인하 원칙",
    "jin-04": "보유세 높이고 거래세 낮추자",
    "jin-05": "총 시가 기준 종부세 합산 과세",
    "jin-06": "국민이 낸 세금은 국민에게",
    "jin-07": "초과세수와 초과이윤 구분",
    "jin-08": "AI는 모든 산업의 기반",
    # 6차 — 김기현
    "kimg-01": "탈옥을 위한 정치 테러",
    "kimg-02": "탄핵소추 취소 결의안",
    "kimg-03": "오만불손·구제불능",
    "kimg-04": "중국의 추격은 현실",
    "kimg-05": "반도체는 국가 안보 전략산업",
    "kimg-06": "청년의 꿈에 세금폭탄",
    "kimg-07": "정부라기보다 세금 강도단",
    # 6차 — 안철수
    "ahn-01": "독재로 나아가는 전주곡",
    "ahn-02": "하명 탄핵의 앞잡이들",
    "ahn-03": "불소추 특권과 진행 중인 재판",
    "ahn-04": "다음 대통령이 감옥으로 보낼 것",
    "ahn-05": "반도체 초과세수 100조",
    "ahn-06": "배당을 받고 싶으면 주식을 사라",
    "ahn-07": "기업 수익 국가가 나누는 건 공산주의",
    "ahn-08": "배당·성과급이 먼저다",
    # 10차 — 과거 발언(2024~2025) + 신규 인물
    "jang-19": "국민 불신 방치할 수 없다",
    "jang-20": "세금 먹는 하마 사전투표",
    "jang-21": "정치 경찰·경찰 국가로 전이",
    "jang-22": "자화자찬과 돈풀리즘",
    "hanhd-19": "공정한 선거관리 신뢰가 기초",
    "hanhd-20": "4년 중임 분권형·양원제",
    "hanhd-21": "음모론과 제도 개선은 다르다",
    "hanhd-22": "함부로 시스템 붕괴시키면",
    "park-09": "추경으로 심폐소생",
    "park-10": "선관위가 제정신입니까",
    "park-11": "사법쿠데타 진상 규명",
    "park-12": "검찰개혁 이번엔 끝을 봐야",
    "park-13": "다시는 검찰이 권력을 못 갖게",
    "ljs-10": "이 정도면 반지성 아니라 무지성",
    "ljs-11": "주소지와 실거주지가 다른 사람의 유일한 투표",
    "ljs-12": "공수처는 폐지가 정답",
    "ljs-13": "59㎡부터 취득세 절반 감면",
    "ljs-14": "청년들 투표하지 말라는 소리",
    "ljs-15": "무식한 정치",
    "ljs-16": "사법·수사 체계 근간을 뒤바꾸는 입법",
    "jeongcr-19": "폭풍처럼 몰아쳐 전광석화처럼",
    "jeongcr-20": "독점에서 분점으로",
    "jeongcr-21": "검찰청이 해체된다",
    "jeongcr-22": "법원도 헌법 아래 있는 기관",
    "kim-19": "추경을 신속하게 집행",
    "kim-20": "10조3000억원 세입 경정",
    "kim-21": "대미투자 국회 동의 필요할 수도",
    "kim-22": "정부와 기업의 투명한 관계",
    "hanb-19": "날밤을 새서라도 처리",
    "hanb-20": "포퓰리즘 정책은 결코 아니다",
    "hanb-21": "5·18정신 헌법 전문 수록",
    "jin-09": "금투세 예정대로 시행",
    "jin-10": "부분 손질하더라도 예정대로",
    "jin-11": "보유세 강화·거래세 완화 연동",
    "jin-12": "50억 한 채 vs 5억 세 채",
    "oh-09": "사전투표·전자개표 시스템 개선",
    "oh-10": "양질의 주택을 빠르고 많이",
    "ahn-09": "현금 살포 추경은 반대, AI 추경은 필요",
    "ahn-10": "AI는 빛의 속도, 우리는 멈춰",
    "ahn-11": "AI 고속도로를 깔아야",
    "ahn-12": "법률가 아닌 과학자가 이끌어야",
    "ahn-13": "개헌은 시대 교체의 출발점",
    "cho-09": "법원행정처 폐지·사법행정위 신설",
    "cho-10": "사법개혁 성공은 법원행정처 폐지에",
    "cho-11": "재판소원은 국민 기본권 강화",
    "cho-12": "대법원 판결 무오류 신화를 벗어나",
    "cho-13": "민주당 아무 일도 안 해 역풍",
    "cheon-09": "잘사니즘 나라가 되지 않는다",
    "cheon-10": "예산 폭주를 멈춰야",
    "cheon-11": "재판부 바꾸는 법률은 위헌",
    "cheon-12": "변호사 기본소득법안",
    "eunju-01": "법인세 인상은 신중해야",
    "eunju-02": "AI 시대를 여는 첫 예산",
    "eunju-03": "주거 안정에 큰 무리수",
    "eunju-04": "수요에 기름 부어 폭발",
    "eunju-05": "제1 목표는 전월세 안정",
    "yang-01": "반도체 성공 없이 대한민국 성공 없다",
    "yang-02": "반도체 기술 우위 국가가 패권국가",
    "yang-03": "HBM 주권을 지켜야",
    "yang-04": "AI 하청 국가가 될 것인지",
    "yang-05": "인프라 구축 속도를 맞춰 달라",
    "yang-06": "수출허가 기준이 바뀌면",
    "kimth-01": "AI·반도체 예산 총력 대응",
    "kimth-02": "아산만은 동북아 경제벨트 핵심",
    "kimth-03": "AI 광반도체 기술 선점",
    "kimth-04": "베이밸리 2.0",
    "kimth-05": "반도체 투자는 산업 논리로",
    "jeong-19": "총장에 사전 보고하면 위법",
    "jeong-20": "빈집털이식 압수수색",
    "kimg-08": "이재명 앞에만 서면 사법부 정의가 휘어진다",
    "kimg-09": "울산은 AI 산업 전초기지",
    "na-01": "선거운동 기간 13일 보장",
    "na-02": "괴물 공수처 즉각 폐지",
    "na-03": "선관위 개혁·사전투표제 폐지",
    "na-04": "책임 있는 대안정당의 모습",
    "na-05": "탄핵 기각되면 민주당 배지 떼야",
    "jdy-01": "세계 두 번째 AI 기본법 국가",
    "jdy-02": "추경에 AI 예산 1조 원, GPU 구입",
    "jdy-03": "피지컬AI와 AI 주권",
    "jdy-04": "새만금 이후 40년 만의 전환점",
    "jdy-05": "글로벌 피지컬 AI 강국으로",
    "jdy-06": "피지컬 AI는 새로운 미래 동력",
    "parkji-01": "검찰개혁은 시대정신이고 국민적 요구",
    "parkji-02": "물 들어올 때 노 저어야",
    "parkji-03": "지금 전쟁추경 안 하면 언제 하느냐",
    "hwang-01": "사건을 조작해 유죄를 받아내려",
    "hwang-02": "상설특검을 가동해야",
    "hwang-03": "거대한 정치 집단화",
    "hwang-04": "검찰은 해체돼야 하고 공소청으로",
    "hwang-05": "전원합의체 판결과 특검",
    "hwang-06": "초유의 사법 쿠데타",
    "hwang-07": "대법원장은 중세 교황이 아니다",
    "kbk-01": "법원의 판단, 국민을 믿고 가는 것이 정도",
    "kbk-02": "이런 헌법을 계속 가지고 갈 수는 없다",
    "kbk-03": "AI로 대구 제조업 전환",
    "kbk-04": "대구를 남부권 판교로",
}

# 태그 — 쟁점마다 공백·가운뎃점 없는 짧은 태그(필터용)
TOPIC_TAGS = {
    "judicial": "쟁점/사법개혁",
    "election": "쟁점/선거제도",
    "realestate": "쟁점/부동산",
    "ai": "쟁점/AI반도체",
    "fiscal": "쟁점/추경예산",
    "prosecution": "쟁점/검찰개혁",
}

# 그래프 색 — 인물·쟁점·발언(비교 포함) 세 가지 구분만, 특정 정당을 연상시키지 않는 중립 색
COLOR_PERSON = "#5B8C7A"
COLOR_TOPIC = "#7B6FA0"
COLOR_QUOTE = "#9AA3B2"

FORBIDDEN_FILENAME = re.compile(r'[\\/:*?"<>|#^\[\]%&]')


def clean_filename_part(s: str) -> str:
    s = FORBIDDEN_FILENAME.sub(" ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def yaml_str(s: str) -> str:
    # JSON 문자열은 YAML 큰따옴표 스칼라와 호환된다.
    return json.dumps(str(s), ensure_ascii=False)


def md_escape(s: str) -> str:
    """링크 라벨/본문에서 마크다운을 깨뜨리는 문자를 이스케이프한다."""
    return (
        str(s)
        .replace("\\", "\\\\")
        .replace("[", "\\[")
        .replace("]", "\\]")
        .replace("<", "\\<")
        .replace(">", "\\>")
    )


def quote_lines(q: dict) -> list[str]:
    lines = [q["quote"]]
    if q.get("quote2"):
        lines.append(q["quote2"])
    return lines


def md_quote_block(lines: list[str], prefix: str = "> ") -> list[str]:
    """인용 여러 줄을 마크다운 인용문으로. 줄바꿈을 유지하려고 마지막 줄을 뺀 줄 끝에 공백 두 개를 붙인다."""
    return [
        prefix + ln + ("  " if i < len(lines) - 1 else "")
        for i, ln in enumerate(lines)
    ]


def source_md(src: dict) -> str:
    """[언론사 — 제목](URL) 형태의 출처 링크."""
    title = md_escape(src["title"])
    return f"[{md_escape(src['outlet'])} — {title}]({src['url']})"


def build(data_path: str, out_dir: str, make_og_enabled: bool = True) -> None:
    with open(data_path, "r", encoding="utf-8") as f:
        D = json.load(f)

    # ---- 제외: 대통령 관련 내용 ----
    persons = [p for p in D["persons"] if p["id"] not in EXCLUDED_PERSON_IDS]
    if PERSON_DISPLAY_ORDER:
        _rank = {pid: i for i, pid in enumerate(PERSON_DISPLAY_ORDER)}
        persons = sorted(persons, key=lambda p: _rank.get(p["id"], len(_rank)))
    quotes = [q for q in D["quotes"] if q["person"] not in EXCLUDED_PERSON_IDS]
    comparisons = [c for c in D["comparisons"] if c["person"] not in EXCLUDED_PERSON_IDS]
    topics = D["topics"]
    keywords = D.get("keywords", [])

    SITE_DESC = SITE_DESC_TEMPLATE.format(p=len(persons), n=len(quotes))
    P = {p["id"]: p for p in persons}
    T = {t["id"]: t for t in topics}
    KW = {k["id"]: k for k in keywords}
    Q = {q["id"]: q for q in quotes}
    C = {c["id"]: c for c in comparisons}
    for q in quotes:
        bad = [k for k in q.get("keywords", []) if k not in KW]
        if bad:
            raise SystemExit(f"알 수 없는 키워드: {q['id']} {bad}")
    # 제외된 인물의 발언을 가리키는 비교가 남아 있으면 데이터 오류
    for c in comparisons:
        if c["earlierId"] not in Q or c["laterId"] not in Q:
            raise SystemExit(f"제외된 발언을 가리키는 비교: {c['id']}")

    missing_titles = [q["id"] for q in quotes if q["id"] not in QUOTE_TITLES]
    if missing_titles:
        raise SystemExit(f"제목이 없는 발언: {missing_titles}")

    # 비교 연결
    cmp_of_quote: dict[str, str] = {}
    for c in comparisons:
        cmp_of_quote[c["earlierId"]] = c["id"]
        cmp_of_quote[c["laterId"]] = c["id"]

    # ---- 파일명 결정 ----
    person_file = {p["id"]: f"{clean_filename_part(p['name'])}.md" for p in persons}
    topic_file = {t["id"]: f"{clean_filename_part(t['name'])}.md" for t in topics}
    keyword_file = {k["id"]: f"{clean_filename_part(k['name'])}.md" for k in keywords}
    quote_file = {
        q["id"]: f"{q['date']} {P[q['person']]['name']} {clean_filename_part(QUOTE_TITLES[q['id']])}.md"
        for q in quotes
    }
    # 같은 인물·쟁점에 비교가 여러 쌍이면 앞선 발언 날짜를 붙여 파일명을 구분한다.
    from collections import Counter as _Counter
    _cmp_base = {c["id"]: f"{P[c['person']]['name']} {clean_filename_part(T[c['topic']]['name'])}" for c in comparisons}
    _cmp_cnt = _Counter(_cmp_base.values())
    cmp_file = {
        c["id"]: (_cmp_base[c["id"]] + (f" {Q[c['earlierId']]['date']}" if _cmp_cnt[_cmp_base[c["id"]]] > 1 else "")) + ".md"
        for c in comparisons
    }

    # 이름 충돌 확인
    all_names: dict[str, str] = {}
    for kind, mapping in (
        ("인물", person_file),
        ("쟁점", topic_file),
        ("키워드", keyword_file),
        ("발언", quote_file),
        ("비교", cmp_file),
    ):
        for key, fn in mapping.items():
            base = os.path.splitext(fn)[0]
            if base in all_names:
                raise SystemExit(f"파일명 충돌: {base} ({all_names[base]} / {kind}:{key})")
            all_names[base] = f"{kind}:{key}"

    def wlink(file_base: str, alias: str | None = None) -> str:
        """위키링크. 파일명은 볼트 전체에서 고유하므로 짧은 이름으로 건다."""
        if alias is None:
            return f"[[{file_base}]]"
        return f"[[{file_base}|{alias}]]"

    def quote_wlink(q: dict) -> str:
        return wlink(os.path.splitext(quote_file[q["id"]])[0], QUOTE_TITLES[q["id"]])

    def p_wlink(pid: str, alias: str | None = None) -> str:
        return wlink(os.path.splitext(person_file[pid])[0], alias)

    def t_wlink(tid: str, alias: str | None = None) -> str:
        return wlink(os.path.splitext(topic_file[tid])[0], alias)

    def k_wlink(kid: str, alias: str | None = None) -> str:
        return wlink(os.path.splitext(keyword_file[kid])[0], alias)

    def c_wlink(cid: str, alias: str | None = None) -> str:
        return wlink(os.path.splitext(cmp_file[cid])[0], alias)

    # ---- 출력 폴더 초기화 ----
    os.makedirs(out_dir, exist_ok=True)
    for sub in ("인물", "쟁점", "키워드", "발언", "비교"):
        d = os.path.join(out_dir, sub)
        if os.path.isdir(d):
            shutil.rmtree(d)
        os.makedirs(d, exist_ok=True)

    # ---- 발언 노트 ----
    for q in quotes:
        pid, tid = q["person"], q["topic"]
        p, t = P[pid], T[tid]
        base = os.path.splitext(quote_file[q["id"]])[0]
        src = q["source"]
        lines = quote_lines(q)
        callout = ["> [!quote] 직접 인용"] + md_quote_block(lines)
        front = [
            "---",
            f"title: {yaml_str(QUOTE_TITLES[q['id']])}",
            f"인물: {yaml_str(p['name'])}",
            f"날짜: {yaml_str(q['date'])}",
            f"쟁점: {yaml_str(t['name'])}",
            "출처:",
            f"  언론사: {yaml_str(src['outlet'])}",
            f"  제목: {yaml_str(src['title'])}",
            f"  URL: {yaml_str(src['url'])}",
            f"  날짜: {yaml_str(src['date'])}",
            "tags:",
            f"  - {yaml_str('인물/' + p['name'])}",
            f"  - {yaml_str(TOPIC_TAGS[tid])}",
            "cssclasses:",
            "  - \"note-quote\"",
            f"description: {yaml_str(' / '.join(lines))}",
            "---",
        ]
        kws = q.get("keywords", [])
        body = [
            f"**{q['date']}** · {p_wlink(pid)} · {t_wlink(tid)}",
            "",
            *callout,
            "",
            q["context"],
            "",
            f"**출처** · {source_md(src)} · {src['date']}",
        ]
        if kws:
            body += ["", "**키워드** · " + " · ".join(k_wlink(k) for k in kws)]
        if q["id"] in cmp_of_quote:
            cid = cmp_of_quote[q["id"]]
            body += ["", f"**비교** · {c_wlink(cid, '같은 쟁점의 앞선 발언과 뒤따른 발언')}"]
        body += [""]
        with open(os.path.join(out_dir, "발언", quote_file[q["id"]]), "w", encoding="utf-8") as f:
            f.write("\n".join(front + [""] + body))

    # ---- 인물 노트 ----
    for p in persons:
        pid = p["id"]
        pqs = sorted([q for q in quotes if q["person"] == pid], key=lambda x: (x["date"], x["id"]))
        ptids = []
        for q in pqs:
            if q["topic"] not in ptids:
                ptids.append(q["topic"])
        pcids = [c["id"] for c in comparisons if c["person"] == pid]
        ph = PERSON_PHOTOS.get(pid)
        photo_line = (
            f"사진: {md_escape(ph['author'])} · {ph['license']} · [Wikimedia Commons]({ph['page']}) · {ph['edit']}"
            if ph
            else None
        )
        out = [
            "---",
            f"title: {yaml_str(p['name'])}",
            f"역할: {yaml_str(p['role'])}",
            f"소개: {yaml_str(p['note'])}",
            "tags:",
            "  - \"인물\"",
            f"description: {yaml_str(p['role'] + ' ' + p['name'] + '의 발언을 시간순으로 모은 노트')}",
            "cssclasses:",
            "  - \"note-person\"",
            "---",
            "",
            f"**{p['role']}** · {p['note']} · 발언 {len(pqs)}개",
            "",
        ]
        if photo_line:
            out += [photo_line, ""]
        out += [
            "## 쟁점",
            "",
        ]
        for tid in ptids:
            out.append(f"- {t_wlink(tid)} — {T[tid]['desc']}")
        out.append("")
        pkws = []
        for q in pqs:
            for k in q.get("keywords", []):
                if k not in pkws:
                    pkws.append(k)
        if pkws:
            out += ["## 키워드", ""]
            for kid in sorted(pkws, key=lambda k: -sum(1 for q in pqs if k in q.get("keywords", []))):
                out.append(f"- {k_wlink(kid)} — 발언 {sum(1 for q in pqs if kid in q.get('keywords', []))}개")
            out.append("")
        if pcids:
            out += [
                "## 전과 후",
                "",
            ]
            for cid in pcids:
                c = C[cid]
                out.append(f"- {c_wlink(cid, f'{T[c['topic']]['short']} — 앞선 발언과 뒤따른 발언')}")
            out.append("")
        out += ["## 발언", "", "*오래된 순*", ""]
        for q in pqs:
            out.append(f"- **{q['date']}** · {quote_wlink(q)} · {t_wlink(q['topic'], T[q['topic']]['short'])}")
            out.extend(md_quote_block(quote_lines(q), "  > "))
        out.append("")
        with open(os.path.join(out_dir, "인물", person_file[pid]), "w", encoding="utf-8") as f:
            f.write("\n".join(out))

    # ---- 쟁점 노트 ----
    for t in topics:
        tid = t["id"]
        tqs = sorted([q for q in quotes if q["topic"] == tid], key=lambda x: (x["date"], x["id"]))
        tcids = [c["id"] for c in comparisons if c["topic"] == tid]
        out = [
            "---",
            f"title: {yaml_str(t['name'])}",
            f"약칭: {yaml_str(t['short'])}",
            "tags:",
            "  - \"쟁점\"",
            "cssclasses:",
            "  - \"note-topic\"",
            f"description: {yaml_str(t['desc'])}",
            "---",
            "",
            t["desc"],
            "",
        ]
        if tcids:
            out += [
                "## 전과 후",
                "",
            ]
            for cid in tcids:
                c = C[cid]
                out.append(f"- {c_wlink(cid, f'{P[c['person']]['name']} — 앞선 발언과 뒤따른 발언')}")
            out.append("")
        out += ["## 발언", "", "*오래된 순*", ""]
        for q in tqs:
            out.append(f"### {q['date']} · {p_wlink(q['person'])} · {quote_wlink(q)}")
            out.append("")
            out.extend(md_quote_block(quote_lines(q)))
            out.append("")
            out.append(f"{q['context']} — 출처 {source_md(q['source'])} ({q['source']['date']})")
            out.append("")
        with open(os.path.join(out_dir, "쟁점", topic_file[tid]), "w", encoding="utf-8") as f:
            f.write("\n".join(out))

    # ---- 키워드 노트 ----
    for k in keywords:
        kid = k["id"]
        kqs = sorted([q for q in quotes if kid in q.get("keywords", [])], key=lambda x: (x["date"], x["id"]))
        pc = {p["id"]: 0 for p in persons}
        for q in kqs:
            pc[q["person"]] += 1
        speakers = [p for p in persons if pc[p["id"]]]
        out = [
            "---",
            f"title: {yaml_str(k['name'])}",
            f"약칭: {yaml_str(k['short'])}",
            "tags:",
            "  - \"키워드\"",
            "cssclasses:",
            "  - \"note-keyword\"",
            f"description: {yaml_str(k['desc'])}",
            "---",
            "",
            k["desc"],
            "",
            f"*발언 {len(kqs)}개 · 말한 인물 {len(speakers)}명*",
            "",
            "## 발언",
            "",
            "*오래된 순*",
            "",
        ]
        for q in kqs:
            out.append(f"### {q['date']} · {p_wlink(q['person'])} · {quote_wlink(q)}")
            out.append("")
            out.extend(md_quote_block(quote_lines(q)))
            out.append("")
            out.append(f"{q['context']} — 출처 {source_md(q['source'])} ({q['source']['date']})")
            out.append("")
        with open(os.path.join(out_dir, "키워드", keyword_file[kid]), "w", encoding="utf-8") as f:
            f.write("\n".join(out))

    # ---- 비교 노트 ----
    for c in comparisons:
        cid = c["id"]
        pid, tid = c["person"], c["topic"]
        earlier, later = Q[c["earlierId"]], Q[c["laterId"]]
        title = f"{P[pid]['name']} · {T[tid]['short']} 발언 시점별 비교"
        out = [
            "---",
            f"title: {yaml_str(title)}",
            f"인물: {yaml_str(P[pid]['name'])}",
            f"쟁점: {yaml_str(T[tid]['name'])}",
            f"날짜: {yaml_str(earlier['date'] + ' / ' + later['date'])}",
            "tags:",
            "  - \"비교\"",
            "cssclasses:",
            "  - \"note-compare\"",
            f"description: {yaml_str('같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언을 원문 인용으로 나란히 둔 노트')}",
            "---",
            "",
            f"**{p_wlink(pid)}** · {t_wlink(tid)} · {earlier['date']} → {later['date']}",
            "",
            f"## 앞선 발언 · {earlier['date']}",
            "",
        ]
        out += md_quote_block(quote_lines(earlier))
        out += [
            "",
            earlier["context"],
            "",
            f"{quote_wlink(earlier)} · 출처 {source_md(earlier['source'])} ({earlier['source']['date']})",
            "",
            "## 뒤따른 발언 · " + later["date"],
            "",
        ]
        out += md_quote_block(quote_lines(later))
        out += [
            "",
            later["context"],
            "",
            f"{quote_wlink(later)} · 출처 {source_md(later['source'])} ({later['source']['date']})",
            "",
        ]
        with open(os.path.join(out_dir, "비교", cmp_file[cid]), "w", encoding="utf-8") as f:
            f.write("\n".join(out))

    # ---- 홈(index.md) ----
    home = [
        "---",
        f"title: {yaml_str(SITE_NAME)}",
        f"description: {yaml_str(SITE_DESC)}",
        "aliases:",
        "  - \"홈\"",
        "---",
        "",
        SITE_DESC,
        "",
        f"*자료 기준일: {D['updated']} · 인물 {len(persons)} · 쟁점 {len(topics)} · 발언 {len(quotes)} · 비교 {len(comparisons)}쌍*",
        "",
        "## 쟁점",
        "",
    ]
    for t in topics:
        home.append(f"- {t_wlink(t['id'])} — {t['desc']}")
    home += ["", "## 인물", ""]
    for p in persons:
        home.append(f"- {p_wlink(p['id'])} — {p['role']} · {p['note']}")
    home += ["", "## 키워드", ""]
    for k in keywords:
        home.append(f"- {k_wlink(k['id'])} — {k['desc']}")
    home += [
        "",
        "## 볼트 안내",
        "",
        "- `인물/` 인물별 발언 목록 · `쟁점/` 쟁점별 발언과 전과 후 · `키워드/` 키워드별 발언 · `발언/` 발언 한 건 · `비교/` 같은 사람·같은 쟁점 앞뒤 발언",
        "- 옵시디언에서 `content` 폴더를 볼트로 열면 그래프 색 그룹(`.obsidian/graph.json`)이 그대로 적용됩니다.",
        "- 웹 홈은 Quartz 컴포넌트(`quartz/components/pages/Home.tsx`)로 그리고, 데이터는 이 스크립트가 `quartz/components/home-data.json`에 생성합니다.",
        "",
    ]
    with open(os.path.join(out_dir, "index.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(home))

    # ---- 5차 별도 탐색 페이지 (매트릭스·타임라인·전과 후·말의 지도) ----
    # 본문은 Content.tsx가 Explore 컴포넌트로 그린다. 여기서는 Quartz 라우트가 생기도록
    # frontmatter만 있는 노트 파일을 만든다.
    explore_pages = [
        ("매트릭스", "인물 × 키워드 매트릭스", f"인물 {len(persons)}명과 키워드 {len(keywords)}개의 발언을 한눈에 보는 매트릭스."),
        ("타임라인", "발언 타임라인", f"발언 {len(quotes)}개를 월별 히트 스트립·기간·인물·쟁점·검색으로 거르는 타임라인."),
        ("전과 후", "같은 사람, 같은 쟁점 — 전과 후", f"같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언을 나란히 둔 비교 {len(comparisons)}쌍."),
        ("지도", "말의 지도", "인물·쟁점·발언을 선으로 이은 연결 지도."),
    ]
    for fname, title, desc in explore_pages:
        with open(os.path.join(out_dir, f"{fname}.md"), "w", encoding="utf-8") as f:
            f.write(
                "\n".join(
                    [
                        "---",
                        f"title: {yaml_str(title)}",
                        f"description: {yaml_str(desc)}",
                        "cssclasses:",
                        "  - \"explore-note\"",
                        "---",
                        "",
                    ]
                )
            )

    # ---- .obsidian (그래프 색 그룹 등) ----
    obs = os.path.join(out_dir, ".obsidian")
    os.makedirs(obs, exist_ok=True)

    def rgb(hexcolor: str) -> int:
        h = hexcolor.lstrip("#")
        return int(h[0:2], 16) * 65536 + int(h[2:4], 16) * 256 + int(h[4:6], 16)

    graph = {
        "collapse-filter": True,
        "search": "",
        "showTags": False,
        "showAttachments": False,
        "hideUnresolved": False,
        "showOrphans": True,
        "collapse-color-groups": False,
        "colorGroups": [
            {"query": "path:인물", "color": {"a": 1, "rgb": rgb(COLOR_PERSON)}},
            {"query": "path:쟁점", "color": {"a": 1, "rgb": rgb(COLOR_TOPIC)}},
            {"query": "path:발언", "color": {"a": 1, "rgb": rgb(COLOR_QUOTE)}},
            {"query": "path:비교", "color": {"a": 1, "rgb": rgb(COLOR_QUOTE)}},
        ],
        "collapse-display": False,
        "showArrow": False,
        "textFadeMultiplier": 0,
        "nodeSizeMultiplier": 1.15,
        "lineSizeMultiplier": 1,
        "collapse-forces": False,
        "centerStrength": 0.45,
        "repelStrength": 11,
        "linkStrength": 0.85,
        "linkDistance": 140,
        "scale": 0.9,
        "close": False,
    }
    app = {
        "alwaysUpdateLinks": True,
        "newLinkFormat": "shortest",
        "useMarkdownLinks": False,
        "showInlineTitle": True,
        "defaultViewMode": "preview",
        "readableLineLength": True,
        "strictLineBreaks": False,
    }
    appearance = {"baseFontSize": 16, "theme": "obsidian"}
    for name, obj in (
        ("graph.json", graph),
        ("app.json", app),
        ("appearance.json", appearance),
    ):
        with open(os.path.join(obs, name), "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)
            f.write("\n")

    # ---- 위키링크 검증 ----
    notes = {}
    for sub in ("인물", "쟁점", "키워드", "발언", "비교"):
        for fn in os.listdir(os.path.join(out_dir, sub)):
            base = os.path.splitext(fn)[0]
            notes[base] = f"{sub}/{fn}"
    link_re = re.compile(r"\[\[([^\]\|#]+)(?:\|[^\]]*)?\]\]")
    broken = []
    link_count = 0
    for base, rel in notes.items():
        with open(os.path.join(out_dir, rel), "r", encoding="utf-8") as f:
            text = f.read().split("---", 2)[-1]
        for m in link_re.finditer(text):
            link_count += 1
            if m.group(1).strip() not in notes:
                broken.append((rel, m.group(1)))
    with open(os.path.join(out_dir, "index.md"), "r", encoding="utf-8") as f:
        text = f.read().split("---", 2)[-1]
    for m in link_re.finditer(text):
        link_count += 1
        if m.group(1).strip() not in notes:
            broken.append(("index.md", m.group(1)))

    # ---- 홈 탐색 화면용 데이터 (quartz/components/home-data.json) ----
    def q_entry(q: dict) -> dict:
        return {
            "id": q["id"],
            "person": q["person"],
            "topic": q["topic"],
            "keywords": list(q.get("keywords", [])),
            "date": q["date"],
            "lines": quote_lines(q),
            "context": q["context"],
            "outlet": q["source"]["outlet"],
            "sourceTitle": q["source"]["title"],
            "url": q["source"]["url"],
            "sourceDate": q["source"]["date"],
            "title": QUOTE_TITLES[q["id"]],
            "slug": slug_of("발언", os.path.splitext(quote_file[q["id"]])[0]),
        }

    person_count = {p["id"]: 0 for p in persons}
    topic_count = {t["id"]: 0 for t in topics}
    keyword_count = {k["id"]: 0 for k in keywords}
    for q in quotes:
        person_count[q["person"]] += 1
        topic_count[q["topic"]] += 1
        for kid in q.get("keywords", []):
            keyword_count[kid] += 1

    def days_between(a: str, b: str) -> int:
        from datetime import date as _date

        return (_date.fromisoformat(b) - _date.fromisoformat(a)).days

    home_data = {
        "updated": D["updated"],
        "siteName": SITE_NAME,
        "description": SITE_DESC,
        "disclaimer": DISCLAIMER,
        "stats": {
            "quotes": len(quotes),
            "persons": len(persons),
            "topics": len(topics),
            "keywords": len(keywords),
            "comparisons": len(comparisons),
            "sources": len({q["source"]["url"] for q in quotes}),
        },
        "persons": [
            {
                "id": p["id"],
                "name": p["name"],
                "role": p["role"],
                "note": p["note"],
                "count": person_count[p["id"]],
                "slug": slug_of("인물", os.path.splitext(person_file[p["id"]])[0]),
                "party": PERSON_PARTY[p["id"]]["party"],
                "partyShort": PERSON_PARTY[p["id"]]["short"],
                "partyColor": PERSON_PARTY[p["id"]]["color"],
                "partyClass": PERSON_PARTY[p["id"]]["cls"],
                "face": f"/static/faces/{p['id']}.jpg",
                "photo": PERSON_PHOTOS[p["id"]],
            }
            for p in persons
        ],
        "topics": [
            {
                "id": t["id"],
                "name": t["name"],
                "short": t["short"],
                "col": TOPIC_COLS.get(t["id"], t["short"]),
                "desc": t["desc"],
                "count": topic_count[t["id"]],
                "slug": slug_of("쟁점", os.path.splitext(topic_file[t["id"]])[0]),
            }
            for t in topics
        ],
        "keywords": [
            {
                "id": k["id"],
                "name": k["name"],
                "short": k["short"],
                "desc": k["desc"],
                "count": keyword_count[k["id"]],
                "slug": slug_of("키워드", os.path.splitext(keyword_file[k["id"]])[0]),
            }
            for k in keywords
        ],
        "quotes": [q_entry(q) for q in quotes],
        # 오늘의 한 문장 — 날짜 최신, 같은 날이면 id 큰 발언. OG 이미지·홈 히어로가 같은 값을 쓴다.
        "today": q_entry(max(quotes, key=lambda q: (q["date"], q["id"]))),
        "map": {
            "edges": build_map_edges(persons, quotes, topics),
            "lineTopicLabel": MAP_LINE_TOPIC_LABEL,
            "photoCredits": [
                {
                    "id": pid,
                    "name": P[pid]["name"],
                    **PERSON_PHOTOS[pid],
                    "face": f"/static/faces/{pid}.jpg",
                }
                for pid in [p["id"] for p in persons]
            ],
        },
        "comparisons": [
            {
                "id": c["id"],
                "person": c["person"],
                "topic": c["topic"],
                "earlier": q_entry(Q[c["earlierId"]]),
                "later": q_entry(Q[c["laterId"]]),
                "gapDays": days_between(Q[c["earlierId"]]["date"], Q[c["laterId"]]["date"]),
                "slug": slug_of("비교", os.path.splitext(cmp_file[c["id"]])[0]),
            }
            for c in comparisons
        ],
    }
    os.makedirs(os.path.dirname(HOME_DATA_PATH), exist_ok=True)
    with open(HOME_DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(home_data, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print("home data written:", HOME_DATA_PATH)

    # ---- OG 이미지 자동 갱신(scripts/make_og.py) ----
    if make_og_enabled:
        import make_og

        og_info = make_og.render_og(D)
        print("og image written:", og_info["out"], "| 오늘의 한 문장:", og_info["id"], og_info["date"], og_info["person"])

    print("vault written:", out_dir)
    print(
        "notes:",
        len(notes) + 1,
        "=",
        len(persons),
        "인물 +",
        len(topics),
        "쟁점 +",
        len(quotes),
        "발언 +",
        len(comparisons),
        "비교 + 1 홈",
    )
    print("wikilinks:", link_count, "broken:", len(broken))
    if broken:
        for b in broken[:20]:
            print("  BROKEN", b)
        raise SystemExit(1)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=os.path.join(REPO, "data", "quotes.json"))
    ap.add_argument("--out", default=os.path.join(REPO, "content"))
    ap.add_argument("--no-og", action="store_true", help="OG 이미지 재생성 건너뛰기")
    a = ap.parse_args()
    build(a.data, a.out, make_og_enabled=not a.no_og)
