import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"

/**
 * 노트 페이지 위쪽의 같은 내비게이션 — 홈(탐색 화면)의 구역으로 바로 가는 길.
 * 홈에서는 home 전용 상단 바가 있어 CSS로 숨긴다.
 */
const TopNav: QuartzComponent = ({ displayClass }: QuartzComponentProps) => {
  return (
    <nav class={`${displayClass ?? ""} site-topnav`} aria-label="사이트 내비게이션">
      <a class="stn-brand" href="/">
        K-POLITICIAN <span>RECORD</span>
      </a>
      <div class="stn-links">
        <a href="/#matrix">매트릭스</a>
        <a href="/#timeline">타임라인</a>
        <a href="/#compare">전과 후</a>
        <a href="/#graph">지도</a>
      </div>
      <a class="stn-home" href="/">
        홈 <span aria-hidden="true">↖</span>
      </a>
    </nav>
  )
}

export default (() => TopNav) satisfies QuartzComponentConstructor
