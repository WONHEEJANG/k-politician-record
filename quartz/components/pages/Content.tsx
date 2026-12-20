import { ComponentChildren } from "preact"
import { htmlToJsx } from "../../util/jsx"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import HomeConstructor from "./Home"
import { ComparePage, GraphPage, MatrixPage, TimelinePage } from "./Explore"
import { PeopleIndex, TopicsIndex } from "./CollectionIndex"

const HomePage = HomeConstructor()
const EXPLORE: Record<string, QuartzComponent> = {
  매트릭스: MatrixPage,
  타임라인: TimelinePage,
  "전과-후": ComparePage,
  지도: GraphPage,
}

const Content: QuartzComponent = (props: QuartzComponentProps) => {
  const slug = props.fileData.slug ?? ""
  // 홈(index)은 Quartz 기본 문서 화면 대신 키워드 중심 탐색 화면(Home)으로 그린다.
  if (slug === "index") {
    return <HomePage {...props} />
  }
  // 매트릭스·타임라인·전과 후·말의 지도는 별도 탐색 페이지로 보존한다.
  if (EXPLORE[slug]) {
    const ExplorePage = EXPLORE[slug]
    return <ExplorePage {...props} />
  }
  // 인물·쟁점 폴더 페이지는 홈과 같은 톤의 카드 인덱스로 그린다.
  if (slug === "인물/index") {
    return <PeopleIndex {...props} />
  }
  if (slug === "쟁점/index") {
    return <TopicsIndex {...props} />
  }
  const { fileData, tree } = props
  const content = htmlToJsx(fileData.filePath!, tree) as ComponentChildren
  const classes: string[] = fileData.frontmatter?.cssclasses ?? []
  const classString = ["popover-hint", ...classes].join(" ")
  return <article class={classString}>{content}</article>
}

Content.css = HomePage.css
Content.afterDOMLoaded = HomePage.afterDOMLoaded

export default (() => Content) satisfies QuartzComponentConstructor
