import { QuartzComponentProps } from "../types"
// @ts-ignore
import homeData from "../home-data.json"

export type Quote = {
  id: string
  person: string
  topic: string
  keywords?: string[]
  date: string
  lines: string[]
  context: string
  outlet: string
  sourceTitle: string
  url: string
  sourceDate: string
  title: string
  slug: string
}
export type PhotoCredit = {
  file: string
  author: string
  license: string
  licenseUrl: string
  page: string
  date: string
  edit: string
  face?: string
  id?: string
  name?: string
}
export type Person = {
  id: string
  name: string
  role: string
  note: string
  count: number
  slug: string
  party: string
  partyShort: string
  partyColor: string
  partyClass: string
  face: string
  photo: PhotoCredit
}
export type Topic = { id: string; name: string; short: string; col: string; desc: string; count: number; slug: string }
export type Keyword = { id: string; name: string; short: string; desc: string; count: number; slug: string }
export type Comparison = {
  id: string
  person: string
  topic: string
  earlier: Quote
  later: Quote
  gapDays: number
  slug: string
}
export type MapEdge = {
  id: string
  a: string
  b: string
  kind: "party" | "clash" | "cross"
  count: number
  topics: string[]
  label: string
  primary: string
}
export type HomeData = {
  updated: string
  siteName: string
  description: string
  disclaimer: string
  stats: { quotes: number; persons: number; topics: number; keywords?: number; comparisons: number; sources: number }
  persons: Person[]
  topics: Topic[]
  keywords?: Keyword[]
  quotes: Quote[]
  today?: Quote
  map: {
    edges: MapEdge[]
    lineTopicLabel: Record<string, string>
    photoCredits: (PhotoCredit & { id: string; name: string; face: string })[]
  }
  comparisons: Comparison[]
}

export const D = homeData as unknown as HomeData

/** 노트 slug → 사이트 안 절대 경로 */
export const hrefOf = (slug: string) =>
  "/" + slug.split("/").map((s) => encodeURIComponent(s)).join("/")

export const dotDate = (iso: string) => iso.replace(/-/g, ". ") + "."

/** 최신순 정렬 */
export const qNewestFirst = (a: Quote, b: Quote) =>
  a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1

/** 키워드를 '·' 단위의 덩어리로 나눈다 — 덩어리 안에서는 줄이 바뀌지 않게. */
export function splitKeyword(text: string): string[] {
  const out: string[] = []
  const parts = text.split("·")
  parts.forEach((part, i) => {
    out.push(i < parts.length - 1 ? part + "·" : part)
  })
  return out
}

/** 짧은 직함 — '더불어민주당 대표' → '민주당 대표' */
export function shortRole(p: Person): string {
  return (
    p.role
      .replace(p.party, p.partyShort)
      .replace(/\s*\(.*\)\s*/g, "")
      .trim() || p.partyShort
  )
}

export type NavKind = "home" | "matrix" | "timeline" | "compare" | "graph"

/** 홈·탐색 페이지 공용 상단 바 (사이트명 작게 · 구역 내비 · 검색 · 다크 토글) */
export function HomeTop({ active }: { active?: NavKind }) {
  const links: [NavKind, string, string][] = [
    ["matrix", "매트릭스", "/매트릭스"],
    ["timeline", "타임라인", "/타임라인"],
    ["compare", "전과 후", "/전과-후"],
    ["graph", "지도", "/지도"],
  ]
  return (
    <header class="home-top" id="home-top">
      {/* 신문 마스트헤드 — 제호 + 발행 정보(모노) */}
      <div class="ht-mast">
        <p class="ht-meta ht-meta-l">
          공개 발언 아카이브
          <br />
          원문 그대로 · 평가 없음
        </p>
        <a class="ht-brand" href="/">
          K-POLITICIAN <span>RECORD</span>
        </a>
        <p class="ht-meta ht-meta-r">
          {dotDate(D.updated)} 갱신
          <br />
          <span class="ht-meta-sep"> · </span>발언 {D.stats.quotes} · 인물 {D.stats.persons} · 키워드{" "}
          {D.stats.keywords ?? 15}
        </p>
      </div>
      <div class="ht-bar">
      <nav class="ht-nav" aria-label="탐색 구역">
        {links.map(([k, label, href]) => (
          <a href={href} class={active === k ? "active" : undefined} aria-current={active === k ? "page" : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <div class="ht-search">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="M20 20l-4.2-4.2" />
        </svg>
        <input
          id="home-search"
          type="search"
          placeholder="검색"
          autocomplete="off"
          spellcheck={false}
          aria-label="발언 검색"
        />
        <kbd>/</kbd>
        <button type="button" id="home-search-clear" aria-label="검색어 지우기" hidden>
          ×
        </button>
      </div>
      <button type="button" class="darkmode ht-theme" aria-label="다크 모드 전환">
        <svg class="h-sun" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4.6" />
          <path d="M12 2v2.4M12 19.6V22M2 12h2.4M19.6 12H22M4.9 4.9l1.7 1.7M17.4 17.4l1.7 1.7M19.1 4.9l-1.7 1.7M6.6 17.4l-1.7 1.7" />
        </svg>
        <svg class="h-moon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20.5 14.2A8.6 8.6 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z" />
        </svg>
      </button>
      </div>
    </header>
  )
}

/** 하단 링크 · 사진 출처 (면책 한 줄은 Quartz 공용 footer) */
export function HomeFoot() {
  return (
    <section class="home-foot">
      <div class="hf-links">
        <a href="/매트릭스">매트릭스</a>
        <a href="/타임라인">타임라인</a>
        <a href="/전과-후">전과 후</a>
        <a href="/지도">말의 지도</a>
        <a href="/인물/">인물 노트</a>
        <a href="/키워드/">키워드 노트</a>
        <a href="/쟁점/">쟁점 노트</a>
        <a href="/비교/">비교 노트</a>
        <a href="/tags/">태그</a>
        <a href="#home-top" id="to-top">
          맨 위로 ↑
        </a>
      </div>
      <div class="hf-credits" id="photo-credits">
        <span class="hf-credits-title">사진 출처 · Wikimedia Commons (얼굴 크롭·축소)</span>
        {D.map.photoCredits.map((c) => (
          <span class="hf-credit">
            <a href={c.page} target="_blank" rel="noopener">
              {c.name}
            </a>{" "}
            — {c.author} · {c.license}
          </span>
        ))}
      </div>
    </section>
  )
}

export type { QuartzComponentProps }
