# Portfolio Review & Rebuild Plan

*Review date: 4 Dec 2026. Read-only pass: nothing in the repo was changed except adding this file.*

---

## 0. The short version

1. **Your portfolio is offline right now.** `https://bdexheim.github.io/` returns GitHub's "Site not found" 404 (checked on 4 Dec: `/`, `/css/styles.css` and a project page all 404). The `airspacecommons` project site on the same domain still loads fine. The repo still says Pages is enabled, and its last Pages build (7 Feb 2026) succeeded. So the user site has been switched off or broken in Settings → Pages since then. Your current resume and the CTA cover letter don't link to the portfolio at all, so a dead link hasn't been hurting you yet. It will once you add one.
2. **This folder is not a git repository.** It is a loose copy that has drifted from GitHub. The live repo was updated by uploading files in the browser ("Add files via upload"). On 7 Feb you deleted `projects/Bridging_DesignV` on GitHub, but it still exists here and is still linked from the local `index.html`. Before anything else, work from a real clone.
3. **Scrap the current site. Don't refactor it.** The visual direction is the opposite of the brand you've chosen: a dark `#0f0f0f` theme, no webfont actually loaded, rounded cards, and hover lifts. The CSS is two diverging copies of one grid system, held together with `!important`. About 60% of the content is either missing (NAEP, pHAH, Airspace, Roll & Gather), a placeholder ("Coming Soon"), or framed for a role you're no longer targeting. Very little code is worth keeping. The useful parts are a few of the project write-ups and some images.
4. **Rebuild in Astro**, deployed through GitHub Actions, with Markdown/MDX content collections. Astro's image pipeline also fixes your asset problem automatically: it generates AVIF/WebP at several widths from your originals.
5. **Port the baseball notebook to plain D3, plus Scrollama, as a native Astro page.** Don't embed it. The notebook draws at fixed pixel sizes and scrolls inside 500 px boxes, so no embed method can make it feel native.
6. **Keep Airspace Commons in its own repo.** Give it a summary project page in the portfolio that links out to the live site.
7. **Publish a one-page placeholder this week** (about 3 hours). Your degree finishes this month and you're actively applying.

---

## 1. Inventory

### Structure (local folder)

```
Portfolio/                         87 MB, 56 files (+7 .DS_Store)
├── index.html                     homepage (single page: intro, work, explorations, about, footer)
├── css/styles.css                 homepage styles (9 KB)
├── css/project.css                project-page styles (11 KB) — separate copy of the grid system
├── assets/                        portrait (4.8 MB) + 5 logos (CPClogo.png is unused)
└── projects/
    ├── Data_Baseball_Bullpens/    page + 7 PNG + 5 MP4 (36.6 MB of video)
    ├── Bridging_DesignV/          page + 5 PNG (DesignV.png unused)  ← deleted on GitHub 7 Feb 2026, still here
    ├── Wayshowing_Revived_…/      Hero.jpg only — no page ("Coming Soon")
    └── Explorations/
        ├── Burst/                 page + 7 images
        ├── FutureofWork/          page + 13 images (2 unused: CAD_concept2, CAD_concept_actual)
        └── InclusiveDesignForEducation/  page + 3 images + 14.9 MB MP4
```

### Tech stack & deploy

| Item | Finding |
|---|---|
| Stack | Hand-written static HTML + CSS. No JavaScript, no build step, no Jekyll config, no package.json. |
| Fonts | The CSS names `"Inter"`, but nothing loads it. Visitors without Inter installed get system fonts (SF/Segoe/Roboto), so the type changes depending on the visitor's computer. |
| GitHub repo | `bdexheim/bdexheim.github.io` (the **user site**, served at the domain root), branch `main`, MIT license for the code with all rights reserved for the content (good). Remote repo size about 86 MB. |
| Deploy method | Classic "deploy from branch". The Actions history shows GitHub's auto-generated `pages build and deployment` runs, and the repo has no workflow file of its own. Jekyll processing is implicitly on because there's no `.nojekyll`. |
| Workflow | Browser uploads. There's no local clone, so the local and remote copies have drifted apart (see above). |
| Custom domain | None. No `CNAME` file, and the site was served at `bdexheim.github.io`. |
| Live status | **404 at the root.** The last successful build was 7 Feb 2026. Check Settings → Pages. |
| Related repos | `airspacecommons` (live, plain HTML + Actions, Public Sans, its own identity). `mock-layout-vr` (not reviewed). |

### Code defects (to show the current base isn't worth keeping)

- Some homepage links start with `/projects/...` and others with `projects/...`, and the `href`s have no quotes (`<a href= projects/Data_Baseball_Bullpens>`).
- `alt="Design V Diagram loading="eager"` has a broken quote, which swallows the `loading` attribute. Several attributes have no space between them (`.png"alt=`).
- `styles.css` contains a half-open comment (`/*` before "About & Skills") and a stray `*/`. It also has invalid values (`height: 100;` twice) and undefined variables (`--space-xl` on the homepage, `--text-main`).
- The exploration pages load **both** `styles.css` and `project.css`, so two copies of the grid system and two sets of resets fight each other.
- Mobile works by overriding everything with `display:flex !important` instead of designing the grid to respond.
- Everything is `loading="eager"`. The homepage loads about **12–13 MB** on first view: a 4.8 MB, 4000×6000 portrait shown at about 300 px, a 2.5 MB PNG hero, and a 2.95 MB "small" exploration thumbnail.
- The baseball page autoplays **5 looping videos (36.6 MB)** with no controls. That fails WCAG 2.2.2 (Pause, Stop, Hide), and nothing respects `prefers-reduced-motion`.
- The footer links to Observable as `@bdexheimer`, but your notebook lives under `@briandexheimer`. One of the two is wrong.
- No `<meta>` Open Graph tags, so links shared on LinkedIn or Slack have no preview. There's also no favicon, 404 page, or email/contact link. The "Contact" nav item only jumps to three social links.

---

## 2. Content audit

Judged against your positioning: *strategist with an engineer's background*, for civic/public-sector/gov/urban-tech roles, leaning both product management and design research.

### Homepage & framing

| Element | Verdict | Why |
|---|---|---|
| Role line: "human-centered strategist, public-interest technologist, and data experience designer" | **Rewrite** | Three labels add up to no label. "Data experience designer" in particular pulls you toward a narrow viz niche you aren't targeting. Use one line. |
| Intro paragraph | **Rewrite** | Reads like a resume summary. It has a typo ("expanded my practice from to include") and a misspelling ("Adminsitration"). It never mentions NAEP, your biggest and most relevant current work. "Highly regulated, safety-critical contexts" is a good phrase and worth keeping. |
| "Expertise" list (Strategic Thinking…, Data Visualization, Systems Thinking) | **Remove** | Generic and unprovable. Let the case studies show these. |
| Logo wall "Experience At and Collaborating With" | **Remove** | The Chicago Park District logo implies a client relationship for what looks like a class project with no page ("Coming Soon"). The UMN logo is a 3840×2160 JPEG. Logo walls read as agency marketing, not strategic seniority. If you want institutional signals, use one plain text line on About ("NI · Illinois Tech Institute of Design · U.S. Dept. of Education NAEP program"), and only after confirming you can name them. |
| Portrait | **Keep the idea, reprocess it** | Show it small (≤ 240 px on About, optional 96–120 px on Home), at about 40–60 KB. |

### Projects

| Project | Verdict | Notes |
|---|---|---|
| **Data and Baseball Bullpens** | **Keep → rebuild as a Project page plus a native scrollytelling piece** | The strongest existing work and the best demonstration of technical rigor. Rewrite the framing around *measurement of human labor in a quantified system* and *explaining algorithms to non-experts*. That ties to NAEP (assessment, data literacy) and to civic data. Fix typos ("deepner", "seasions", "pithcer", "traders" → "teams", "Manual Lima" → **Manuel Lima**). The impact claim ("users have stated increased interest…") is vague: say how many testers and how you collected it, or cut it. Trim the Moneyball quote to one sentence. Replace the five demo videos with the real interactive piece (§5). |
| **Bridging the Design V** (NI) | **Bring back, rewritten as a compact project page under "Before ID"** — *if you're allowed to* | You deleted it on GitHub in February; I want to know why (Question 3). It's your **only proof of product management**: a 2-year roadmap, a cross-company partnership with MathWorks, global teams, and adoption numbers (4k / 700 installs). Without it, "engineer's background → PM" is just a claim. Rewrite it around PM decisions and outcomes. The current title ("…to bring HIL into software-defined xIL") is jargon to civic hiring managers, so lead with the problem: "Making a hardware test product fit a software-first engineering workflow". Keep the jargon in the body. Remove the "performed by me" link text. |
| **Wayshowing for Revived Creative Space** | **Remove** | A "Coming Soon" card with no page is the worst thing a portfolio can show. If the work exists, it could become an Exploration later. |
| **Burst – Lighting Design Charrette** | **Move/keep in Explorations as "Lighting"** | Fine as a short image-led entry. Cut the body to about 80 words and four images. The reflection ("jump into prototyping ASAP rather than continuing too long with user research") works against your design-research positioning. Reword it as "prototype to research" or drop it. |
| **Future of Work – Chatterbox** | **Keep in Explorations** | Good process story, but too long (7 sections, 10 images) for an exploration. Keep it to 4–5 images plus the positioning map. Fix "providiing" and "exploring exploring". |
| **Inclusive Design for Education** | **Keep in Explorations, and link it to NAEP** | Education and accessibility connect directly to your NAEP work. Mention that link in one line. Recompress or trim the 15 MB video. Fix "exerpience". Credit collaborators correctly (check "Shurthi"). |

### Missing content (from your plan), with priority

1. **NAEP research & concept definition** (featured) — none exists. This is the headline project.
2. **NAEP AI prototyping** (featured) — none exists. It's the strongest proof for "AI product strategy" and the most timely.
3. **pHAH** (featured) — none exists. It's your design-research evidence outside education.
4. **Shared Airspace Commons** (project) — the live site exists. The portfolio needs a summary page (§6).
5. **Roll & Gather**, **Primed**, other explorations — no content in this repo yet.
6. **About + Experience + resume PDF** — the About text exists but needs rewriting. There's no resume PDF.

**Outdated framing to watch for throughout:** "data experience designer" as an identity; "Selected Projects" with no NAEP work; Explorations that outnumber case studies. The proportion should be 3 featured case studies, 3 projects, then explorations.

---

## 3. Asset audit

**Totals:** 87 MB on disk. **5 media files aren't used by any page:** `CPClogo.png`, `Archetypemovement_sankey_all.png`, `DesignV.png`, `CAD_concept2.png`, `CAD_concept_actual.png`. Images: 40 files, 35.8 MB. Video: 6 files, 50.8 MB. **22 of 40 images exceed 500 KB.**
**GitHub limits:** no file is near 100 MiB; the largest is 21.2 MiB, under the 50 MiB warning threshold. The repo (about 86 MB) is comfortably under the roughly 1 GB recommended size. Size isn't a hosting risk. It's a **page-speed and maintenance** problem. Old binaries stay in git history permanently, so stop committing raw exports.

### Over threshold (images > 500 KB, video > 5 MB)

| File | Size | Pixels | Problem → Action |
|---|---:|---|---|
| `Data_Baseball_Bullpens/archetypecreation_kmeans.mp4` | **21.2 MB** | 1688×1080, 2:24 | Too long to loop. Replace with the live interactive. If you keep a clip, ≤10 s at 1280w, about 1–2 MB. |
| `InclusiveDesignForEducation/VR_experience.mp4` | **14.2 MB** | 1408×720, 0:31 | Trim to about 12 s and recompress to ≤3 MB (H.264 CRF 28, no audio track), or host on YouTube/Vimeo behind a click-to-play preview image. |
| `Data_Baseball_Bullpens/radial.mp4` | **8.3 MB** | 1688×1080, 2:19 | Replace with the interactive. |
| `Data_Baseball_Bullpens/sankey.mp4` | 4.7 MB | 1688×1080, 1:17 | Replace with the interactive. |
| `assets/Portrait.jpg` | **4.5 MB** | 4000×6000 | Crop and export at 800 px source, then let the build generate sizes. Target ≤60 KB delivered. |
| `Burst/Hero_full.png` | 3.1 MB | 2164×1216 | Photo saved as PNG. Use a JPEG/AVIF source. |
| `Burst/Burst_herosmall.png` | 2.8 MB | 1426×1218 | A "small" thumbnail at 2.8 MB. Generate it from the hero instead. |
| `Data_Baseball_Bullpens/Archetypemovement_sankey_all.png` | 2.8 MB | 2332×1624 | Screenshot of a chart. Unused locally, so delete it, or replace it with a static SVG export from the port. |
| `FutureofWork/prototype_markup.png` | 2.4 MB | 1148×1356 | Photo saved as PNG. |
| `Data_Baseball_Bullpens/Archetypemovement_sankey_filter.png` | 2.4 MB | 2336×1690 | The homepage hero. Replace with a real still from the port. |
| `FutureofWork/FutureofWork_Hero.png` | 1.8 MB | 2804×1812 | Photo saved as PNG. |
| `Data_Baseball_Bullpens/bullpensuccessionnetwork.mp4` | 1.6 MB | 0:53 | Replace with the interactive. |
| `Data_Baseball_Bullpens/whybullpens.png` | 1.2 MB | 1046×1186 | **An image of text.** It can't be read by screen readers or searched. Rewrite it as HTML. |
| `FutureofWork/sketch.png` | 1.2 MB | — | Photo saved as PNG. |
| `FutureofWork/Map.png` | 1.1 MB | 2804×1812 | Diagram. SVG if the source exists. |
| `FutureofWork/prototype_full2.png` | 1.0 MB | — | Photo saved as PNG. |
| `InclusiveDesignForEducation/full_prototype.png` | 906 KB | — | Photo saved as PNG. |
| `FutureofWork/FutureofWork_Small.png` | 843 KB | — | Generate from the hero. |
| `FutureofWork/CAD_concept_actual.png` | 827 KB | — | Unused by any page. Drop it. |
| `FutureofWork/prototype_full.png` | 822 KB | — | Photo saved as PNG. |
| `Bridging_DesignV/DesignV_hero.png` | 779 KB | 2124×1052 | Diagram. **Redraw as SVG.** |
| `Burst/Mid-light.png` | 765 KB | 526×704 | A 526 px-wide image at 765 KB: a photo saved as PNG. |
| `Burst/daylight.png`, `Burst/dark.png` | 660 / 529 KB | ~530×700 | Same. |
| `FutureofWork/Chatterbox_Positioning.png`, `presentation.jpg` | 597 / 597 KB | — | Positioning map → SVG. The photo is 3024×4032, so downsize it. |
| `InclusiveDesignForEducation/InclusiveDesign_small.png` | 538 KB | — | Thumbnail. Regenerate. |

### Format rules for the rebuild

- **Photos and screenshots:** keep one high-quality source (JPEG q90 or PNG for UI screenshots, long edge ≤2400 px) in `src/assets/`. Astro's `<Picture>` outputs **AVIF + WebP + fallback** at 3–4 widths. Delivered target: ≤250 KB for heroes, ≤120 KB for grid images.
- **Diagrams** (Design V, model workflow, data pipeline, Venn, thematic approaches, positioning map, FPGA changes): **SVG** exported from Figma or Illustrator, with text kept as live text in your site font. These are also where precision shows best: crisp lines, aligned labels, and site colors.
- **Images of text** (`whybullpens.png`, `thematicapproaches.png`, `futureconsiderations.png`): turn them into HTML text.
- **Video:** short, silent UI loops (≤15 s) stay in the repo as MP4 (H.264) plus WebM, 1280 px wide, ≤3 MB, `muted playsinline` with a poster image and a visible pause control, and they **don't autoplay** when `prefers-reduced-motion` is set. Anything longer than 30 s, or with narration (the NI demo videos, prototype walkthroughs), goes on **YouTube (privacy-enhanced `youtube-nocookie.com`) or Vimeo**, behind a click-to-load preview image so nothing loads until someone clicks.
- **Originals and raw exports** live outside the repo (Drive, Dropbox) or in a `.gitignore`d `_source/` folder.
- **Rights:** the Observable notebook uses photos of MLB pitchers (Rivera, Hill, Wagner, Zumaya), plus a scorecard and a SABR image. Hosting them on your own site makes you the publisher. Confirm each one's license, or replace them with public-domain or Creative Commons images and credit them.

---

## 4. Rebuild vs. refactor

| Criterion | (a) Refactor current | (b) Plain HTML/CSS + small templating (e.g. Eleventy, or a Node script) | (c) **Astro** |
|---|---|---|---|
| Easy for you to maintain | ✗ Every page is hand-copied HTML, so changing the header means editing every file. | ◐ Good once set up, but you write the image pipeline, layouts and content model yourself. | ✓ Write case studies in Markdown/MDX with front matter. Layouts and components keep every page consistent. The front matter schema can *require* the role, timeline, hero image and alt text for each case study. That's the gallery-wall consistency, enforced. |
| Interactive embeds (Observable/D3, scrollytelling, video) | ◐ Possible, but ad hoc | ◐ Possible, with manual script loading per page | ✓ "Islands": interactive pieces load their JS only on pages that use them, and only when needed (`client:visible`). MDX lets you put a `<Scrolly>` or `<VideoEmbed>` component inside prose. |
| Fast | ✗ Currently 12 MB homepage | ◐ Depends on discipline | ✓ Ships zero JS by default, and image optimization is built in. This is the deciding factor for your asset problem. |
| Accessible | ✗ Many fixes needed | ◐ Up to you | ◐ Up to you, but components mean you fix things once (focus styles, figure/caption semantics, reduced motion). |
| GitHub Pages | ✓ | ✓ | ✓ An official `withastro/action` workflow handles it. The `airspacecommons` repo already uses an Actions-based Pages deploy, so you know the pattern. |
| Cost | Low now, high forever | Medium | Medium up front (Node, npm), low ongoing |

**Recommendation: (c) Astro, as a clean rebuild.** Reuse only the write-up text you decide to keep (rewritten) and the source images (reprocessed). Don't port any CSS: the existing CSS has the wrong theme, the wrong type, and fragile mobile hacks. Eleventy would also be a reasonable choice. Astro wins here because of the built-in AVIF/WebP pipeline, the typed content collections, and the island model for the D3 piece.

### Design-system notes (starting point, so the build isn't vague)

- **Background:** a near-neutral warm white, lighter and less yellow than Claude's cream: about `#F8F7F4`. Text: `#151515`. Secondary text: `#5A5A5A` (passes AA). Rules: `#DAD8D3`.
- **One accent:** steer clear of clay orange or terracotta, which reads as Claude. I'd use either **ultramarine/cobalt** (`~#1E40C8`, civic and calm) or a **true Swiss vermilion** (`~#E0301E`, sharper). Use it only for links, the active nav item, and one data highlight per chart.
- **Type:** **IBM Plex Sans**, self-hosted (400/500/600 plus italic). Inter is now the default typeface of SaaS and AI products, so it would make you look generic. Plex's grotesque shapes and engineering heritage quietly carry the "engineer's background" without any spec-sheet styling. Use tabular figures in tables and metadata. Plex Mono is unnecessary.
- **Grid:** 12 columns with a max content width (about 1200 px) instead of `6vw` side margins. Use one 4/8 baseline spacing scale. Body text measure about 65–72 characters.
- **Gallery-wall frame:** every image sits in a fixed-ratio frame (16:9 for heroes and cards, 4:3 for exploration cards). Photos use `cover`. Diagrams and screenshots use `contain` on a flat mat (`#EFEEEA`). Every image gets a caption in one consistent style. Square corners, no drop shadows, no hover lifts: a 1 px rule or the accent underline on hover is enough.

---

## 5. Observable integration — "Data and Baseball Bullpens"

**I was able to fetch it.** The compiled notebook module is public (`api.observablehq.com/@briandexheimer/data-and-baseball-bullpens.js`, 234 KB). Here's what's in it:

- **68 cells.** d3@7, d3-sankey, three.js 0.128 (for the 3D k-means), `Inputs`, and a third-party `multi-auto-select`.
- **Data:** `pitchers@2.json` (378 KB), `edges_succession@1.json` (495 KB), `teams@1.json` (13 KB). About 0.9 MB raw, and roughly 150–200 KB over the network once the server compresses it. Fine to self-host.
- **Images:** 9 attachments (player photos, a scorecard, a SABR photo, the data pipeline, and a stray `Screenshot 2025-12-09…png`).
- **How it's built:** the three "scrollers" (intro, method, ending) are **fixed 500 px boxes that scroll inside the page** (`overflow-y:auto`, `scrollTop` listeners). That isn't page-level scrollytelling. Widths are hard-coded (`window.innerWidth*.85`, 1200×700, 850×300). It uses generic `sans-serif` and its own palette (`#e66465`, `#9198e5`, `#e41a1c`, `#377eb8` …). The interactive controls are standard Observable `Inputs` placed between cells.

All of that means **you'll be rewriting the presentation layer under any option.** The question is only whether the code stays on Observable.

| Option | Visual consistency | Scroll / scrollytelling | Mobile | Performance | Maintenance |
|---|---|---|---|---|---|
| **A. iframe embed** (`observablehq.com/embed/…?cells=…`) | ✗ Notebook fonts, colors, widths, and Inputs styling. You can't apply your CSS. | ✗ The scrolling boxes inside an iframe end up nested three levels deep. Page-level sticky-graphic scrollytelling is impossible. | ✗ Fixed 1200 px charts and iframe height juggling | ◐ Loads Observable's runtime, stdlib and fonts from their servers on each embed | ✓ Low, but you depend on observablehq.com staying up and keeping its URLs |
| **B. Runtime embed of named cells** (`@observablehq/runtime` + the notebook module, rendering cells into your page's divs) | ◐ The cells inherit your page CSS, but colors, sizes and fonts are hard-coded in the JS, so you'd have to edit the notebook anyway | ◐ You could drive cells from your own scroll code by redefining variables, but the inner scroll boxes have to be rewritten | ◐ Same fixed widths unless rewritten | ◐ Your page and Observable's servers, plus all reactive cells | ✗ The worst of both: edits on Observable, layout here, and an implicit contract between them via cell names. A rename on Observable breaks the portfolio without warning. |
| **C. Observable Framework** (export to a Framework project) | ◐ Its own theme system. You'd build a second design system, or produce a sub-site with its own look, like Airspace. | ◐ No built-in scrollytelling. You'd still write it yourself. | ◐ Better responsive primitives (`resize`) | ✓ Static build, data loaders | ✗ A second static-site generator and toolchain next to Astro, for one project. It's built for dashboards and data apps, which isn't this. |
| **D. Port to plain D3 (+ Plot for simple charts) as ES modules inside an Astro page, with Scrollama or IntersectionObserver for scroll steps** ✅ | ✓ Uses your CSS variables for color and type, and your grid widths | ✓ Real page-level scrollytelling: a sticky graphic with steps that scroll through as text. Each step triggers a D3 transition. This is the full multi-section experience you described. | ✓ Charts read their container width through `ResizeObserver`. You design a mobile layout (stacked steps, simplified charts, 2D fallback for the 3D view). | ✓ Self-hosted JSON. Scripts load only on that page, and three.js loads only when you reach the 3D section. | ◐ Highest one-time effort, then ordinary code in your repo, versioned with the site. |

**Recommendation: D.** It's the only option that produces the experience you want: native, page-level scrollytelling, styled like your site. You have to rewrite the scrolling and sizing code under every option anyway, so the extra cost of D is mostly converting Observable's automatic cell-to-cell updates into explicit state. About 15 cells are UI controls. Each becomes either a scroll step or a small control bar with a single shared state object.

**Suggested structure for the ported story** (one long page, `/work/bullpens/story/`), with chapters taken from the notebook:
1. *Who comes out of the bullpen?* Intro scroller with four pitchers, close game vs. blowout.
2. *The succession network.* Arc diagram with team and year selection.
3. *Turning pressure into data.* The 1D k-means explainer, then the method.
4. *Archetypes.* 3D k-means, with a 2D/static fallback on mobile and when reduced motion is on.
5. *Careers in motion.* Sankey with pitcher filter.
6. *Teams and trades.* Edge bundling / radial.
7. *What else are we overlooking?* Ending and methods/sources note.

Each chapter gets its own sticky-graphic module and a static SVG poster. That way the page reads well with JavaScript off, and the story can launch one chapter at a time (Phase 5).

**What I need from you:** an export of the notebook source (Observable → ⋯ → Export → "Download code", or the original `.ojs`/data files) placed in `_source/observable/` (gitignored). The compiled module is readable, but the original source and the raw Python pipeline output are better starting points. Also send the Python data-prep script so the pipeline sits beside the story in the repo.

---

## 6. Airspace Commons integration

**Keep it as its own repo and site. Add a summary project page in the portfolio that links out.**

- It's already a finished, self-contained publication. It has its own typeface (Public Sans), PDF build, Actions deploy, glossary and interactive sky map. Pulling it into Astro would mean redesigning something that's done, or carrying a second design system inside the portfolio. The gallery-wall model means exactly this: your frame, their art.
- **The portfolio page (`/work/shared-airspace-commons/`) uses your Project template:** a one-paragraph problem statement, your role vs. the team's (it's a three-person project with Ruoming Xin and Pratyusha Vellala, so name them and state what you did), the 2–3 key moves (the commons model, the "operators pay in data" mechanism, the phased path), 3–4 screenshots framed consistently, the "hypothetical class work" disclaimer, then a prominent **"Open the full proposal →"** link and the PDF.
- **Don't** create a folder named `/airspacecommons/` in the portfolio repo. The project repo already owns that path on `bdexheim.github.io`, and the two would collide.
- **In the airspace repo (later, small):** add a quiet "Part of Brian Dexheimer's portfolio ↗" link in its footer so visitors who land there can find their way back.
- **If you add a custom domain to the user site**, GitHub automatically serves project sites under it too (`yourdomain.com/airspacecommons/`). That's fine, but check its asset paths once afterwards. Also, its README mentions an `airspace-commons` URL that doesn't match the repo name; fix that while you're in there.

---

## 7. Proposed information architecture

```
/                                   Home
/work/                              (optional index; Home already lists work)
  /work/naep-research/              Case study (featured)
  /work/naep-ai-prototyping/        Case study (featured)
  /work/phah/                       Case study (featured)
  /work/shared-airspace-commons/    Project → links to bdexheim.github.io/airspacecommons/
  /work/bullpens/                   Project (summary, role, method) → "Read the story"
  /work/bullpens/story/             Story template (full-width interactive)
  /work/roll-and-gather/            Project
  /work/making-hil-fit-software/    Project, "Before ID" (NI / Design V) — pending clearance
/explorations/                      Grid
  /explorations/<slug>/             Exploration (Primed, Lighting/Burst, Future of Work, Inclusive Ed, …)
/about/                             About + Experience (short) + resume PDF + contact
/writing/                           Only once there are ≥2 pieces; until then, list them on About
/resume.pdf                         Stable URL for the current resume
/404
```

**Home layout:** name and a single positioning line → 2–3 sentence statement, with "Currently: NAEP…" → 3 featured case studies (large, 16:9) → 3 projects (medium) → 6 explorations (small grid, 4:3) → short About teaser and contact. Optionally a small portrait.

### Page templates / layouts

| Template | Used by | Required front matter (enforced in the content schema) |
|---|---|---|
| `BaseLayout` | everything | title, description, OG image |
| `Home` | `/` | — |
| `CaseStudy` | 3 featured | title, one-line summary, role, team, timeline, client/context, methods, hero image + alt, outcomes (2–4), confidentiality note (optional) |
| `Project` | Airspace, Bullpens, Roll & Gather, NI | title, summary, role, timeline, hero, external link (optional), collaborators |
| `Story` | Bullpens story (future NAEP demos?) | title, chapters; full-bleed, lighter frame |
| `Exploration` | explorations | title, one-liner, year, hero, ≤6 images |
| `About` | `/about/` | — |

**Shared components:** `Figure` (ratio, fit = cover or contain, caption required), `Gallery`, `MetaRow` (role/team/timeline/methods), `ProjectCard` (featured/medium/small sizes), `VideoLoop` (poster, pause button, reduced-motion aware), `ExternalEmbed` (click-to-load preview for YouTube/Vimeo), `Callout` (one style only, used sparingly), `NextProject`.

---

## 8. Phased plan

Rough sizes assume focused part-time work. Writing the case studies will take longer than the code.

| # | Phase | Size | Output |
|---|---|---|---|
| **0** | **Get the repo in order + placeholder** | **½ day** | 1) `git clone` `bdexheim.github.io` and work from the clone from now on. Throw away this loose folder only after the clone is verified, and keep `Bridging_DesignV/` from here, since it's gone from GitHub. 2) Tag the current `main` as `v1-archive` so the old site is recoverable. 3) Replace `main` with **one `index.html` + one CSS file**: name, one positioning line, 3 sentences including "Currently: design research and AI product strategy for Next-Gen NAEP", a small portrait (≤60 KB), and links to **Shared Airspace Commons**, **the Observable baseball piece**, **Resume (PDF)**, LinkedIn, and email. Add a "Full portfolio launching January 2027" line. Use the final fonts and colors so it doesn't look like a different person. 4) Settings → Pages: turn it back on (deploy from branch is fine for this). 5) Add the URL to your resume and LinkedIn. |
| 1 | Astro scaffold + design system | 1–2 days | Astro project, self-hosted Plex, design tokens, grid, type scale, `Figure`/`Card`/`MetaRow`, content collections with schemas, `withastro/action` deploy (switch Pages source to "GitHub Actions"), 404, OG defaults, sitemap. Keep it on a `rebuild` branch until Phase 3. |
| 2 | About / Experience / resume | 1 day | Rewritten bio, short experience list (NI → ID), resume PDF at `/resume.pdf`, contact. |
| 3 | Projects that already have material → **launch v2** | 2–3 days | Airspace summary page; Bullpens project page (using reprocessed stills and *short* clips for now, linking to Observable); Explorations grid with Lighting, Future of Work and Inclusive Ed, reprocessed and trimmed. Merge `rebuild` into `main`. |
| 4 | Featured case studies: NAEP research, NAEP AI prototyping, pHAH | 1–2 weeks (mostly writing + clearance) | Get the confidentiality and clearance answers *first* (Questions 1–2). Draw diagrams as SVG. Add each one to the home page as it's finished. |
| 5 | Bullpens scrollytelling port (§5) | 3–5 weeks part-time (≈40–60 h) | Ship chapter by chapter behind `/work/bullpens/story/`: chapters 1–2 first, then the k-means chapters, then sankey/radial. Each chapter has a static fallback. |
| 6 | Roll & Gather, Primed, more explorations, NI project (if cleared) | 2–4 days | |
| 7 | Quality pass | 1 day, repeated before each launch | Lighthouse (aim for ≥95 on performance and accessibility), axe scan, keyboard walk-through, 360 px mobile check, reduced-motion check, link check, broken image check. Analytics are optional; if you want them, use a cookieless tool (GoatCounter, Plausible). |

---

## 9. Questions for you

1. **NAEP clearance.** What can you show publicly about Next-Gen NAEP: names (ED / NAGB / NCES / your contractor), screenshots, prototype UI, research findings, the AI guardrail admin UI? Is there a review step, and who approves? This decides whether those two case studies show real artifacts or redrawn or abstracted ones, and it's the critical path for the whole rebuild.
2. **pHAH.** Who was the partner? Are there consent or IRB constraints on research artifacts (quotes, photos, journey maps)? What's the expansion of "pHAH" you want shown?
3. **Bridging the Design V.** Why did you delete it in February? NDA or employer concern, or did it just feel off-positioning? I'd like to bring it back as your only PM evidence. Can I?
4. **Domain.** Stay on `bdexheim.github.io`, or buy a domain (e.g. `briandexheimer.com`)? A domain looks more senior and survives a GitHub username change. It's best decided before Phase 3.
5. **Accent and type.** Do you agree with IBM Plex Sans over Inter, and do you prefer cobalt or vermilion as the accent?
6. **About vs. Experience.** Is one `/about/` page with an experience section OK, or do you want a separate `/experience/` page?
7. **Observable source.** Can you export the notebook code and the Python data-prep script into `_source/` (gitignored)? Do you have rights to the player photos, or should we replace them?
8. **Roll & Gather, Primed, "others".** Send whatever exists (photos, decks, PDFs) so I can size those pages and decide which explorations make the first cut. Six on the grid is plenty.
9. **Writing/Publications.** Does anything exist yet (articles, talks, ID publications, NI papers or webinars)? If there are fewer than two pieces, they go on About instead of their own section.
10. **Old URLs.** Has anyone been given links to specific old pages (e.g. `/projects/Data_Baseball_Bullpens/`)? If so, I'll add redirect stubs.
11. **Contact.** Do you want to show a public email address, and which one?
12. **Repo history.** Are you fine keeping the current history (about 86 MB of old binaries), or do you want a fresh repo? I'd keep it; size isn't a real problem.
