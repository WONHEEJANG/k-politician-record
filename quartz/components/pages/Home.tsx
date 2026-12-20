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
type Person = { id: string; name: string; role: string; note: string; count: number; slug: string }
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
  comparisons: Comparison[]
}

const D = homeData as unknown as HomeData

/** 노트 slug → 사이트 안 절대 경로 */
const hrefOf = (slug: string) =>
  "/" + slug.split("/").map((s) => encodeURIComponent(s)).join("/")

const dotDate = (iso: string) => iso.replace(/-/g, ". ") + "."

const gapText = (days: number) => (days === 0 ? "같은 날" : `${days}일 뒤`)
const gapShort = (days: number) => (days === 0 ? "같은 날" : `${days}일`)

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
  const latestDate = d.quotes.reduce((m, q) => (q.date > m ? q.date : m), "")
  const sorted = [...d.quotes].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1,
  )
  // 오늘의 한 문장 — OG 이미지(scripts/make_og.py)와 같은 규칙으로 만든 d.today를 쓴다.
  const latest = d.today ?? sorted[0]
  const latestId = latest.id

  const counts: Record<string, number> = {}
  for (const q of d.quotes) {
    const key = q.person + "|" + q.topic
    counts[key] = (counts[key] || 0) + 1
  }

  // 월별 묶음 (최신 월부터)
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

  const latestP = persons.find((p) => p.id === latest.person)!
  const latestT = topics.find((t) => t.id === latest.topic)!

  // 월별 발언 수 (히트 스트립용, 오래된 달부터)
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

  return (
    <div class="home">
      {/* ── 상단 바 ─────────────────────────────────────────── */}
      <header class="home-top" id="home-top">
        <a class="ht-brand" href="/">
          K-POLITICIAN <span>RECORD</span>
        </a>
        <nav class="ht-nav" aria-label="구역 이동">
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

      {/* ── 히어로 ─────────────────────────────────────────── */}
      <section class="hero" id="top">
        <div class="hero-grid">
          <div class="hero-mast">
            <div class="hero-kicker">
              <span>발언 기록</span>
              <span class="dot" />
              <span>{dotDate(d.updated)} 기준</span>
            </div>
            <h1 class="hero-title">
              <span>K-POLITICIAN</span>
              <span class="ht-wide">RECORD</span>
            </h1>
            <p class="hero-tagline">
              여야 {persons.length}명, {d.stats.quotes}개의 말.
              <br />
              <em>언제, 누가, 무엇을 말했나.</em>
            </p>
            <div class="hero-actions">
              <button type="button" class="btn btn-ink" id="random-quote-btn">
                랜덤 발언 보기
              </button>
              <a class="btn btn-ghost" href="#matrix">
                인물 × 쟁점 매트릭스 ↓
              </a>
            </div>
          </div>

          <aside class="hero-feature" id="hero-feature" aria-live="polite">
            <div class="hf-top">
              <span class="hf-head">
                <span class="hf-kicker">오늘의 한 문장</span>
                <span class="hf-label" id="hf-label">
                  최신 발언
                </span>
              </span>
              <span class="hf-date" id="hf-date">
                {dotDate(latest.date)}
              </span>
            </div>
            <blockquote class="hf-quote" id="hf-quote">
              {latest.lines.map((ln, i) => (
                <span class="ql" key={i}>
                  {ln}
                </span>
              ))}
            </blockquote>
            <div class="hf-meta" id="hf-meta">
              <button type="button" class="mini-chip mini-person" data-person={latestP.id}>
                {latestP.name}
              </button>
              <span class="hf-role">{latestP.role}</span>
              <button type="button" class="mini-chip mini-topic" data-topic={latestT.id}>
                {latestT.col}
              </button>
            </div>
            <div class="hf-links" id="hf-links">
              <a href={latest.url} target="_blank" rel="noopener">
                {latest.outlet} 기사 <span aria-hidden="true">↗</span>
              </a>
              <a href={hrefOf(latest.slug)}>발언 노트 →</a>
            </div>
          </aside>
        </div>

        <div class="hero-stats">
          <a class="stat" href="#timeline">
            <b>{d.stats.quotes}</b>
            <span>발언</span>
          </a>
          <a class="stat" href="#matrix">
            <b>{d.stats.persons}</b>
            <span>인물</span>
          </a>
          <a class="stat" href="#matrix">
            <b>{d.stats.topics}</b>
            <span>쟁점</span>
          </a>
          <a class="stat" href="#compare">
            <b>{d.stats.comparisons}</b>
            <span>전과 후</span>
          </a>
          <a class="stat" href="#timeline">
            <b>{d.stats.sources}</b>
            <span>출처 기사</span>
          </a>
          <a class="stat stat-date" href="#timeline">
            <b>{latestDate.slice(5).replace("-", ".")}</b>
            <span>최신 발언</span>
          </a>
        </div>
      </section>

      {/* ── 01 매트릭스 ─────────────────────────────────────── */}
      <section class="section" id="matrix">
        <div class="section-head">
          <div class="sh-num">01</div>
          <div class="sh-main">
            <h2>누가, 어디에 많이 말했나</h2>
            <p class="sh-sub">
              인물 6명 × 쟁점 6개. 칸을 누르면 그 칸에 담긴 발언이 펼쳐지고, 이름을 누르면 아래 타임라인이
              그 사람·그 쟁점으로 바뀝니다. 숫자는 발언 수.
            </p>
          </div>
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
              <p>매트릭스의 칸을 누르면 그 인물이 그 쟁점에 대해 한 말이 여기에 펼쳐집니다.</p>
              <p class="muted">
                왼쪽 행(인물)이나 위쪽 열(쟁점)을 누르면 아래 타임라인이 그 사람·그 쟁점만 걸러 보여 줍니다.
              </p>
            </div>
          </aside>
        </div>
      </section>

      {/* ── 02 타임라인 ─────────────────────────────────────── */}
      <section class="section" id="timeline">
        <div class="section-head">
          <div class="sh-num">02</div>
          <div class="sh-main">
            <h2>발언 타임라인</h2>
            <p class="sh-sub">
              큰 글씨가 직접 인용, 작은 글씨가 기사에 적힌 상황과 출처입니다. 인물·쟁점 칩과 기간(월 시작~끝)으로 걸러 볼 수
              있습니다.
            </p>
          </div>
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

      {/* ── 03 전과 후 ──────────────────────────────────────── */}
      <section class="section" id="compare">
        <div class="section-head">
          <div class="sh-num">03</div>
          <div class="sh-main">
            <h2>같은 사람, 같은 쟁점 — 전과 후</h2>
            <p class="sh-sub">
              한 사람이 같은 쟁점에 대해 먼저 한 말과 나중에 한 말을 날짜 순으로 나란히 두었습니다.
            </p>
          </div>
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

      {/* ── 04 지도 ─────────────────────────────────────────── */}
      <section class="section" id="graph">
        <div class="section-head">
          <div class="sh-num">04</div>
          <div class="sh-main">
            <h2>말의 지도</h2>
            <p class="sh-sub">
              <span class="lg lg-topic">●</span> 쟁점 <span class="lg lg-person">●</span> 인물{" "}
              <span class="lg lg-quote">●</span> 발언. 점 하나가 발언 하나이고, 노드를 누르면 그 사람·쟁점의
              발언이 열립니다. 끌어서 옮길 수도 있습니다.
            </p>
          </div>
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
              <ul class="graph-honors">
                <li>
                  <span class="lg lg-topic">●</span> 쟁점 {d.stats.topics}개
                </li>
                <li>
                  <span class="lg lg-person">●</span> 인물 {d.stats.persons}명
                </li>
                <li>
                  <span class="lg lg-quote">●</span> 발언 {d.stats.quotes}개
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </section>

      {/* ── 원본 볼트 안내 ──────────────────────────────────── */}
      <section class="home-foot">
        <div class="hf-block">
          <h3>원본은 옵시디언 볼트</h3>
          <p>
            이 사이트는 저장소의 <code>content/</code> 폴더를 옵시디언 볼트로 쓰고, 그 볼트를 Quartz 4로
            빌드합니다. 옵시디언에서 <code>content</code> 폴더를 볼트로 열면 노트 {d.stats.persons +
              d.stats.topics +
              d.stats.quotes +
              d.stats.comparisons +
              1}
            개와 그래프 색 그룹이 그대로 보입니다. 홈은 같은 데이터로 만든 탐색 화면입니다.
          </p>
        </div>
        <div class="hf-links">
          <a href="/인물/">인물 노트</a>
          <a href="/쟁점/">쟁점 노트</a>
          <a href="/비교/">비교 노트</a>
          <a href="/tags/">태그 모음</a>
          <a href="#top">맨 위로 ↑</a>
        </div>
      </section>

      <script type="application/json" id="home-data" dangerouslySetInnerHTML={{ __html: dataJson }} />
    </div>
  )
}

Home.css = style
Home.afterDOMLoaded = script

export default (() => Home) satisfies QuartzComponentConstructor
