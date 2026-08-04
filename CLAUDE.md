# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Anmol Gupta's personal profile/portfolio website — a **static site** (plain HTML/CSS/JS, no framework, no server-side code). It is served directly from the repository root via GitHub Pages at https://spot-anmol.github.io/website/. There is **no build step, package manager, or test suite** — the committed files are the deployed artifact.

## Deployment & Local Preview

- **Deploy:** push to `main`. GitHub Pages serves the repo root, so committed files go live directly. No CI or build.
- **Preview:** serve the root over HTTP so relative asset paths resolve — `python3 -m http.server 8000`, then visit http://localhost:8000.

## Layout

```
index.html          Homepage — a fullPage.js single-page scroller
posts/              Blog articles (kebab-case filenames)
case-studies/       AI-engineering case studies
pages/              blog.html (listing), awards.html, certifications.html
assets/
  css/  js/  fonts/ Shared theme assets (TemplateMo + Bootstrap + fullPage.js/Owl)
  css/article.css   Themed layout for all content pages (see below)
  images/           Images + favicon (includes case-study pics pic01–03.jpg)
  docs/             PDFs embedded by two posts
```

Everything at root except `index.html` lives in one of the four folders. Because pages sit one level deep, they reference assets as `../assets/...` and the homepage as `../index.html`; `index.html` itself uses `assets/...` and `pages/...`.

## One theme across the whole site

Every page shares a **single visual theme**: TemplateMo look, Raleway font, the looping blue-wave video background (`assets/images/video-bg.mp4`) under a fixed blue→cyan gradient tint (`#video:after`, `#4096ee → #39ced6`), the signature gradient `.accent-rule`, and an identical **top bar** — the `#header` "AG" logo + full section nav + fixed `#social-icons` sidebar. The earlier separate HTML5 UP blog theme has been removed. All pages load `bootstrap.min.css` + `font-awesome.css` + `templatemo-style.css` + `responsive.css` + `article.css`. There are two page *behaviours*:

1. **`index.html`, `pages/awards.html`, `pages/certifications.html`** — the fullPage.js single-page scroller, driven by `js/custom.js` (fullPage + Owl carousels + preloader). Sections are navigated via `data-menuanchor` + a positional `anchors` array in `custom.js` — **the two must stay in sync**. `index.html` sections in DOM order are `slide01–04`, then the **Experience timeline** (`data-section="experience"`, a `.timeline`), then Projects/Testimonials/Contact; `custom.js`'s anchors array reflects that order (`… 'slide04', 'experience', 'slide05', …`). Adding/reordering a homepage section means updating the section markup, its nav `<li>`, and the anchors array together.

2. **`posts/*`, `case-studies/*`, `pages/blog.html`** — normal scrolling pages on `body.video-page` (NOT fullPage.js, which would hijack scrolling). They reuse the `#header` top bar (nav links point to `../index.html#…`) and `#social-icons`, with a tiny inline jQuery handler for the mobile nav toggle (mirrors `custom.js`). Article/case-study body content lives in a dark translucent **reading panel** (`.video-page .article > .wrap`) over the waves for legibility; the blog listing uses `.card-grid` / `.card` (dark cards over the waves). Article hero = `.eyebrow` date/label + `.article-title` + `.accent-rule` + `.article-body`.

`assets/css/article.css` holds the article/blog layout **and** the `.video-page` overrides (reading panel, cards-over-video, contrast tweaks). When adding a post or case study, copy an existing file in the same folder (they share an identical shell — only `<main class="article">…</main>`, `<title>` and the meta description differ) and add a matching `.card` to `pages/blog.html`.

## Conventions

- Vendored library files (`*.min.js`, `bootstrap.min.css`, jQuery, fullPage.js, Owl Carousel, Font Awesome) are third-party — don't hand-edit them. Site behaviour lives in `js/custom.js` / `js/form.js`; article + `.video-page` styling in `assets/css/article.css`; base theme in `assets/css/templatemo-style.css` / `responsive.css` (note: `templatemo-style.css` sets `text-align:center`, so the reading panel re-asserts `text-align:left`).
- CSS `url()` paths inside the theme are relative (`../fonts/`), so keep `assets/css` and `assets/fonts` as siblings.
- All asset/link references are relative — preserve the folder layout so links keep resolving on GitHub Pages.
- Filenames are kebab-case; the contact form posts to Formspree (`js/form.js`); social links use LinkedIn `in/spot-anmol`.
