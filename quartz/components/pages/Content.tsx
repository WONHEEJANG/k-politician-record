import { ComponentChildren } from "preact"
import { htmlToJsx } from "../../util/jsx"
import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "../types"
import HomeConstructor from "./Home"
import { PeopleIndex, TopicsIndex } from "./CollectionIndex"

const HomePage = HomeConstructor()

const CUSTOM_INDEX_SLUGS = ["인물/index", "쟁점/index"]

const Content: QuartzComponent = (props: QuartzComponentProps) => {
  // 홈(index)은 Quartz 기본 문서 화면 대신 탐색형 랜딩(Home)으로 그린다.
  if (props.fileData.slug === "index") {
    return <HomePage {...props} />
  }
  // 인물·쟁점 폴더 페이지는 홈과 같은 톤의 카드 인덱스로 그린다.
  if (props.fileData.slug === "인물/index") {
    return <PeopleIndex {...props} />
  }
  if (props.fileData.slug === "쟁점/index") {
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
