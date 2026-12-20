import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
// @ts-ignore
import homeData from "../home-data.json"
// @ts-ignore
import script from "../scripts/home.inline"
import style from "../styles/home.scss"

type Quote = {
  id: string
  person: string
  topic: string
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
type PhotoCredit = {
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
type Person = {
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
type Topic = { id: string; name: string; short: string; col: string; desc: string; count: number; slug: string }
type Comparison = {
  id: string
  person: string
  topic: string
  earlier: Quote
  later: Quote
  gapDays: number
  slug: string
}
type MapEdge = {
  id: string
  a: string
  b: string
  kind: "party" | "clash" | "cross"
  count: number
  topics: string[]
  label: string
  primary: string
}
type HomeData = {
  updated: string
  siteName: string
  description: string
  disclaimer: string
  stats: { quotes: number; persons: number; topics: number; comparisons: number; sources: number }
  persons: Person[]
  topics: Topic[]
  quotes: Quote[]
  today?: Quote
  map: {
    edges: MapEdge[]
    lineTopicLabel: Record<string, string>
    photoCredits: (PhotoCredit & { id: string; name: string; face: string })[]
  }
  comparisons: Comparison[]
}

const D = homeData as unknown as HomeData

/** 노트 slug → 사이트 안 절대 경로 */
const hrefOf = (slug: string) =>
  "/" + slug.split("/").map((s) => encodeURIComponent(s)).join("/")

const dotDate = (iso: string) => iso.replace(/-/g, ". ") + "."

const gapText = (days: number) => (days === 0 ? "같은 날" : `${days}일 뒤`)
const gapShort = (days: number) => (days === 0 ? "같은 날" : `${days}일`)

/* ── 4차 얼굴 맵 좌표 (데스크톱 viewBox 1200×700 / 모바일 viewBox 390×540) ── */
const FM_W = 1200
const FM_H = 700
const FM_MW = 390
const FM_MH = 540
type Pos = { x: number; y: number; mx: number; my: number; side: "r" | "l" | "t" }
const FM_POS: Record<string, Pos> = {
  kim: { x: 150, y: 365, mx: 52, my: 228, side: "r" },
  hanb: { x: 300, y: 590, mx: 96, my: 408, side: "r" },
  jeongcr: { x: 245, y: 135, mx: 70, my: 80, side: "r" },
  jang: { x: 955, y: 135, mx: 318, my: 80, side: "l" },
  jeong: { x: 1050, y: 365, mx: 338, my: 228, side: "l" },
  hanhd: { x: 600, y: 590, mx: 196, my: 420, side: "t" },
}
/* 선 위 쟁점 라벨의 위치 — edge.a → edge.b 방향의 t(0~1) 지점에서 수직 o만큼 */
const FM_ELABEL: Record<string, { t: number; o: number }> = {
  "kim-hanhd": { t: 0.5, o: 0 },
  "hanb-hanhd": { t: 0.5, o: -12 },
  "jang-hanhd": { t: 0.33, o: 0 },
  "jeong-hanhd": { t: 0.5, o: 0 },
  "jeong-jeongcr": { t: 0.72, o: 0 },
  "jeongcr-hanhd": { t: 0.3, o: 0 },
  "hanb-jeong": { t: 0.7, o: 0 },
  "kim-jeong": { t: 0.367, o: -20 },
  "jang-hanb": { t: 0.22, o: 0 },
  "kim-jang": { t: 0.447, o: 10 },
}

function edgePoint(e: MapEdge, pos: Record<string, Pos>, t: number, o: number) {
  const a = pos[e.a]
  const b = pos[e.b]
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len = Math.hypot(dx, dy) || 1
  const px = a.x + dx * t
  const py = a.y + dy * t
  return { x: px + (-dy / len) * o, y: py + (dx / len) * o }
}

function labelWidth(s: string) {
  let w = 14
  for (const ch of s) w += /[\u3131-\uD79D]/.test(ch) ? 11.5 : 6.8
  return Math.round(w)
}

function QuoteCard({ q, latest }: { q: Quote; latest?: boolean }) {
  const p = D.persons.find((x) => x.id === q.person)!
  const t = D.topics.find((x) => x.id === q.topic)!
  return (
    <article class="qcard" id={`q-${q.id}`} data-id={q.id} data-person={q.person} data-topic={q.topic}>
      <div class="qcard-rail">
        <time datetime={q.date}>{q.date}</time>
        {latest && <span class="qcard-new">최신</span>}
      </div>
      <div class="qcard-main">
        <div class="qcard-tags">
          <button type="button" class="mini-chip mini-person" data-person={p.id}>
            {p.name}
          </button>
          <span class="qcard-role">{p.role}</span>
          <button type="button" class="mini-chip mini-topic" data-topic={t.id}>
            {t.col}
          </button>
        </div>
        <blockquote class="qcard-quote">
          {q.lines.map((ln, i) => (
            <span class="ql" key={i}>
              {ln}
            </span>
          ))}
        </blockquote>
        <p class="qcard-ctx">{q.context}</p>
        <div class="qcard-foot">
          <a class="qcard-src" href={q.url} target="_blank" rel="noopener">
            {q.outlet} — {q.sourceTitle} <span aria-hidden="true">↗</span>
          </a>
          <a class="qcard-note" href={hrefOf(q.slug)}>
            발언 노트 →
          </a>
        </div>
      </div>
    </article>
  )
}

function CompareSide({ q, tag }: { q: Quote; tag: string }) {
  const p = D.persons.find((x) => x.id === q.person)!
  return (
    <div class="cmp-side">
      <div class="cmp-when">
        <span class="cmp-tag">{tag}</span>
        <time datetime={q.date}>{dotDate(q.date)}</time>
      </div>
      <blockquote class="cmp-quote">
        {q.lines.map((ln, i) => (
          <span class="ql" key={i}>
            {ln}
          </span>
        ))}
      </blockquote>
      <p class="cmp-ctx">{q.context}</p>
      <div class="cmp-src">
        <a href={q.url} target="_blank" rel="noopener">
          {q.outlet} — {q.sourceTitle} <span aria-hidden="true">↗</span>
        </a>
        <span class="cmp-src-links">
          <a href={hrefOf(p.slug)}>{p.name} 노트</a>
          <a href={hrefOf(q.slug)}>발언 노트 →</a>
        </span>
      </div>
    </div>
  )
}

const Home: QuartzComponent = () => {
  const d = D
  const persons = d.persons
  const topics = d.topics
  const pById: Record<string, Person> = {}
  persons.forEach((p) => (pById[p.id] = p))
  const latestDate = d.quotes.reduce((m, q) => (q.date > m ? q.date : m), "")
  const sorted = [...d.quotes].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1,
  )
  const latest = d.today ?? sorted[0]
  const latestId = latest.id
  const latestP = pById[latest.person]
  const latestT = topics.find((t) => t.id === latest.topic)!

  const counts: Record<string, number> = {}
  for (const q of d.quotes) {
    const key = q.person + "|" + q.topic
    counts[key] = (counts[key] || 0) + 1
  }

  const months: { key: string; label: string; quotes: Quote[] }[] = []
  for (const q of sorted) {
    const key = q.date.slice(0, 7)
    let m = months[months.length - 1]
    if (!m || m.key !== key) {
      m = { key, label: `${key.slice(0, 4)}년 ${Number(key.slice(5, 7))}월`, quotes: [] }
      months.push(m)
    }
    m.quotes.push(q)
  }

  const monthCount: Record<string, number> = {}
  for (const q of d.quotes) {
    const k = q.date.slice(0, 7)
    monthCount[k] = (monthCount[k] || 0) + 1
  }
  const heatMonths = Object.keys(monthCount)
    .sort()
    .map((k) => ({ key: k, n: monthCount[k], label: `${Number(k.slice(5, 7))}월`, long: `${k.slice(0, 4)}년 ${Number(k.slice(5, 7))}월` }))
  const heatMax = Math.max(1, ...heatMonths.map((m) => m.n))

  const dataJson = JSON.stringify(d).replace(/</g, "\\u003c")
  const edges = d.map.edges

  const coordStyle = (pos: Pos) =>
    `--x:${((pos.x / FM_W) * 100).toFixed(3)}%;--y:${((pos.y / FM_H) * 100).toFixed(3)}%;--mx:${((pos.mx / FM_MW) * 100).toFixed(3)}%;--my:${((pos.my / FM_MH) * 100).toFixed(3)}%`

  const edgeLines = (pos: Record<string, Pos>, vari: "d" | "m") =>
    edges.map((e) => {
      const a = pos[e.a]
      const b = pos[e.b]
      const ax = vari === "d" ? a.x : a.mx
      const ay = vari === "d" ? a.y : a.my
      const bx = vari === "d" ? b.x : b.mx
      const by = vari === "d" ? b.y : b.my
      const color = e.kind === "party" ? pById[e.a].partyColor : "none"
      return (
        <line
          class={`fm-edge k-${e.kind}`}
          data-edge={e.id}
          data-a={e.a}
          data-b={e.b}
          data-topics={e.topics.join(" ")}
          data-primary={e.primary}
          data-count={e.count}
          x1={ax}
          y1={ay}
          x2={bx}
          y2={by}
          style={e.kind === "party" ? `--ec:${color}` : undefined}
        />
      )
    })

  const edgeLabels = edges
    .filter((e) => e.kind !== "party" && e.primary)
    .map((e) => {
      const cfg = FM_ELABEL[e.id] || { t: 0.5, o: 0 }
      const pt = edgePoint(e, FM_POS, cfg.t, cfg.o)
      const w = labelWidth(e.label)
      return (
        <g
          class={`fm-elabel k-${e.kind}`}
          data-edge={e.id}
          data-a={e.a}
          data-b={e.b}
          data-topics={e.topics.join(" ")}
          data-primary={e.primary}
          data-t={cfg.t}
          data-o={cfg.o}
          transform={`translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`}
        >
          <rect x={-w / 2} y={-9} width={w} height={18} />
          <text text-anchor="middle" dominant-baseline="central">
            {e.label}
          </text>
        </g>
      )
    })

  return (
    <div class="home fm-home">
      {/* ── 상단 바 (얇게) ─────────────────────────────────── */}
      <header class="home-top" id="home-top">
        <a class="ht-brand" href="/">
          K-POLITICIAN <span>RECORD</span>
        </a>
        <nav class="ht-nav" aria-label="구역 이동">
          <a href="#map">맵</a>
          <a href="#matrix">매트릭스</a>
          <a href="#timeline">타임라인</a>
          <a href="#compare">전과 후</a>
          <a href="#graph">지도</a>
        </nav>
        <div class="ht-search">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-4.2-4.2" />
          </svg>
          <input
            id="home-search"
            type="search"
            placeholder="발언·인물·쟁점 검색"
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
      </header>

      {/* ── 첫 화면: 얼굴 맵 ───────────────────────────────── */}
      <section class="fmap" id="map" aria-label="정치인 얼굴 발언 지도">
        <div class="fm-bar">
          <div class="fm-topics" id="fm-topics" role="group" aria-label="쟁점 필터">
            <button type="button" class="fm-chip active" data-topic="">
              전체
            </button>
            {topics.map((t) => (
              <button type="button" class="fm-chip" data-topic={t.id}>
                {t.col}
              </button>
            ))}
          </div>
          <div class="fm-legend" aria-hidden="true">
            <span class="fl-item fl-clash">
              <i />
              여야 대결
            </span>
            <span class="fl-item fl-party">
              <i />
              같은 당
            </span>
            <span class="fl-item fl-cross">
              <i />
              같은 날 같은 쟁점
            </span>
            <span class="fl-item fl-ring">
              <i />
              테두리 = 당 색
            </span>
          </div>
          <span class="fm-meta">
            {dotDate(d.updated)} 기준 · 발언 {d.stats.quotes}
          </span>
        </div>

        <div class="fm-body">
          <div class="fm-stage" id="fm-stage">
            <svg
              class="fm-svg fm-svg-d"
              id="fm-svg-d"
              viewBox={`0 0 ${FM_W} ${FM_H}`}
              preserveAspectRatio="xMidYMid meet"
              role="img"
              aria-label="여야 6명의 얼굴과 연결선 — 선을 누르면 쟁점이 열립니다"
            >
              <g class="fm-edges">{edgeLines(FM_POS, "d")}</g>
              <g class="fm-elabels">{edgeLabels}</g>
            </svg>
            <svg
              class="fm-svg fm-svg-m"
              id="fm-svg-m"
              viewBox={`0 0 ${FM_MW} ${FM_MH}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <g class="fm-edges">{edgeLines(FM_POS, "m")}</g>
            </svg>

            {persons.map((p) => {
              const pos = FM_POS[p.id]
              const shortRole =
                p.role
                  .replace(p.party, p.partyShort)
                  .replace(/\s*\(.*\)\s*/g, "")
                  .trim() || p.partyShort
              return (
                <div
                  class={`fm-node-wrap party-${p.partyClass}`}
                  data-person={p.id}
                  data-x={pos.x}
                  data-y={pos.y}
                  style={coordStyle(pos)}
                >
                  <button
                    type="button"
                    class={`fm-node party-${p.partyClass}`}
                    data-person={p.id}
                    aria-label={`${p.name} ${p.role} — 발언 ${p.count}개`}
                    aria-pressed="false"
                  >
                    <span class="fm-ring">
                      <img src={p.face} width="400" height="400" alt={`${p.name} 얼굴 사진`} loading="eager" draggable={false} />
                    </span>
                  </button>
                  <span class="fm-tag" aria-hidden="true">
                    <b>{p.name}</b>
                    <i>{shortRole}</i>
                  </span>
                  <div class={`fm-bubble side-${pos.side}`} data-bubble={p.id} aria-hidden="true"></div>
                </div>
              )
            })}
          </div>

          <aside class="fm-panel" id="fm-panel" aria-live="polite">
            <div class="fp-today">
              <div class="fp-kicker">
                <span>오늘의 한 문장</span>
                <time datetime={latest.date}>{dotDate(latest.date)}</time>
              </div>
              <blockquote class="fp-quote">
                {latest.lines.map((ln, i) => (
                  <span class="ql" key={i}>
                    {ln}
                  </span>
                ))}
              </blockquote>
              <p class="fp-ctx">{latest.context}</p>
              <div class="fp-meta">
                <span class="fp-who">
                  <img src={latestP.face} width="28" height="28" alt="" />
                  <b>{latestP.name}</b> {latestP.role}
                </span>
                <span class="fp-topic">{latestT.col}</span>
              </div>
              <div class="fp-links">
                <a href={latest.url} target="_blank" rel="noopener">
                  {latest.outlet} 기사 <span aria-hidden="true">↗</span>
                </a>
                <a href={hrefOf(latest.slug)}>발언 노트 →</a>
              </div>
            </div>
            <div class="fp-people">
              {persons.map((p) => (
                <button type="button" class="fp-person" data-person={p.id}>
                  <img src={p.face} width="32" height="32" alt="" />
                  <span>{p.name}</span>
                </button>
              ))}
            </div>
          </aside>
        </div>
      </section>

      {/* ── 매트릭스 ───────────────────────────────────────── */}
      <section class="section" id="matrix">
        <div class="sec-head">
          <h2>인물 × 쟁점</h2>
          <span class="sec-meta">6 × 6 · 모든 칸 발언 3개</span>
        </div>

        <div class="matrix-wrap">
          <div class="matrix-scroll">
            <div class="mx-grid" id="mx-grid" role="table" aria-label="인물과 쟁점 매트릭스">
              <div class="mx-corner" role="columnheader">
                <span>인물</span>
                <i>×</i>
                <span>쟁점</span>
              </div>
              {topics.map((t) => (
                <button
                  type="button"
                  class="mx-col"
                  role="columnheader"
                  data-topic={t.id}
                  title={`${t.name} — 발언 ${t.count}개`}
                >
                  <span class="mx-col-name">{t.col}</span>
                  <span class="mx-col-count">{t.count}</span>
                </button>
              ))}
              {persons.map((p) => [
                <button
                  type="button"
                  class="mx-row"
                  role="rowheader"
                  data-person={p.id}
                  title={`${p.name} · ${p.role} — 발언 ${p.count}개`}
                  key={`r-${p.id}`}
                >
                  <span class="mx-row-face">
                    <img src={p.face} width="28" height="28" alt="" />
                  </span>
                  <span class="mx-row-name">{p.name}</span>
                  <span class="mx-row-role">{p.role}</span>
                  <span class="mx-row-count">{p.count}</span>
                </button>,
                ...topics.map((t) => {
                  const c = counts[p.id + "|" + t.id] || 0
                  return (
                    <button
                      type="button"
                      class={`mx-cell${c ? " has" : ""}`}
                      role="cell"
                      data-person={p.id}
                      data-topic={t.id}
                      data-count={c}
                      data-n={c}
                      aria-label={`${p.name} × ${t.name}: 발언 ${c}개`}
                      title={c ? `${p.name} × ${t.name} — 발언 ${c}개` : `${p.name} × ${t.name} — 발언 없음`}
                      key={`c-${p.id}-${t.id}`}
                      disabled={c === 0}
                    >
                      {c > 0 ? <span class="mx-dot">{c}</span> : <span class="mx-empty" />}
                    </button>
                  )
                }),
              ])}
            </div>
          </div>

          <aside class="mx-panel" id="mx-panel" aria-live="polite">
            <div class="mx-panel-empty">
              <span class="mx-panel-kicker">선택</span>
              <p>칸을 누르면 그 발언이 여기에 열립니다.</p>
            </div>
          </aside>
        </div>
      </section>

      {/* ── 타임라인 ───────────────────────────────────────── */}
      <section class="section" id="timeline">
        <div class="sec-head">
          <h2>발언 타임라인</h2>
          <span class="sec-meta">
            인물·쟁점 칩과 기간(월 시작~끝)으로 거릅니다
          </span>
        </div>

        <div class="tl-heat" id="tl-heat" role="group" aria-label="월별 발언 수 — 눌러서 한 달, 이어서 드래그해 기간을 고릅니다">
          {heatMonths.map((m) => (
            <button
              type="button"
              class="heat-cell"
              data-month={m.key}
              title={`${m.long} — 발언 ${m.n}개`}
              aria-label={`${m.long} 발언 ${m.n}개`}
            >
              <span class="heat-bar-wrap">
                <span class="heat-bar" style={{ height: `${Math.max(12, Math.round((m.n / heatMax) * 100))}%` }} />
              </span>
              <span class="heat-n">{m.n}</span>
              <span class="heat-label">{m.label}</span>
            </button>
          ))}
        </div>

        <div class="tl-range" id="tl-range" role="group" aria-label="기간 범위 필터">
          <span class="tl-range-title">기간</span>
          <label class="tl-range-field">
            <span>시작</span>
            <select id="tl-from" aria-label="기간 시작 월">
              <option value="">전체</option>
              {heatMonths.map((m) => (
                <option value={m.key}>{m.long}</option>
              ))}
            </select>
          </label>
          <span class="tl-range-sep" aria-hidden="true">
            ~
          </span>
          <label class="tl-range-field">
            <span>끝</span>
            <select id="tl-to" aria-label="기간 끝 월">
              <option value="">전체</option>
              {heatMonths.map((m) => (
                <option value={m.key}>{m.long}</option>
              ))}
            </select>
          </label>
          <button type="button" id="tl-range-clear" hidden>
            기간 해제
          </button>
          <span class="tl-range-preview" id="tl-range-preview" aria-live="polite">
            전체 기간 · {d.quotes.length}건
          </span>
        </div>

        <div class="tl-controls">
          <div class="chips" id="tl-person-chips" aria-label="인물 필터">
            <button type="button" class="chip chip-all active" data-person="">
              전체
              <span class="chip-n">{d.quotes.length}</span>
            </button>
            {persons.map((p) => (
              <button type="button" class="chip chip-person" data-person={p.id}>
                {p.name}
                <span class="chip-n">{p.count}</span>
              </button>
            ))}
          </div>
          <div class="chips" id="tl-topic-chips" aria-label="쟁점 필터">
            {topics.map((t) => (
              <button type="button" class="chip chip-topic" data-topic={t.id}>
                {t.col}
                <span class="chip-n">{t.count}</span>
              </button>
            ))}
          </div>
          <div class="tl-status">
            <span class="tl-count-wrap">
              <b id="tl-count">{d.quotes.length}</b>건
            </span>
            <span class="tl-status-text" id="tl-status-text">
              전체 기간 · 최신순
            </span>
            <button type="button" id="tl-reset" hidden>
              필터 해제
            </button>
          </div>
        </div>

        <div class="tl-list" id="timeline-list">
          {months.map((m) => (
            <div class="tl-month" data-month={m.key} key={m.key}>
              <div class="tl-month-head">
                <span class="tl-month-label">{m.label}</span>
                <span class="tl-month-rule" />
                <span class="tl-month-count">{m.quotes.length}건</span>
              </div>
              {m.quotes.map((q) => (
                <QuoteCard q={q} latest={q.id === latestId} key={q.id} />
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ── 전과 후 ────────────────────────────────────────── */}
      <section class="section" id="compare">
        <div class="sec-head">
          <h2>같은 사람, 같은 쟁점 — 전과 후</h2>
          <span class="sec-meta">비교 {d.stats.comparisons}쌍</span>
        </div>

        <div class="cmp-tabs" id="cmp-tabs" role="tablist" aria-label="전과 후 고르기">
          {d.comparisons.map((c, i) => {
            const p = persons.find((x) => x.id === c.person)!
            const t = topics.find((x) => x.id === c.topic)!
            return (
              <button
                type="button"
                role="tab"
                aria-selected={i === 0 ? "true" : "false"}
                class={`cmp-tab${i === 0 ? " active" : ""}`}
                data-idx={i}
              >
                <span class="ct-num">{String(i + 1).padStart(2, "0")}</span>
                <span class="ct-name">{p.name}</span>
                <span class="ct-topic">{t.col}</span>
                <span class="ct-gap">{gapShort(c.gapDays)}</span>
              </button>
            )
          })}
        </div>

        <div class="cmp-stage" id="cmp-stage">
          {d.comparisons.map((c, i) => {
            const p = persons.find((x) => x.id === c.person)!
            const t = topics.find((x) => x.id === c.topic)!
            return (
              <div class={`cmp-slide${i === 0 ? " active" : ""}`} data-idx={i} key={c.id}>
                <div class="cmp-grid">
                  <CompareSide q={c.earlier} tag="먼저" />
                  <div class="cmp-mid">
                    <div class="cmp-arrow" aria-hidden="true">
                      →
                    </div>
                    <div class="cmp-gap-label">
                      {c.gapDays === 0 ? (
                        <span class="cmp-sameday">같은 날</span>
                      ) : (
                        <>
                          <b>{c.gapDays}</b>
                          <span>일 뒤</span>
                        </>
                      )}
                    </div>
                  </div>
                  <CompareSide q={c.later} tag="나중" />
                </div>
                <div class="cmp-foot">
                  <span class="cmp-foot-label">
                    {p.name} · {t.name} · {gapText(c.gapDays)}
                  </span>
                  <a href={hrefOf(c.slug)}>비교 노트로 보기 →</a>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ── 말의 지도 ──────────────────────────────────────── */}
      <section class="section" id="graph">
        <div class="sec-head">
          <h2>말의 지도</h2>
          <span class="sec-meta">
            <span class="lg lg-topic">●</span> 쟁점 <span class="lg lg-person">●</span> 인물{" "}
            <span class="lg lg-quote">●</span> 발언
          </span>
        </div>

        <div class="graph-wrap" id="graph-wrap">
          <div class="graph-stage">
            <div class="graph-tools">
              <button type="button" id="graph-quotes-toggle" aria-pressed="true">
                발언 노드 표시
              </button>
              <button type="button" id="graph-full-btn">크게 보기</button>
            </div>
            <svg
              id="record-graph"
              role="img"
              aria-label="인물·쟁점·발언 연결 지도"
              viewBox="0 0 900 620"
              preserveAspectRatio="xMidYMid meet"
            >
              <text x="450" y="310" text-anchor="middle" class="graph-loading">
                지도를 그리는 중…
              </text>
            </svg>
          </div>
          <aside class="graph-panel" id="graph-panel" aria-live="polite">
            <div class="graph-panel-empty">
              <span class="mx-panel-kicker">지도</span>
              <p>노드를 누르면 그 인물·쟁점·발언의 내용이 여기에 열립니다.</p>
            </div>
          </aside>
        </div>
      </section>

      {/* ── 하단: 링크·사진 출처·면책 ───────────────────────── */}
      <section class="home-foot">
        <div class="hf-links">
          <a href="/인물/">인물 노트</a>
          <a href="/쟁점/">쟁점 노트</a>
          <a href="/비교/">비교 노트</a>
          <a href="/tags/">태그 모음</a>
          <a href="#home-top" id="to-top">
            맨 위로 ↑
          </a>
        </div>
        <div class="hf-credits" id="photo-credits">
          <span class="hf-credits-title">사진 출처 · Wikimedia Commons (얼굴 크롭·축소)</span>
          {d.map.photoCredits.map((c) => (
            <span class="hf-credit">
              <a href={c.page} target="_blank" rel="noopener">
                {c.name}
              </a>{" "}
              — {c.author} · {c.license}
            </span>
          ))}
        </div>
      </section>

      <script type="application/json" id="home-data" dangerouslySetInnerHTML={{ __html: dataJson }} />
    </div>
  )
}

Home.css = style
Home.afterDOMLoaded = script

export default (() => Home) satisfies QuartzComponentConstructor
