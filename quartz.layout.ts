import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"
import TopNav from "./quartz/components/TopNav"

const DISCLAIMER = "언론 보도에 인용된 공개 발언을 원문 그대로 정리한 아카이브. 오류·정정은 요청해 주세요."

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [TopNav()],
  afterBody: [],
  footer: Component.Footer({
    text: DISCLAIMER,
  }),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs({ rootName: "홈" }),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ArticleTitle(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer({
      folderDefaultState: "collapsed",
      folderClickBehavior: "link",
    }),
  ],
  right: [
    Component.Graph({
      localGraph: { showTags: false },
      globalGraph: { showTags: false, repelForce: 0.9, linkDistance: 46, scale: 1.05, fontSize: 0.7 },
    }),
    Component.DesktopOnly(Component.TableOfContents()),
    Component.Backlinks(),
  ],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [
    Component.Breadcrumbs({ rootName: "홈" }),
    Component.ConditionalRender({
      component: Component.ArticleTitle(),
      // 인물·쟁점 인덱스는 카드 화면 안에 자체 제목이 있어 Quartz 기본 제목을 숨긴다.
      condition: (page) => page.fileData.slug !== "인물/index" && page.fileData.slug !== "쟁점/index",
    }),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer({
      folderDefaultState: "collapsed",
      folderClickBehavior: "link",
    }),
  ],
  right: [
    Component.Graph({
      localGraph: { showTags: false },
      globalGraph: { showTags: false, repelForce: 0.9, linkDistance: 46, scale: 1.05, fontSize: 0.7 },
    }),
  ],
}
