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
type P = { id: string; name: string; role: string; note: string; count: number; slug: string }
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
type HomeData = {
  updated: string
  siteName: string
  description: string
  disclaimer: string
  stats: { quotes: number; persons: number; topics: number; comparisons: number; sources: number }
  persons: P[]
  topics: T[]
  quotes: Q[]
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
  if (document.body.dataset.slug !== "index") return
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

  const latestDate = D.quotes.reduce((m, q) => (q.date > m ? q.date : m), "")
  const latestQuote = D.quotes.find((q) => q.date === latestDate)!
  const state = { person: "", topic: "", query: "", month: "" }

  // URL 쿼리("?p=김민석&t=추경&m=2026-12&q=…")로 필터 상태를 공유한다.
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
  function readURLState() {
    try {
      const sp = new URLSearchParams(window.location.search)
      const p = sp.get("p") || ""
      const t = sp.get("t") || ""
      const m = sp.get("m") || ""
      const q = sp.get("q") || ""
      if (p) state.person = matchPerson(decodeParam(p))
      if (t) state.topic = matchTopic(decodeParam(t))
      if (/^\d{4}-\d{2}$/.test(m)) state.month = m
      if (q) state.query = decodeParam(q)
      if (searchInput && state.query) searchInput.value = state.query
    } catch {
      /* URLSearchParams를 쓸 수 없는 환경은 무시 */
    }
  }
  function syncURL() {
    try {
      const sp = new URLSearchParams()
      if (state.person) sp.set("p", P[state.person].name)
      if (state.topic) sp.set("t", T[state.topic].short)
      if (state.month) sp.set("m", state.month)
      if (state.query.trim()) sp.set("q", state.query.trim())
      const qs = sp.toString()
      const next = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash
      window.history.replaceState(null, "", next)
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
    const isLatest = q.date === latestDate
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

  function filteredQuotes(): Q[] {
    const words = state.query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    return D.quotes
      .filter((q) => {
        if (state.person && q.person !== state.person) return false
        if (state.topic && q.topic !== state.topic) return false
        if (state.month && !q.date.startsWith(state.month)) return false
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
        ]
          .join(" ")
          .toLowerCase()
        return words.every((w) => hay.includes(w))
      })
      .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1))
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
      if (state.month) bits.push(`${state.month.slice(0, 4)}년 ${Number(state.month.slice(5, 7))}월`)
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
    if (state.person && state.topic) {
      const p = P[state.person]
      const t = T[state.topic]
      const qs = D.quotes
        .filter((q) => q.person === state.person && q.topic === state.topic)
        .sort((a, b) => (a.date === b.date ? a.id.localeCompare(b.id) : a.date < b.date ? 1 : -1))
      panel.innerHTML =
        `<div class="mx-panel-head"><div class="mpp-title"><span class="mpp-person">${esc(p.name)}</span><span class="mpp-x">×</span><span class="mpp-topic">${esc(t.col)}</span></div><span class="mpp-count">발언 ${qs.length}개</span></div>` +
        qs.map(cellQuoteHTML).join("") +
        `<div class="mx-panel-links"><a href="${noteHref(p.slug)}">${esc(p.name)} 노트 →</a><a href="${noteHref(t.slug)}">${esc(t.name)} 노트 →</a></div>`
      panel.classList.add("has-selection")
    } else {
      panel.classList.remove("has-selection")
      panel.innerHTML = `<div class="mx-panel-empty"><span class="mx-panel-kicker">선택</span><p>매트릭스의 칸을 누르면 그 인물이 그 쟁점에 대해 한 말이 여기에 펼쳐집니다.</p><p class="muted">행(인물)이나 열(쟁점)만 눌러도 됩니다. 아래 타임라인이 그 사람·그 쟁점으로 걸러집니다.</p></div>`
    }
  }

  const searchInput = document.getElementById("home-search") as HTMLInputElement | null
  const searchClear = document.getElementById("home-search-clear")

  function updateUI() {
    document.querySelectorAll<HTMLElement>("#tl-person-chips .chip").forEach((el) => {
      const pid = el.dataset.person || ""
      const active = pid === "" ? !state.person && !state.topic : pid === state.person
      el.classList.toggle("active", active)
    })
    document.querySelectorAll<HTMLElement>("#tl-topic-chips .chip").forEach((el) => {
      el.classList.toggle("active", (el.dataset.topic || "") === state.topic)
    })
    document.querySelectorAll<HTMLElement>(".mx-row").forEach((el) => {
      el.classList.toggle("active", el.dataset.person === state.person)
    })
    document.querySelectorAll<HTMLElement>(".mx-col").forEach((el) => {
      el.classList.toggle("active", el.dataset.topic === state.topic)
    })
    document.querySelectorAll<HTMLElement>(".mx-cell").forEach((el) => {
      const d = el.dataset
      const sel = !!(state.person && state.topic && d.person === state.person && d.topic === state.topic)
      const dim = (!!state.person && d.person !== state.person) || (!!state.topic && d.topic !== state.topic)
      el.classList.toggle("sel", sel)
      el.classList.toggle("dim", dim)
    })
    if (tlReset) tlReset.hidden = !(state.person || state.topic || state.query.trim() || state.month)
    if (searchClear) (searchClear as HTMLElement).hidden = !(searchInput && searchInput.value)
    document.querySelectorAll<HTMLElement>("#tl-heat .heat-cell").forEach((el) => {
      el.classList.toggle("active", el.dataset.month === state.month)
      el.classList.toggle("dim", !!state.month && el.dataset.month !== state.month)
    })
  }

  function applyAll() {
    renderTimeline()
    updateUI()
    renderPanel()
    syncURL()
  }

  function resetFilters() {
    state.person = ""
    state.topic = ""
    state.query = ""
    state.month = ""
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
      state.topic = cell.dataset.topic || ""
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
      const tid = col.dataset.topic || ""
      state.topic = state.topic === tid ? "" : tid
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

  /* ───────────────────────── 월별 히트 스트립 ───────────────────────── */

  const heatStrip = document.getElementById("tl-heat")
  on(heatStrip, "click", (e) => {
    const cell = (e.target as HTMLElement).closest(".heat-cell") as HTMLElement | null
    if (!cell) return
    const mk = cell.dataset.month || ""
    state.month = state.month === mk ? "" : mk
    applyAll()
  })

  /* ───────────────────────── 검색 ───────────────────────── */

  let searchTimer: number | undefined
  on(searchInput, "input", () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      state.query = searchInput ? searchInput.value : ""
      renderTimeline()
      updateUI()
      syncURL()
    }, 110)
  })
  on(searchInput, "keydown", (e: KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault()
      document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth", block: "start" })
    } else if (e.key === "Escape") {
      if (searchInput) {
        searchInput.value = ""
        state.query = ""
        renderTimeline()
        updateUI()
        syncURL()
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
    renderTimeline()
    updateUI()
    syncURL()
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
    if (e.key === "Escape") closeGraphFull()
  }
  document.addEventListener("keydown", onDocKey)
  window.addCleanup(() => document.removeEventListener("keydown", onDocKey))

  /* ───────────────────────── 히어로 · 랜덤 발언 ───────────────────────── */

  let curHeroId = latestQuote.id
  const feature = document.getElementById("hero-feature")

  function setFeature(q: Q, label: string) {
    const p = P[q.person]
    const t = T[q.topic]
    const labelEl = document.getElementById("hf-label")
    if (labelEl) labelEl.textContent = label
    const dateEl = document.getElementById("hf-date")
    if (dateEl) dateEl.textContent = dotDate(q.date)
    const quoteEl = document.getElementById("hf-quote")
    if (quoteEl) quoteEl.innerHTML = q.lines.map((l) => `<span class="ql">${esc(l)}</span>`).join("")
    const metaEl = document.getElementById("hf-meta")
    if (metaEl)
      metaEl.innerHTML = `<button type="button" class="mini-chip mini-person" data-person="${p.id}">${esc(p.name)}</button><span class="hf-role">${esc(p.role)}</span><button type="button" class="mini-chip mini-topic" data-topic="${t.id}">${esc(t.col)}</button>`
    const linksEl = document.getElementById("hf-links")
    if (linksEl)
      linksEl.innerHTML = `<a href="${esc(q.url)}" target="_blank" rel="noopener">${esc(q.outlet)} 기사 <span aria-hidden="true">↗</span></a><a href="${noteHref(q.slug)}">발언 노트 →</a>`
    if (feature) {
      feature.classList.remove("flip")
      void feature.offsetWidth
      feature.classList.add("flip")
    }
  }

  const randomBtn = document.getElementById("random-quote-btn")
  on(randomBtn, "click", () => {
    const pool = D.quotes.filter((q) => q.id !== curHeroId)
    if (!pool.length) return
    const q = pool[Math.floor(Math.random() * pool.length)]
    curHeroId = q.id
    setFeature(q, "랜덤 발언")
  })

  on(feature, "click", (e) => {
    const chip = (e.target as HTMLElement).closest(".mini-chip") as HTMLElement | null
    if (!chip) return
    if (chip.dataset.person) state.person = chip.dataset.person
    if (chip.dataset.topic) state.topic = chip.dataset.topic
    applyAll()
    document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth", block: "start" })
  })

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
      document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth", block: "start" })
      return
    }
    const chip = target.closest(".mini-chip") as HTMLElement | null
    if (chip) {
      if (chip.dataset.person) state.person = chip.dataset.person
      if (chip.dataset.topic) state.topic = chip.dataset.topic
      applyAll()
      document.getElementById("timeline")?.scrollIntoView({ behavior: "smooth", block: "start" })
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
