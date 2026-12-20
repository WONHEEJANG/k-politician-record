import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
// @ts-ignore
import homeData from "../home-data.json"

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
type Topic = {
  id: string
  name: string
  short: string
  col: string
  desc: string
  count: number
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
  comparisons: unknown[]
}

const D = homeData as unknown as HomeData

const hrefOf = (slug: string) =>
  "/" + slug.split("/").map((s) => encodeURIComponent(s)).join("/")
const dotDate = (iso: string) => iso.replace(/-/g, ". ") + "."

const latestOf = (qs: Quote[]) =>
  [...qs].sort((a, b) => (a.date === b.date ? b.id.localeCompare(a.id) : a.date < b.date ? 1 : -1))[0]

/* ── 인물 인덱스 ─────────────────────────────────────────── */

const PeopleIndex: QuartzComponent = () => {
  const persons = D.persons
  const topics = D.topics
  const counts: Record<string, number> = {}
  for (const q of D.quotes) counts[q.person + "|" + q.topic] = (counts[q.person + "|" + q.topic] || 0) + 1

  return (
    <div class="collection-index" id="people-index">
      <header class="ci-head">
        <div class="ci-kicker">
          <span>인물</span>
          <span class="dot" />
          <span>{persons.length}명</span>
          <span class="dot" />
          <span>발언 {D.stats.quotes}개</span>
        </div>
        <h1 class="ci-title">인물별 발언 기록</h1>
        <p class="ci-lead">
          직함과 발언 수, 쟁점별 분포, 가장 최근 발언을 카드로 정리했습니다. 카드를 누르면 그 사람의 발언이
          시간순으로 열립니다.
        </p>
        <nav class="ci-nav" aria-label="다른 모아보기">
          <a href="#top">인물</a>
          <a href={hrefOf("쟁점/index")}>쟁점 →</a>
          <a href="/#matrix">매트릭스 →</a>
          <a href="/">홈 →</a>
        </nav>
      </header>

      <div class="ci-grid ci-grid-people">
        {persons.map((p) => {
          const pq = D.quotes.filter((q) => q.person === p.id)
          const rep = latestOf(pq)
          const maxCount = Math.max(1, ...topics.map((t) => counts[p.id + "|" + t.id] || 0))
          return (
            <article class="ci-card ci-person" data-person={p.id}>
              <div class="ci-card-top">
                <div>
                  <h2 class="ci-name">
                    <a href={hrefOf(p.slug)}>{p.name}</a>
                  </h2>
                  <p class="ci-role">{p.role}</p>
                  <p class="ci-note">{p.note}</p>
                </div>
                <div class="ci-count">
                  <b>{p.count}</b>
                  <span>발언</span>
                </div>
              </div>

              <div class="ci-dist" aria-label={`${p.name} 쟁점 분포`}>
                {topics.map((t) => {
                  const c = counts[p.id + "|" + t.id] || 0
                  if (!c) return null
                  return (
                    <div class="ci-dist-row" key={t.id}>
                      <span class="ci-dist-label">{t.col}</span>
                      <span class="ci-dist-bar">
                        <i style={{ width: `${Math.round((c / maxCount) * 100)}%` }} />
                      </span>
                      <span class="ci-dist-n">{c}</span>
                    </div>
                  )
                })}
              </div>

              {rep && (
                <blockquote class="ci-quote">
                  {rep.lines.map((ln, i) => (
                    <span class="ql" key={i}>
                      {ln}
                    </span>
                  ))}
                  <footer class="ci-quote-foot">
                    <time datetime={rep.date}>{dotDate(rep.date)}</time> · {rep.outlet}
                  </footer>
                </blockquote>
              )}

              <div class="ci-card-foot">
                <a href={hrefOf(p.slug)}>{p.name} 발언 전체 →</a>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}

/* ── 쟁점 인덱스 ─────────────────────────────────────────── */

const TopicsIndex: QuartzComponent = () => {
  const topics = D.topics
  const persons = D.persons
  const counts: Record<string, number> = {}
  for (const q of D.quotes) counts[q.person + "|" + q.topic] = (counts[q.person + "|" + q.topic] || 0) + 1

  return (
    <div class="collection-index" id="topics-index">
      <header class="ci-head">
        <div class="ci-kicker">
          <span>쟁점</span>
          <span class="dot" />
          <span>{topics.length}개</span>
          <span class="dot" />
          <span>발언 {D.stats.quotes}개</span>
        </div>
        <h1 class="ci-title">쟁점별 발언 기록</h1>
        <p class="ci-lead">
          쟁점마다 설명과 발언 수, 인물별 분포를 카드로 정리했습니다. 카드를 누르면 그 쟁점의 발언이 시간순으로
          열립니다.
        </p>
        <nav class="ci-nav" aria-label="다른 모아보기">
          <a href={hrefOf("인물/index")}>인물 →</a>
          <a href="/#matrix">매트릭스 →</a>
          <a href="/">홈 →</a>
        </nav>
      </header>

      <div class="ci-grid ci-grid-topics">
        {topics.map((t) => (
          <article class="ci-card ci-topic" data-topic={t.id}>
            <div class="ci-card-top">
              <div>
                <p class="ci-col">{t.col}</p>
                <h2 class="ci-name">
                  <a href={hrefOf(t.slug)}>{t.name}</a>
                </h2>
              </div>
              <div class="ci-count">
                <b>{t.count}</b>
                <span>발언</span>
              </div>
            </div>

            <p class="ci-desc">{t.desc}</p>

            <div class="ci-dist" aria-label={`${t.name} 인물 분포`}>
              {persons.map((p) => {
                const c = counts[p.id + "|" + t.id] || 0
                return (
                  <div class={`ci-dist-row${c ? "" : " is-zero"}`} key={p.id}>
                    <span class="ci-dist-label">{p.name}</span>
                    <span class="ci-dist-bar">
                      <i style={{ width: `${Math.round((c / Math.max(1, t.count)) * 100)}%` }} />
                    </span>
                    <span class="ci-dist-n">{c}</span>
                  </div>
                )
              })}
            </div>

            <div class="ci-card-foot">
              <a href={hrefOf(t.slug)}>{t.short} 발언 전체 →</a>
              <a href={`/?t=${encodeURIComponent(t.short)}#timeline`}>홈 타임라인에서 보기 →</a>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export { PeopleIndex, TopicsIndex }
export default (() => PeopleIndex) satisfies QuartzComponentConstructor
