# Learning Modules Spec: Sequencing & Bioinformatics Animations

> Planning document for Claude Code. Read this before working on anything under `resources/`.
> Status: **v0.5 draft. Module 1 (Illumina library prep), Module 2 (RAD-seq, core 7 steps) and Module 3 (sequence capture / UCEs, core 6 steps) built — see §12.** Break-it mode is deferred for Modules 2 and 3 (§11.5, §12.5). Further modules will be added to this file later.

---

## 1. Purpose

Add a "Learn" section to my personal academic website: interactive, animated explainers of how high-throughput sequencing works, and later how the bioinformatic steps work.

**Audience:** advanced undergraduates, MSc/PhD students and early-career researchers in ecology, evolution and genomics. Assume basic molecular biology (DNA structure, PCR, ligation). Assume no hands-on sequencing experience.

**What makes it different from existing resources:** vendor and outreach videos are play-only and gloss over failure modes. Hands-on training (Galaxy Training Network, sandbox.bio) teaches how to run tools, not the physical process behind the data. These modules sit in between. Each one:
1. Lets the learner step through the process at their own pace.
2. Connects each lab step to what it produces in the data.
3. Shows what goes wrong and the trace each failure leaves in QC plots.

---

## 2. Site context and constraints

- The site is **static HTML** hosted on **GitHub Pages**. No server, no backend, no build step unless clearly justified (ask me first).
- Match the existing site's look (fonts, header/nav, colours) so the Learn pages feel native. Inspect the existing pages before writing new CSS.
- Every module must work offline once loaded, and degrade sensibly on mobile (≥ 360 px wide).
- Don't restructure or restyle existing pages without asking.

---

## 3. Design principles (apply to every module)

1. **Step-through, not video.** Controls: ◀ previous · ▶ play/pause · ▶| next · a scrubber/progress bar with step markers. Keyboard: ←/→ for steps, space for play/pause.
2. **One caption per step.** 1–3 sentences, plain language, shown beside or below the stage. Technical terms are clickable to open a short glossary popover.
3. **Anchor object.** Each module has one central visual that builds up over the steps. In Module 1 this is the library molecule.
4. **Data panel.** A side panel showing the data-side consequence of the current state, e.g. a TapeStation-style size trace or a FastQC-style plot.
5. **Branch toggles.** Where protocols differ, a toggle swaps the animation for that step only.
6. **"Break it" mode.** The learner picks a failure. The animation shows where it arises and the data panel shows its fingerprint.
7. **Consistency.** Shared colours, shapes and controls across all modules (see §5).

---

## 4. Tech approach

- **Rendering:** inline **SVG**, animated with **GSAP** (timeline per step, loaded from CDN with a pinned version, or vendored into `resources/vendor/`). Use **D3** only for data-driven plots in the data panel.
- **Structure:** each step is a GSAP timeline label. The player controls move between labels, so pausing, stepping and scrubbing all come from one mechanism.
- **Content kept separate from code:** steps, captions, branch definitions and failure definitions live in a per-module JSON or JS data file, so I can edit the science without touching animation code.
- **Accessibility:**
  - Respect `prefers-reduced-motion` (jump between end-states instead of tweening).
  - Base colours must be colour-blind safe **and** labelled with letters.
  - All controls keyboard-accessible with ARIA labels. Captions are real text, not baked into SVG.
- **Embed mode:** `?embed=1` hides the site header and footer so instructors can iframe a module.
- **Licence:** CC BY 4.0 for content. Show it in each module's footer.

---

## 5. Shared component kit (`resources/shared/`)

Build these once and reuse them in every module:

| Component | Notes |
|---|---|
| `player.js` | Step controls, scrubber, keyboard handling, caption display, reduced-motion handling |
| `dna.js` | Draws a double- or single-stranded DNA segment of given length; supports coloured regions, nicks, overhangs (A/T), blunt ends, damaged bases |
| `palette.css` | Base colours (A/C/G/T) plus region colours: P5, i5, Read 1 primer site, insert, Read 2 primer site, i7, P7 |
| `glossary.js` + `glossary.json` | Term popovers shared by all modules |
| `datapanel.js` | Small plot types: size-distribution trace, duplication histogram, adapter-content line, GC-content curve, per-base content |
| `toggle.js` | Branch toggle and "break it" selector UI |

Region colours must stay identical across every module, because the library molecule reappears in later ones (cluster generation, sequencing by synthesis, demultiplexing).

---

## 6. Proposed file structure

```
resources/
  index.html                  # landing page listing modules
  shared/                     # component kit (§5)
  vendor/                     # pinned GSAP/D3 if not using CDN
  illumina-library-prep/
    index.html
    module.js                 # animation timelines
    content.json              # steps, captions, branches, failures
  rad-seq/
    index.html
    module.js
    content.json
```

---

## 7. Module 1: Illumina library prep

### 7.1 Learning objectives
After the module, a learner can:
- Draw and label a finished Illumina library molecule.
- Explain what each prep step does and why it is needed.
- Name the main ways protocols differ and what each choice changes.
- Recognise common library-prep failures from their QC signatures.

### 7.2 Anchor object
The final library molecule, built up step by step:

```
P5 — i5 — Read 1 primer site — [ INSERT ] — Read 2 primer site — i7 — P7
```

Once it is complete, show a labelled "anatomy" view where hovering or tapping a region explains its role. Note that **library size ≈ insert size + adapter length (~120 bp for typical full-length adapters)**, and show both on the size trace.

### 7.3 Core steps (storyboard)

| # | Step | On stage | Caption idea | Data panel |
|---|---|---|---|---|
| 0 | Starting material | Long genomic DNA strands (a few shown at higher zoom) | We start with high-molecular-weight genomic DNA from the sample. | Size trace: one high-MW peak |
| 1 | Input QC | DNA in a tube with three gauges: quantity, integrity, purity | Before anything else: how much DNA, how intact, how clean? | Example readouts: concentration, integrity, 260/280, 260/230 |
| 2 | Fragmentation | DNA breaks into a distribution of shorter pieces | DNA is sheared into fragments near the target insert size. | Peak moves left and broadens |
| 3 | End repair | Ragged ends (5′/3′ overhangs) become blunt; 5′ phosphates added | Shearing leaves messy ends; enzymes trim or fill them to blunt, phosphorylated ends. | No change |
| 4 | A-tailing | A single A added to each 3′ end | A single A on each 3′ end lets adapters with a T overhang ligate, and stops fragments ligating to each other. | No change |
| 5 | Adapter ligation | Y-shaped adapters (coloured regions) join both ends | Adapters carry everything the sequencer needs: flow-cell binding sites, primer sites and indexes. | Peak shifts right by the adapter length; small adapter-dimer peak appears |
| 6 | Bead clean-up / size selection | SPRI beads capture fragments; ratio slider shows which sizes are kept | Magnetic beads remove leftover adapters and fragments that are too short or too long. The bead ratio sets the cut-off. | Interactive: the bead-ratio slider changes the trace |
| 7 | Library PCR | Cycles copy molecules; counter shows cycle number | PCR completes or enriches full-length molecules and raises the yield. Each cycle adds bias. | Yield rises; duplication histogram starts to build |
| 8 | Library QC | Size trace plus qPCR curve | Check the size distribution and measure molarity by qPCR, which counts only molecules that can actually be sequenced. | Final trace with insert vs library size marked |
| 9 | Pool, normalise, load | Libraries with different indexes mixed at equal molarity | Libraries are pooled in equal amounts, denatured and loaded onto the flow cell. | Pie/bar of the reads expected per sample |

Step 9 should end with a "Next: cluster generation →" link (future module).

### 7.4 Branch toggles (v1)

| Branch | Options | Steps affected |
|---|---|---|
| Fragmentation & adapters | **Mechanical/enzymatic shearing + ligation** (default) vs **tagmentation** (transposase cuts and inserts adapter sequences in one step; PCR adds the rest) | Tagmentation collapses steps 2–5 into one animation |
| Amplification | **PCR** (default) vs **PCR-free** | Step 7 skipped; data panel shows lower duplication; note the higher input needed |
| Indexing | **Single index** vs **combinatorial dual** vs **unique dual indexes (UDI)** (default); optional **UMI** overlay | Steps 5/7 and 9; ties into the index-hopping failure |

**Deferred to a later "Library types" module:** RADseq (restriction digest), target capture, RNA-seq (cDNA), Hi-C, and museum/ancient DNA (no shearing, damage repair, single-stranded prep).

### 7.5 "Break it" failures

Each failure needs:
- **where** it arises (highlight the step)
- **what happens** to the molecules (an altered animation)
- **its fingerprint** (data panel)
- **a fix or mitigation** (one sentence)

| Failure | Arises at | Mechanism | Fingerprint | Mitigation |
|---|---|---|---|---|
| Low library complexity | 0–1, 7 | Little or degraded input; many copies of few molecules | High duplication rate | More input, fewer PCR cycles, UMIs |
| Adapter dimers | 5–6 | Excess adapter ligates to itself; poor clean-up | Peak around 120–130 bp; reads made entirely of adapter | Adapter titration, stricter bead clean-up |
| Inserts shorter than read length | 2 (or degraded input) | Reads run past the insert into the adapter | Adapter-content curve rising along the read | Adapter trimming; adjust fragmentation |
| GC bias | 2 (tagmentation), 7 | Sequence preference of the enzyme and uneven PCR efficiency | GC curve distorted; coverage drops in GC-rich and AT-rich regions | Fewer cycles, PCR-free, bias-tolerant polymerases |
| PCR artefacts | 7 | Over-amplification: chimeras, heteroduplex "bubble" products, jackpotting | Size-trace shoulder or second high-MW peak; duplicates | Fewer cycles, monitor with qPCR |
| Index hopping / misassignment | 5, 9 | Free adapters or index primers swap indexes; reused index combinations | Reads assigned to the wrong sample | UDIs, thorough clean-up |
| Mis-quantification | 8 | Fluorometric quantification counts molecules that can't be sequenced | Over- or under-clustered flow cell | qPCR-based quantification |
| Low base diversity | 9 | Amplicon-like libraries all read the same base each cycle | Poor run quality metrics | Spike in PhiX, stagger or mix libraries |
| Cross-sample contamination | 0–9 | Handling or reagent contamination | Reads from unexpected samples or taxa | Blanks/negative controls, careful handling |

Ancient/museum DNA damage (C→T excess at read ends) is mentioned as a teaser and covered fully in the Library types module.

### 7.6 Science accuracy notes
- Keep protocols generic (no kit or brand names in the main flow). Where a step differs by kit, say so in a caption footnote.
- Numbers (adapter-dimer size, adapter length) are labelled as "typical". Check every caption with me before finalising.
- Captions and failure text live in `content.json` so I can edit them directly.

---

## 8. Scope for the first draft

**Build first (prototype):**
1. `resources/shared/player.js`, `palette.css`, `dna.js`: the minimum needed.
2. Module 1, steps 0–9 with the default path only and placeholder captions from §7.3.
3. A simple data panel with just the size trace.

**Then, once I've reviewed the prototype:**
- Branch toggles (§7.4)
- "Break it" mode (§7.5) and the remaining data-panel plot types
- Glossary popovers, embed mode, `resources/index.html` landing page

**Out of scope for now:** cluster generation, sequencing by synthesis, PacBio, Nanopore and all bioinformatics modules. Each will get its own section in this spec.

---

## 9. Working agreements for Claude Code

- Start by reading the existing site structure and styles, then propose a short plan before writing code.
- Run a local server (e.g. `python3 -m http.server`) and check the module in a browser at desktop and mobile widths.
- Keep commits small and descriptive. Don't push to the deployed branch without my go-ahead.
- If something in this spec is ambiguous or seems wrong scientifically, ask rather than guess.
- Update this spec when decisions change, and log them in §10.

---

## 10. Decision log

| Date | Decision |
|---|---|
| 2026-11-24 | Spec created. Module 1 = Illumina library prep. Tech: static SVG + GSAP (+ D3 for plots). Library-type variants deferred to a later module. |
| 2026-11-24 | First-draft prototype built per §8: `resources/shared/{player.js,dna.js,palette.css}`, `resources/illumina-library-prep/{index.html,module.js,content.json}`, default path only, steps 0–9, size-trace data panel. Region palette uses the Okabe–Ito colour-blind-safe set (P5/i5/Read1 cool, Read2/i7/P7 warm, insert neutral tan), each region also letter-labelled. GSAP 3.12.5 vendored into `resources/vendor/` rather than loaded from a CDN, so modules have no runtime dependency on CDN availability (satisfies the "must work offline once loaded" constraint) — D3 was not pulled in for this prototype since the only chart needed (the size trace) is a straightforward hand-rolled SVG path; D3 is deferred to when the shared `datapanel.js` gains the other plot types (duplication histogram, adapter-content, GC-content, per-base content). Steps 7 and 9's non-trace data-panel visuals (duplication histogram, reads-per-sample chart) are stood in for with light-weight DOM widgets (a cycle counter, a 3-row legend) rather than new chart types, to avoid pulling in D3 before it's otherwise needed. `resources/index.html` landing page and nav wiring into the three existing site pages are intentionally not done yet, per the scope note in §8 — existing pages were not touched. Not yet built: branch toggles (§7.4), "break it" mode (§7.5), glossary, embed mode. |
| 2026-11-24 | Added `resources/index.html` (Resources landing page, listing this module plus a "planned" Bioinformatics category) and a "Resources" nav entry between Publications and Contact on every page, including the module page's own nav/breadcrumb. |
| 2026-11-24 | **Interaction model changed from step-through-with-controls to continuous scroll**, per direct user feedback after reviewing the prototype: every step is now rendered at once, stacked vertically in document flow, and the learner moves between steps by scrolling rather than clicking ◀/▶/dots. This revises design principle §3.1 for this module and is the new default for future modules too, unless a specific module calls for paging. `resources/shared/player.js` (the step-controls component) is no longer used by Module 1 but is left in place in case a future module wants a paged mode. Each step's molecule diagram was also enlarged substantially (the shared stage viewBox grew from 640×200 to 700×230, the labelled region row from 20px/9px font to 36px/15px font, with proportional increases to every other glyph) since it's each section's focal point. A light reveal-on-scroll fade (skipped under `prefers-reduced-motion`) plays once per step; it's driven by checking each section's position on scroll/resize rather than `IntersectionObserver` alone, because an instant or very fast scroll (keyboard "End", a scrollbar drag) can move a section through the viewport between two rendered frames and never register as "intersecting," which would otherwise leave it stuck invisible. |
| 2026-12-02 | Module 1 went through many further rounds (not individually logged here) across both content and interaction: Input QC was consolidated into Starting material, and Fragmentation QC/Library QC were consolidated into their own steps the same way, so every QC checkpoint now lives inside the step it belongs to rather than standing alone — the module ended at 7 steps. Fragmentation, End repair/A-tailing and Adapter ligation gained replayable GSAP animations (matching Library PCR's pattern) instead of static end-state diagrams. "Break it" gained several new failures (index hopping and adapter annealing on Pool and final QC; small peak/low output and adapter contamination on a new Final QC break-it block placed after Final QC), and method accordions were added wherever a step had a real alternative (extraction methods, indexing methods, amplification methods). The repo's `learn/` folder is renamed to `resources/` throughout (this file included) — the nav label was already "Resources" everywhere, only the path lagged. |
| 2026-12-02 | **Module 2 (RAD-seq library prep) kicked off** — see §11. Folder: `resources/rad-seq/`. Scope agreed with the user before building: ddRAD (double digest, e.g. SbfI + MspI) is the default depicted path; original RAD-seq, GBS and 2b-RAD are folded in as a methods accordion at the restriction-digestion step, with short notes at any later step whose workflow they actually change (confirmed: GBS and 2b-RAD both commonly skip or minimize size selection) rather than full parallel tracks. A restriction-enzyme-choice sub-section was added at the digestion step (cutter frequency, in-silico digestion, empirical trials) with an interactive widget letting the learner pick a cutter-size combination and see the predicted fragment-size distribution shift. |
| 2026-12-02 | **Module 2's core 7 steps built and verified** (desktop + mobile, console-clean). Reusable drawing/trace/accordion helpers (drawGel, trace-chart machinery, buildMethodAccordion, buildInputQC, wirePlayButton/icons, reveal-on-scroll) were duplicated into `rad-seq/module.js` rather than extracted to `resources/shared/`, as a scope-limiting choice for this second module — still worth revisiting once a third module exists and the truly-generic subset is clearer. Restriction digestion's animation scatters six fixed fragments whose ends are colour-coded by cutter type (rare cutter = P5 blue, frequent cutter = P7 orange, matching the colours those ends will carry once adapters ligate); the same six fragments are reused in Adapter ligation, where only cross-enzyme-ended fragments get both P1 and P2 adapters animated on and same-enzyme-ended ones dim, visually showing why they drop out. The enzyme-choice widget's chart uses a dynamically-scaled axis (bp or kb, picked per combination) since its four presets span roughly 128 bp to 32 kb — too wide for the fixed 0–1000 bp axis the per-step trace charts use. A new generic `variantNotes` content field + `.method-note` callout renders GBS/2b-RAD (and, at Adapter ligation, original RAD-seq) divergence notes at Adapter ligation and Size selection, the two steps besides digestion where they actually change the workflow. Library PCR intentionally uses a lighter doubling-grid animation rather than porting Illumina's zoomed-camera version, since amplification itself isn't RAD-specific by that point in the pipeline. Break-it mode remains deferred per §11.5. |
| 2026-12-02 | **Module 3 (sequence capture / UCEs) kicked off** — see §12. Folder: `resources/sequence-capture/` (generic name; UCEs are the running example throughout, same relationship ddRAD had to "rad-seq"). This is the third module, so it's also the point learning-spec flagged for revisiting the shared-code-extraction question (§10, 2026-12-02 above) — decided to duplicate the utility helpers into `sequence-capture/module.js` a third time and defer extraction again, keeping this build's regression risk to the two shipped modules at zero. Scope agreed with the user: steps 1–5 (starting material through pre-capture library) are standard shotgun prep, already taught in full in Module 1, so they're compressed into a single recap step linking back to it rather than rebuilt at full depth; the module's visual weight goes to the genuinely capture-specific steps (pooling for capture, hybridization, bead capture/washes, post-capture PCR, final QC). An interactive on-target-enrichment widget (toggling bait-taxon divergence, blocking-oligo use, input quality) lives in the Hybridization capture step, playing the same role the restriction-enzyme-choice widget plays in Module 2. |
| 2026-12-02 | **Module 3's core 6 steps built and verified** (desktop + mobile, console-clean; Illumina and RAD-seq modules re-checked and unaffected). Step 0's recap is a static labelled-box pipeline diagram (`drawRecapPipeline`), not an animation — nothing new to show motion of, since it's deliberately just a pointer back to Module 1. Hybridization capture animates four fixed fragments denaturing (strands separating) and a highlighted "bait" bar landing on the exposed strand, plus small grey end-caps standing in for blocking oligos; Bead capture & washes reuses the same bait-bound/unbound fragment idea, pulling the bait-bound ones toward a drawn magnet bar while the rest fade out. The on-target-enrichment widget departs from RAD-seq's enzyme-choice widget's trace-curve style on purpose: on-target rate is a single measured rate, not a distribution, so it's a toggle-driven percentage gauge (baseline + per-factor deltas, clamped 5–95%) instead of a chart. Library PCR reuses RAD-seq's doubling-grid animation verbatim (amplification itself isn't capture-specific). Break-it mode remains deferred per §12.5. |
| 2026-12-10 | **Module 2's Pool samples, Library PCR and Pool/final QC steps reworked**, then **break-it mode built for Module 2** (not individually logged until now). Pool samples now animates four P1 barcodes (Index A–D) reused across three separate eppendorf tubes (`resources/illustrations/eppendorf-open.svg`, the same asset Illumina's `drawPoolMerge` uses) rather than one merged pool, to set up a combinatorial-indexing payoff later. Library PCR's caption now explains that its primers can add a second, pool-level index external to each P1 barcode. Pool and final QC's static end-state became an animation: the same three-tube layout converges into a single tube, with every one of the twelve libraries shown as a two-colour swatch combination (pool index colour + P1-barcode colour, the three pool colours drawn from Okabe-Ito palette entries not already used by Index A–D) so the "now they can recombine safely" point is visible, not just stated. Break-it mode was then added at Restriction digestion (incomplete digestion, star activity, methylation-sensitive cutting — a shared `digestbands` expected-vs-observed band comparison, reusing `buildTrace` for the paired chart by converting each failure's bands into narrow or deliberately wide ["smear"] Gaussian peaks), Adapter ligation (adapter dimers, chimeric/mismatched ligation — P1/P2-adapted versions of Illumina's dimer/chimera diagrams), and Library PCR (over-amplification, GC/AT bias — ported verbatim from Illumina, since PCR physics doesn't care which upstream method produced the library). Pool samples and Pool and final QC deliberately don't get break-it blocks: their candidate failures (uneven pooling, barcode collisions, an external-index mixup) are one-off human/pipetting errors rather than repeatable biochemical failure modes, and the user asked that those be left out. |

---

## 11. Module 2: RAD-seq library prep (ddRAD, GBS, 2b-RAD)

### 11.1 Learning objectives
After the module, a learner can:
- Explain what a restriction-site-anchored library is and why it reduces genome representation reproducibly across samples.
- Name the main RAD-seq variants (original RAD, ddRAD, GBS, 2b-RAD) and what mechanically distinguishes them.
- Reason about restriction-enzyme choice for a study (cutter frequency vs. marker density, in-silico digestion, empirical trials) rather than taking a published enzyme pair on faith.
- Recognise where in the ddRAD workflow samples get multiplexed, and why that's earlier than in standard Illumina shotgun prep.

### 11.2 Default depicted path: ddRAD
Double digest with a rare cutter + a frequent cutter (running example: **SbfI** + **MspI**), no mechanical shearing. Other variants are folded in as a methods accordion at the digestion step (where the mechanism actually diverges), plus short inline notes at any later step whose workflow they change — not full parallel tracks.

| Variant | What's actually different | Steps it changes |
|---|---|---|
| Original RAD-seq (Baird et al. 2008) | Single enzyme digest, then random mechanical shearing of the far end (closer to standard shotgun prep: needs end-repair/A-tailing before the second adapter ligates) | Restriction digestion, adapter ligation |
| ddRAD (Peterson et al. 2012) | Double digest (rare + frequent cutter), no shearing | — (default path) |
| GBS (Elshire et al. 2011) | Single enzyme, adapters ligated directly to both sticky ends, size selection often skipped or minimal to keep cost per sample down | Restriction digestion, size selection |
| 2b-RAD (Wang et al. 2012) | Type IIB enzyme cuts both sides of its recognition site, releasing uniform ~33–36 bp fragments directly — no shearing *and* no size selection needed | Restriction digestion, size selection |

### 11.3 Core steps (storyboard)
1. Starting material (+ Input QC consolidated in, matching Module 1's pattern) — intact high-molecular-weight DNA matters even more here since digestion needs clean template.
2. Restriction digestion — animated double digest producing two distinct sticky-end overhangs. Methods accordion: the variant table above. Sub-section: enzyme choice for study design (§11.4).
3. Adapter ligation — sticky-end ligation matching each overhang; P1 (barcoded, carries P5) on the rare-cutter end, P2 (Y-shaped, carries P7) on the frequent-cutter end to suppress common-cutter/common-cutter dimers. Note: this is where the sample index is introduced, earlier than in shotgun prep.
4. Pool samples — barcoded samples combined right after ligation, before size selection or PCR.
5. Size selection — tight window (gel/BluePippin/bead-based, reusing Module 1's illustrations). Note: GBS and 2b-RAD commonly skip or minimize this step.
6. Library PCR — amplifies the pooled, size-selected library; optionally adds a second (PCR) index for combinatorial multiplexing.
7. Pool and final QC — combine PCR sub-pools, final electropherogram/qPCR check.

### 11.4 Restriction-enzyme choice for study design (new sub-section, step 2)
Discussion: cutter frequency (4- vs. 6- vs. 8-cutters) trades off marker density against the fraction of the genome sampled; in-silico digestion against a reference (or a close relative's) genome before any wet-lab work; empirical trials to confirm the predicted size distribution holds before committing a full sample set. Paired with an **interactive widget**: the learner picks a cutter-size combination and sees the predicted fragment-size distribution shift, built from a simple model (expected fragment length ~ 4^k for a site of length k) rather than a real in-silico digest — good enough to show the qualitative effect of cutter choice without needing an actual reference genome in the browser.

### 11.5 Open/deferred
Core steps 1–7 are built and verified (2026-12-02). Break-it mode is built too (2026-12-10): Restriction digestion (incomplete digestion, star activity, methylation-sensitive cutting), Adapter ligation (adapter dimers, chimeric/mismatched ligation), Library PCR (over-amplification, GC/AT bias) — scoped down from a larger candidate list by excluding anything driven by a one-off human/pipetting error (uneven pooling, barcode collisions, an external-index mixup) rather than a repeatable biochemical failure mode, so Pool samples and Pool and final QC don't have break-it blocks. Still open:
- Whether to extract the utility code currently duplicated between the two modules' `module.js` files into `resources/shared/`, per §5's original "shared component kit" plan. (Revisited and deferred again with Module 3 — see §10, 2026-12-02.)

---

## 12. Module 3: Sequence capture (UCEs)

### 12.1 Learning objectives
After the module, a learner can:
- Explain that target/sequence capture starts from an ordinary indexed shotgun library, and that hybridization capture is an enrichment step inserted into that pipeline rather than a distinct library chemistry.
- Explain what ultraconserved elements (UCEs) are and why a conserved core with variable flanks makes them useful markers across deep evolutionary timescales.
- Walk through the mechanics of hybridization capture: denaturation, biotinylated-RNA-bait binding to complementary library fragments, streptavidin bead pulldown, and increasingly stringent washes.
- Explain why individually-indexed libraries are pooled *before* capture rather than captured one at a time.
- Interpret the capture-specific QC metric — on-target/enrichment rate — and reason about what raises or lowers it (bait-to-taxon divergence, blocking-oligo use, input DNA quality).
- Compare the tradeoffs against RAD-seq: capture tolerates degraded/historical/museum DNA far better (no reliance on intact restriction sites) and avoids restriction-site ascertainment bias, but costs more per sample and needs a bait set validated for the taxon in hand.

### 12.2 Default depicted path
A single running pipeline (no variant family the way RAD-seq had GBS/2b-RAD) based on the standard in-solution RNA-bait UCE workflow (Faircloth-lab style, e.g. the Arbor Biosciences/MYbaits protocol): start from an ordinary dual-indexed shotgun library, pool several libraries into one capture reaction, hybridize against biotinylated RNA baits tiled across each UCE locus and its flanks, pull down with streptavidin beads, wash, re-amplify, pool captures, and do a final QC that includes measured on-target rate. A light methods accordion at the Hybridization capture step notes the RNA-vs-DNA-bait and in-solution-vs-legacy-array distinctions, in the same spirit as Module 1's extraction-method accordions (alternative ways to execute the same step, not a parallel variant family).

### 12.3 Core steps (storyboard)
0. Starting material → pre-capture library (**compressed recap**) — one step summarizing genomic DNA extraction, fragmentation, end repair/A-tailing, adapter ligation with a sample-specific dual index, and pre-capture library PCR, since this is exactly Module 1's pipeline. Links back to Module 1 for the full walkthrough. Notes capture's tolerance for degraded/historical DNA as a main practical reason researchers choose it over RAD.
1. Pool libraries for capture — several (e.g. 6–8) individually-indexed libraries combined into a single capture-reaction tube; cost is per-pool, not per-sample, since bait sets are the expensive reagent.
2. Hybridization capture — denature the pool, add biotinylated RNA baits (~120 bp probes tiled across each UCE locus + flanks) plus blocking oligos (suppress adapter-adapter and repetitive-DNA binding), hybridize at controlled temperature for ~24 h. Methods accordion: RNA vs. DNA baits, in-solution vs. legacy array capture. Sub-section: on-target-enrichment widget (§12.4).
3. Bead capture & washes — streptavidin-coated magnetic beads bind biotinylated bait:target duplexes; a magnetic rack pulls them down while unbound, non-target DNA is washed away across increasingly stringent wash buffers.
4. Post-capture (on-bead) PCR — amplifies the enriched, bead-bound material directly, producing enough DNA to sequence.
5. Pool captures and final QC — combine post-capture reactions, run a final size trace, and report the measured on-target/enrichment rate alongside concentration and molarity.

### 12.4 On-target enrichment widget (new sub-section, step 2)
An interactive widget in the Hybridization capture step: the learner toggles three factors — bait-to-taxon divergence (close/distant), blocking-oligo use (used/omitted), and input DNA quality (high/degraded) — and sees a predicted on-target read percentage shift, via a simple additive scoring model (not a real wet-lab measurement) rather than the size-distribution curve style Module 2's widget used, since enrichment efficiency is a single rate, not a distribution. Reinforces §12.1's reasoning objective about what raises or lowers enrichment success.

### 12.5 Open/deferred
Core steps 0–5 are built and verified (2026-12-02). Still open:
- Break-it failures for this module (e.g. poor hybridization specificity producing a low on-target rate, adapter-dimer capture from insufficient blocking, over-amplification duplicates from a too-small starting pool) — deferred until the core steps have had a review pass, same order of operations as Modules 1 and 2.
- The shared-code-extraction question (§10) — deferred a third time; now logged against all three modules.
