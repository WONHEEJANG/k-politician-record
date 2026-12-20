import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * K-Politician Record — Quartz 4 configuration
 *
 * See https://quartz.jzhao.xyz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "K-Politician Record",
    pageTitleSuffix: " — K-Politician Record",
    enableSPA: true,
    enablePopovers: true,
    analytics: null,
    locale: "ko-KR",
    baseUrl: "k-politician-record.web.app",
    ignorePatterns: ["private", "templates", ".obsidian"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        title: { name: "Noto Serif KR", weights: [700, 800, 900] },
        header: { name: "Noto Serif KR", weights: [600, 700, 800] },
        body: { name: "Noto Sans KR", weights: [400, 500, 700], includeItalic: false },
        code: { name: "IBM Plex Mono", weights: [400, 500], includeItalic: false },
      },
      colors: {
        lightMode: {
          light: "#f7f3ea",
          lightgray: "#e0d8c4",
          gray: "#8a8271",
          darkgray: "#2b271e",
          dark: "#16130e",
          secondary: "#16130e",
          tertiary: "#6b5a33",
          highlight: "rgba(22, 19, 14, 0.07)",
          textHighlight: "#f0d98c99",
        },
        darkMode: {
          light: "#14110d",
          lightgray: "#2a251c",
          gray: "#8a8271",
          darkgray: "#e8e0cd",
          dark: "#f7f3ea",
          secondary: "#f7f3ea",
          tertiary: "#d8c690",
          highlight: "rgba(247, 243, 234, 0.1)",
          textHighlight: "#8a714866",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // CustomOgImages는 빌드 시간이 오래 걸려 쓰지 않는다.
      // Plugin.CustomOgImages(),
    ],
  },
}

export default config
