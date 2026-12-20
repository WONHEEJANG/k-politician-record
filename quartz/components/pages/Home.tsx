import { QuartzComponent, QuartzComponentConstructor } from "../types"
// @ts-ignore
import homeScript from "../scripts/home.inline"
// @ts-ignore
import style from "../styles/home.scss"
import { D, HomeTop, HomeFoot, splitKeyword, shortRole, type Person, type Keyword } from "./HomeChrome"

/* ── 10차: 가운데 키워드 구름 + 좌우 3열씩 얼굴 22명 ─────────────────
   좌표는 무대(stage) 기준 %(노드 중심). 데스크톱(1120×691)과 모바일(390×720) 두 벌.
   왼쪽 3열 = 더불어민주당 9 + 조국혁신당 2, 오른쪽 3열 = 국민의힘 8 + 개혁신당 2 + 무소속 1. */
type Pt = { x: number; y: number }
const POS_D: Record<string, Pt> = {
  // 왼쪽 안쪽 열 (구름 바로 옆)
  kim: { x: 21.8, y: 6.2 },
  hanb: { x: 21.8, y: 31.07 },
  jeongcr: { x: 21.8, y: 55.93 },
  hwang: { x: 21.8, y: 80.8 },
  // 왼쪽 가운데 열
  park: { x: 13.4, y: 6.2 },
  parkji: { x: 13.4, y: 31.07 },
  jin: { x: 13.4, y: 55.93 },
  cho: { x: 13.4, y: 80.8 },
  // 왼쪽 바깥 열
  jdy: { x: 5, y: 6.2 },
  eunju: { x: 5, y: 31.07 },
  kbk: { x: 5, y: 55.93 },
  // 오른쪽 안쪽 열
  jang: { x: 78.2, y: 6.2 },
  jeong: { x: 78.2, y: 31.07 },
  ahn: { x: 78.2, y: 55.93 },
  hanhd: { x: 78.2, y: 80.8 },
  // 오른쪽 가운데 열
  oh: { x: 86.6, y: 6.2 },
  na: { x: 86.6, y: 31.07 },
  ljs: { x: 86.6, y: 55.93 },
  cheon: { x: 86.6, y: 80.8 },
  // 오른쪽 바깥 열
  kimg: { x: 95, y: 6.2 },
  yang: { x: 95, y: 31.07 },
  kimth: { x: 95, y: 55.93 },
}
const POS_M: Record<string, Pt> = {
  // 왼쪽 열 7명
  kim: { x: 10, y: 5.2 },
  hanb: { x: 10, y: 18.8 },
  park: { x: 10, y: 32.4 },
  jeongcr: { x: 10, y: 46.0 },
  jin: { x: 10, y: 59.6 },
  parkji: { x: 10, y: 73.2 },
  cho: { x: 10, y: 86.8 },
  // 오른쪽 열 7명
  jang: { x: 90, y: 5.2 },
  jeong: { x: 90, y: 18.8 },
  oh: { x: 90, y: 32.4 },
  ahn: { x: 90, y: 46.0 },
  na: { x: 90, y: 59.6 },
  kimg: { x: 90, y: 73.2 },
  ljs: { x: 90, y: 86.8 },
  // 위 가운데 한 줄 3명
  eunju: { x: 32.5, y: 4.2 },
  yang: { x: 50, y: 4.2 },
  kimth: { x: 67.5, y: 4.2 },
  // 아래 가운데 두 줄 — 첫 줄 3명, 둘째 줄 2명
  hwang: { x: 32.5, y: 75.8 },
  hanhd: { x: 50, y: 75.8 },
  cheon: { x: 67.5, y: 75.8 },
  jdy: { x: 39, y: 88.75 },
  kbk: { x: 63, y: 88.75 },
}
const SIDE: Record<string, "l" | "r"> = {
  kim: "l", hanb: "l", jeongcr: "l", hwang: "l",
  park: "l", parkji: "l", jin: "l", cho: "l",
  jdy: "l", eunju: "l", kbk: "l",
  jang: "r", jeong: "r", ahn: "r", hanhd: "r",
  oh: "r", na: "r", ljs: "r", cheon: "r",
  kimg: "r", yang: "r", kimth: "r",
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
    <div class="home fm-home kw-home" id="kw-home" data-keyword={defaultKw?.id ?? ""} data-open="false" data-mode="none">
      <HomeTop active="home" />

      {/* ── 첫 화면: 가운데 키워드 구름 + 둘레에 얼굴 14 ─────────────── */}
      <section class="kw-hero" id="kw-hero" aria-label="키워드로 발언 찾기">
        <div class="kw-stage" id="kw-stage">
          {/* 연결선은 home.inline.ts가 상태(인물 기준·키워드 기준)에 맞춰 그린다. */}
          <svg class="kw-lines" id="kw-lines" aria-hidden="true"></svg>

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
                aria-label={`${p.name} ${p.role} — 이 사람 발언 보기`}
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
