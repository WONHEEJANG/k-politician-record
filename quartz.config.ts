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
        title: { name: "Noto Serif KR", weights: [700, 900] },
        header: { name: "Noto Serif KR", weights: [600, 700] },
        body: { name: "Noto Sans KR", weights: [400, 500, 700], includeItalic: false },
        code: { name: "IBM Plex Mono", weights: [400, 500], includeItalic: false },
      },
      colors: {
        lightMode: {
          light: "#f2ecdf",
          lightgray: "#ddd3bf",
          gray: "#8d8574",
          darkgray: "#3b372e",
          dark: "#171511",
          secondary: "#5b4a2b",
          tertiary: "#8a6f3f",
          highlight: "rgba(123, 111, 160, 0.13)",
          textHighlight: "#c9b07a66",
        },
        darkMode: {
          light: "#121110",
          lightgray: "#2c2822",
          gray: "#7c7568",
          darkgray: "#d6cfbf",
          dark: "#f2ecdf",
          secondary: "#cdb27c",
          tertiary: "#e6d3a4",
          highlight: "rgba(169, 155, 208, 0.16)",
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
