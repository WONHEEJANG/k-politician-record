import { QuartzComponent, QuartzComponentConstructor } from "../types"
// @ts-ignore
import homeScript from "../scripts/home.inline"
// @ts-ignore
import style from "../styles/home.scss"
import { D, HomeTop, HomeFoot, splitKeyword, shortRole, type Person, type Keyword } from "./HomeChrome"

/* ── 6차: 가운데 키워드 구름 + 둘레에 정치인 14명 얼굴 ─────────────────
   좌표는 무대(stage) 기준 %(노드 중심). 데스크톱·모바일 두 벌. */
type Pt = { x: number; y: number }
const POS_D: Record<string, Pt> = {
  // 왼쪽 — 더불어민주당·조국혁신당
  park: { x: 8, y: 20 },
  kim: { x: 8, y: 50 },
  jeongcr: { x: 8, y: 80 },
  jin: { x: 22, y: 20 },
  cho: { x: 22, y: 50 },
  hanb: { x: 22, y: 80 },
  // 위 — 개혁신당
  ljs: { x: 40, y: 7 },
  cheon: { x: 60, y: 7 },
  // 오른쪽 — 국민의힘·무소속
  oh: { x: 78, y: 20 },
  jang: { x: 78, y: 50 },
  kimg: { x: 78, y: 80 },
  ahn: { x: 92, y: 20 },
  jeong: { x: 92, y: 50 },
  hanhd: { x: 92, y: 80 },
}
const POS_M: Record<string, Pt> = {
  ljs: { x: 25, y: 6 },
  cheon: { x: 75, y: 6 },
  park: { x: 10, y: 25 },
  kim: { x: 10, y: 41.5 },
  cho: { x: 10, y: 58 },
  jin: { x: 10, y: 74.5 },
  oh: { x: 90, y: 25 },
  jang: { x: 90, y: 41.5 },
  kimg: { x: 90, y: 58 },
  ahn: { x: 90, y: 74.5 },
  jeongcr: { x: 14, y: 90 },
  hanb: { x: 38, y: 90 },
  hanhd: { x: 62, y: 90 },
  jeong: { x: 86, y: 90 },
}
const SIDE: Record<string, "l" | "r"> = {
  kim: "l", park: "l", jeongcr: "l", jin: "l", cho: "l", hanb: "l",
  oh: "r", jang: "r", kimg: "r", ahn: "r", jeong: "r", hanhd: "r",
  ljs: "l", cheon: "r",
}

/** 발언 수 → 키워드 글자 크기(px). 신문 헤드라인식 극단 대비(발언수 비례 유지). */
const kwFont = (count: number) => Math.round(11 + Math.sqrt(Math.max(count, 1)) * 5.6)

const Home: QuartzComponent = () => {
  const d = D
  const persons = d.persons
  const keywords = d.keywords ?? []
  const defaultKw = [...keywords].sort((a, b) => b.count - a.count)[0] ?? keywords[0]
  const dataJson = JSON.stringify(d).replace(/</g, "\\u003c")

  const nodeStyle = (p: Person) =>
    `--x:${POS_D[p.id].x}%;--y:${POS_D[p.id].y}%;--mx:${POS_M[p.id].x}%;--my:${POS_M[p.id].y}%`

  return (
    <div class="home fm-home kw-home" id="kw-home" data-keyword={defaultKw?.id ?? ""} data-open="false">
      <HomeTop active="home" />

      {/* ── 첫 화면: 가운데 키워드 구름 + 둘레에 얼굴 14 ─────────────── */}
      <section class="kw-hero" id="kw-hero" aria-label="키워드로 발언 찾기">
        <div class="kw-stage" id="kw-stage">
          <svg class="kw-lines" id="kw-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {persons.map((p, i) => (
              <line
                class={`kw-line party-${p.partyClass}`}
                data-person={p.id}
                style={`--i:${i}`}
                x1="50"
                y1="50"
                x2={POS_D[p.id].x}
                y2={POS_D[p.id].y}
                pathLength="1"
              />
            ))}
          </svg>

          <div class="kw-cloud" id="kw-cloud" role="group" aria-label="키워드 구름">
            {keywords.map((k: Keyword) => (
              <button
                type="button"
                class={`kw-word${k.id === defaultKw?.id ? " is-current" : ""}`}
                data-keyword={k.id}
                data-count={k.count}
                style={`--fs:${kwFont(k.count)}px`}
                aria-pressed={k.id === defaultKw?.id ? "true" : "false"}
                aria-label={`키워드 ${k.short} — 발언 ${k.count}개 보기`}
                title={`${k.short} · 발언 ${k.count}개`}
              >
                <span class="kw-word-text">
                  {splitKeyword(k.short).map((piece, i) => (
                    <span class="kw-piece" key={i}>
                      {piece}
                    </span>
                  ))}
                </span>
                <span class="kw-word-n" aria-hidden="true">
                  {k.count}
                </span>
              </button>
            ))}
          </div>

          {persons.map((p) => (
            <div
              class={`kw-node-wrap party-${p.partyClass}`}
              data-person={p.id}
              data-side={SIDE[p.id]}
              data-col={POS_D[p.id].x}
              data-pos={POS_M[p.id].y > 90 ? "bottom" : "top"}
              style={nodeStyle(p)}
            >
              <button
                type="button"
                class={`kw-node party-${p.partyClass}`}
                data-person={p.id}
                aria-pressed="false"
                aria-label={`${p.name} ${p.role} — 키워드별 발언 보기`}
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
              <div class={`kw-bubble side-${SIDE[p.id]}`} data-bubble={p.id} aria-hidden="true"></div>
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
Home.afterDOMLoaded = homeScript

export default (() => Home) satisfies QuartzComponentConstructor
