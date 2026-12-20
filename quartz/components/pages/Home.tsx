import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
// @ts-ignore
import script from "../scripts/home.inline"
import style from "../styles/home.scss"
import { D, HomeTop, HomeFoot, splitKeyword, shortRole, type Person } from "./HomeChrome"

/* ── 5차 키워드 중심 얼굴 링 좌표 (%) — 데스크톱 1200×660 / 모바일 390×560 ── */
type Pt = { x: number; y: number }
const KW_D: Record<string, Pt> = {
  kim: { x: 23.333, y: 50 },
  jeongcr: { x: 26.917, y: 33.333 },
  hanb: { x: 26.917, y: 66.667 },
  jang: { x: 73.083, y: 33.333 },
  jeong: { x: 76.667, y: 50 },
  hanhd: { x: 73.083, y: 66.667 },
}
const KW_M: Record<string, Pt> = {
  kim: { x: 16.154, y: 50 },
  jeongcr: { x: 20.692, y: 34.821 },
  hanb: { x: 20.692, y: 65.179 },
  jang: { x: 79.308, y: 34.821 },
  jeong: { x: 83.846, y: 50 },
  hanhd: { x: 79.308, y: 65.179 },
}
const KW_SIDE: Record<string, "l" | "r"> = {
  kim: "l",
  jeongcr: "l",
  hanb: "l",
  jang: "r",
  jeong: "r",
  hanhd: "r",
}

const Home: QuartzComponent = () => {
  const d = D
  const persons = d.persons
  const topics = d.topics
  const defaultTopic = topics.find((t) => t.id === "judicial") ?? topics[0]
  const dataJson = JSON.stringify(d).replace(/</g, "\\u003c")

  const nodeStyle = (p: Person) =>
    `--x:${KW_D[p.id].x}%;--y:${KW_D[p.id].y}%;--mx:${KW_M[p.id].x}%;--my:${KW_M[p.id].y}%`

  const lineSvg = (pos: Record<string, Pt>, cls: string) => (
    <svg class={`kw-lines ${cls}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {persons.map((p, i) => (
        <line
          class={`kw-line party-${p.partyClass}`}
          data-person={p.id}
          style={`--i:${i}`}
          x1="50"
          y1="50"
          x2={pos[p.id].x}
          y2={pos[p.id].y}
          pathLength="1"
        />
      ))}
    </svg>
  )

  return (
    <div class="home fm-home kw-home" id="kw-home" data-keyword={defaultTopic.id} data-open="false">
      <HomeTop active="home" />

      {/* ── 첫 화면: 가운데 키워드 + 둘레에 얼굴 6 ─────────────── */}
      <section class="kw-hero" id="kw-hero" aria-label="키워드로 발언 찾기">
        <div class="kw-topics" id="kw-topics" role="group" aria-label="다른 키워드">
          {topics.map((t) => (
            <button
              type="button"
              class={`kw-chip${t.id === defaultTopic.id ? " is-current" : ""}`}
              data-topic={t.id}
              aria-pressed={t.id === defaultTopic.id ? "true" : "false"}
            >
              {t.col}
            </button>
          ))}
        </div>

        <div class="kw-stage" id="kw-stage">
          {lineSvg(KW_D, "kw-lines-d")}
          {lineSvg(KW_M, "kw-lines-m")}

          <button
            type="button"
            class="kw-core"
            id="kw-core"
            data-topic={defaultTopic.id}
            aria-expanded="false"
            aria-label={`키워드 ${defaultTopic.col} — 눌러서 발언 보기`}
          >
            <span class="kw-core-word" id="kw-core-word">
              {splitKeyword(defaultTopic.col).map((piece, i) => (
                <span class="kw-piece" key={i}>
                  {piece}
                </span>
              ))}
            </span>
            <span class="kw-core-hint" id="kw-core-hint" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </span>
          </button>

          {persons.map((p) => (
            <div
              class={`kw-node-wrap party-${p.partyClass}`}
              data-person={p.id}
              data-side={KW_SIDE[p.id]}
              style={nodeStyle(p)}
            >
              <button
                type="button"
                class={`kw-node party-${p.partyClass}`}
                data-person={p.id}
                aria-pressed="false"
                aria-label={`${p.name} ${p.role} — ${defaultTopic.col} 발언 보기`}
              >
                <span class="kw-ring">
                  <img
                    src={p.face}
                    width="400"
                    height="400"
                    alt={`${p.name} 얼굴 사진`}
                    loading="eager"
                    draggable={false}
                  />
                </span>
              </button>
              <span class="kw-tag" aria-hidden="true">
                <b>{p.name}</b>
                <i>{shortRole(p)}</i>
              </span>
              <div class={`kw-bubble side-${KW_SIDE[p.id]}`} data-bubble={p.id} aria-hidden="true"></div>
            </div>
          ))}
        </div>
      </section>

      {/* 검색 결과 (검색어가 있을 때만) */}
      <section class="kw-search" id="kw-search" hidden aria-live="polite"></section>

      {/* 키워드를 눌렀을 때 아래에 펼쳐지는 사람별 발언 */}
      <section class="kw-list" id="kw-list" hidden aria-live="polite"></section>

      <HomeFoot />
      <script type="application/json" id="home-data" dangerouslySetInnerHTML={{ __html: dataJson }} />
    </div>
  )
}

Home.css = style
Home.afterDOMLoaded = script

export default (() => Home) satisfies QuartzComponentConstructor
