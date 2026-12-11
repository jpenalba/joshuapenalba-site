/*
  RAD-seq library prep module (spec §11), scroll layout -- same architecture
  as the Illumina library prep module (resources/learning-spec.md §10,
  2026-12-02 decision log). A handful of generic pieces (stage geometry,
  trace-chart machinery, the method-accordion widget, Input QC) are
  duplicated here rather than imported from a shared file, since this is
  only the second module and it isn't yet clear what's truly generic vs.
  module-specific -- worth extracting to resources/shared/ once a third
  module confirms the pattern.
*/
(async function () {
  const container = document.getElementById('stepsContainer');
  const res = await fetch('content.json');
  const content = await res.json();

  document.title = `${content.title} — Resources — Dr. Joshua Peñalba`;
  document.getElementById('moduleTitle').textContent = content.title;
  document.getElementById('moduleSubtitle').textContent = content.subtitle;
  const objList = document.getElementById('objectivesList');
  content.objectives.forEach(o => {
    const li = document.createElement('li');
    li.textContent = o;
    objList.appendChild(li);
  });

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Shared play/replay icons for any step with a button-triggered stage
  // animation.
  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_REPLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>';

  // Wires a step's .stage-play-btn to a GSAP timeline: first click plays it
  // and swaps the icon to replay, every click after that restarts it.
  function wirePlayButton(section, timeline, playLabel, replayLabel) {
    const btn = section.querySelector('.stage-play-btn');
    btn.setAttribute('aria-label', playLabel);
    let started = false;
    btn.addEventListener('click', () => {
      if (!started) {
        started = true;
        btn.innerHTML = ICON_REPLAY;
        btn.setAttribute('aria-label', replayLabel);
        timeline.play();
      } else {
        timeline.restart();
      }
    });
  }

  // ---------- shared stage geometry ----------
  const STAGE_W = 700, STAGE_H = 230, MID_Y = 115;

  function drawGenomicBulk(svg) {
    DNA.genomicStrand(svg, { x: 40, width: STAGE_W - 80, y: 55, amplitude: 16, wavelength: 170, strokeWidth: 5, phase: 0 });
    DNA.genomicStrand(svg, { x: 40, width: STAGE_W - 80, y: 115, amplitude: 16, wavelength: 170, strokeWidth: 5, phase: 1.4 });
    DNA.genomicStrand(svg, { x: 40, width: STAGE_W - 80, y: 175, amplitude: 16, wavelength: 170, strokeWidth: 5, phase: 2.8 });
  }

  // ---------- gel electrophoresis (Input QC) ----------
  const GELQC_BP_MIN = 60, GELQC_BP_MAX = 1050;
  function bpToGelY(bp, yTop, yBottom) {
    const t = (bp - GELQC_BP_MIN) / (GELQC_BP_MAX - GELQC_BP_MIN);
    return yBottom - t * (yBottom - yTop);
  }

  function drawGel(svg, gel) {
    const GEL_X = 60, GEL_Y = 20, GEL_W = STAGE_W - 120, GEL_H = STAGE_H - 70;
    const defs = DNA.el('defs', {}, svg);
    const gradTop = DNA.el('linearGradient', { id: 'gelFadeTop', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    DNA.el('stop', { offset: '0%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0.55 }, gradTop);
    DNA.el('stop', { offset: '100%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0 }, gradTop);
    const gradLow = DNA.el('linearGradient', { id: 'gelFadeLow', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    DNA.el('stop', { offset: '0%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0 }, gradLow);
    DNA.el('stop', { offset: '55%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0.5 }, gradLow);
    DNA.el('stop', { offset: '100%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0.15 }, gradLow);

    DNA.el('rect', { x: GEL_X, y: GEL_Y, width: GEL_W, height: GEL_H, rx: 10, fill: 'var(--gel-bg)' }, svg);

    const lanes = gel.lanes;
    const margin = 32;
    const usable = GEL_W - margin * 2;
    const laneW = Math.min(70, usable / lanes.length - 24);
    const slot = usable / lanes.length;

    lanes.forEach((lane, i) => {
      const cx = GEL_X + margin + slot * i + slot / 2;
      const lx = cx - laneW / 2;
      const wellY = GEL_Y + 16;
      DNA.el('rect', { x: lx, y: wellY, width: laneW, height: 9, rx: 2, fill: 'var(--gel-well)' }, svg);

      const bx = lx - 5, bw = laneW + 10;
      const bandTop = wellY + 20;
      if (lane.type === 'ladder') {
        const yTop = bandTop, yBottom = GEL_Y + GEL_H - 14;
        const ladderBands = gel.ladderBands || [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
        const ladderBright = gel.ladderBright || [500, 1000];
        ladderBands.forEach(bp => {
          const y = bpToGelY(bp, yTop, yBottom);
          const bright = ladderBright.includes(bp);
          DNA.el('rect', { x: lx - 3, y: y - 2.5, width: laneW + 6, height: 5, rx: 2.5, fill: 'var(--gel-band)', opacity: bright ? 0.95 : 0.5 }, svg);
        });
      } else if (lane.type === 'intact') {
        DNA.el('rect', { x: bx, y: bandTop, width: bw, height: 10, rx: 5, fill: 'var(--gel-band)' }, svg);
        DNA.el('rect', { x: bx, y: bandTop + 8, width: bw, height: 26, fill: 'url(#gelFadeTop)' }, svg);
      } else if (lane.type === 'moderate') {
        DNA.el('rect', { x: bx, y: bandTop, width: bw, height: 9, rx: 4.5, fill: 'var(--gel-band)', opacity: 0.6 }, svg);
        DNA.el('rect', { x: bx, y: bandTop + 6, width: bw, height: GEL_H - 80, fill: 'url(#gelFadeTop)' }, svg);
      } else if (lane.type === 'degraded') {
        DNA.el('rect', { x: bx, y: bandTop, width: bw, height: GEL_H - 55, fill: 'url(#gelFadeLow)' }, svg);
      }

      lane.label.forEach((line, li) => {
        DNA.el('text', {
          x: cx, y: GEL_Y + GEL_H + 20 + li * 14, 'text-anchor': 'middle',
          'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-soft)'
        }, svg).textContent = line;
      });
    });
  }

  // ---------- method-accordion illustrations (170x135, icon + 2-line caption) ----------
  function captionLines(svg, lines, y0) {
    lines.forEach((line, i) => {
      DNA.el('text', {
        x: 85, y: y0 + i * 13, 'text-anchor': 'middle',
        'font-family': "'IBM Plex Mono', monospace", 'font-size': 12, fill: 'var(--ink-soft)'
      }, svg).textContent = line;
    });
  }

  function drawNanodrop(svg) {
    DNA.el('circle', { cx: 85, cy: 14, r: 5, fill: 'none', stroke: 'var(--reg-p7)', 'stroke-width': 1.5 }, svg);
    DNA.el('line', { x1: 85, y1: 19, x2: 85, y2: 40, stroke: 'var(--reg-p7)', 'stroke-width': 2, 'stroke-dasharray': '3 3' }, svg);
    DNA.el('rect', { x: 60, y: 40, width: 50, height: 8, rx: 3, fill: 'var(--line-strong)' }, svg);
    DNA.el('circle', { cx: 85, cy: 50, r: 6, fill: 'var(--reg-i5)' }, svg);
    DNA.el('rect', { x: 60, y: 56, width: 50, height: 8, rx: 3, fill: 'var(--line-strong)' }, svg);
    DNA.el('line', { x1: 85, y1: 64, x2: 85, y2: 86, stroke: 'var(--reg-p7)', 'stroke-width': 2, 'stroke-dasharray': '3 3' }, svg);
    DNA.el('rect', { x: 70, y: 86, width: 30, height: 12, rx: 2, fill: 'none', stroke: 'var(--reg-p7)', 'stroke-width': 1.5 }, svg);
    captionLines(svg, ['Absorbs UV light', 'at 260 & 280 nm'], 115);
  }

  function drawQubit(svg) {
    DNA.el('path', { d: 'M72 18 L72 83 Q72 98 85 98 Q98 98 98 83 L98 18 Z', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 2 }, svg);
    DNA.el('path', { d: 'M74 53 L74 83 Q74 95 85 95 Q96 95 96 83 L96 53 Z', fill: 'var(--reg-read1)', opacity: 0.5 }, svg);
    [[80, 68], [89, 76], [83, 83], [92, 63]].forEach(([x, y]) => {
      DNA.el('circle', { cx: x, cy: y, r: 2.2, fill: 'var(--mol-highlight)' }, svg);
    });
    [0, 1, 2].forEach(i => {
      DNA.el('line', {
        x1: 101 + i * 5, y1: 58 - i * 6, x2: 113 + i * 6, y2: 48 - i * 8,
        stroke: 'var(--mol-highlight)', 'stroke-width': 1.5, opacity: 0.8
      }, svg);
    });
    DNA.el('line', { x1: 48, y1: 63, x2: 66, y2: 63, stroke: 'var(--reg-p7)', 'stroke-width': 2 }, svg);
    DNA.el('polygon', { points: '43,58 43,68 35,63', fill: 'var(--reg-p7)' }, svg);
    captionLines(svg, ['Dye glows only', 'on dsDNA'], 115);
  }

  function drawColumnExtraction(svg) {
    DNA.el('path', { d: 'M55 15 L115 15 L100 55 L70 55 Z', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 2 }, svg);
    DNA.el('line', { x1: 70, y1: 55, x2: 100, y2: 55, stroke: 'var(--reg-p7)', 'stroke-width': 3 }, svg);
    DNA.el('rect', { x: 78, y: 50, width: 14, height: 6, rx: 2, fill: 'var(--mol-highlight)' }, svg);
    [[72, 68], [85, 76], [96, 70]].forEach(([x, y]) => {
      DNA.el('circle', { cx: x, cy: y, r: 2, fill: 'var(--ink-faint)' }, svg);
    });
    DNA.el('path', { d: 'M65 85 L65 98 Q65 106 85 106 Q105 106 105 98 L105 85 Z', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 1.6 }, svg);
    captionLines(svg, ['DNA binds membrane,', 'waste flows through'], 118);
  }

  function drawBeadExtraction(svg) {
    DNA.el('path', { d: 'M55 20 L55 85 Q55 100 85 100 Q115 100 115 85 L115 20 Z', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 2 }, svg);
    DNA.el('rect', { x: 62, y: 42, width: 22, height: 6, rx: 2, fill: 'var(--reg-read1)', opacity: 0.4 }, svg);
    [[95, 40], [98, 50], [93, 60], [99, 70], [95, 78]].forEach(([x, y]) => {
      DNA.el('circle', { cx: x, cy: y, r: 2.6, fill: 'var(--ink-faint)' }, svg);
    });
    DNA.el('rect', { x: 118, y: 45, width: 12, height: 32, rx: 3, fill: 'var(--line-strong)' }, svg);
    DNA.el('text', { x: 124, y: 64, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 10, fill: '#fff' }, svg).textContent = 'M';
    captionLines(svg, ['Beads bind DNA,', 'magnet pulls them aside'], 118);
  }

  function drawPhenolChloroform(svg) {
    DNA.el('path', { d: 'M55 15 L55 95 Q55 108 85 108 Q115 108 115 95 L115 15 Z', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 2 }, svg);
    DNA.el('path', { d: 'M57 17 L113 17 L113 55 L57 55 Z', fill: 'var(--reg-i5)', opacity: 0.3 }, svg);
    DNA.el('path', { d: 'M57 60 L113 60 L113 93 Q113 105 85 105 Q57 105 57 93 Z', fill: 'var(--reg-p7)', opacity: 0.35 }, svg);
    [[65, 57], [75, 58], [95, 57], [105, 58]].forEach(([x, y]) => {
      DNA.el('circle', { cx: x, cy: y, r: 1.6, fill: 'var(--mol-backbone)' }, svg);
    });
    [[70, 30], [90, 38], [80, 45]].forEach(([x, y]) => {
      DNA.el('circle', { cx: x, cy: y, r: 2.2, fill: 'var(--mol-highlight)' }, svg);
    });
    captionLines(svg, ['DNA stays in the', 'upper aqueous phase'], 118);
  }

  // ddRAD: two enzymes cut the same short bar at once -- a rare-cutter
  // (blue) mark and a frequent-cutter (orange) mark, no shearing in between.
  function drawDdradIcon(svg) {
    DNA.el('rect', { x: 45, y: 56, width: 90, height: 10, rx: 3, fill: 'var(--mol-backbone)' }, svg);
    DNA.el('line', { x1: 60, y1: 40, x2: 60, y2: 72, stroke: 'var(--reg-p5)', 'stroke-width': 3 }, svg);
    DNA.el('line', { x1: 110, y1: 40, x2: 110, y2: 72, stroke: 'var(--reg-p7)', 'stroke-width': 3 }, svg);
    captionLines(svg, ['Two enzymes cut', 'at once, no shearing'], 118);
  }

  // Original RAD-seq: one enzyme-cut (blue) end, one jagged sheared end.
  function drawRadIcon(svg) {
    DNA.el('rect', { x: 45, y: 56, width: 90, height: 10, rx: 3, fill: 'var(--mol-backbone)' }, svg);
    DNA.el('line', { x1: 60, y1: 40, x2: 60, y2: 72, stroke: 'var(--reg-p5)', 'stroke-width': 3 }, svg);
    DNA.el('polyline', { points: '128,48 135,56 128,64 135,72', fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
    captionLines(svg, ['One cut end,', 'one sheared end'], 118);
  }

  // GBS: adapters (orange caps) ligate straight onto several bars of
  // visibly different lengths -- nothing has been size-selected.
  function drawGbsIcon(svg) {
    [[50, 42, 40], [50, 58, 65], [50, 74, 50]].forEach(([x, y, w]) => {
      DNA.el('rect', { x, y: y - 4, width: w, height: 8, rx: 3, fill: 'var(--mol-backbone)' }, svg);
      DNA.el('rect', { x: x - 6, y: y - 4, width: 6, height: 8, fill: 'var(--reg-p7)' }, svg);
      DNA.el('rect', { x: x + w, y: y - 4, width: 6, height: 8, fill: 'var(--reg-p7)' }, svg);
    });
    captionLines(svg, ['Adapters ligate straight on,', 'sizes left unselected'], 118);
  }

  // 2b-RAD: a very short, uniform fragment with both cut marks close
  // together -- the enzyme itself fixes the length.
  function draw2bRadIcon(svg) {
    DNA.el('rect', { x: 70, y: 56, width: 30, height: 10, rx: 3, fill: 'var(--mol-backbone)' }, svg);
    DNA.el('line', { x1: 70, y1: 40, x2: 70, y2: 72, stroke: 'var(--reg-p5)', 'stroke-width': 3 }, svg);
    DNA.el('line', { x1: 100, y1: 40, x2: 100, y2: 72, stroke: 'var(--reg-p5)', 'stroke-width': 3 }, svg);
    captionLines(svg, ['Cuts both sides at once,', 'uniform ~33-36 bp'], 118);
  }

  const ILLUS_DRAWERS = {
    nanodrop: drawNanodrop, qubit: drawQubit,
    column: drawColumnExtraction, beads: drawBeadExtraction, phenolchloroform: drawPhenolChloroform,
    ddrad: drawDdradIcon, rad: drawRadIcon, gbs: drawGbsIcon, '2brad': draw2bRadIcon
  };

  // Shared expandable "method" accordion. Illustrations are drawn lazily,
  // the first time a panel is opened.
  function buildMethodAccordion(mount, methods, idPrefix) {
    const acc = document.createElement('div');
    acc.className = 'method-accordion';
    methods.forEach(m => {
      const item = document.createElement('div');
      item.className = 'method-item';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'method-toggle';
      btn.setAttribute('aria-expanded', 'false');
      btn.innerHTML = `<span class="method-chevron">›</span> ${m.label}`;
      const panelId = `method-panel-${idPrefix}-${m.id}`;
      btn.setAttribute('aria-controls', panelId);
      const panel = document.createElement('div');
      panel.className = 'method-panel';
      panel.id = panelId;
      panel.hidden = true;
      panel.innerHTML = `
        <svg class="method-illus" viewBox="0 0 170 135" role="img" aria-label="How ${m.label} works"></svg>
        <p class="method-summary">${m.summary}</p>
        <p class="method-detail">${m.detail}</p>
      `;
      btn.addEventListener('click', () => {
        const willOpen = panel.hidden;
        panel.hidden = !willOpen;
        btn.setAttribute('aria-expanded', String(willOpen));
        btn.classList.toggle('is-open', willOpen);
        if (willOpen && !panel.dataset.drawn) {
          const illusSvg = panel.querySelector('.method-illus');
          const draw = ILLUS_DRAWERS[m.id];
          if (draw) draw(illusSvg);
          panel.dataset.drawn = '1';
        }
      });
      item.appendChild(btn);
      item.appendChild(panel);
      acc.appendChild(item);
    });
    mount.appendChild(acc);
    return acc;
  }

  // "Input QC" sub-section -- a gel plus concentration/integrity metrics
  // and the quantification-method accordion, consolidated into Starting
  // material rather than its own step (same pattern as Module 1).
  function buildInputQC(mount, data) {
    mount.innerHTML = `
      <div class="breakit-head"><h3>${data.title}</h3></div>
      <p class="breakit-text">${data.caption}</p>
      <div class="fragqc-visual">
        <div class="stage-card">
          <svg class="inputqc-stage" viewBox="0 0 ${STAGE_W} ${STAGE_H}" role="img" aria-label="Gel electrophoresis of input DNA quality"></svg>
        </div>
        <div class="data-panel">
          <div class="step-widgets"></div>
        </div>
      </div>
    `;
    drawGel(mount.querySelector('.inputqc-stage'), data.gel);
    const widgets = mount.querySelector('.step-widgets');
    widgets.innerHTML = Object.entries(data.qc).map(([k, v]) =>
      `<div class="qc-row"><span class="qc-key mono">${k.replace(/_/g, '/').toUpperCase()}</span><span class="qc-val mono">${v}</span></div>`
    ).join('');
    if (data.quantMethods) {
      buildMethodAccordion(widgets, data.quantMethods, 'inputqc');
    }
  }

  // ---------- restriction digestion, animated ----------
  // Rare-cutter (e.g. SbfI) ends are coloured blue (the same P5 colour
  // the barcoded P1 adapter will carry); frequent-cutter (e.g. MspI) ends
  // are coloured orange (the same P7 colour the Y-shaped P2 adapter will
  // carry) -- so the colour coding carries straight through to Adapter
  // ligation later.
  const DIGEST_COLORS = { rare: 'var(--reg-p5)', freq: 'var(--reg-p7)' };

  function digestEndMarker(parent, x, y, type) {
    DNA.el('circle', { cx: x, cy: y, r: 5, fill: DIGEST_COLORS[type], stroke: 'var(--bg-raised)', 'stroke-width': 1.2 }, parent);
  }

  // Six fragments standing in for a double digest: most carry one rare-cutter
  // end and one frequent-cutter end (useful -- they'll get both adapters and
  // can form a complete, sequenceable molecule); a couple carry the same
  // cutter's mark on both ends (excluded later, either by size selection or
  // because they can't bind both ends of the flow cell). Each fragment's
  // "left"/"right" must match its neighbour's (sorted by centre) for the
  // animation's cut-site ticks to land consistently.
  const DIGEST_FRAGS = [
    { x: 65, y: 55, w: 95, left: 'rare', right: 'freq' },
    { x: 230, y: 175, w: 70, left: 'freq', right: 'freq' },
    { x: 365, y: 60, w: 120, left: 'freq', right: 'rare' },
    { x: 495, y: 165, w: 55, left: 'rare', right: 'rare' },
    { x: 565, y: 95, w: 90, left: 'rare', right: 'freq' },
    { x: 640, y: 120, w: 60, left: 'freq', right: 'rare' }
  ];

  function buildDigestionAnimation(svg) {
    svg.innerHTML = '';
    const y = MID_Y, height = 7, gap = 5;
    const longX = 55, longEndX = 665;
    const longGap = 14;
    const topY = y - longGap / 2 - height, botY = y + longGap / 2;

    const label = DNA.el('text', {
      x: STAGE_W / 2, y: 24, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 17, fill: 'var(--ink-soft)'
    }, svg);
    label.textContent = 'Genomic DNA';

    const longG = DNA.group(svg, {});
    DNA.el('rect', { x: longX, y: topY, width: longEndX - longX, height, rx: 3, fill: 'var(--mol-backbone)' }, longG);
    DNA.el('rect', { x: longX, y: botY, width: longEndX - longX, height, rx: 3, fill: 'var(--mol-backbone)' }, longG);

    const sortedFrags = [...DIGEST_FRAGS].sort((a, b) => (a.x + a.w / 2) - (b.x + b.w / 2));
    const ticks = [];
    for (let i = 0; i < sortedFrags.length - 1; i++) {
      const cx = (sortedFrags[i].x + sortedFrags[i].w / 2 + sortedFrags[i + 1].x + sortedFrags[i + 1].w / 2) / 2;
      ticks.push(DNA.el('line', {
        x1: cx, y1: topY - 6, x2: cx, y2: botY + 6, stroke: DIGEST_COLORS[sortedFrags[i].right], 'stroke-width': 2.4, opacity: 0
      }, svg));
    }

    const fragGroups = DIGEST_FRAGS.map(f => {
      const g = DNA.group(svg, {});
      DNA.fragmentOverhang(g, { x: f.x, y: f.y, width: f.w, height, gap, overhangs: {} });
      digestEndMarker(g, f.x, f.y, f.left);
      digestEndMarker(g, f.x + f.w, f.y, f.right);
      gsap.set(g, { y: y - f.y, opacity: 0 });
      return g;
    });

    const tl = gsap.timeline({ paused: true });
    const t0 = 0.6, t1 = t0 + 0.55, t2 = t1 + 0.1, t3 = t2 + 0.1;
    tl.to(ticks, { opacity: 1, duration: 0.25, stagger: 0.04 }, t0)
      .to(longG, { y: '+=2', duration: 0.08, repeat: 5, yoyo: true, ease: 'power1.inOut' }, t0)
      .to(label, { opacity: 0, duration: 0.3 }, t0)
      .to(longG, { opacity: 0, duration: 0.4 }, t1)
      .to(ticks, { opacity: 0, duration: 0.3 }, t1)
      .to(fragGroups, { opacity: 1, duration: 0.3, stagger: 0.04 }, t2)
      .to(fragGroups, { y: 0, duration: 0.9, stagger: 0.04, ease: 'power2.out' }, t3);

    return { timeline: tl };
  }

  // ---------- adapter ligation, animated ----------
  // One ligated Y-adapter end: a short double-stranded "stem" (the primer
  // binding site) runs parallel, just past the insert, before each strand
  // peels off into its own single-stranded Y arm. Reused as-is from the
  // Illumina module's own copy of this helper.
  function drawYAdapterEnd(svg, { x, y, dir, fh, fgap, stemW, stemColor, armLength, spread, colorTop, colorBottom }) {
    const topY = y - fgap / 2 - fh / 2, botY = y + fgap / 2 + fh / 2;
    const stemX = dir === -1 ? x - stemW : x;
    DNA.fragmentOverhang(svg, { x: stemX, y, width: stemW, height: fh, gap: fgap, color: stemColor, overhangs: {} });
    const armX = dir === -1 ? x - stemW : x + stemW;
    DNA.yAdapterEnd(svg, { x: armX, topY, botY, dir, armLength, spread, strokeWidth: fh, colorTop, colorBottom });
  }

  // P1: a straight (not Y-shaped) capped end carrying P5 on top, i5 on the
  // bottom strand, and a short run of yellow ticks standing in for the
  // sample-specific barcode it also carries.
  function drawP1Adapter(parent, { x, y, dir, fh, fgap, capLen }) {
    const topY = y - fgap / 2 - fh / 2, botY = y + fgap / 2 + fh / 2;
    const x0 = dir === -1 ? x - capLen : x;
    DNA.el('rect', { x: x0, y: topY - fh / 2, width: capLen, height: fh, rx: 2, fill: 'var(--reg-p5)' }, parent);
    DNA.el('rect', { x: x0, y: botY - fh / 2, width: capLen, height: fh, rx: 2, fill: 'var(--reg-i5)' }, parent);
    for (let i = 0; i < 3; i++) {
      const tx = x0 + capLen * 0.22 + i * capLen * 0.26;
      DNA.el('line', { x1: tx, y1: topY - fh, x2: tx, y2: botY + fh, stroke: 'var(--mol-highlight)', 'stroke-width': 1.4 }, parent);
    }
  }

  // Starts from the digested fragments (same data as step1's end state):
  // fragments with one end of each enzyme get both adapters slid on; the
  // same-enzyme-ended ones just dim, since no adapter pair can complete them.
  function buildLigationAnimation(svg) {
    svg.innerHTML = '';
    const height = 7, gap = 5;
    const adFh = 7, adFgap = 5, adStemW = 9, adArmLength = 22, adSpread = 13, p1CapLen = 20;

    const items = DIGEST_FRAGS.map(f => {
      const useful = f.left !== f.right;
      const g = DNA.group(svg, {});
      DNA.fragmentOverhang(g, { x: f.x, y: f.y, width: f.w, height, gap, overhangs: {} });
      digestEndMarker(g, f.x, f.y, f.left);
      digestEndMarker(g, f.x + f.w, f.y, f.right);
      if (!useful) {
        gsap.set(g, { opacity: 0.35 });
        return { adapters: [] };
      }
      const leftIsRare = f.left === 'rare';
      const p1 = DNA.group(svg, {});
      drawP1Adapter(p1, { x: leftIsRare ? f.x : f.x + f.w, y: f.y, dir: leftIsRare ? -1 : 1, fh: adFh, fgap: adFgap, capLen: p1CapLen });
      const p2 = DNA.group(svg, {});
      drawYAdapterEnd(p2, {
        x: leftIsRare ? f.x + f.w : f.x, y: f.y, dir: leftIsRare ? 1 : -1,
        fh: adFh, fgap: adFgap, stemW: adStemW, stemColor: 'var(--reg-read1)',
        armLength: adArmLength, spread: adSpread, colorTop: 'var(--reg-p7)', colorBottom: 'var(--reg-i7)'
      });
      gsap.set(p1, { x: leftIsRare ? -32 : 32, opacity: 0 });
      gsap.set(p2, { x: leftIsRare ? 32 : -32, opacity: 0 });
      return { adapters: [p1, p2] };
    });

    const tl = gsap.timeline({ paused: true });
    let t = 0.3;
    items.forEach(it => {
      if (it.adapters.length) {
        tl.to(it.adapters, { x: 0, opacity: 1, duration: 0.7, ease: 'power2.out' }, t);
        t += 0.12;
      }
    });

    return { timeline: tl };
  }

  // ---------- pool samples, animated ----------
  // Four indices (A-D) are reused across three separate pools/tubes rather
  // than needing a unique index per sample -- a common way to multiplex far
  // more samples than the number of distinct barcodes on hand, since each
  // pool stays physically separate from the others downstream (e.g. its own
  // sequencing lane), so the same index can't be confused between pools.
  const POOL_INDICES = [
    { label: 'Index A', color: 'var(--reg-p5)' },
    { label: 'Index B', color: 'var(--reg-read1)' },
    { label: 'Index C', color: 'var(--reg-p7)' },
    { label: 'Index D', color: 'var(--reg-i7)' }
  ];
  const POOL_TUBE_LABELS = ['Pool 1', 'Pool 2', 'Pool 3'];

  // Eppendorf tube icon (open lid), a shared illustration asset rather than
  // a hand-drawn shape -- see resources/illustrations/. Its own viewBox is
  // 83.02x123.66, with the tube body roughly centred at local x=56 and
  // its collar at local y=38.5; (cx, topY) positions that collar point.
  function drawTubeIcon(svg, cx, topY, w) {
    const scale = w / 83.02, h = 123.66 * scale;
    const x = cx - 56 * scale, y = topY - 38.5 * scale;
    DNA.el('image', { x, y, width: w, height: h, href: '../illustrations/eppendorf-open.svg' }, svg);
    return { x, y, width: w, height: h };
  }

  function buildPoolAnimation(svg) {
    svg.innerHTML = '';
    const tubeXs = [130, 350, 570];
    const tubeW = 60, tubeTopY = 132;
    const n = POOL_INDICES.length;
    const barW = 56, barH = 13, gapY = 7;
    const startY = 16;
    const enterY = tubeTopY - 8;

    const tubeGroups = tubeXs.map((cx, ti) => {
      const tube = drawTubeIcon(svg, cx, tubeTopY, tubeW);
      const label = DNA.el('text', {
        x: cx, y: tube.y + tube.height + 16, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
        'font-size': 12, fill: 'var(--ink-soft)', opacity: 0
      }, svg);
      label.textContent = POOL_TUBE_LABELS[ti];

      const bars = POOL_INDICES.map((idx, i) => {
        const y = startY + i * (barH + gapY);
        const g = DNA.group(svg, {});
        DNA.el('rect', { x: cx - barW / 2, y: y - barH / 2, width: barW, height: barH, rx: barH / 2, fill: idx.color }, g);
        DNA.el('text', {
          x: cx, y: y + 3.5, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
          'font-size': 9, 'font-weight': 700, fill: '#fff'
        }, g).textContent = idx.label;
        return { g, y };
      });

      // A small multi-colour stripe settles at the tube's collar once its
      // four libraries have landed, standing in for the mixed pool inside.
      const chipW = (tubeW - 16) / n;
      const stripe = DNA.group(svg, {});
      POOL_INDICES.forEach((idx, i) => {
        DNA.el('rect', {
          x: cx - tubeW / 2 + 8 + i * chipW, y: tubeTopY - 5, width: chipW - 2, height: 10, rx: 2, fill: idx.color
        }, stripe);
      });
      gsap.set(stripe, { opacity: 0, scale: 0.6, transformOrigin: `${cx}px ${tubeTopY}px` });

      return { bars, label, stripe };
    });

    const tl = gsap.timeline({ paused: true });
    // All three tubes receive the same-index library at the same moment --
    // one batched tween per index, across all three tubes at once, since
    // the fall distance for a given index is identical in every tube.
    for (let i = 0; i < n; i++) {
      const at = 0.3 + i * 0.14;
      const movers = tubeGroups.map(t => t.bars[i].g);
      const dy = enterY - (startY + i * (barH + gapY));
      tl.to(movers, {
        y: `+=${dy}`, scale: 0.35, opacity: 0, duration: 0.7, ease: 'power2.inOut', transformOrigin: 'center center'
      }, at);
    }
    const settleAt = 0.3 + n * 0.14 + 0.3;
    tubeGroups.forEach((t, ti) => {
      tl.to(t.stripe, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, settleAt + ti * 0.08)
        .to(t.label, { opacity: 1, duration: 0.3 }, settleAt + ti * 0.08 + 0.15);
    });

    return { timeline: tl };
  }

  // ---------- size selection: a static annotated view of the pooled
  // distribution with the kept window shaded (no play button -- there's no
  // motion to show, just where the cut falls) ----------
  function buildSizeSelectionStage(svg, data) {
    svg.innerHTML = '';
    const padL = 54, padR = 54, padB = 44, padT = 34;
    const x0 = padL, x1 = STAGE_W - padR, y0 = STAGE_H - padB, y1 = padT;
    const xMax = 1000;
    const xPos = bp => x0 + (bp / xMax) * (x1 - x0);

    DNA.el('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: 'var(--line-strong)', 'stroke-width': 1 }, svg);
    [0, 250, 500, 750, 1000].forEach(bp => {
      DNA.el('text', { x: xPos(bp), y: y0 + 20, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 14, fill: 'var(--ink-soft)' }, svg).textContent = bp;
    });
    DNA.el('text', { x: (x0 + x1) / 2, y: y0 + 40, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-soft)' }, svg).textContent = 'fragment size (bp)';

    const keepX0 = xPos(data.keepMin), keepX1 = xPos(data.keepMax);
    DNA.el('rect', { x: keepX0, y: y1, width: keepX1 - keepX0, height: y0 - y1, fill: 'var(--accent)', opacity: 0.12 }, svg);
    [keepX0, keepX1].forEach(kx => {
      DNA.el('line', { x1: kx, y1: y1, x2: kx, y2: y0, stroke: 'var(--accent)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
    });
    DNA.el('text', {
      x: (keepX0 + keepX1) / 2, y: y1 - 10, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 14, 'font-weight': 600, fill: 'var(--accent)'
    }, svg).textContent = `keep: ${data.keepMin}-${data.keepMax} bp`;

    const n = 160;
    let d = `M ${xPos(0)} ${y0}`;
    for (let i = 0; i <= n; i++) {
      const bp = (i / n) * xMax;
      let v = 0;
      data.peaks.forEach(p => { v += p.height * Math.exp(-((bp - p.center) ** 2) / (2 * p.width * p.width)); });
      d += ` L ${xPos(bp)} ${y0 - v * (y0 - y1 - 10)}`;
    }
    d += ` L ${xPos(xMax)} ${y0} Z`;
    DNA.el('path', { d, fill: 'var(--mol-backbone)', opacity: 0.25, stroke: 'var(--mol-backbone)', 'stroke-width': 1.6 }, svg);
  }

  // ---------- Library PCR: a simple doubling grid (not Illumina's zoomed
  // camera -- PCR itself isn't RAD-specific, so a lighter animation earns
  // its keep here) ----------
  const PCR_COLS = 8, PCR_ROWS = 8;

  function pcrMolecule(parent, x, y) {
    const g = DNA.group(parent, {});
    const w = 26, capW = 6, h = 5, gap = 3;
    const rows = [
      { y: y - gap / 2 - h, left: 'var(--reg-p5)', right: 'var(--reg-p7)' },
      { y: y + gap / 2, left: 'var(--reg-i5)', right: 'var(--reg-i7)' }
    ];
    rows.forEach(r => {
      DNA.el('rect', { x: x - w / 2, y: r.y, width: capW, height: h, fill: r.left }, g);
      DNA.el('rect', { x: x - w / 2 + capW, y: r.y, width: w - capW * 2, height: h, fill: 'var(--mol-backbone)' }, g);
      DNA.el('rect', { x: x + w / 2 - capW, y: r.y, width: capW, height: h, fill: r.right }, g);
    });
    return g;
  }

  function buildPCRAnimation(svg, cycles) {
    svg.innerHTML = '';
    const counter = DNA.el('text', {
      x: STAGE_W / 2, y: 24, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 17, fill: 'var(--ink-soft)'
    }, svg);
    counter.textContent = 'Cycle 0 of ' + cycles + ' -- 1 molecule';

    const gx0 = 40, gx1 = STAGE_W - 40, gy0 = 48, gy1 = STAGE_H - 14;
    const cellW = (gx1 - gx0) / PCR_COLS, cellH = (gy1 - gy0) / PCR_ROWS;

    const slots = [];
    for (let r = 0; r < PCR_ROWS; r++) {
      for (let c = 0; c < PCR_COLS; c++) {
        slots.push({ x: gx0 + c * cellW + cellW / 2, y: gy0 + r * cellH + cellH / 2 });
      }
    }

    const molecules = slots.map(s => {
      const g = pcrMolecule(svg, s.x, s.y);
      gsap.set(g, { opacity: 0, scale: 0.3, transformOrigin: `${s.x}px ${s.y}px` });
      return g;
    });
    gsap.set(molecules[0], { opacity: 1, scale: 1 });

    const tl = gsap.timeline({ paused: true });
    let shown = 1, t = 0.5;
    for (let cycle = 1; cycle <= cycles; cycle++) {
      const target = Math.min(molecules.length, Math.pow(2, cycle));
      const newOnes = molecules.slice(shown, target);
      tl.call(() => { counter.textContent = `Cycle ${cycle} of ${cycles} -- ${target.toLocaleString()} molecules`; }, null, t);
      tl.to(newOnes, { opacity: 1, scale: 1, duration: 0.5, stagger: 0.012, ease: 'back.out(1.4)' }, t);
      shown = target;
      t += 0.7;
    }

    return { timeline: tl };
  }

  // Final step: three externally-indexed pools converge into one tube,
  // directly continuing Library PCR's combinatorial-indexing point -- now
  // that every library carries a unique (P1 barcode, external index) pair,
  // the three pools no longer need to stay apart. Same column layout as
  // Pool samples, but each bar is labelled with both indices, and every
  // column lands in the same single tube instead of its own.
  // Index1/2/3 get their own colours (reusing the three Okabe-Ito palette
  // colours not already spoken for by POOL_INDICES' Index A-D), so every
  // library reads as a unique two-colour combination: one swatch for which
  // of the three original pools it came from, one for its P1 barcode.
  const EXT_INDEX_COLORS = ['var(--reg-i5)', 'var(--reg-read2)', 'var(--mol-highlight)'];

  function buildFinalPoolAnimation(svg) {
    svg.innerHTML = '';
    const colXs = [130, 350, 570];
    const extLabels = ['Index1', 'Index2', 'Index3'];
    const n = POOL_INDICES.length;
    const barW = 140, barH = 15, gapY = 6;
    const startY = 14;
    const tubeCx = 350, tubeTopY = 133, tubeW = 76;
    const enterX = tubeCx, enterY = tubeTopY - 12;

    const columns = colXs.map((cx, ci) => {
      const bars = POOL_INDICES.map((idx, i) => {
        const y = startY + i * (barH + gapY);
        const g = DNA.group(svg, {});
        const barLeft = cx - barW / 2;
        DNA.el('rect', { x: barLeft, y: y - barH / 2, width: barW, height: barH, rx: barH / 2, fill: 'var(--bg)', stroke: 'var(--line-strong)', 'stroke-width': 1 }, g);
        DNA.el('circle', { cx: barLeft + 11, cy: y, r: 4.2, fill: EXT_INDEX_COLORS[ci] }, g);
        DNA.el('circle', { cx: barLeft + 21, cy: y, r: 4.2, fill: idx.color }, g);
        DNA.el('text', {
          x: barLeft + 31, y: y + 3.5, 'text-anchor': 'start', 'font-family': "'IBM Plex Mono', monospace",
          'font-size': 9.5, 'font-weight': 700, fill: 'var(--ink)'
        }, g).textContent = `${extLabels[ci]}-${idx.label.replace(' ', '')}`;
        return { g, y };
      });
      return { cx, bars };
    });

    const tube = drawTubeIcon(svg, tubeCx, tubeTopY, tubeW);
    const label = DNA.el('text', {
      x: tubeCx, y: tube.y + tube.height + 16, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 12, fill: 'var(--ink-soft)', opacity: 0
    }, svg);
    label.textContent = 'Final pooled library';

    // A 12-chip stripe settles at the collar once every library has
    // landed; each thin chip is itself split top/bottom into its two
    // colours (external index on top, P1 barcode below), the same pairing
    // each bar above showed, rather than collapsing down to just four.
    const stripe = DNA.group(svg, {});
    const chipTotal = colXs.length * n;
    const chipW = (tubeW - 12) / chipTotal;
    for (let c = 0; c < colXs.length; c++) {
      for (let i = 0; i < n; i++) {
        const k = c * n + i;
        const chipX = tubeCx - tubeW / 2 + 6 + k * chipW;
        const w = Math.max(1, chipW - 1);
        DNA.el('rect', { x: chipX, y: tubeTopY - 5, width: w, height: 5, fill: EXT_INDEX_COLORS[c] }, stripe);
        DNA.el('rect', { x: chipX, y: tubeTopY, width: w, height: 5, fill: POOL_INDICES[i].color }, stripe);
      }
    }
    gsap.set(stripe, { opacity: 0, scale: 0.6, transformOrigin: `${tubeCx}px ${tubeTopY}px` });

    const tl = gsap.timeline({ paused: true });
    for (let i = 0; i < n; i++) {
      const at = 0.3 + i * 0.14;
      columns.forEach(col => {
        const dx = enterX - col.cx;
        const dy = enterY - col.bars[i].y;
        tl.to(col.bars[i].g, {
          x: `+=${dx}`, y: `+=${dy}`, scale: 0.3, opacity: 0, duration: 0.7, ease: 'power2.inOut', transformOrigin: 'center center'
        }, at);
      });
    }
    const settleAt = 0.3 + n * 0.14 + 0.3;
    tl.to(stripe, { opacity: 1, scale: 1, duration: 0.4, ease: 'back.out(1.6)' }, settleAt)
      .to(label, { opacity: 1, duration: 0.3 }, settleAt + 0.15);

    return { timeline: tl };
  }

  // ---------- "Break it" mode: collapsible, tabbed failure-mode sections.
  // Same convention as the Illumina module (a toggle, tabs, a small stage
  // diagram + a chart + a mitigation note), duplicated here per the
  // established per-module policy rather than shared. ----------
  const BREAKIT_W = 640, BREAKIT_H = 140;

  // Digestion failures share one visual: a simplified two-lane "expected vs
  // observed" band comparison (not a full gel-well render -- the breakit
  // stage is wide and short, and all that matters here is which bands
  // showed up where they shouldn't, or didn't show up at all).
  // Same visual language as Input QC's gel (drawGel): a dark gel-bg card,
  // a well per lane, discrete bands at their bp position -- just two
  // lanes (Expected/Observed) instead of four, and a soft gradient smear
  // in place of a crisp band wherever a failure's entry carries a wide
  // `width` (undigested, high-molecular-weight DNA stuck near the well).
  function drawBreakItBandComparison(svg, expectedBp, observedBands) {
    const GEL_X = 70, GEL_Y = 8, GEL_W = BREAKIT_W - 140, GEL_H = BREAKIT_H - 34;
    const defs = DNA.el('defs', {}, svg);
    const grad = DNA.el('linearGradient', { id: 'biGelFade', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    DNA.el('stop', { offset: '0%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0.6 }, grad);
    DNA.el('stop', { offset: '100%', 'stop-color': 'var(--gel-band)', 'stop-opacity': 0 }, grad);

    DNA.el('rect', { x: GEL_X, y: GEL_Y, width: GEL_W, height: GEL_H, rx: 10, fill: 'var(--gel-bg)' }, svg);

    const laneW = 54, margin = 56, slot = (GEL_W - margin * 2) / 2;
    const bpMin = 60, bpMax = 1050;
    const wellY = GEL_Y + 10, bandTop = wellY + 16, bandBottom = GEL_Y + GEL_H - 10;
    const bpToY = bp => bandBottom - ((bp - bpMin) / (bpMax - bpMin)) * (bandBottom - bandTop);

    function drawLane(cx, label, bands) {
      const lx = cx - laneW / 2;
      DNA.el('rect', { x: lx, y: wellY, width: laneW, height: 7, rx: 2, fill: 'var(--gel-well)' }, svg);
      bands.forEach(b => {
        const bp = typeof b === 'number' ? b : b.bp;
        const width = typeof b === 'number' ? 0 : (b.width || 0);
        const y = bpToY(bp);
        if (width > 25) {
          DNA.el('rect', { x: lx - 4, y: y - 16, width: laneW + 8, height: 32, fill: 'url(#biGelFade)' }, svg);
        } else {
          const known = expectedBp.includes(bp);
          DNA.el('rect', {
            x: lx - 4, y: y - 2.2, width: laneW + 8, height: 4.4, rx: 2.2,
            fill: 'var(--gel-band)', opacity: known ? 0.95 : 0.55
          }, svg);
        }
      });
      DNA.el('text', {
        x: cx, y: GEL_Y + GEL_H + 20, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
        'font-size': 14, fill: 'var(--ink-soft)'
      }, svg).textContent = label;
    }

    drawLane(GEL_X + margin + slot / 2, 'Expected', expectedBp);
    drawLane(GEL_X + margin + slot + slot / 2, 'Observed', observedBands);
  }

  // Adapter dimer: P1 and P2 ligated straight to each other, with no
  // fragment between them -- the short, no-insert product that out-
  // competes real library molecules during PCR.
  function drawBreakItAdapterDimer(svg) {
    const cx = BREAKIT_W / 2, cy = BREAKIT_H / 2;
    const fh = 11, fgap = 7, p1CapLen = 34, stemW = 14, armLength = 38, spread = 25;
    const w = 14;
    const leftX = cx - w / 2, rightX = cx + w / 2;
    DNA.fragmentOverhang(svg, { x: leftX, y: cy, width: w, height: fh, gap: fgap, overhangs: {} });
    drawP1Adapter(svg, { x: leftX, y: cy, dir: -1, fh, fgap, capLen: p1CapLen });
    drawYAdapterEnd(svg, {
      x: rightX, y: cy, dir: 1, fh, fgap, stemW, stemColor: 'var(--reg-read1)', armLength, spread,
      colorTop: 'var(--reg-p7)', colorBottom: 'var(--reg-i7)'
    });
    DNA.el('text', {
      x: cx, y: cy - fgap / 2 - fh / 2 - spread - 14, 'text-anchor': 'middle',
      'font-family': "'IBM Plex Mono', monospace", 'font-size': 15, fill: 'var(--ink-soft)'
    }, svg).textContent = 'P1-P2 dimer, no insert';
  }

  // Chimeric ligation: two digested fragments joined directly to each
  // other (no adapter at the junction) before P1/P2 cap the two true outer
  // ends -- a fusion the trace can't distinguish from a real long insert.
  function drawBreakItChimera(svg) {
    const cx = BREAKIT_W / 2, cy = BREAKIT_H / 2;
    const fh = 11, fgap = 7, p1CapLen = 34, stemW = 14, armLength = 38, spread = 25;
    const segW = 120, totalW = segW * 2;
    const leftX = cx - totalW / 2, rightX = cx + totalW / 2;
    DNA.fragmentOverhang(svg, { x: leftX, y: cy, width: totalW, height: fh, gap: fgap, overhangs: {} });
    drawP1Adapter(svg, { x: leftX, y: cy, dir: -1, fh, fgap, capLen: p1CapLen });
    drawYAdapterEnd(svg, {
      x: rightX, y: cy, dir: 1, fh, fgap, stemW, stemColor: 'var(--reg-read1)', armLength, spread,
      colorTop: 'var(--reg-p7)', colorBottom: 'var(--reg-i7)'
    });
    const midX = leftX + segW;
    const topY = cy - fgap / 2 - fh / 2, botY = cy + fgap / 2 + fh / 2;
    DNA.el('line', {
      x1: midX, y1: topY - 6, x2: midX, y2: botY + 6,
      stroke: 'var(--reg-p7)', 'stroke-width': 2.5, 'stroke-dasharray': '3 3'
    }, svg);
    DNA.el('text', {
      x: midX, y: topY - 14, 'text-anchor': 'middle',
      'font-family': "'IBM Plex Mono', monospace", 'font-size': 14, fill: 'var(--reg-p7)'
    }, svg).textContent = 'fusion junction';
  }

  // A resolved, fully double-stranded molecule with coloured end caps, for
  // break-it diagrams that need several molecules at once rather than the
  // doubling-grid animation's single repeated shape.
  function pcrMoleculeWithCaps(parent, x, y, w, capW) {
    const g = DNA.group(parent, { class: 'pcr-molecule' });
    const fh = 3, fgap = 2;
    const rows = [
      { y: y - fgap / 2 - fh, left: 'var(--reg-p5)', right: 'var(--reg-p7)' },
      { y: y + fgap / 2, left: 'var(--reg-i5)', right: 'var(--reg-i7)' }
    ];
    rows.forEach(r => {
      DNA.el('rect', { x: x - w / 2, y: r.y, width: capW, height: fh, fill: r.left }, g);
      DNA.el('rect', { x: x - w / 2 + capW, y: r.y, width: w - capW * 2, height: fh, rx: 1, fill: 'var(--mol-backbone)' }, g);
      DNA.el('rect', { x: x + w / 2 - capW, y: r.y, width: capW, height: fh, fill: r.right }, g);
    });
    return g;
  }

  // Over-amplification: three "origin" molecules each surrounded by a
  // cloud of faint, identical copies -- duplicates of a few starting
  // templates rather than new unique fragments.
  function drawBreakItDuplicates(svg) {
    const originX = [110, 320, 530];
    const originY = [55, 85, 58];
    const w = 30, capW = 6;
    const dupOffsets = [[20, 16], [38, 8], [14, 30], [44, 26], [-18, 18], [28, -14], [-10, 30]];
    originX.forEach((ox, i) => {
      const oy = originY[i];
      dupOffsets.forEach(([dx, dy]) => {
        const g = pcrMoleculeWithCaps(svg, ox + dx, oy + dy, w * 0.55, capW * 0.55);
        g.setAttribute('opacity', '0.3');
      });
      pcrMoleculeWithCaps(svg, ox, oy, w, capW);
    });
  }

  function drawDuplicateRateChart(svg) {
    DNA.el('line', { x1: TRACE_PAD, y1: TRACE_H - TRACE_PAD, x2: TRACE_W - TRACE_PAD, y2: TRACE_H - TRACE_PAD, stroke: 'var(--line-strong)', 'stroke-width': 1 }, svg);
    [0, 2, 4, 6, 8].forEach(c => {
      const cx = TRACE_PAD + (c / 8) * (TRACE_W - TRACE_PAD * 2);
      DNA.el('text', { x: cx, y: TRACE_H + 18, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 18, fill: 'var(--ink-soft)' }, svg).textContent = c;
    });
    DNA.el('text', { x: TRACE_W / 2, y: TRACE_H + 42, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 17, fill: 'var(--ink-soft)' }, svg).textContent = 'PCR cycle';

    const topY = TRACE_PAD, botY = TRACE_H - TRACE_PAD, range = botY - topY;
    const x = c => TRACE_PAD + (c / 8) * (TRACE_W - TRACE_PAD * 2);
    const y = v => botY - v * range;

    DNA.el('text', { x: TRACE_W - TRACE_PAD, y: topY - 6, 'text-anchor': 'end', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-faint)' }, svg).textContent = '% unique reads';

    const n = 80;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const c = (i / n) * 8;
      const v = 1 / (1 + Math.exp((c - 4.3) * 1.3));
      d += (i === 0 ? 'M' : ' L') + ` ${x(c)} ${y(v)}`;
    }
    DNA.el('path', { d, fill: 'none', stroke: 'var(--reg-p7)', 'stroke-width': 2.4 }, svg);
  }

  // GC bias: a strand of alternating GC-rich / AT-rich stretches, cut
  // mostly near the GC-rich edges rather than evenly along its length.
  function drawBreakItGCBias(svg) {
    const y = 78;
    const segs = [
      { x: 30, w: 70, gc: true }, { x: 100, w: 50, gc: false }, { x: 150, w: 65, gc: true },
      { x: 215, w: 55, gc: false }, { x: 270, w: 70, gc: true }, { x: 340, w: 60, gc: false },
      { x: 400, w: 75, gc: true }, { x: 475, w: 55, gc: false }, { x: 530, w: 60, gc: true }
    ];
    segs.forEach(s => {
      DNA.el('rect', { x: s.x, y: y - 7, width: s.w, height: 14, fill: s.gc ? 'var(--reg-read1)' : 'var(--reg-i5)', opacity: 0.55 }, svg);
    });
    [100, 150, 270, 340, 400, 530].forEach(x => {
      DNA.el('line', { x1: x, y1: y - 16, x2: x, y2: y + 16, stroke: 'var(--ink)', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, svg);
    });
    DNA.el('rect', { x: 30, y: 18, width: 12, height: 12, rx: 2, fill: 'var(--reg-read1)', opacity: 0.55 }, svg);
    DNA.el('text', { x: 48, y: 28, 'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-soft)' }, svg).textContent = 'GC-rich';
    DNA.el('rect', { x: 125, y: 18, width: 12, height: 12, rx: 2, fill: 'var(--reg-i5)', opacity: 0.55 }, svg);
    DNA.el('text', { x: 143, y: 28, 'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-soft)' }, svg).textContent = 'AT-rich';
  }

  function drawGCCoverageChart(svg) {
    DNA.el('line', { x1: TRACE_PAD, y1: TRACE_H - TRACE_PAD, x2: TRACE_W - TRACE_PAD, y2: TRACE_H - TRACE_PAD, stroke: 'var(--line-strong)', 'stroke-width': 1 }, svg);
    [0, 25, 50, 75, 100].forEach(g => {
      const gx = TRACE_PAD + (g / 100) * (TRACE_W - TRACE_PAD * 2);
      DNA.el('text', { x: gx, y: TRACE_H + 18, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 18, fill: 'var(--ink-soft)' }, svg).textContent = g;
    });
    DNA.el('text', { x: TRACE_W / 2, y: TRACE_H + 42, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 17, fill: 'var(--ink-soft)' }, svg).textContent = '% GC content';

    const topY = TRACE_PAD, botY = TRACE_H - TRACE_PAD, range = botY - topY;
    const x = g => TRACE_PAD + (g / 100) * (TRACE_W - TRACE_PAD * 2);
    const covY = v => botY - v * 0.55 * range;

    DNA.el('line', { x1: TRACE_PAD, y1: covY(1), x2: TRACE_W - TRACE_PAD, y2: covY(1), stroke: 'var(--ink-faint)', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
    DNA.el('text', { x: TRACE_W - TRACE_PAD, y: covY(1) - 7, 'text-anchor': 'end', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 13, fill: 'var(--ink-faint)' }, svg).textContent = 'expected (even)';

    const n = 100;
    let d = '';
    for (let i = 0; i <= n; i++) {
      const g = (i / n) * 100;
      const v = 1 - 0.65 * (((g - 50) / 50) ** 2);
      d += (i === 0 ? 'M' : ' L') + ` ${x(g)} ${covY(v)}`;
    }
    DNA.el('path', { d, fill: 'none', stroke: 'var(--reg-p7)', 'stroke-width': 2.4 }, svg);
  }

  function buildBreakIt(mount, data) {
    mount.innerHTML = `
      <button type="button" class="breakit-toggle" aria-expanded="false">
        <span class="breakit-chevron">›</span><h3>${data.title}</h3>
      </button>
      <div class="breakit-body" hidden>
        <div class="breakit-tabs" role="tablist"></div>
        <p class="breakit-text"></p>
        <div class="breakit-visual">
          <div class="stage-card breakit-stage-card">
            <svg class="breakit-stage" viewBox="0 0 ${BREAKIT_W} ${BREAKIT_H}" role="img" aria-label="Diagram of the selected failure"></svg>
          </div>
          <div class="data-panel">
            <p class="data-panel-title mono breakit-chart-title"></p>
            <svg class="breakit-chart" viewBox="0 0 ${TRACE_W} ${TRACE_VIEW_H}" role="img" aria-label="Fingerprint of the selected failure"></svg>
            <p class="breakit-mitigation"></p>
          </div>
        </div>
      </div>
    `;
    const toggleBtn = mount.querySelector('.breakit-toggle');
    const body = mount.querySelector('.breakit-body');
    const tabs = mount.querySelector('.breakit-tabs');
    const textEl = mount.querySelector('.breakit-text');
    const stageSvg = mount.querySelector('.breakit-stage');
    const chartSvg = mount.querySelector('.breakit-chart');
    const chartTitle = mount.querySelector('.breakit-chart-title');
    const mitigationEl = mount.querySelector('.breakit-mitigation');

    const buttons = {};
    data.failures.forEach(f => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'breakit-tab';
      btn.textContent = f.label;
      btn.setAttribute('role', 'tab');
      btn.addEventListener('click', () => show(f.id));
      tabs.appendChild(btn);
      buttons[f.id] = btn;
    });

    function show(id) {
      const f = data.failures.find(x => x.id === id);
      Object.entries(buttons).forEach(([bid, b]) => {
        b.classList.toggle('is-active', bid === id);
        b.setAttribute('aria-selected', String(bid === id));
      });
      textEl.textContent = f.mechanism + ' ' + f.fingerprint;
      mitigationEl.innerHTML = `<strong>Mitigation:</strong> ${f.mitigation}`;
      stageSvg.innerHTML = '';
      chartSvg.innerHTML = '';
      if (f.visual === 'digestbands') {
        chartTitle.textContent = 'DNA fragment distribution';
        drawBreakItBandComparison(stageSvg, f.expectedBands, f.observedBands);
        buildTrace(chartSvg, f.observedBands.map(b => ({
          center: b.bp, height: f.expectedBands.includes(b.bp) ? 0.85 : 0.6, width: b.width
        })));
      } else if (f.visual === 'dimer') {
        chartTitle.textContent = 'DNA fragment distribution';
        drawBreakItAdapterDimer(stageSvg);
        buildTrace(chartSvg, f.traces);
      } else if (f.visual === 'chimera') {
        chartTitle.textContent = 'DNA fragment distribution';
        drawBreakItChimera(stageSvg);
        buildTrace(chartSvg, f.traces);
      } else if (f.visual === 'duplicates') {
        chartTitle.textContent = 'Unique reads vs. PCR cycle';
        drawBreakItDuplicates(stageSvg);
        drawDuplicateRateChart(chartSvg);
      } else if (f.gc) {
        chartTitle.textContent = 'Coverage vs. GC content';
        drawBreakItGCBias(stageSvg);
        drawGCCoverageChart(chartSvg);
      }
    }

    let built = false;
    toggleBtn.addEventListener('click', () => {
      const willOpen = body.hidden;
      body.hidden = !willOpen;
      toggleBtn.setAttribute('aria-expanded', String(willOpen));
      toggleBtn.classList.toggle('is-open', willOpen);
      if (willOpen && !built) {
        built = true;
        show(data.failures[0].id);
      }
    });
  }

  // ---------- variant-divergence notes (GBS/2b-RAD/original RAD-seq callouts
  // at steps where they actually differ from the depicted ddRAD default) ----------
  function buildVariantNotes(mount, notes) {
    mount.innerHTML = notes.map(n => `<div class="method-note"><strong>${n.label}:</strong> ${n.note}</div>`).join('');
  }

  // ---------- size-trace chart (fixed 0-1000bp scale, Gaussian peaks) ----------
  const TRACE_W = 380, TRACE_H = 150, TRACE_PAD = 28;
  const TRACE_VIEW_H = TRACE_H + 48;
  function tracePathD(peaks) {
    const n = 160;
    const x = bp => TRACE_PAD + (bp / 1000) * (TRACE_W - TRACE_PAD * 2);
    const y = v => (TRACE_H - TRACE_PAD) - v * (TRACE_H - TRACE_PAD * 2);
    let d = `M ${x(0)} ${y(0)}`;
    for (let i = 0; i <= n; i++) {
      const bp = (i / n) * 1000;
      let v = 0;
      peaks.forEach(p => { v += p.height * Math.exp(-((bp - p.center) ** 2) / (2 * p.width * p.width)); });
      d += ` L ${x(bp)} ${y(v)}`;
    }
    d += ` L ${x(1000)} ${y(0)} Z`;
    return d;
  }
  function bpToX(bp) { return TRACE_PAD + (bp / 1000) * (TRACE_W - TRACE_PAD * 2); }

  function drawTraceAxis(svg) {
    DNA.el('line', { x1: TRACE_PAD, y1: TRACE_H - TRACE_PAD, x2: TRACE_W - TRACE_PAD, y2: TRACE_H - TRACE_PAD, stroke: 'var(--line-strong)', 'stroke-width': 1 }, svg);
    [0, 250, 500, 750, 1000].forEach(bp => {
      DNA.el('text', { x: bpToX(bp), y: TRACE_H + 18, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 18, fill: 'var(--ink-soft)' }, svg).textContent = bp;
    });
    DNA.el('text', { x: TRACE_W / 2, y: TRACE_H + 42, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 17, fill: 'var(--ink-soft)' }, svg).textContent = 'fragment size (bp)';
  }

  function buildTrace(svg, peaks) {
    drawTraceAxis(svg);
    return DNA.el('path', { d: tracePathD(peaks), fill: 'var(--accent)', opacity: 0.22, stroke: 'var(--accent)', 'stroke-width': 1.6 }, svg);
  }

  // ---------- enzyme-choice interactive: predicted fragment-size
  // distribution for a chosen cutter-size combination ----------
  // Expected fragment length for a digest with a recognition site of
  // length k is modelled as 4^k bp (probability of a match at any one
  // position ~ (1/4)^k for a random 4-letter alphabet); a double digest's
  // combined cut rate is the sum of each enzyme's own rate, so its mean
  // fragment length is 1 / (4^-k1 + 4^-k2). This is a teaching
  // approximation, not a real in-silico digest of an actual genome.
  function formatBp(v) {
    if (v >= 1000) return (v / 1000).toFixed(v >= 10000 ? 0 : 1) + ' kb';
    return Math.round(v) + ' bp';
  }

  function drawEnzymeChart(svg, combo) {
    svg.innerHTML = '';
    const rate = Math.pow(4, -combo.k1) + Math.pow(4, -combo.k2);
    const mean = 1 / rate;
    const xMax = mean * 3.2;

    const x0 = TRACE_PAD, x1 = TRACE_W - TRACE_PAD, y0 = TRACE_H - TRACE_PAD, y1 = TRACE_PAD;
    const xPos = bp => x0 + (bp / xMax) * (x1 - x0);

    DNA.el('line', { x1: x0, y1: y0, x2: x1, y2: y0, stroke: 'var(--line-strong)', 'stroke-width': 1 }, svg);
    [0, 0.25, 0.5, 0.75, 1].forEach(f => {
      const bp = f * xMax;
      DNA.el('text', { x: xPos(bp), y: TRACE_H + 18, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 15, fill: 'var(--ink-soft)' }, svg).textContent = formatBp(bp);
    });
    DNA.el('text', { x: TRACE_W / 2, y: TRACE_H + 42, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 17, fill: 'var(--ink-soft)' }, svg).textContent = 'predicted fragment size';

    const n = 120;
    let d = `M ${xPos(0)} ${y0}`;
    for (let i = 0; i <= n; i++) {
      const bp = (i / n) * xMax;
      const v = Math.exp(-bp / mean);
      d += ` L ${xPos(bp)} ${y0 - v * (y0 - y1)}`;
    }
    d += ` L ${xPos(xMax)} ${y0} Z`;
    DNA.el('path', { d, fill: 'var(--accent)', opacity: 0.22, stroke: 'var(--accent)', 'stroke-width': 1.6 }, svg);

    const meanX = xPos(mean);
    DNA.el('line', { x1: meanX, y1: y0, x2: meanX, y2: y1, stroke: 'var(--ink-faint)', 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }, svg);
    DNA.el('text', { x: meanX, y: y1 - 8, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace", 'font-size': 14, fill: 'var(--ink-soft)' }, svg).textContent = `mean ≈ ${formatBp(mean)}`;
  }

  function buildEnzymeChoice(mount, data) {
    mount.innerHTML = `
      <div class="breakit-head"><h3>${data.title}</h3></div>
      <p class="breakit-text">${data.caption}</p>
      <div class="fragqc-visual">
        <div class="stage-card">
          <div class="enzyme-picker"></div>
          <p class="breakit-mitigation enzyme-note"></p>
        </div>
        <div class="data-panel">
          <p class="data-panel-title mono">Predicted fragment-size distribution</p>
          <svg class="enzyme-chart" viewBox="0 0 ${TRACE_W} ${TRACE_VIEW_H}" role="img" aria-label="Predicted fragment-size distribution for the selected enzyme combination"></svg>
        </div>
      </div>
    `;
    const picker = mount.querySelector('.enzyme-picker');
    const noteEl = mount.querySelector('.enzyme-note');
    const chartSvg = mount.querySelector('.enzyme-chart');
    const buttons = {};

    function show(id) {
      const combo = data.combos.find(c => c.id === id);
      Object.entries(buttons).forEach(([bid, b]) => b.classList.toggle('is-active', bid === id));
      noteEl.innerHTML = `<strong>${combo.label}${combo.sub ? ` (${combo.sub})` : ''}:</strong> ${combo.note}`;
      drawEnzymeChart(chartSvg, combo);
    }

    data.combos.forEach(combo => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'enzyme-pick-btn';
      btn.innerHTML = `${combo.label}${combo.sub ? `<span class="pick-sub">${combo.sub}</span>` : ''}`;
      btn.addEventListener('click', () => show(combo.id));
      picker.appendChild(btn);
      buttons[combo.id] = btn;
    });

    show((data.combos.find(c => c.id === '4-8') || data.combos[0]).id);
  }

  // ---------- reveal on scroll (identical to Module 1) ----------
  const pending = [];
  function checkReveal() {
    const limit = window.innerHeight * 1.15;
    for (let i = pending.length - 1; i >= 0; i--) {
      const section = pending[i];
      if (section.getBoundingClientRect().top < limit) {
        section.classList.add('is-visible');
        if (section._onReveal) { section._onReveal(); section._onReveal = null; }
        pending.splice(i, 1);
      }
    }
    if (pending.length === 0) {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }
  let scrollQueued = false;
  function onScroll() {
    if (scrollQueued) return;
    scrollQueued = true;
    requestAnimationFrame(() => { scrollQueued = false; checkReveal(); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  content.steps.forEach((step, index) => {
    const section = document.createElement('section');
    section.className = 'step';
    section.id = step.id;
    if (reducedMotion) section.classList.add('is-visible');

    const stageSvgId = `svg-${step.id}`;
    section.innerHTML = `
      <div class="step-head">
        <span class="step-eyebrow mono">Step ${index + 1} of ${content.steps.length}</span>
        <h2>${step.title}</h2>
      </div>
      <p class="step-caption">${step.caption}</p>
      <div class="step-visual${(step.trace || step.qc || step.pcrCycles) ? '' : ' step-visual-solo'}">
        <div class="stage-card">
          <div class="stage-svg-wrap">
            <svg class="step-stage" id="${stageSvgId}" viewBox="0 0 ${STAGE_W} ${STAGE_H}" role="img" aria-label="Diagram at: ${step.title}"></svg>
            ${step.animated ? `<button type="button" class="stage-play-btn" aria-label="Play animation">${ICON_PLAY}</button>` : ''}
          </div>
          ${step.extractionMethods || step.digestMethods ? '<div class="stage-methods"></div>' : ''}
        </div>
        ${(step.trace || step.qc || step.pcrCycles) ? `
        <div class="data-panel">
          ${step.trace ? `<p class="data-panel-title mono">DNA fragment distribution</p><svg class="step-trace" viewBox="0 0 ${TRACE_W} ${TRACE_VIEW_H}" role="img" aria-label="Fragment size distribution at: ${step.title}"></svg>` : ''}
          <div class="step-widgets"></div>
        </div>` : ''}
      </div>
      ${step.variantNotes ? '<div class="variant-notes-block"></div>' : ''}
      ${step.inputQC ? '<div class="breakit-block inputqc-block"></div>' : ''}
      ${step.enzymeChoice ? '<div class="breakit-block enzyme-choice-block"></div>' : ''}
      ${step.breakIt ? '<div class="breakit-block step-breakit-block"></div>' : ''}
    `;
    container.appendChild(section);

    const stageSvg = section.querySelector(`#${stageSvgId}`);
    const traceSvg = section.querySelector('.step-trace');
    const widgets = section.querySelector('.step-widgets');
    const stageMethods = section.querySelector('.stage-methods');

    // --- stage ---
    if (step.id === 'step0') {
      drawGenomicBulk(stageSvg);
    } else if (step.id === 'step1') {
      const digest = buildDigestionAnimation(stageSvg);
      wirePlayButton(section, digest.timeline, 'Play digestion animation', 'Replay digestion animation');
    } else if (step.id === 'step2') {
      const ligation = buildLigationAnimation(stageSvg);
      wirePlayButton(section, ligation.timeline, 'Play ligation animation', 'Replay ligation animation');
    } else if (step.id === 'step3') {
      const pool = buildPoolAnimation(stageSvg);
      wirePlayButton(section, pool.timeline, 'Play pooling animation', 'Replay pooling animation');
    } else if (step.id === 'step4') {
      buildSizeSelectionStage(stageSvg, step.sizeSelect);
    } else if (step.id === 'step5') {
      const pcr = buildPCRAnimation(stageSvg, step.pcrCycles);
      wirePlayButton(section, pcr.timeline, 'Play PCR animation', 'Replay PCR animation');
    } else if (step.id === 'step6') {
      const finalPool = buildFinalPoolAnimation(stageSvg);
      wirePlayButton(section, finalPool.timeline, 'Play final pooling animation', 'Replay final pooling animation');
    }

    // --- trace ---
    if (traceSvg && step.trace) {
      buildTrace(traceSvg, step.trace.peaks);
    }

    // --- methods ---
    if (step.extractionMethods) {
      buildMethodAccordion(stageMethods, step.extractionMethods, step.id);
    }
    if (step.digestMethods) {
      buildMethodAccordion(stageMethods, step.digestMethods, step.id);
    }

    // --- widgets ---
    if (step.qc) {
      widgets.innerHTML = Object.entries(step.qc).map(([k, v]) =>
        `<div class="qc-row"><span class="qc-key mono">${k.replace(/_/g, '/').toUpperCase()}</span><span class="qc-val mono">${v}</span></div>`
      ).join('');
    }
    if (step.pcrCycles) {
      widgets.innerHTML = `<div class="pcr-widget">Each PCR cycle roughly doubles the number of molecules -- and any bias with them.</div>`;
    }

    // --- sub-sections ---
    if (step.variantNotes) {
      buildVariantNotes(section.querySelector('.variant-notes-block'), step.variantNotes);
    }
    if (step.inputQC) {
      buildInputQC(section.querySelector('.inputqc-block'), step.inputQC);
    }
    if (step.enzymeChoice) {
      buildEnzymeChoice(section.querySelector('.enzyme-choice-block'), step.enzymeChoice);
    }
    if (step.breakIt) {
      buildBreakIt(section.querySelector('.step-breakit-block'), step.breakIt);
    }

    // --- reveal on scroll ---
    if (!reducedMotion) {
      gsap.set(section, { opacity: 0, y: 18 });
      section._onReveal = () => {
        gsap.to(section, { opacity: 1, y: 0, duration: 0.6, ease: 'power2.out' });
      };
      pending.push(section);
    }
  });
  checkReveal();
})();
