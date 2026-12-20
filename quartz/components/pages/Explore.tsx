import { QuartzComponent, QuartzComponentProps } from "../types"
import { D, HomeTop, HomeFoot, dotDate, hrefOf, type Person, type Quote } from "./HomeChrome"

/* ── 데이터 계산 (빌드 시점) ─────────────────────────────── */
const d = D
const persons = d.persons
const topics = d.topics
const keywords = d.keywords ?? []
const pById: Record<string, Person> = {}
persons.forEach((p) => (pById[p.id] = p))
const latestDate = d.quotes.reduce((m, q) => (q.date > m ? q.date : m), "")
const sorted = [...d.quotes].sort((a, b) =>
  a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1,
)
const latest = d.today ?? sorted[0]
const latestId = latest.id

const counts: Record<string, number> = {}
for (const q of d.quotes) {
  for (const kid of q.keywords ?? []) {
    const key = q.person + "|" + kid
    counts[key] = (counts[key] || 0) + 1
  }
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
  .map((k) => ({
    key: k,
    n: monthCount[k],
    label: `${Number(k.slice(5, 7))}월`,
    long: `${k.slice(0, 4)}년 ${Number(k.slice(5, 7))}월`,
  }))
const heatMax = Math.max(1, ...heatMonths.map((m) => m.n))

const dataJson = JSON.stringify(d).replace(/</g, "\\u003c")

const gapText = (days: number) => (days === 0 ? "같은 날" : `${days}일 뒤`)
const gapShort = (days: number) => (days === 0 ? "같은 날" : `${days}일`)

function QuoteCard({ q, latest: isLatest }: { q: Quote; latest?: boolean }) {
  const p = pById[q.person]
  const t = topics.find((x) => x.id === q.topic)!
  return (
    <article class="qcard" id={`q-${q.id}`} data-id={q.id} data-person={q.person} data-topic={q.topic}>
      <div class="qcard-rail">
        <time datetime={q.date}>{q.date}</time>
        {isLatest && <span class="qcard-new">최신</span>}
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
  const p = pById[q.person]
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

/* ── 매트릭스 ───────────────────────────────────────────── */
function MatrixSection() {
  return (
    <section class="section explore-section" id="matrix">
      <div class="sec-head">
        <h2>인물 × 키워드</h2>
        <span class="sec-meta">
          {persons.length} × {keywords.length} · 발언이 있는 칸에 숫자
        </span>
      </div>

      <div class="matrix-wrap">
        <div class="matrix-scroll">
          <div class="mx-grid" id="mx-grid" role="table" aria-label="인물과 키워드 매트릭스">
            <div class="mx-corner" role="columnheader">
              <span>인물</span>
              <i>×</i>
              <span>키워드</span>
            </div>
            {keywords.map((k) => (
              <button
                type="button"
                class="mx-col"
                role="columnheader"
                data-keyword={k.id}
                title={`${k.name} — 발언 ${k.count}개`}
              >
                <span class="mx-col-name">{k.short}</span>
                <span class="mx-col-count">{k.count}</span>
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
              ...keywords.map((k) => {
                const c = counts[p.id + "|" + k.id] || 0
                return (
                  <button
                    type="button"
                    class={`mx-cell${c ? " has" : ""}`}
                    role="cell"
                    data-person={p.id}
                    data-keyword={k.id}
                    data-count={c}
                    data-n={c}
                    aria-label={`${p.name} × ${k.name}: 발언 ${c}개`}
                    title={c ? `${p.name} × ${k.name} — 발언 ${c}개` : `${p.name} × ${k.name} — 발언 없음`}
                    key={`c-${p.id}-${k.id}`}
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
  )
}

/* ── 타임라인 ───────────────────────────────────────────── */
function TimelineSection() {
  return (
    <section class="section explore-section" id="timeline">
      <div class="sec-head">
        <h2>발언 타임라인</h2>
        <span class="sec-meta">인물·쟁점 칩과 기간(월 시작~끝)으로 거릅니다 · {d.quotes.length}개</span>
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
  )
}

/* ── 전과 후 ────────────────────────────────────────────── */
function CompareSection() {
  return (
    <section class="section explore-section" id="compare">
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
  )
}

/* ── 말의 지도 ──────────────────────────────────────────── */
function GraphSection() {
  return (
    <section class="section explore-section" id="graph">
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
  )
}

type Kind = "matrix" | "timeline" | "compare" | "graph"
const TABS: [Kind, string, string][] = [
  ["matrix", "매트릭스", "/매트릭스"],
  ["timeline", "타임라인", "/타임라인"],
  ["compare", "전과 후", "/전과-후"],
  ["graph", "말의 지도", "/지도"],
]

function ExploreView({ kind }: { kind: Kind }) {
  return (
    <div class={`home fm-home explore-home xp-${kind}`} data-kind={kind}>
      <HomeTop active={kind} />
      <nav class="xp-tabs" aria-label="탐색 보기">
        {TABS.map(([k, label, href]) => (
          <a href={href} class={k === kind ? "active" : undefined} aria-current={k === kind ? "page" : undefined}>
            {label}
          </a>
        ))}
        <a class="xp-back" href="/">
          ← 키워드
        </a>
      </nav>
      {kind === "matrix" && <MatrixSection />}
      {kind === "timeline" && <TimelineSection />}
      {kind === "compare" && <CompareSection />}
      {kind === "graph" && <GraphSection />}
      <HomeFoot />
      <script type="application/json" id="home-data" dangerouslySetInnerHTML={{ __html: dataJson }} />
    </div>
  )
}

export const MatrixPage: QuartzComponent = (_props: QuartzComponentProps) => <ExploreView kind="matrix" />
export const TimelinePage: QuartzComponent = (_props: QuartzComponentProps) => <ExploreView kind="timeline" />
export const ComparePage: QuartzComponent = (_props: QuartzComponentProps) => <ExploreView kind="compare" />
export const GraphPage: QuartzComponent = (_props: QuartzComponentProps) => <ExploreView kind="graph" />
