<div align="center">

<a href="https://spot-anmol.github.io/website/"><img src="assets/images/share.png" alt="Anmol Gupta: I build enterprise AI products and the teams behind them. Paper-cut mountain ridges under a pale sky." width="820"></a>

# Anmol Gupta

**VP of Product at TestMu AI (formerly LambdaTest). Former founder, IIT Delhi graduate.**

[![Live site](https://img.shields.io/badge/Live_site-visit-b82e55?style=flat-square)](https://spot-anmol.github.io/website/) [![Resume](https://img.shields.io/badge/Resume-PDF-173b45?style=flat-square)](https://spot-anmol.github.io/website/pages/resume.html) [![LinkedIn](https://img.shields.io/badge/LinkedIn-spot--anmol-3f6f7b?style=flat-square)](https://www.linkedin.com/in/spot-anmol/)

![HTML](https://img.shields.io/badge/HTML-hand--written-3f6f7b?style=flat-square&logo=html5&logoColor=white) ![CSS](https://img.shields.io/badge/CSS-no_framework-3f6f7b?style=flat-square&logo=css&logoColor=white) ![JavaScript](https://img.shields.io/badge/JavaScript-optional-3f6f7b?style=flat-square&logo=javascript&logoColor=white) ![Build step](https://img.shields.io/badge/Build_step-none-3f6f7b?style=flat-square) ![Hosted on GitHub Pages](https://img.shields.io/badge/Hosted_on-GitHub_Pages-3f6f7b?style=flat-square&logo=githubpages&logoColor=white)

[Look around](#look-around) &nbsp;|&nbsp; [Selected work](#selected-work) &nbsp;|&nbsp; [Design](#design) &nbsp;|&nbsp; [How it works](#how-it-works) &nbsp;|&nbsp; [Run it locally](#run-it-locally)

</div>

---

This is the source of my personal site: my work, experience, writing and resume. The look comes from the hills of Himachal Pradesh, where I grew up. My career runs along the ridgeline, from early ventures to VP of Product.

## Look around

| Homepage | Selected work |
|:---:|:---:|
| <a href="https://spot-anmol.github.io/website/"><img src=".github/images/home.jpg" alt="Homepage with the headline above layered mountain ridges and career steps on the peaks" width="420"></a> | <a href="https://spot-anmol.github.io/website/selected-work/hyperexecute.html"><img src=".github/images/work.jpg" alt="HyperExecute page with text on the left and an illustration of parallel lanes on the right" width="420"></a> |
| **Resume** | **On a phone** |
| <a href="https://spot-anmol.github.io/website/pages/resume.html"><img src=".github/images/resume.jpg" alt="Resume page with a blue side column and two PDF downloads" width="420"></a> | <img src=".github/images/phone.jpg" alt="Three phone screens: the homepage, the KaneAI page and the Today section" width="420"> |

## Selected work

Each project has its own page: a short summary for first-time readers, my role, then the details.

| Project | What it is |
|---|---|
| **AI work at TestMu AI** | |
| [HyperExecute](https://spot-anmol.github.io/website/selected-work/hyperexecute.html) | A platform that runs large test suites side by side |
| [KaneAI](https://spot-anmol.github.io/website/selected-work/kaneai.html) | An AI agent that plans, writes and runs software tests from plain language |
| [TestMu Embody](https://spot-anmol.github.io/website/selected-work/testmu-embody.html) | Cloud browsers, phones and computers for AI agents |
| [An AI PM Harness](https://spot-anmol.github.io/website/selected-work/ai-pm-harness.html) | AI skills that automate and check product management work |
| **Work as a Co-Founder** | |
| [Timble Glance](https://spot-anmol.github.io/website/selected-work/timble-glance.html) | Bank KYC checks, cut from 12 minutes to under 30 seconds |
| [Timble Paperless Attendance](https://spot-anmol.github.io/website/selected-work/timble-paperless-attendance.html) | A phone app that replaced the paper register |
| [Face Liveness SDKs](https://spot-anmol.github.io/website/selected-work/face-liveness-sdks.html) | Software that tells a live person from a photo |

## Design

- **Drawn in code.** The mountains and project pictures are inline SVG, not image files.
- **Depth without a 3D library.** The ridges sit in layers that shift a little as you move. This turns off for anyone who prefers reduced motion.
- **One bright colour.** Rhododendron pink marks the main buttons and the points that matter.
- **Two typefaces.** Anek Latin for headings and Mukta for text.

| Pine | Near ridge | Mid ridge | Far ridge | Sky | Rhododendron |
|:---:|:---:|:---:|:---:|:---:|:---:|
| ![173b45](https://img.shields.io/badge/%20-%20-173b45?style=for-the-badge)<br>`#173b45` | ![3f6f7b](https://img.shields.io/badge/%20-%20-3f6f7b?style=for-the-badge)<br>`#3f6f7b` | ![82a9b3](https://img.shields.io/badge/%20-%20-82a9b3?style=for-the-badge)<br>`#82a9b3` | ![b4ced6](https://img.shields.io/badge/%20-%20-b4ced6?style=for-the-badge)<br>`#b4ced6` | ![c9dfe8](https://img.shields.io/badge/%20-%20-c9dfe8?style=for-the-badge)<br>`#c9dfe8` | ![b82e55](https://img.shields.io/badge/%20-%20-b82e55?style=for-the-badge)<br>`#b82e55` |

## How it works

```mermaid
flowchart LR
    A[Edit an HTML page] --> B[Run the checks]
    A --> C[Search files<br>sitemap and llms.txt]
    A --> D[Resume PDFs<br>full and one page]
    B --> E[Push to main]
    C --> E
    D --> E
    E --> F[GitHub Pages<br>puts it live]
```

- **Works without JavaScript.** It only adds the phone menu, the moving ridges and sending the contact form without leaving the page.
- **Fits small screens.** Pages are checked for sideways scrolling from 360 pixels wide.
- **The PDF comes from the web page.** A script prints the full resume and a one-page version, and refuses a result with the wrong number of pages.
- **Readable by search engines and AI tools.** [`sitemap.xml`](https://spot-anmol.github.io/website/sitemap.xml), [`llms.txt`](https://spot-anmol.github.io/website/llms.txt) and [`llms-full.txt`](https://spot-anmol.github.io/website/llms-full.txt) are generated from the pages.

<details>
<summary><b>What is in each folder</b></summary>

```
.
├── index.html         homepage
├── pages/             writing list, resume, awards
├── selected-work/     one page for each project
├── posts/             articles
├── assets/
│   ├── css/           shared styles, plus homepage, resume and project styles
│   ├── js/            phone menu, moving ridges, contact form
│   ├── images/        photos and the link preview picture
│   └── docs/          resume PDFs, full and one page
├── tools/             scripts that make the PDF and the search files
├── tests/             link, content and layout checks
└── CLAUDE.md          detailed guide to editing the site
```

</details>

## Run it locally

You need Python 3. The checks also need Node.js, and the layout checks and PDF need Chrome.

```bash
git clone https://github.com/spot-anmol/website.git
cd website
python3 -m http.server 8000        # then open http://localhost:8000
```

| Command | What it does |
|---|---|
| `node tests/static.mjs` | Checks links, page details and the shared header and footer |
| `node tests/browser.mjs` | Checks layout and the menu in Chrome |
| `bash tools/build-resume.sh` | Makes the one-page resume PDF again after an edit; see the script for the full one |
| `python3 tools/build-search-files.py` | Updates the sitemap and the files for AI tools |

## Get in touch

Use the [contact form](https://spot-anmol.github.io/website/#contact) or find me on [LinkedIn](https://www.linkedin.com/in/spot-anmol/).

<div align="center"><sub>Text, photos and illustrations are © Anmol Gupta. Product names belong to their owners.</sub></div>
