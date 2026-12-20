#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""K-Politician Record — 데이터에서 '오늘의 한 문장'(최신 발언)을 뽑아 OG 이미지를 만든다.

사용법:
    python3 scripts/make_og.py
    python3 scripts/make_og.py --data data/quotes.json --out quartz/static/og-image.png

build_vault.py가 볼트를 다시 쓴 뒤 이 스크립트의 render_og()를 자동으로 호출한다.
OG 이미지와 홈 히어로의 '오늘의 한 문장'은 같은 규칙(날짜 최신 → 같은 날이면 id 큰 순)으로 고른다.
"""
from __future__ import annotations

import argparse
import json
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.dirname(HERE)
DEFAULT_DATA = os.path.join(REPO, "data", "quotes.json")
DEFAULT_OUT = os.path.join(REPO, "quartz", "static", "og-image.png")

W, H = 1200, 630
BG = (242, 236, 223)       # #f2ecdf
INK = (23, 21, 17)         # #171511
BROWN = (138, 111, 63)     # #8a6f3f
RULE = (185, 173, 148)     # #b9ad94
MUTED = (141, 133, 116)    # #8d8574

# 기존 OG 이미지를 만들 때 쓴 한글 폰트(노토 산스·세리프 CJK KR)를 그대로 쓴다.
FONT_CANDIDATES = {
    "sans": [
        "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.ttf",
        "/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansKR-Regular.otf",
    ],
    "serif": [
        "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf",
        "/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSerifKR-Regular.otf",
    ],
}


def _font_path(kind: str) -> str:
    for p in FONT_CANDIDATES[kind]:
        if os.path.exists(p):
            return p
    raise SystemExit(f"폰트를 찾을 수 없습니다: {kind} ({FONT_CANDIDATES[kind]})")


def _font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(_font_path(kind), size)


def pick_today(D: dict) -> dict:
    """'오늘의 한 문장' — 날짜가 가장 늦은 발언, 같은 날이면 id가 큰 발언."""
    quotes = [q for q in D["quotes"] if q.get("person") != "lee"]
    return max(quotes, key=lambda q: (q["date"], q["id"]))


def _dot_date(iso: str) -> str:
    return iso.replace("-", ". ") + "."


def _spaced(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, font, fill, spacing: int, anchor: str = "lm"):
    """자간을 살짝 넣어 그리는 작은 텍스트(제목 띠·머리말). anchor는 lm/rm만 지원."""
    widths = [draw.textlength(ch, font=font) for ch in text]
    total = sum(widths) + spacing * max(0, len(text) - 1)
    cur = x if anchor == "lm" else x - total
    for ch, w in zip(text, widths):
        draw.text((cur, y), ch, font=font, fill=fill)
        cur += w + spacing
    return total


def _wrap(draw: ImageDraw.ImageDraw, text: str, font, max_w: float) -> list[str]:
    """글자 단위로 줄을 나눈다(기존 OG 이미지와 같은 방식 — 공백에서만 끊지 않는다)."""
    lines, cur = [], ""
    for ch in text:
        trial = cur + ch
        if draw.textlength(trial, font=font) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur.rstrip())
            cur = "" if ch == " " else ch
    if cur.strip():
        lines.append(cur.rstrip())
    return lines


def render_og(D: dict, out_path: str = DEFAULT_OUT) -> dict:
    """OG 이미지를 만들고, 어떤 발언을 썼는지(오늘의 한 문장)를 돌려준다."""
    q = pick_today(D)
    P = {p["id"]: p for p in D["persons"]}
    person = P[q["person"]]
    lines_src = [q["quote"]] + ([q["quote2"]] if q.get("quote2") else [])
    full_text = " ".join(lines_src).strip()
    src = q["source"]

    im = Image.new("RGB", (W, H), BG)
    dr = ImageDraw.Draw(im)

    # 상단 띠
    dr.rectangle([0, 0, W, 8], fill=BROWN)

    # 상단: 브랜드 + 통계
    f_brand = _font("serif", 27)
    bw = dr.textlength("K-POLITICIAN", font=f_brand)
    dr.text((65, 54), "K-POLITICIAN", font=f_brand, fill=INK, stroke_width=1, stroke_fill=INK)
    dr.text((65 + bw + 14, 54), "RECORD", font=f_brand, fill=BROWN, stroke_width=1, stroke_fill=BROWN)

    f_meta = _font("sans", 20)
    n_quotes = len([x for x in D["quotes"] if x.get("person") != "lee"])
    stats = f"발언 기록 · {n_quotes}개 · {len(P)}명 · {len(D['topics'])}쟁점"
    _spaced(dr, 1135, 80, stats, f_meta, BROWN, 1, anchor="rm")

    # 머리말 · 규칙선
    f_kicker = _font("sans", 20)
    _spaced(dr, 65, 270, f"오늘의 한 문장 · {_dot_date(q['date'])}", f_kicker, BROWN, 3, anchor="lm")
    dr.rectangle([64, 301, 68, 512], fill=RULE)

    # 인용문: 최대 4줄, 들어가지 않으면 글자를 줄이고 그래도 넘치면 말줄임
    quote_x, max_w = 98, 1134 - 98
    line_top, pitch = 308, 70
    size = 52
    while True:
        f_quote = _font("sans", size)
        lines = _wrap(dr, full_text, f_quote, max_w)
        if len(lines) <= 4 or size <= 34:
            break
        size -= 4
    if len(lines) > 4:
        lines = lines[:4]
        last = lines[-1]
        while last and dr.textlength(last + "…", font=f_quote) > max_w:
            last = last[:-1]
        lines[-1] = last.rstrip() + "…"
    for i, ln in enumerate(lines):
        dr.text(
            (quote_x, line_top + i * pitch),
            ln,
            font=f_quote,
            fill=INK,
            stroke_width=2 if size >= 40 else 1,
            stroke_fill=INK,
        )

    # 하단: 인물 · 역할 / 언론사 · 날짜
    f_name = _font("sans", 26)
    f_role = _font("sans", 22)
    f_src = _font("sans", 20)
    dr.text((65, 545), person["name"], font=f_name, fill=INK, stroke_width=1, stroke_fill=INK)
    name_w = dr.textlength(person["name"], font=f_name)
    dr.text((65 + name_w + 14, 546), person["role"], font=f_role, fill=MUTED)
    _spaced(dr, 1135, 554, f"{src['outlet']} · {q['date'].replace('-', '.')}", f_src, MUTED, 0, anchor="rm")

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    im.save(out_path, "PNG", optimize=True)
    return {"id": q["id"], "date": q["date"], "person": person["name"], "out": out_path}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", default=DEFAULT_DATA)
    ap.add_argument("--out", default=DEFAULT_OUT)
    a = ap.parse_args()
    with open(a.data, "r", encoding="utf-8") as f:
        D = json.load(f)
    info = render_og(D, a.out)
    print("og image written:", info["out"], "| 오늘의 한 문장:", info["id"], info["date"], info["person"])


if __name__ == "__main__":
    main()
