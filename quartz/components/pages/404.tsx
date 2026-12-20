import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
// @ts-ignore
import style from "../styles/home.scss"

const NotFound: QuartzComponent = (_props: QuartzComponentProps) => {
  return (
    <div class="notfound">
      <div class="nf-kicker">
        <span>404</span>
        <span class="dot" />
        <span>페이지 없음</span>
      </div>
      <h1 class="nf-title">찾는 기록이 없습니다</h1>
      <p class="nf-lead">
        주소가 바뀌었거나 지워진 노트입니다. 홈이나 아래 모아보기에서 다시 찾아보세요.
      </p>
      <div class="nf-links">
        <a class="btn btn-ink" href="/">
          홈으로
        </a>
        <a class="btn btn-ghost" href="/#matrix">
          인물 × 쟁점 매트릭스
        </a>
        <a class="btn btn-ghost" href="/#timeline">
          발언 타임라인
        </a>
        <a class="btn btn-ghost" href="/인물/">
          인물
        </a>
        <a class="btn btn-ghost" href="/쟁점/">
          쟁점
        </a>
      </div>
    </div>
  )
}

NotFound.css = style

export default (() => NotFound) satisfies QuartzComponentConstructor
