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
    pageTitleSuffix: "",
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
        title: { name: "Noto Sans KR", weights: [700] },
        header: { name: "Noto Sans KR", weights: [500, 700] },
        body: { name: "Noto Sans KR", weights: [400, 500, 700], includeItalic: false },
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#f7f7f5",
          lightgray: "#e4e4e0",
          gray: "#aeb0b4",
          darkgray: "#4b4d52",
          dark: "#232427",
          secondary: "#3f5666",
          tertiary: "#9a8564",
          highlight: "rgba(120, 140, 150, 0.15)",
          textHighlight: "#fff23688",
        },
        darkMode: {
          light: "#151618",
          lightgray: "#33353a",
          gray: "#666a72",
          darkgray: "#d4d6da",
          dark: "#eceef0",
          secondary: "#a7bccc",
          tertiary: "#c3ad8c",
          highlight: "rgba(143, 159, 169, 0.15)",
          textHighlight: "#b3aa0288",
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
