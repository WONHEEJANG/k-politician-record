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
SITE_DESC = "언론 보도에 인용된 국내 주요 정당 정치인의 공개 발언을 원문 그대로 정리한 기록입니다."
DISCLAIMER = (
    "이 사이트는 언론 보도에 인용된 공개 발언을 원문 그대로 정리하는 아카이브이며, "
    "특정 정당·인물을 지지하거나 평가하지 않습니다. 오류·정정은 요청해 주세요."
)
# 이번 볼트에서 제외할 인물(대통령 관련 내용 전체)
EXCLUDED_PERSON_IDS = {"lee"}

# 화면에 노출하는 인물 순서 — 같은 직책을 여당·야당 번갈아 놓아 비중을 같게 한다.
PERSON_DISPLAY_ORDER = ["kim", "jang", "hanb", "jeong", "jeongcr", "hanhd"]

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
    "hanb-01": "탄핵 대상은 조희대 한 사람",
    "hanb-02": "수장 개인의 헌법적 책임",
    "hanb-03": "사전투표 폐지는 억지 주장",
    "hanb-04": "선관위 제도 원점 재검토",
    "hanb-05": "예산 늦추면 민생도 늦어진다",
    "hanb-06": "검찰개혁에 타협 없다",
    "hanb-07": "메가프로젝트 국가 전략 사업",
    "jang-01": "방탄 탄핵",
    "jang-02": "실무진 의견과 사전투표 폐지",
    "jang-03": "사전투표 폐지 적극 추진",
    "jang-04": "집값 올려놓고 세금 뜯어가",
    "jang-05": "종부세 찔끔 완화",
    "jang-06": "일자리이지 배당이 아니다",
    "jang-07": "대미투자 460조원 넘는다",
    "jang-08": "검찰 해체는 범죄자 천국",
    "jeong-01": "사법부와 헌법을 탄핵",
    "jeong-02": "권력이 내미는 노비문서",
    "jeong-03": "개헌보다 특검",
    "jeong-04": "106조 빚 내서 104조 저축",
    "jeong-05": "분노를 포퓰리즘으로 무마",
    "jeong-06": "호남 반도체 속도전 들러리",
    "jeong-07": "수사 시스템 사망 선고",
    "hanhd-01": "KGB 스탈린식 공소장",
    "hanhd-02": "민주공화정에 대한 공격",
    "hanhd-03": "조기축구나 해야지",
    "hanhd-04": "사전투표 폐지 오랜 생각",
    "hanhd-05": "득보다 실이 큰 제도",
    "hanhd-06": "규제 일관성에 대한 신뢰",
    "hanhd-07": "정부 신뢰와 널뛰기 정책",
    "hanhd-08": "보완수사권 폐지와 핑퐁 지옥",
    "jeongcr-01": "매불쇼 탄핵 인용 발언",
    "jeongcr-02": "탄핵 인용 취지 해명",
    "jeongcr-03": "부정선거론과 민심의 괴리",
    "jeongcr-04": "못 할 것 없다",
    "jeongcr-05": "보완수사권 완전 폐지가 정답",
    "jeongcr-06": "미래대응기금보다 현재대응기금",
    "jeongcr-07": "부동산 감독원 설립",
    "jeongcr-08": "서남권 클러스터 핵심동력",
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


def source_md(src: dict) -> str:
    """[언론사 — 제목](URL) 형태의 출처 링크."""
    title = md_escape(src["title"])
    return f"[{md_escape(src['outlet'])} — {title}]({src['url']})"


def build(data_path: str, out_dir: str) -> None:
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

    P = {p["id"]: p for p in persons}
    T = {t["id"]: t for t in topics}
    Q = {q["id"]: q for q in quotes}
    C = {c["id"]: c for c in comparisons}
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
    quote_file = {
        q["id"]: f"{q['date']} {P[q['person']]['name']} {clean_filename_part(QUOTE_TITLES[q['id']])}.md"
        for q in quotes
    }
    cmp_file = {
        c["id"]: f"{P[c['person']]['name']} {clean_filename_part(T[c['topic']]['name'])}.md"
        for c in comparisons
    }

    # 이름 충돌 확인
    all_names: dict[str, str] = {}
    for kind, mapping in (
        ("인물", person_file),
        ("쟁점", topic_file),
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

    def c_wlink(cid: str, alias: str | None = None) -> str:
        return wlink(os.path.splitext(cmp_file[cid])[0], alias)

    # ---- 출력 폴더 초기화 ----
    os.makedirs(out_dir, exist_ok=True)
    for sub in ("인물", "쟁점", "발언", "비교"):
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
        callout = ["> [!quote] 직접 인용"] + [f"> {ln}" for ln in lines]
        connected = [f"인물 {p_wlink(pid)}", f"쟁점 {t_wlink(tid)}"]
        if q["id"] in cmp_of_quote:
            cid = cmp_of_quote[q["id"]]
            connected.append(f"시점별 비교 {c_wlink(cid, '발언 시점별 비교')}")
        front = [
            "---",
            f"title: {yaml_str(base)}",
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
            f"description: {yaml_str(' / '.join(lines))}",
            "---",
        ]
        body = [
            *callout,
            "",
            f"**기사 맥락** · {q['context']}",
            "",
            f"**출처** · {source_md(src)} · 기사일 {src['date']}",
            "",
            "**연결** · " + " · ".join(connected),
            "",
        ]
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
        out = [
            "---",
            f"title: {yaml_str(p['name'])}",
            f"역할: {yaml_str(p['role'])}",
            f"소개: {yaml_str(p['note'])}",
            "tags:",
            "  - \"인물\"",
            f"description: {yaml_str(p['role'] + ' ' + p['name'] + '의 발언을 시간순으로 모은 노트')}",
            "---",
            "",
            f"**{p['role']}** · {p['note']}",
            "",
            "## 관련 쟁점",
            "",
        ]
        for tid in ptids:
            out.append(f"- {t_wlink(tid)} — {T[tid]['desc']}")
        out.append("")
        if pcids:
            out += [
                "## 발언 시점별 비교",
                "",
                "같은 쟁점에 대해 이 인물이 시기별로 남긴 발언을 원문 인용으로 나란히 둔 노트입니다.",
                "",
            ]
            for cid in pcids:
                c = C[cid]
                out.append(f"- {c_wlink(cid, f'{T[c['topic']]['short']} — 발언 시점별 비교')}")
            out.append("")
        out += ["## 발언 (시간순)", "", "오래된 발언부터 차례로 놓았습니다.", ""]
        for q in pqs:
            out.append(f"- **{q['date']}** · {quote_wlink(q)} · {t_wlink(q['topic'], T[q['topic']]['short'])}")
            for ln in quote_lines(q):
                out.append(f"  > {ln}")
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
            f"description: {yaml_str(t['desc'])}",
            "---",
            "",
            t["desc"],
            "",
            f"태그: `{TOPIC_TAGS[tid]}`",
            "",
        ]
        if tcids:
            out += [
                "## 발언 시점별 비교",
                "",
                "같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언을 원문 인용으로 나란히 둔 노트입니다.",
                "",
            ]
            for cid in tcids:
                c = C[cid]
                out.append(f"- {c_wlink(cid, f'{P[c['person']]['name']} — 발언 시점별 비교')}")
            out.append("")
        out += ["## 시간순 발언", ""]
        for q in tqs:
            out.append(f"### {q['date']} · {p_wlink(q['person'])} · {quote_wlink(q)}")
            out.append("")
            for ln in quote_lines(q):
                out.append(f"> {ln}")
            out.append("")
            out.append(f"{q['context']} — 출처 {source_md(q['source'])} ({q['source']['date']})")
            out.append("")
        with open(os.path.join(out_dir, "쟁점", topic_file[tid]), "w", encoding="utf-8") as f:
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
            f"description: {yaml_str('같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언을 원문 인용으로 나란히 둔 노트')}",
            "---",
            "",
            f"같은 쟁점({t_wlink(tid)})에 대해 {p_wlink(pid)}이 시기별로 남긴 발언을 원문 인용으로 나란히 두었습니다.",
            "",
            f"## 앞선 발언 · {earlier['date']}",
            "",
        ]
        for ln in quote_lines(earlier):
            out.append(f"> {ln}")
        out += [
            "",
            f"{quote_wlink(earlier)} · 출처 {source_md(earlier['source'])} ({earlier['source']['date']})",
            "",
            "## 뒤따른 발언 · " + later["date"],
            "",
        ]
        for ln in quote_lines(later):
            out.append(f"> {ln}")
        out += [
            "",
            f"{quote_wlink(later)} · 출처 {source_md(later['source'])} ({later['source']['date']})",
            "",
            "*원문 인용과 출처만 나란히 두었습니다. 판단을 대신하지 않습니다.*",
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
        "> [!info] 이 사이트에 대하여",
        f"> {DISCLAIMER}",
        "",
        "## 보는 법",
        "",
        "> [!tip] 그래프(맵)·검색·따라가기",
        "> - **그래프(맵)** — 이 페이지 오른쪽의 그래프에서 펼치기 아이콘을 누르면 전체 그래프가 열립니다. 쟁점과 인물이 큰 허브가 되고, 발언과 시점별 비교 노트가 그 사이를 잇습니다. 옵시디언에서 열면 왼쪽 위 그래프 뷰에서 같은 구조를 색으로 구분해 볼 수 있습니다.",
        "> - **그래프 색** — 초록은 인물, 보라는 쟁점, 회청색은 발언(시점별 비교 포함)입니다.",
        "> - **검색** — 왼쪽 위 검색창에서 인물, 쟁점, 발언 문구를 찾을 수 있습니다.",
        "> - **따라가기** — 인물 노트는 그 인물의 발언을, 쟁점 노트는 한 쟁점의 발언 전체를 오래된 순서로 보여 줍니다. 발언마다 원문 기사 링크가 붙어 있습니다.",
        "",
        "## 쟁점",
        "",
    ]
    for t in topics:
        home.append(f"- {t_wlink(t['id'])} — {t['desc']}")
    home += ["", "## 인물", ""]
    for p in persons:
        home.append(f"- {p_wlink(p['id'])} — {p['role']} · {p['note']}")
    home += [
        "",
        "## 노트 구조",
        "",
        "| 폴더 | 내용 |",
        "| --- | --- |",
        "| `인물/` | 인물별 발언 목록과 관련 쟁점 |",
        "| `쟁점/` | 쟁점 설명, 발언 시점별 비교, 시간순 발언 전체 |",
        "| `발언/` | 발언 한 건 — 직접 인용, 기사 맥락, 출처, 인물·쟁점 링크 |",
        "| `비교/` | 같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언(원문 인용) |",
        "",
        "발언 노트의 `tags`에는 인물과 쟁점 태그가 붙습니다(예: `인물/김민석`, `쟁점/사법개혁`). 태그를 누르면 같은 태그가 붙은 노트가 모입니다.",
        "",
        "## 범례",
        "",
        "- **직접 인용**은 기사에 직접 인용된 문구를 원문 그대로 옮긴 것입니다. 발언 전체의 맥락은 출처 기사에서 확인해 주세요.",
        "- **기사 맥락**은 그 발언이 나온 자리와 상황을 기사에 적힌 대로 한 줄로 옮긴 것입니다.",
        "- **출처**는 언론사, 기사 제목, 기사 날짜, 원문 URL입니다.",
        "- 발언 시점별 비교 노트는 같은 쟁점에 대해 같은 인물이 시기별로 남긴 발언의 날짜·원문·출처만 나란히 둡니다.",
        "- 인물·쟁점·발언·비교 노트는 발언이 늘어날 때마다 같은 형식으로 다시 만들 수 있습니다.",
        "",
        f"*자료 기준일: {D['updated']}*",
        "",
    ]
    with open(os.path.join(out_dir, "index.md"), "w", encoding="utf-8") as f:
        f.write("\n".join(home))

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
    for sub in ("인물", "쟁점", "발언", "비교"):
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
    a = ap.parse_args()
    build(a.data, a.out)
