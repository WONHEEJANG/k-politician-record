import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
  forceX,
  forceY,
} from "d3"

type Q = {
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
type P = {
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
  photo: {
    file: string
    author: string
    license: string
    licenseUrl: string
    page: string
    date: string
    edit: string
  }
}
type T = { id: string; name: string; short: string; col: string; desc: string; count: number; slug: string }
type C = {
  id: string
  person: string
  topic: string
  earlier: Q
  later: Q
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
type K = { id: string; name: string; short: string; desc: string; count: number; slug: string }
type HomeData = {
  updated: string
  siteName: string
  description: string
  disclaimer: string
  stats: { quotes: number; persons: number; topics: number; keywords?: number; comparisons: number; sources: number }
  persons: P[]
  topics: T[]
  keywords?: K[]
  quotes: Q[]
  today?: Q
  map: {
    edges: MapEdge[]
    lineTopicLabel: Record<string, string>
    photoCredits: (P["photo"] & { id: string; name: string; face: string })[]
  }
  comparisons: C[]
}

const esc = (s: string) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")

const noteHref = (slug: string) =>
  "/" + slug.split("/").map((s) => encodeURIComponent(s)).join("/")

const dotDate = (iso: string) => iso.replace(/-/g, ". ") + "."

const SVG_NS = "http://www.w3.org/2000/svg"

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {},
): SVGElementTagNameMap[K] {
  const e = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
  return e
}

function initHome() {
  const slug = document.body.dataset.slug || ""
  const PAGE_SLUGS = new Set(["index", "매트릭스", "타임라인", "전과-후", "지도"])
  if (!PAGE_SLUGS.has(slug)) return
  const isHome = slug === "index"
  const isTimeline = slug === "타임라인"
  const dataEl = document.getElementById("home-data")
  if (!dataEl) return
  let D: HomeData
  try {
    D = JSON.parse(dataEl.textContent || "{}")
  } catch {
    return
  }
  if (!D || !D.quotes || !D.persons || !D.topics) return

  const P: Record<string, P> = {}
  const T: Record<string, T> = {}
  D.persons.forEach((p) => (P[p.id] = p))
  D.topics.forEach((t) => (T[t.id] = t))
  const KEYWORDS: K[] = D.keywords || []
  const K: Record<string, K> = {}
  KEYWORDS.forEach((k) => (K[k.id] = k))
  const TOPIC_TO_KEYWORD: Record<string, string> = {
    judicial: "kw-court",
    election: "kw-election",
    realestate: "kw-realestate",
    ai: "kw-ai",
    fiscal: "kw-budget",
    prosecution: "kw-prosecution",
  }

  const latestDate = D.quotes.reduce((m, q) => (q.date > m ? q.date : m), "")
  // 오늘의 한 문장 — 데이터의 today(날짜 최신, 같은 날이면 id 큰 순)를 쓴다.
  const latestQuote = D.today || D.quotes.find((q) => q.date === latestDate)!
  const DEFAULT_KEYWORD = ([...KEYWORDS].sort((a, b) => b.count - a.count)[0] || KEYWORDS[0] || { id: "" }).id
  // state.topic·person·query·from·to는 타임라인 필터, state.mxKeyword는 매트릭스 선택,
  // state.keyword·open은 6차 홈의 가운데 키워드 구름과 펼침 상태다.
  const state = {
    person: "",
    topic: "",
    mxKeyword: "",
    keyword: DEFAULT_KEYWORD,
    open: false,
    query: "",
    from: "",
    to: "",
  }
  const FILTER_KEY = "krecord:filters:v1"
  const allMonths = Array.from(new Set(D.quotes.map((q) => q.date.slice(0, 7)))).sort()
  const MONTH_RE = /^\d{4}-\d{2}$/
  const monthLabel = (k: string) => `${k.slice(0, 4)}년 ${Number(k.slice(5, 7))}월`

  // URL 쿼리("?p=김민석&t=추경&m=2026-06~2026-12&q=…")로 필터 상태를 공유한다.
  // m은 한 달이면 "YYYY-MM", 기간이면 "YYYY-MM~YYYY-MM". 노트에 갔다가 돌아와도
  // sessionStorage에 저장한 마지막 필터를 되살린다.
  const decodeParam = (s: string) => {
    try {
      return decodeURIComponent(s.replace(/\+/g, " "))
    } catch {
      return s
    }
  }
  const norm = (s: string) => s.replace(/[\s·ㆍ\-]/g, "").toLowerCase()
  function matchPerson(raw: string): string {
    const v = norm(raw)
    if (!v) return ""
    const hit = D.persons.find(
      (p) => norm(p.id) === v || norm(p.name) === v || norm(p.name).includes(v) || norm(p.role).includes(v),
    )
    return hit ? hit.id : ""
  }
  function matchTopic(raw: string): string {
    const v = norm(raw)
    if (!v) return ""
    const hit = D.topics.find(
      (t) =>
        norm(t.id) === v ||
        norm(t.short) === v ||
        norm(t.col) === v ||
        norm(t.name) === v ||
        norm(t.col).includes(v) ||
        norm(t.short).includes(v) ||
        norm(t.name).includes(v),
    )
    return hit ? hit.id : ""
  }
  function matchKeyword(raw: string): string {
    const v = norm(raw)
    if (!v) return ""
    const hit = KEYWORDS.find(
      (k) =>
        norm(k.id) === v ||
        norm(k.short) === v ||
        norm(k.name) === v ||
        norm(k.short).includes(v) ||
        norm(k.name).includes(v),
    )
    return hit ? hit.id : ""
  }
  function applyParams(sp: URLSearchParams) {
    const p = sp.get("p") || ""
    const t = sp.get("t") || ""
    const m = sp.get("m") || ""
    const q = sp.get("q") || ""
    state.person = ""
    state.topic = ""
    state.mxKeyword = ""
    state.query = ""
    state.from = ""
    state.to = ""
    state.keyword = DEFAULT_KEYWORD
    state.open = false
    if (p) state.person = matchPerson(decodeParam(p))
    if (t) {
      const kwHit = isHome ? matchKeyword(decodeParam(t)) : ""
      if (kwHit) {
        state.keyword = kwHit
      } else {
        state.topic = matchTopic(decodeParam(t))
        if (isHome && state.topic) {
          const mapped = TOPIC_TO_KEYWORD[state.topic]
          if (mapped && K[mapped]) state.keyword = mapped
        }
      }
    }
    if (m) {
      const parts = decodeParam(m).split("~").map((s) => s.trim())
      let a = MONTH_RE.test(parts[0] || "") ? parts[0] : ""
      let b = MONTH_RE.test(parts[1] || "") ? parts[1] : a
      if (a && !b) b = a
      if (b && !a) a = b
      if (a && b) {
        if (a > b) [a, b] = [b, a]
        if (a < allMonths[0]) a = allMonths[0]
        if (b > allMonths[allMonths.length - 1]) b = allMonths[allMonths.length - 1]
        state.from = a
        state.to = b
      }
    }
    if (q) state.query = decodeParam(q)
    if (searchInput) searchInput.value = state.query
    if (isHome) {
      state.open = !!t || !!state.person
    }
  }
  function readURLState() {
    let sp: URLSearchParams | null = null
    try {
      sp = new URLSearchParams(window.location.search)
    } catch {
      return
    }
    const hasAny = ["p", "t", "m", "q"].some((k) => sp!.get(k))
    if (hasAny) {
      applyParams(sp)
      return
    }
    // SPA로 노트에 갔다가 홈으로 돌아온 경우: 저장해 둔 필터를 되살린다.
    try {
      const saved = window.sessionStorage.getItem(FILTER_KEY)
      if (saved) applyParams(new URLSearchParams(saved))
    } catch {
      /* sessionStorage를 쓸 수 없는 환경은 무시 */
    }
  }
  function currentQueryString(): string {
    const sp = new URLSearchParams()
    if (isHome) {
      if (state.open && K[state.keyword]) sp.set("t", K[state.keyword].short)
      if (state.person) sp.set("p", P[state.person].name)
      if (state.from && state.to) sp.set("m", state.from === state.to ? state.from : `${state.from}~${state.to}`)
      if (state.query.trim()) sp.set("q", state.query.trim())
      return sp.toString()
    }
    if (state.person) sp.set("p", P[state.person].name)
    if (state.topic) sp.set("t", T[state.topic].short)
    if (state.from && state.to) sp.set("m", state.from === state.to ? state.from : `${state.from}~${state.to}`)
    if (state.query.trim()) sp.set("q", state.query.trim())
    return sp.toString()
  }
  function syncURL() {
    // 전과 후·말의 지도는 필터 없는 뷰라 주소를 건드리지 않는다.
    if (slug === "전과-후" || slug === "지도") return
    try {
      const qs = currentQueryString()
      const next = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash
      window.history.replaceState(null, "", next)
      try {
        if (qs) window.sessionStorage.setItem(FILTER_KEY, qs)
        else window.sessionStorage.removeItem(FILTER_KEY)
      } catch {
        /* 무시 */
      }
    } catch {
      /* 무시 */
    }
  }

  const on = (
    el: Element | null | undefined,
    ev: string,
    fn: (e: any) => void,
    opts?: AddEventListenerOptions,
  ) => {
    if (!el) return
    el.addEventListener(ev, fn as EventListener, opts)
    window.addCleanup(() => el.removeEventListener(ev, fn as EventListener, opts))
  }

  /* ───────────────────────── 타임라인 ───────────────────────── */

  const quoteCardHTML = (q: Q) => {
    const p = P[q.person]
    const t = T[q.topic]
    const isLatest = q.id === latestQuote.id
    return `<article class="qcard${isLatest ? " is-latest" : ""}" id="q-${q.id}" data-id="${q.id}" data-person="${q.person}" data-topic="${q.topic}">
      <div class="qcard-rail"><time datetime="${q.date}">${q.date}</time>${isLatest ? '<span class="qcard-new">최신</span>' : ""}</div>
      <div class="qcard-main">
        <div class="qcard-tags">
          <button type="button" class="mini-chip mini-person" data-person="${p.id}">${esc(p.name)}</button>
          <span class="qcard-role">${esc(p.role)}</span>
          <button type="button" class="mini-chip mini-topic" data-topic="${t.id}">${esc(t.col)}</button>
        </div>
        <blockquote class="qcard-quote">${q.lines.map((l) => `<span class="ql">${esc(l)}</span>`).join("")}</blockquote>
        <p class="qcard-ctx">${esc(q.context)}</p>
        <div class="qcard-foot">
          <a class="qcard-src" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.outlet)} — ${esc(q.sourceTitle)} <span aria-hidden="true">↗</span></a>
          <a class="qcard-note" href="${noteHref(q.slug)}">발언 노트 →</a>
        </div>
      </div>
    </article>`
  }

  const tlList = document.getElementById("timeline-list")
  const tlCount = document.getElementById("tl-count")
  const tlStatusText = document.getElementById("tl-status-text")
  const tlReset = document.getElementById("tl-reset") as HTMLButtonElement | null

  function matchQuery(q: Q, words: string[]): boolean {
    if (!words.length) return true
    const p = P[q.person]
    const t = T[q.topic]
    const hay = [
      q.lines.join(" "),
      q.context,
      q.title,
      q.outlet,
      q.sourceTitle,
      q.date,
      p.name,
      p.role,
      t.name,
      t.col,
      t.short,
      t.desc,
      ...(q.keywords || []).flatMap((kid) => [K[kid]?.short || "", K[kid]?.name || "", K[kid]?.desc || ""]),
    ]
      .join(" ")
      .toLowerCase()
    return words.every((w) => hay.includes(w))
  }

  function queryWords(query = state.query): string[] {
    return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  }

  /** 필터 조합 하나를 그대로 적용했을 때 맞는 발언 수(미리보기·결과 수 공용).
   *  넘기지 않은 항목은 현재 state를 따르고, 빈 문자열을 넘기면 그 항목을 무시한다. */
  function countWith(f: {
    person?: string
    topic?: string
    keyword?: string
    from?: string
    to?: string
    query?: string
  }): number {
    const person = f.person !== undefined ? f.person : state.person
    const topic = f.topic !== undefined ? f.topic : state.topic
    const keyword = f.keyword !== undefined ? f.keyword : ""
    const from = f.from !== undefined ? f.from : state.from
    const to = f.to !== undefined ? f.to : state.to
    const query = f.query !== undefined ? f.query : state.query
    const words = queryWords(query)
    let n = 0
    for (const q of D.quotes) {
      if (person && q.person !== person) continue
      if (topic && q.topic !== topic) continue
      if (keyword && !(q.keywords || []).includes(keyword)) continue
      const mk = q.date.slice(0, 7)
      if (from && mk < from) continue
      if (to && mk > to) continue
      if (!matchQuery(q, words)) continue
      n++
    }
    return n
  }

  function filteredQuotes(): Q[] {
    const words = queryWords()
    return D.quotes
      .filter((q) => {
        if (state.person && q.person !== state.person) return false
        if (state.topic && q.topic !== state.topic) return false
        const mk = q.date.slice(0, 7)
        if (state.from && mk < state.from) return false
        if (state.to && mk > state.to) return false
        return matchQuery(q, words)
      })
      .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1))
  }

  const rangeText = (from: string, to: string): string => {
    if (!from || !to) return "전체 기간"
    return from === to ? monthLabel(from) : `${monthLabel(from)} ~ ${monthLabel(to)}`
  }

  function renderTimeline() {
    if (!tlList) return
    const list = filteredQuotes()
    if (!list.length) {
      tlList.innerHTML = `<div class="tl-empty"><p>조건에 맞는 발언이 없습니다.</p><button type="button" class="tl-empty-reset">필터 해제</button></div>`
    } else {
      let html = ""
      let curMonth = ""
      let group: Q[] = []
      const flush = () => {
        if (!group.length) return
        const [y, m] = curMonth.split("-")
        html += `<div class="tl-month" data-month="${curMonth}"><div class="tl-month-head"><span class="tl-month-label">${y}년 ${Number(m)}월</span><span class="tl-month-rule"></span><span class="tl-month-count">${group.length}건</span></div>${group.map(quoteCardHTML).join("")}</div>`
      }
      for (const q of list) {
        const mk = q.date.slice(0, 7)
        if (mk !== curMonth) {
          flush()
          curMonth = mk
          group = []
        }
        group.push(q)
      }
      flush()
      tlList.innerHTML = html
    }
    if (tlCount) tlCount.textContent = String(list.length)
    if (tlStatusText) {
      const bits: string[] = []
      if (state.person) bits.push(P[state.person].name)
      if (state.topic) bits.push(T[state.topic].col)
      if (state.from && state.to) bits.push(rangeText(state.from, state.to))
      if (state.query.trim()) bits.push(`“${state.query.trim()}”`)
      tlStatusText.textContent = bits.length ? `${bits.join(" · ")} · 최신순` : "전체 기간 · 최신순"
    }
  }

  /* ───────────────────────── 매트릭스 패널 ───────────────────────── */

  const cellQuoteHTML = (q: Q) => `<article class="mq">
    <div class="mq-meta"><time datetime="${q.date}">${dotDate(q.date)}</time><span class="mq-sep">·</span><span>${esc(q.outlet)}</span></div>
    <blockquote class="mq-quote">${q.lines.map((l) => `<span class="ql">${esc(l)}</span>`).join("")}</blockquote>
    <p class="mq-ctx">${esc(q.context)}</p>
    <div class="mq-foot"><a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.outlet)} 기사 <span aria-hidden="true">↗</span></a><a href="${noteHref(q.slug)}">발언 노트 →</a></div>
  </article>`

  function renderPanel() {
    const panel = document.getElementById("mx-panel")
    if (!panel) return
    if (state.person && state.mxKeyword && K[state.mxKeyword]) {
      const p = P[state.person]
      const k = K[state.mxKeyword]
      const qs = D.quotes
        .filter((q) => q.person === state.person && (q.keywords || []).includes(state.mxKeyword))
        .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1))
      panel.innerHTML =
        `<div class="mx-panel-head"><div class="mpp-title"><span class="mpp-person">${esc(p.name)}</span><span class="mpp-x">×</span><span class="mpp-topic">${esc(k.short)}</span></div><span class="mpp-count">발언 ${qs.length}개</span></div>` +
        qs.map(cellQuoteHTML).join("") +
        `<div class="mx-panel-links"><a href="${noteHref(p.slug)}">${esc(p.name)} 노트 →</a><a href="${noteHref(k.slug)}">${esc(k.name)} 키워드 노트 →</a></div>`
      panel.classList.add("has-selection")
    } else {
      panel.classList.remove("has-selection")
      panel.innerHTML = `<div class="mx-panel-empty"><span class="mx-panel-kicker">선택</span><p>칸을 누르면 그 발언이 여기에 열립니다.</p></div>`
    }
  }

  const searchInput = document.getElementById("home-search") as HTMLInputElement | null
  const searchClear = document.getElementById("home-search-clear")
  const tlFrom = document.getElementById("tl-from") as HTMLSelectElement | null
  const tlTo = document.getElementById("tl-to") as HTMLSelectElement | null
  const tlRangeClear = document.getElementById("tl-range-clear") as HTMLButtonElement | null
  const tlRangePreview = document.getElementById("tl-range-preview")

  function syncRangeInputs() {
    if (tlFrom) tlFrom.value = state.from || ""
    if (tlTo) tlTo.value = state.to || ""
    if (tlRangeClear) tlRangeClear.hidden = !(state.from && state.to)
  }

  /** 기간 컨트롤 옆의 결과 수 미리보기 (드래그 중에는 임시 범위로 계산). */
  function updateRangePreview(lo = state.from, hi = state.to) {
    if (!tlRangePreview) return
    const n = countWith({ from: lo, to: hi })
    tlRangePreview.textContent = `${rangeText(lo, hi)} · ${n}건`
  }

  /** 히트 스트립을 주어진 기간 상태로 칠한다. 숫자·막대는 인물·쟁점·검색어와
   *  겹쳤을 때 그 달에 맞는 결과 수(필터 조합 미리보기)다. */
  function paintHeat(lo: string, hi: string) {
    const hasR = !!(lo && hi)
    const counts: Record<string, number> = {}
    let maxN = 1
    for (const mk of allMonths) {
      const n = countWith({ from: mk, to: mk })
      counts[mk] = n
      if (n > maxN) maxN = n
    }
    document.querySelectorAll<HTMLElement>("#tl-heat .heat-cell").forEach((el) => {
      const mk = el.dataset.month || ""
      const n = counts[mk] || 0
      const inR = hasR && mk >= lo && mk <= hi
      const single = hasR && lo === hi && mk === lo
      el.classList.toggle("active", single)
      el.classList.toggle("in-range", inR && !single)
      el.classList.toggle("range-start", inR && mk === lo)
      el.classList.toggle("range-end", inR && mk === hi)
      el.classList.toggle("dim", hasR && !inR)
      el.classList.toggle("zero", n === 0)
      const nEl = el.querySelector(".heat-n")
      if (nEl) nEl.textContent = String(n)
      const bar = el.querySelector(".heat-bar") as HTMLElement | null
      if (bar) bar.style.height = `${Math.max(10, Math.round((n / maxN) * 100))}%`
      el.title = `${monthLabel(mk)} — 발언 ${n}개`
      el.setAttribute("aria-label", `${monthLabel(mk)} 발언 ${n}개`)
    })
  }

  function updateUI() {
    // 칩 숫자 = 다른 필터(인물·쟁점·기간·검색어)를 그대로 둔 채 이 칩을 골랐을 때의 결과 수 미리보기
    document.querySelectorAll<HTMLElement>("#tl-person-chips .chip").forEach((el) => {
      const pid = el.dataset.person || ""
      const active = pid === "" ? !state.person && !state.topic : pid === state.person
      el.classList.toggle("active", active)
      const n = countWith({ person: pid })
      const nEl = el.querySelector(".chip-n")
      if (nEl) nEl.textContent = String(n)
      el.classList.toggle("zero", n === 0)
    })
    document.querySelectorAll<HTMLElement>("#tl-topic-chips .chip").forEach((el) => {
      const tid = el.dataset.topic || ""
      el.classList.toggle("active", tid === state.topic)
      const n = countWith({ topic: tid })
      const nEl = el.querySelector(".chip-n")
      if (nEl) nEl.textContent = String(n)
      el.classList.toggle("zero", n === 0)
    })
    document.querySelectorAll<HTMLElement>(".mx-row").forEach((el) => {
      const pid = el.dataset.person || ""
      el.classList.toggle("active", pid === state.person)
      const n = countWith({ person: pid, topic: "" })
      const c = el.querySelector(".mx-row-count")
      if (c) c.textContent = String(n)
    })
    document.querySelectorAll<HTMLElement>(".mx-col").forEach((el) => {
      const kid = el.dataset.keyword || ""
      el.classList.toggle("active", !!state.mxKeyword && kid === state.mxKeyword)
      const n = countWith({ person: "", topic: "", keyword: kid })
      const c = el.querySelector(".mx-col-count")
      if (c) c.textContent = String(n)
    })
    document.querySelectorAll<HTMLElement>(".mx-cell").forEach((el) => {
      const d = el.dataset
      const sel = !!(state.person && state.mxKeyword && d.person === state.person && d.keyword === state.mxKeyword)
      const dim =
        (!!state.person && d.person !== state.person) || (!!state.mxKeyword && d.keyword !== state.mxKeyword)
      el.classList.toggle("sel", sel)
      el.classList.toggle("dim", dim)
      const base = Number(d.count || 0)
      const n = countWith({ person: d.person || "", topic: "", keyword: d.keyword || "" })
      el.classList.toggle("zero-preview", base > 0 && n === 0)
      const dot = el.querySelector(".mx-dot, .mx-empty")
      if (dot) {
        if (n > 0) {
          dot.classList.add("mx-dot")
          dot.classList.remove("mx-empty")
          dot.textContent = String(n)
        } else if (base > 0) {
          dot.classList.add("mx-dot")
          dot.classList.remove("mx-empty")
          dot.textContent = "0"
        } else {
          dot.classList.remove("mx-dot")
          dot.classList.add("mx-empty")
          dot.textContent = ""
        }
      }
      if (base > 0) {
        const pn = P[d.person || ""]?.name || ""
        const tn = T[d.topic || ""]?.name || ""
        el.title = `${pn} × ${tn} — 발언 ${n}개${n !== base ? ` (전체 ${base}개)` : ""}`
      }
    })
    if (tlReset)
      tlReset.hidden = !(state.person || state.topic || state.query.trim() || state.from || state.to)
    if (searchClear) (searchClear as HTMLElement).hidden = !(searchInput && searchInput.value)
    syncRangeInputs()
    paintHeat(state.from, state.to)
    updateRangePreview()
  }

  /* ───────────────────────── 6차 키워드 구름 + 얼굴 14 홈 ───────────────────────── */

  const kwHome = document.getElementById("kw-home")
  const kwStage = document.getElementById("kw-stage")
  const kwCloud = document.getElementById("kw-cloud")
  const kwListEl = document.getElementById("kw-list")
  const kwSearchEl = document.getElementById("kw-search")
  const kwLinesEl = document.getElementById("kw-lines") as unknown as SVGSVGElement | null
  const kwNodes = Array.from(document.querySelectorAll<HTMLElement>(".kw-node-wrap"))
  const kwWords = Array.from(document.querySelectorAll<HTMLElement>(".kw-word"))

  const kwPreviewLines = (lines: string[]) => lines.map((l) => `<span class="ql">${esc(l)}</span>`).join("")

  const shortRoleText = (p: P) =>
    p.role
      .replace(p.party, p.partyShort)
      .replace(/\s*\(.*\)\s*/g, "")
      .trim() || p.partyShort

  const qNewestFirst = (a: Q, b: Q) =>
    a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1

  function kwQuotes(pid: string, kid: string): Q[] {
    return D.quotes.filter((q) => q.person === pid && (q.keywords || []).includes(kid)).sort(qNewestFirst)
  }

  const isNarrow = () => {
    try {
      return window.matchMedia("(max-width: 900px)").matches
    } catch {
      return false
    }
  }

  function positionKwLines() {
    if (!kwLinesEl) return
    const narrow = isNarrow()
    kwLinesEl.querySelectorAll<SVGLineElement>(".kw-line").forEach((ln) => {
      const w = kwNodes.find((n) => n.dataset.person === ln.dataset.person)
      if (!w) return
      const x = (narrow ? w.style.getPropertyValue("--mx") : w.style.getPropertyValue("--x")).replace("%", "")
      const y = (narrow ? w.style.getPropertyValue("--my") : w.style.getPropertyValue("--y")).replace("%", "")
      if (x) ln.setAttribute("x2", x)
      if (y) ln.setAttribute("y2", y)
    })
  }

  function renderKwStage() {
    if (!kwHome || !kwStage) return
    const kid = state.keyword
    const k = K[kid] || KEYWORDS[0]
    if (!k) return
    kwHome.dataset.open = state.open ? "true" : "false"
    kwHome.dataset.keyword = kid
    kwHome.classList.toggle("is-open", state.open)
    kwHome.classList.toggle("has-person", !!state.person)
    if (!state.open) kwStage.classList.remove("replay")

    kwWords.forEach((el) => {
      const wkid = el.dataset.keyword || ""
      const wk = K[wkid]
      const cur = wkid === kid
      el.classList.toggle("is-current", cur)
      el.classList.toggle("is-active-kw", cur && state.open)
      el.setAttribute("aria-pressed", cur && state.open ? "true" : "false")
      el.setAttribute(
        "aria-label",
        `키워드 ${wk?.short || ""} — ${cur && state.open ? "접기" : `발언 ${wk?.count || 0}개 보기`}`,
      )
    })
    positionKwLines()

    kwNodes.forEach((w) => {
      const pid = w.dataset.person || ""
      const sel = pid === state.person
      w.classList.toggle("is-sel", sel)
      const qs = kwQuotes(pid, kid)
      w.classList.toggle("no-quote", qs.length === 0)
      w.classList.toggle("has-quote", qs.length > 0)
      w.classList.toggle("is-linked", state.open && qs.length > 0)
      const btn = w.querySelector(".kw-node")
      if (btn) {
        btn.setAttribute("aria-pressed", sel ? "true" : "false")
        btn.setAttribute(
          "aria-label",
          `${P[pid]?.name || ""} ${P[pid]?.role || ""} — ${k.short} 발언 ${qs.length}개 보기`,
        )
      }
      const bub = w.querySelector(".kw-bubble") as HTMLElement | null
      if (bub) {
        if (state.open && qs.length) {
          const q = qs[0]
          const more = qs.length > 1 ? `<em>+${qs.length - 1}</em>` : ""
          bub.innerHTML = `<time datetime="${q.date}">${dotDate(q.date)}${more}</time><p>${esc(q.lines[0])}</p>`
          bub.classList.add("show")
        } else {
          bub.classList.remove("show")
          bub.innerHTML = ""
        }
      }
    })
  }

  function kwQuoteBlock(q: Q): string {
    return `<article class="kwq" data-id="${q.id}">
      <div class="kwq-head"><time datetime="${q.date}">${dotDate(q.date)}</time><span class="kwq-outlet">${esc(q.outlet)}</span></div>
      <blockquote class="kwq-quote">${kwPreviewLines(q.lines)}</blockquote>
      <p class="kwq-ctx">${esc(q.context)}</p>
      <div class="kwq-foot"><a href="${esc(q.url)}" target="_blank" rel="noopener">기사 <span aria-hidden="true">↗</span></a><a href="${noteHref(q.slug)}">발언 노트 →</a></div>
    </article>`
  }

  function renderKwList() {
    if (!kwListEl) return
    if (!state.open) {
      kwListEl.hidden = true
      kwListEl.innerHTML = ""
      kwListEl.classList.remove("is-open")
      return
    }
    const kid = state.keyword
    const k = K[kid] || KEYWORDS[0]
    if (!k) return
    const speakers = D.persons.filter((p) => kwQuotes(p.id, kid).length > 0).length
    const blocks = D.persons
      .map((p) => {
        const qs = kwQuotes(p.id, kid)
        if (!qs.length) return ""
        const latestQ = qs[0]
        const expanded = state.person === p.id
        return `<article class="kwp party-${p.partyClass}${expanded ? " is-open" : ""}" data-person="${p.id}" id="kwp-${p.id}">
          <button type="button" class="kwp-head" data-person="${p.id}" aria-expanded="${expanded ? "true" : "false"}">
            <span class="kwp-face"><img src="${p.face}" width="96" height="96" alt="" /></span>
            <span class="kwp-who"><b>${esc(p.name)}</b><i>${esc(shortRoleText(p))}</i></span>
            <span class="kwp-count">${qs.length}</span>
            <span class="kwp-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>
          </button>
          <div class="kwp-latest">
            <time datetime="${latestQ.date}">${dotDate(latestQ.date)}</time>
            <blockquote class="kwp-quote">${kwPreviewLines(latestQ.lines)}</blockquote>
          </div>
          ${
            expanded
              ? `<div class="kwp-more">
            ${qs.map(kwQuoteBlock).join("")}
            <div class="kwp-links">
              <a href="${noteHref(p.slug)}">${esc(p.name)} 노트 →</a>
              <a href="${noteHref(k.slug)}">${esc(k.short)} 키워드 노트 →</a>
            </div>
          </div>`
              : ""
          }
        </article>`
      })
      .join("")
    kwListEl.innerHTML = `
      <div class="kwl-head">
        <h2>${esc(k.short)}</h2>
        <span class="kwl-meta">발언 ${k.count}개 · ${speakers}명</span>
        <a class="kwl-note" href="${noteHref(k.slug)}">키워드 노트 →</a>
      </div>
      <div class="kwl-people">${blocks}</div>`
    kwListEl.hidden = false
    kwListEl.classList.add("is-open")
  }

  function renderSearchResults() {
    if (!kwSearchEl || !isHome) return
    const query = state.query.trim()
    // 검색 중에는 무대를 접어 결과가 첫 화면에 바로 보이게 한다(8차).
    kwHome?.classList.toggle("is-searching", !!query)
    if (!query) {
      kwSearchEl.hidden = true
      kwSearchEl.innerHTML = ""
      return
    }
    const words = queryWords(query)
    const list = D.quotes.filter((q) => matchQuery(q, words)).sort(qNewestFirst)
    const shown = list.slice(0, 12)
    const timelineHref = "/타임라인?" + new URLSearchParams({ q: query }).toString()
    kwSearchEl.innerHTML = `
      <div class="kws-head">
        <h2>“${esc(query)}”</h2>
        <span class="kws-count">${list.length}건</span>
        <a class="kws-more" href="${esc(timelineHref)}">타임라인에서 다 보기 →</a>
      </div>
      ${
        list.length
          ? `<div class="kws-list">${shown
              .map((q) => {
                const p = P[q.person]
                const t = T[q.topic]
                return `<a class="kws-item" href="${noteHref(q.slug)}">
                  <span class="kws-face party-${p.partyClass}"><img src="${p.face}" width="64" height="64" alt="" /></span>
                  <span class="kws-main">
                    <span class="kws-meta"><b>${esc(p.name)}</b><i>${esc(t.col)}</i><time datetime="${q.date}">${dotDate(q.date)}</time></span>
                    <span class="kws-quote">${esc(q.lines[0])}</span>
                  </span>
                </a>`
              })
              .join("")}</div>`
          : `<p class="kws-empty">검색 결과가 없습니다.</p>`
      }
      ${list.length > shown.length ? `<p class="kws-moreline">외 ${list.length - shown.length}건 — <a href="${esc(timelineHref)}">타임라인에서 보기</a></p>` : ""}`
    kwSearchEl.hidden = false
  }

  function renderKeywordHome() {
    if (!isHome) return
    renderKwStage()
    renderKwList()
    renderSearchResults()
  }

  function selectKwPerson(pid: string) {
    if (!pid) return
    if (!state.open) state.open = true
    state.person = state.person === pid ? "" : pid
    applyAll()
    if (state.person) {
      const targetId = state.person
      window.setTimeout(() => {
        document.getElementById(`kwp-${targetId}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" })
      }, 40)
    }
  }

  function replayLines() {
    if (kwStage && state.open) {
      kwStage.classList.remove("replay")
      void kwStage.offsetWidth
      kwStage.classList.add("replay")
    }
  }

  on(kwCloud, "click", (e: MouseEvent) => {
    e.stopPropagation()
    const btn = (e.target as Element).closest(".kw-word") as HTMLElement | null
    if (!btn) return
    const kid = btn.dataset.keyword || ""
    if (!kid) return
    if (kid === state.keyword && state.open) {
      state.open = false
      state.person = ""
      applyAll()
      return
    }
    state.keyword = kid
    state.person = ""
    state.open = true
    applyAll()
    replayLines()
  })

  on(kwStage, "click", (e: MouseEvent) => {
    // 무대 안에서 끝난 클릭은 바깥 클릭 처리(document)로 넘기지 않는다.
    e.stopPropagation()
    const target = e.target as HTMLElement
    if (target.closest(".kw-word, .kw-cloud")) return
    const node = target.closest(".kw-node") as HTMLElement | null
    if (node) {
      selectKwPerson(node.dataset.person || "")
      return
    }
    const bub = target.closest(".kw-bubble") as HTMLElement | null
    if (bub) {
      selectKwPerson(bub.dataset.bubble || "")
      return
    }
    // 빈 곳을 누르면 접힌다
    if (state.open) {
      state.open = false
      state.person = ""
      applyAll()
    }
  })

  on(kwListEl, "click", (e: MouseEvent) => {
    const target = e.target as HTMLElement
    if (target.closest("a")) return
    const head = target.closest(".kwp-head") as HTMLElement | null
    if (head) {
      e.stopPropagation()
      selectKwPerson(head.dataset.person || "")
    }
  })

  const onDocOutside = (e: MouseEvent) => {
    if (!isHome || !state.open) return
    const target = e.target as Element | null
    if (!target) return
    if (
      target.closest(
        ".kw-word, .kw-cloud, .kw-node, .kw-bubble, .kw-list, .kw-search, .home-top, .home-foot",
      )
    )
      return
    state.open = false
    state.person = ""
    applyAll()
  }
  document.addEventListener("click", onDocOutside)
  window.addCleanup(() => document.removeEventListener("click", onDocOutside))

  const onKwResize = () => positionKwLines()
  window.addEventListener("resize", onKwResize)
  window.addCleanup(() => window.removeEventListener("resize", onKwResize))

  function applyAll() {
    renderKeywordHome()
    renderTimeline()
    updateUI()
    renderPanel()
    syncURL()
  }

  function resetFilters() {
    state.person = ""
    state.topic = ""
    state.mxKeyword = ""
    state.query = ""
    state.from = ""
    state.to = ""
    if (searchInput) searchInput.value = ""
    applyAll()
  }

  /* ───────────────────────── 매트릭스 클릭 ───────────────────────── */

  const mxGrid = document.getElementById("mx-grid")
  on(mxGrid, "click", (e) => {
    const target = e.target as HTMLElement
    const cell = target.closest(".mx-cell") as HTMLButtonElement | null
    if (cell) {
      if (cell.disabled) return
      state.person = cell.dataset.person || ""
      state.mxKeyword = cell.dataset.keyword || ""
      applyAll()
      return
    }
    const row = target.closest(".mx-row") as HTMLElement | null
    if (row) {
      const pid = row.dataset.person || ""
      state.person = state.person === pid ? "" : pid
      applyAll()
      return
    }
    const col = target.closest(".mx-col") as HTMLElement | null
    if (col) {
      const kid = col.dataset.keyword || ""
      state.mxKeyword = state.mxKeyword === kid ? "" : kid
      applyAll()
    }
  })

  /* ───────────────────────── 칩 · 타임라인 클릭 ───────────────────────── */

  const personChips = document.getElementById("tl-person-chips")
  on(personChips, "click", (e) => {
    const btn = (e.target as HTMLElement).closest("button") as HTMLElement | null
    if (!btn) return
    const pid = btn.dataset.person || ""
    if (pid === "") {
      state.person = ""
      state.topic = ""
    } else {
      state.person = state.person === pid ? "" : pid
    }
    applyAll()
  })

  const topicChips = document.getElementById("tl-topic-chips")
  on(topicChips, "click", (e) => {
    const btn = (e.target as HTMLElement).closest("button") as HTMLElement | null
    if (!btn) return
    const tid = btn.dataset.topic || ""
    state.topic = state.topic === tid ? "" : tid
    applyAll()
  })

  on(tlList, "click", (e) => {
    const target = e.target as HTMLElement
    if (target.closest(".tl-empty-reset")) {
      resetFilters()
      return
    }
    const chip = target.closest(".mini-chip") as HTMLElement | null
    if (chip) {
      if (chip.dataset.person) state.person = chip.dataset.person
      if (chip.dataset.topic) state.topic = chip.dataset.topic
      applyAll()
    }
  })

  on(tlReset, "click", () => resetFilters())

  /* ───────────────────────── 월별 히트 스트립 · 기간 범위 ───────────────────────── */

  const heatStrip = document.getElementById("tl-heat")
  let heatDrag: { anchor: string; cur: string; moved: boolean } | null = null
  let suppressHeatClick = false

  function previewRange(a: string, b: string) {
    let lo = a
    let hi = b
    if (lo > hi) [lo, hi] = [hi, lo]
    paintHeat(lo, hi)
    updateRangePreview(lo, hi)
  }

  function finishHeatDrag(commit: boolean) {
    if (!heatDrag) return
    const drag = heatDrag
    heatDrag = null
    heatStrip?.classList.remove("dragging")
    suppressHeatClick = true
    window.setTimeout(() => (suppressHeatClick = false), 80)
    if (!commit) {
      paintHeat(state.from, state.to)
      updateRangePreview()
      return
    }
    if (!drag.moved) {
      // 끌지 않고 누른 경우: 한 달 선택(같은 달을 다시 누르면 해제)
      const mk = drag.anchor
      if (state.from === mk && state.to === mk) {
        state.from = ""
        state.to = ""
      } else {
        state.from = mk
        state.to = mk
      }
    } else {
      let lo = drag.anchor
      let hi = drag.cur
      if (lo > hi) [lo, hi] = [hi, lo]
      state.from = lo
      state.to = hi
    }
    applyAll()
  }

  on(heatStrip, "pointerdown", (e: PointerEvent) => {
    const cell = (e.target as HTMLElement).closest(".heat-cell") as HTMLElement | null
    if (!cell) return
    // 터치에서는 가로 스크롤을 살리고, 탭(한 달)과 아래 시작/끝 선택으로 기간을 고른다.
    if (e.pointerType === "touch") return
    e.preventDefault()
    const mk = cell.dataset.month || ""
    heatDrag = { anchor: mk, cur: mk, moved: false }
    heatStrip?.classList.add("dragging")
  })
  on(heatStrip, "pointermove", (e: PointerEvent) => {
    if (!heatDrag) return
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const cell = el?.closest(".heat-cell") as HTMLElement | null
    if (!cell || !heatStrip?.contains(cell)) return
    const mk = cell.dataset.month || ""
    if (mk && mk !== heatDrag.cur) {
      heatDrag.cur = mk
      heatDrag.moved = true
      previewRange(heatDrag.anchor, heatDrag.cur)
    }
  })
  const onHeatUp = () => finishHeatDrag(true)
  const onHeatCancel = () => finishHeatDrag(false)
  window.addEventListener("pointerup", onHeatUp)
  window.addEventListener("pointercancel", onHeatCancel)
  window.addCleanup(() => {
    window.removeEventListener("pointerup", onHeatUp)
    window.removeEventListener("pointercancel", onHeatCancel)
  })

  on(heatStrip, "click", (e) => {
    if (suppressHeatClick) return
    const cell = (e.target as HTMLElement).closest(".heat-cell") as HTMLElement | null
    if (!cell) return
    const mk = cell.dataset.month || ""
    if (state.from === mk && state.to === mk) {
      state.from = ""
      state.to = ""
    } else {
      state.from = mk
      state.to = mk
    }
    applyAll()
  })

  on(tlFrom, "change", () => {
    const v = tlFrom ? tlFrom.value : ""
    if (!v) {
      state.from = ""
      state.to = ""
    } else {
      state.from = v
      if (!state.to || state.to < v) state.to = allMonths[allMonths.length - 1]
    }
    applyAll()
  })
  on(tlTo, "change", () => {
    const v = tlTo ? tlTo.value : ""
    if (!v) {
      state.from = ""
      state.to = ""
    } else {
      state.to = v
      if (!state.from || state.from > v) state.from = allMonths[0]
    }
    applyAll()
  })
  on(tlRangeClear, "click", () => {
    state.from = ""
    state.to = ""
    applyAll()
  })

  /* ───────────────────────── 검색 ───────────────────────── */

  let searchTimer: number | undefined
  const runSearchRender = () => {
    renderTimeline()
    renderSearchResults()
    updateUI()
    syncURL()
  }
  on(searchInput, "input", () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      state.query = searchInput ? searchInput.value : ""
      runSearchRender()
    }, 110)
  })
  on(searchInput, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      window.clearTimeout(searchTimer)
      state.query = searchInput ? searchInput.value : ""
      runSearchRender()
      if (isHome) {
        if (state.query.trim()) {
          document.getElementById("kw-search")?.scrollIntoView({ behavior: "smooth", block: "start" })
        }
      } else {
        document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth", block: "start" })
      }
    } else if (e.key === "Escape") {
      if (searchInput) {
        searchInput.value = ""
        state.query = ""
        runSearchRender()
        searchInput.blur()
      }
    }
  })
  on(searchClear, "click", () => {
    if (searchInput) {
      searchInput.value = ""
      searchInput.focus()
    }
    state.query = ""
    runSearchRender()
  })

  const isTyping = (target: EventTarget | null) => {
    const el = target as HTMLElement | null
    if (!el) return false
    const tag = el.tagName
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable
  }
  const onDocKey = (e: KeyboardEvent) => {
    if (e.key === "/" && !isTyping(e.target)) {
      e.preventDefault()
      searchInput?.focus()
      searchInput?.select()
    }
    if (e.key === "Escape") {
      if (isHome && state.open && !isTyping(e.target)) {
        state.open = false
        state.person = ""
        applyAll()
      }
      closeGraphFull()
    }
  }
  document.addEventListener("keydown", onDocKey)
  window.addCleanup(() => document.removeEventListener("keydown", onDocKey))

  /* ───────────────────────── 전과 후 ───────────────────────── */

  const cmpTabs = document.getElementById("cmp-tabs")
  on(cmpTabs, "click", (e) => {
    const tab = (e.target as HTMLElement).closest(".cmp-tab") as HTMLElement | null
    if (!tab) return
    const idx = Number(tab.dataset.idx)
    document.querySelectorAll<HTMLElement>(".cmp-tab").forEach((el) => {
      const active = Number(el.dataset.idx) === idx
      el.classList.toggle("active", active)
      el.setAttribute("aria-selected", active ? "true" : "false")
    })
    document.querySelectorAll<HTMLElement>(".cmp-slide").forEach((el) => {
      el.classList.toggle("active", Number(el.dataset.idx) === idx)
    })
  })

  /* ───────────────────────── 말의 지도 (SVG + d3-force) ───────────────────────── */

  const graphSection = document.getElementById("graph")
  const graphPanel = document.getElementById("graph-panel")
  const graphSvg = document.getElementById("record-graph") as unknown as SVGSVGElement | null
  const GW = 900
  const GH = 620
  let showQuotes = true

  type GNode = {
    id: string
    kind: "topic" | "person" | "quote"
    refId: string
    label: string
    r: number
    x: number
    y: number
    fx?: number | null
    fy?: number | null
  }
  type GLink = { source: any; target: any; kind: string; w?: number }

  const graphReset = () => {
    if (graphPanel) {
      graphPanel.innerHTML = `<div class="graph-panel-empty"><span class="mx-panel-kicker">지도</span><p>노드를 누르면 그 인물·쟁점·발언의 내용이 여기에 열립니다.</p><ul class="graph-honors"><li><span class="lg lg-topic">●</span> 쟁점 ${D.stats.topics}개</li><li><span class="lg lg-person">●</span> 인물 ${D.stats.persons}명</li><li><span class="lg lg-quote">●</span> 발언 ${D.stats.quotes}개</li></ul></div>`
    }
  }

  function gpQuoteRow(q: Q, showTopic: boolean): string {
    const t = T[q.topic]
    const p = P[q.person]
    return `<article class="gp-q">
      <time datetime="${q.date}">${q.date}</time>
      <p class="gp-qtext">${esc(q.lines[0])}</p>
      <div class="gp-qfoot">
        <button type="button" class="mini-chip ${showTopic ? "mini-topic" : "mini-person"}" ${showTopic ? `data-topic="${t.id}"` : `data-person="${p.id}"`}>${esc(showTopic ? t.col : p.name)}</button>
        <a href="${noteHref(q.slug)}">발언 노트 →</a>
      </div>
    </article>`
  }

  function graphSelectNode(id: string, gMap: Map<string, SVGGElement>, linkEls: { line: SVGLineElement; l: GLink }[]) {
    const [rawKind, refId] = id.split(":")
    const kind = rawKind === "q" ? "quote" : rawKind
    const neighborIds = new Set<string>([id])
    linkEls.forEach(({ l }) => {
      const s = l.source.id as string
      const t = l.target.id as string
      if (s === id) neighborIds.add(t)
      if (t === id) neighborIds.add(s)
    })
    gMap.forEach((g, nid) => {
      g.classList.toggle("sel", nid === id)
      g.classList.toggle("on", neighborIds.has(nid))
      g.classList.toggle("off", !neighborIds.has(nid))
    })
    linkEls.forEach(({ line, l }) => {
      const onLink = l.source.id === id || l.target.id === id
      line.classList.toggle("on", onLink)
      line.classList.toggle("off", !onLink)
    })

    if (!graphPanel) return
    if (kind === "topic") {
      const t = T[refId]
      const qs = D.quotes
        .filter((q) => q.topic === refId)
        .sort((a, b) => (a.date < b.date ? 1 : -1))
      graphPanel.innerHTML = `<div class="gp-head"><span class="gp-kind gp-k-topic">쟁점</span><h4>${esc(t.name)}</h4><p class="gp-desc">${esc(t.desc)}</p><span class="gp-count">발언 ${t.count}개</span></div>
        <div class="gp-list">${qs.map((q) => gpQuoteRow(q, false)).join("")}</div>
        <div class="gp-actions"><button type="button" class="gp-goto" data-topic="${t.id}">타임라인에서 보기 ↓</button><a class="gp-note" href="${noteHref(t.slug)}">쟁점 노트 →</a></div>`
    } else if (kind === "person") {
      const p = P[refId]
      const qs = D.quotes
        .filter((q) => q.person === refId)
        .sort((a, b) => (a.date < b.date ? 1 : -1))
      graphPanel.innerHTML = `<div class="gp-head"><span class="gp-kind gp-k-person">인물</span><h4>${esc(p.name)}</h4><p class="gp-desc">${esc(p.role)} · ${esc(p.note)}</p><span class="gp-count">발언 ${p.count}개</span></div>
        <div class="gp-list">${qs.map((q) => gpQuoteRow(q, true)).join("")}</div>
        <div class="gp-actions"><button type="button" class="gp-goto" data-person="${p.id}">타임라인에서 보기 ↓</button><a class="gp-note" href="${noteHref(p.slug)}">인물 노트 →</a></div>`
    } else if (kind === "quote") {
      const q = D.quotes.find((x) => x.id === refId)!
      const p = P[q.person]
      const t = T[q.topic]
      graphPanel.innerHTML = `<div class="gp-head"><span class="gp-kind gp-k-quote">발언</span><time class="gp-date" datetime="${q.date}">${dotDate(q.date)}</time></div>
        <blockquote class="gp-quote">${q.lines.map((l) => `<span class="ql">${esc(l)}</span>`).join("")}</blockquote>
        <p class="gp-ctx">${esc(q.context)}</p>
        <div class="gp-tags"><button type="button" class="mini-chip mini-person" data-person="${p.id}">${esc(p.name)}</button><button type="button" class="mini-chip mini-topic" data-topic="${t.id}">${esc(t.col)}</button></div>
        <div class="gp-actions"><a class="gp-src" href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.outlet)} — ${esc(q.sourceTitle)} ↗</a><a class="gp-note" href="${noteHref(q.slug)}">발언 노트 →</a></div>`
    }
  }

  function buildGraph() {
    if (!graphSvg) return
    while (graphSvg.firstChild) graphSvg.removeChild(graphSvg.firstChild)

    const nodes: GNode[] = []
    const links: GLink[] = []

    D.topics.forEach((t, i) => {
      const ang = (Math.PI * 2 * i) / D.topics.length - Math.PI / 2
      nodes.push({
        id: "topic:" + t.id,
        kind: "topic",
        refId: t.id,
        label: t.col,
        r: 16 + Math.sqrt(t.count) * 4.2,
        x: GW / 2 + Math.cos(ang) * 250,
        y: GH / 2 + Math.sin(ang) * 175,
      })
    })
    D.persons.forEach((p, i) => {
      const ang = (Math.PI * 2 * i) / D.persons.length - Math.PI / 2 + Math.PI / 6
      nodes.push({
        id: "person:" + p.id,
        kind: "person",
        refId: p.id,
        label: p.name,
        r: 11 + Math.sqrt(p.count) * 3.4,
        x: GW / 2 + Math.cos(ang) * 140,
        y: GH / 2 + Math.sin(ang) * 100,
      })
    })

    if (showQuotes) {
      D.quotes.forEach((q) => {
        const ang = Math.random() * Math.PI * 2
        const rad = 40 + Math.random() * 230
        nodes.push({
          id: "q:" + q.id,
          kind: "quote",
          refId: q.id,
          label: q.title,
          r: 5.4,
          x: GW / 2 + Math.cos(ang) * rad,
          y: GH / 2 + Math.sin(ang) * rad * 0.66,
        })
        links.push({ source: "q:" + q.id, target: "person:" + q.person, kind: "qp" })
        links.push({ source: "q:" + q.id, target: "topic:" + q.topic, kind: "qt" })
      })
    } else {
      const agg: Record<string, number> = {}
      D.quotes.forEach((q) => {
        const k = q.person + "|" + q.topic
        agg[k] = (agg[k] || 0) + 1
      })
      Object.entries(agg).forEach(([k, n]) => {
        const [pid, tid] = k.split("|")
        links.push({ source: "person:" + pid, target: "topic:" + tid, kind: "pt", w: n })
      })
    }

    const sim = forceSimulation(nodes as any)
      .force(
        "link",
        forceLink(links as any)
          .id((d: any) => d.id)
          .distance((l: any) => (l.kind === "pt" ? 150 : l.kind === "qt" ? 96 : 56))
          .strength((l: any) => (l.kind === "pt" ? 0.3 : 0.5)),
      )
      .force(
        "charge",
        forceManyBody().strength((d: any) =>
          d.kind === "topic" ? -1300 : d.kind === "person" ? -680 : -58,
        ),
      )
      .force("collide", forceCollide((d: any) => d.r + (d.kind === "quote" ? 8 : 34)))
      .force("center", forceCenter(GW / 2, GH / 2))
      .force("x", forceX(GW / 2).strength(0.07))
      .force("y", forceY(GH / 2).strength(0.09))
    sim.stop()
    for (let i = 0; i < 340; i++) sim.tick()
    nodes.forEach((n) => {
      n.x = Math.min(Math.max(n.x, n.r + 34), GW - n.r - 34)
      n.y = Math.min(Math.max(n.y, n.r + 30), GH - n.r - 26)
    })

    // 노드 무리가 화면을 꼭 채우도록 viewBox를 한 번 조정
    let minX = Infinity,
      maxX = -Infinity,
      minY = Infinity,
      maxY = -Infinity
    nodes.forEach((n) => {
      const extraY = n.kind === "quote" ? 6 : 26
      minX = Math.min(minX, n.x - n.r - 14)
      maxX = Math.max(maxX, n.x + n.r + 14)
      minY = Math.min(minY, n.y - n.r - 12)
      maxY = Math.max(maxY, n.y + n.r + extraY)
    })
    const padX = 26,
      padY = 22
    minX -= padX
    maxX += padX
    minY -= padY
    maxY += padY
    let vw = maxX - minX
    let vh = maxY - minY
    const targetAspect = GW / GH
    if (vw / vh < targetAspect) {
      const nvw = vh * targetAspect
      minX -= (nvw - vw) / 2
      vw = nvw
    } else {
      const nvh = vw / targetAspect
      minY -= (nvh - vh) / 2
      vh = nvh
    }
    const viewX = minX
    const viewY = minY
    const viewW = vw
    const viewH = vh
    graphSvg.setAttribute(
      "viewBox",
      `${viewX.toFixed(1)} ${viewY.toFixed(1)} ${viewW.toFixed(1)} ${viewH.toFixed(1)}`,
    )

    const linkG = svgEl("g", { class: "g-links" })
    const nodeG = svgEl("g", { class: "g-nodes" })
    graphSvg.appendChild(linkG)
    graphSvg.appendChild(nodeG)

    const linkEls = links.map((l) => {
      const line = svgEl("line", {
        class: "glink gl-" + l.kind,
        "stroke-width": l.kind === "pt" ? Math.min(4.5, 1.2 + (l.w || 1) * 0.45) : 1,
      })
      linkG.appendChild(line)
      return { line, l }
    })

    const gMap = new Map<string, SVGGElement>()
    let suppressClick = false

    nodes.forEach((n) => {
      const g = svgEl("g", {
        class: `gnode k-${n.kind}`,
        "data-id": n.id,
        tabindex: "0",
        role: "button",
      })
      let aria = n.label
      if (n.kind === "topic") aria = `쟁점 ${T[n.refId].name}`
      else if (n.kind === "person") aria = `인물 ${P[n.refId].name}`
      else {
        const q = D.quotes.find((x) => x.id === n.refId)!
        aria = `발언 ${q.date} ${P[q.person].name} ${q.title}`
      }
      g.setAttribute("aria-label", aria)

      const c = svgEl("circle", { r: n.r })
      g.appendChild(c)

      const titleEl = svgEl("title")
      titleEl.textContent = n.label
      g.appendChild(titleEl)

      if (n.kind !== "quote") {
        const txt = svgEl("text", {
          class: "gnode-label",
          "text-anchor": "middle",
          y: n.r + 16,
        })
        txt.textContent = n.label
        g.appendChild(txt)
      } else {
        const txt = svgEl("text", {
          class: "gnode-label gnode-qlabel",
          "text-anchor": "middle",
          y: n.r + 14,
        })
        txt.textContent = D.quotes.find((x) => x.id === n.refId)!.title
        g.appendChild(txt)
      }
      nodeG.appendChild(g)
      gMap.set(n.id, g)
    })

    const place = () => {
      for (const { line, l } of linkEls) {
        const s = l.source as GNode
        const t = l.target as GNode
        line.setAttribute("x1", s.x.toFixed(1))
        line.setAttribute("y1", s.y.toFixed(1))
        line.setAttribute("x2", t.x.toFixed(1))
        line.setAttribute("y2", t.y.toFixed(1))
      }
      for (const n of nodes) {
        const g = gMap.get(n.id)!
        g.setAttribute("transform", `translate(${n.x.toFixed(1)},${n.y.toFixed(1)})`)
      }
    }
    place()

    const toSvg = (e: PointerEvent) => {
      const r = graphSvg.getBoundingClientRect()
      const scale = Math.min(r.width / viewW, r.height / viewH)
      const offX = (r.width - viewW * scale) / 2
      const offY = (r.height - viewH * scale) / 2
      return {
        x: viewX + (e.clientX - r.left - offX) / scale,
        y: viewY + (e.clientY - r.top - offY) / scale,
      }
    }

    nodes.forEach((n) => {
      const g = gMap.get(n.id)!
      g.addEventListener("pointerdown", (ev: PointerEvent) => {
        if (ev.button !== 0) return
        ev.preventDefault()
        let moved = false
        const startX = ev.clientX
        const startY = ev.clientY
        graphSvg.classList.add("dragging")
        const move = (e: PointerEvent) => {
          if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 4) moved = true
          const p = toSvg(e)
          n.x = p.x
          n.y = p.y
          place()
        }
        const up = () => {
          graphSvg.classList.remove("dragging")
          if (moved) {
            suppressClick = true
            window.setTimeout(() => (suppressClick = false), 60)
          }
          window.removeEventListener("pointermove", move)
          window.removeEventListener("pointerup", up)
        }
        window.addEventListener("pointermove", move)
        window.addEventListener("pointerup", up)
      })
    })

    const handleNodeClick = (e: Event) => {
      if (suppressClick) return
      const gEl = (e.target as Element).closest(".gnode") as SVGGElement | null
      if (!gEl) return
      graphSelectNode(gEl.dataset.id || "", gMap, linkEls)
    }
    nodeG.addEventListener("click", handleNodeClick)
    nodeG.addEventListener("keydown", (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault()
        handleNodeClick(e)
      }
    })
  }

  function closeGraphFull() {
    if (graphSection?.classList.contains("is-full")) {
      graphSection.classList.remove("is-full")
      const btn = document.getElementById("graph-full-btn")
      if (btn) btn.textContent = "크게 보기"
    }
  }

  const gQuotesToggle = document.getElementById("graph-quotes-toggle")
  on(gQuotesToggle, "click", () => {
    showQuotes = !showQuotes
    gQuotesToggle?.setAttribute("aria-pressed", showQuotes ? "true" : "false")
    if (gQuotesToggle) gQuotesToggle.textContent = showQuotes ? "발언 노드 끄기" : "발언 노드 켜기"
    buildGraph()
    graphReset()
  })

  const gFullBtn = document.getElementById("graph-full-btn")
  on(gFullBtn, "click", () => {
    if (!graphSection) return
    const on = graphSection.classList.toggle("is-full")
    if (gFullBtn) gFullBtn.textContent = on ? "닫기" : "크게 보기"
  })

  const goTimeline = () => {
    const tl = document.getElementById("timeline")
    if (tl) {
      tl.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }
    const qs = currentQueryString()
    window.location.href = "/타임라인" + (qs ? "?" + qs : "")
  }

  on(graphPanel, "click", (e) => {
    const target = e.target as HTMLElement
    const goto = target.closest(".gp-goto") as HTMLElement | null
    if (goto) {
      if (goto.dataset.person) {
        state.person = goto.dataset.person
        state.topic = ""
      }
      if (goto.dataset.topic) {
        state.topic = goto.dataset.topic
        state.person = ""
      }
      applyAll()
      goTimeline()
      return
    }
    const chip = target.closest(".mini-chip") as HTMLElement | null
    if (chip) {
      if (chip.dataset.person) state.person = chip.dataset.person
      if (chip.dataset.topic) state.topic = chip.dataset.topic
      applyAll()
      goTimeline()
    }
  })

  if (graphSvg) {
    if (gQuotesToggle) {
      gQuotesToggle.setAttribute("aria-pressed", "true")
      gQuotesToggle.textContent = "발언 노드 끄기"
    }
    buildGraph()
    graphReset()
  }

  // 첫 상태 맞춤 — URL에 담긴 필터(?p=…&t=…&m=…&q=…)가 있으면 그대로 적용한다.
  readURLState()
  applyAll()
}

document.addEventListener("nav", initHome)
