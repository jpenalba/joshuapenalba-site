/*
  Sequence capture (UCEs) module (spec §12), scroll layout -- same
  architecture as the Illumina and RAD-seq modules. Utility pieces (stage
  geometry, trace-chart machinery, the method-accordion widget, reveal-on-
  scroll) are duplicated here again rather than imported from a shared
  file, per the 2026-12-02 decision log: this is the third module and
  still the call was to defer extraction once more.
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

  const ICON_PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const ICON_REPLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z"/></svg>';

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

  // ---------- method-accordion illustrations (170x135, icon + 2-line caption) ----------
  function captionLines(svg, lines, y0) {
    lines.forEach((line, i) => {
      DNA.el('text', {
        x: 85, y: y0 + i * 13, 'text-anchor': 'middle',
        'font-family': "'IBM Plex Mono', monospace", 'font-size': 12, fill: 'var(--ink-soft)'
      }, svg).textContent = line;
    });
  }

  function drawRnaBaitIcon(svg) {
    DNA.el('rect', { x: 35, y: 60, width: 100, height: 8, rx: 3, fill: 'var(--mol-backbone)' }, svg);
    DNA.el('rect', { x: 55, y: 46, width: 60, height: 8, rx: 3, fill: 'var(--mol-highlight)' }, svg);
    DNA.el('line', { x1: 65, y1: 54, x2: 65, y2: 60, stroke: 'var(--mol-highlight)', 'stroke-width': 1.4 }, svg);
    DNA.el('line', { x1: 85, y1: 54, x2: 85, y2: 60, stroke: 'var(--mol-highlight)', 'stroke-width': 1.4 }, svg);
    DNA.el('line', { x1: 105, y1: 54, x2: 105, y2: 60, stroke: 'var(--mol-highlight)', 'stroke-width': 1.4 }, svg);
    captionLines(svg, ['Synthetic RNA probe', 'binds its target'], 118);
  }

  function drawDnaBaitIcon(svg) {
    DNA.el('rect', { x: 35, y: 60, width: 100, height: 8, rx: 3, fill: 'var(--mol-backbone)' }, svg);
    DNA.el('rect', { x: 55, y: 46, width: 60, height: 8, rx: 3, fill: 'var(--reg-i5)' }, svg);
    captionLines(svg, ['DNA probe binds --', 'a less stable hybrid'], 118);
  }

  function drawArrayCaptureIcon(svg) {
    DNA.el('rect', { x: 35, y: 32, width: 100, height: 72, rx: 4, fill: 'none', stroke: 'var(--ink-soft)', 'stroke-width': 1.6 }, svg);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        DNA.el('rect', {
          x: 40 + c * 16, y: 38 + r * 16, width: 12, height: 12,
          fill: (r + c) % 3 === 0 ? 'var(--mol-highlight)' : 'var(--bg)',
          stroke: 'var(--line-strong)', 'stroke-width': 0.6
        }, svg);
      }
    }
    captionLines(svg, ['Baits printed on a', 'solid microarray'], 118);
  }

  const ILLUS_DRAWERS = {
    'rna-baits': drawRnaBaitIcon, 'dna-baits': drawDnaBaitIcon, 'array-capture': drawArrayCaptureIcon
  };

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

  // ---------- Step 0: compressed recap pipeline (static) ----------
  function drawRecapPipeline(svg, stages) {
    svg.innerHTML = '';
    const n = stages.length;
    const margin = 40, boxW = 100, boxH = 42;
    const usableW = STAGE_W - margin * 2;
    const gap = (usableW - boxW) / (n - 1);
    const y = MID_Y - 6;
    const xs = stages.map((_, i) => margin + boxW / 2 + i * gap);

    xs.forEach((x, i) => {
      if (i < n - 1) {
        const nx = xs[i + 1];
        DNA.el('line', { x1: x + boxW / 2, y1: y, x2: nx - boxW / 2 - 8, y2: y, stroke: 'var(--line-strong)', 'stroke-width': 2 }, svg);
        DNA.el('polygon', { points: `${nx - boxW / 2 - 8},${y - 5} ${nx - boxW / 2},${y} ${nx - boxW / 2 - 8},${y + 5}`, fill: 'var(--line-strong)' }, svg);
      }
    });
    xs.forEach((x, i) => {
      DNA.el('rect', { x: x - boxW / 2, y: y - boxH / 2, width: boxW, height: boxH, rx: 8, fill: 'var(--bg)', stroke: 'var(--accent)', 'stroke-width': 1.5 }, svg);
      const words = stages[i].split(' ');
      const mid = Math.ceil(words.length / 2);
      const line1 = words.slice(0, mid).join(' ');
      const line2 = words.slice(mid).join(' ');
      DNA.el('text', {
        x, y: y - (line2 ? 4 : 0), 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
        'font-size': 13, fill: 'var(--ink)'
      }, svg).textContent = line1;
      if (line2) {
        DNA.el('text', {
          x, y: y + 13, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
          'font-size': 13, fill: 'var(--ink)'
        }, svg).textContent = line2;
      }
    });
  }

  // ---------- pool samples for capture, animated (reused visual language
  // from the RAD-seq module's pooling step) ----------
  const CAPTURE_SAMPLES = [
    { label: 'Sample A', color: 'var(--reg-p5)' },
    { label: 'Sample B', color: 'var(--reg-read1)' },
    { label: 'Sample C', color: 'var(--reg-p7)' },
    { label: 'Sample D', color: 'var(--reg-i7)' }
  ];

  function buildCapturePoolAnimation(svg) {
    svg.innerHTML = '';
    const n = CAPTURE_SAMPLES.length;
    const barW = 110, barH = 18, gapY = 16;
    const startY = 28, centerX = STAGE_W / 2;

    const bars = CAPTURE_SAMPLES.map((s, i) => {
      const y = startY + i * (barH + gapY);
      const g = DNA.group(svg, {});
      DNA.el('rect', { x: centerX - barW / 2, y: y - barH / 2, width: barW, height: barH, rx: barH / 2, fill: s.color }, g);
      DNA.el('text', {
        x: centerX, y: y + 4, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
        'font-size': 11, 'font-weight': 700, fill: '#fff'
      }, g).textContent = s.label;
      return { g, y };
    });

    const poolY = startY + n * (barH + gapY) + 24;
    const pooledW = 150, pooledH = 22;
    const pooled = DNA.group(svg, {});
    DNA.el('rect', { x: centerX - pooledW / 2, y: poolY - pooledH / 2, width: pooledW, height: pooledH, rx: pooledH / 2, fill: 'var(--mol-backbone)' }, pooled);
    const chipW = (pooledW - 12) / n;
    CAPTURE_SAMPLES.forEach((s, i) => {
      DNA.el('rect', { x: centerX - pooledW / 2 + 6 + i * chipW, y: poolY - pooledH / 2 + 3, width: chipW - 3, height: pooledH - 6, rx: 2, fill: s.color }, pooled);
    });
    const poolLabel = DNA.el('text', {
      x: centerX, y: poolY + pooledH / 2 + 22, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 13, fill: 'var(--ink-soft)', opacity: 0
    }, svg);
    poolLabel.textContent = 'One capture-reaction pool';
    gsap.set(pooled, { opacity: 0, scale: 0.7, transformOrigin: `${centerX}px ${poolY}px` });

    const tl = gsap.timeline({ paused: true });
    bars.forEach((b, i) => {
      tl.to(b.g, {
        y: `+=${poolY - b.y}`, scale: 0.4, opacity: 0, duration: 0.8, ease: 'power2.inOut',
        transformOrigin: 'center center'
      }, 0.3 + i * 0.12);
    });
    tl.to(pooled, { opacity: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }, 1.15)
      .to(poolLabel, { opacity: 1, duration: 0.4 }, 1.4);

    return { timeline: tl };
  }

  // ---------- hybridization capture, animated ----------
  // Four fixed fragments: each shows as an ordinary duplex, then its two
  // strands separate (denaturation), then a highlighted "bait" bar lands on
  // the exposed top strand (RNA:DNA hybrid forming) while small grey caps
  // appear at both ends of both strands, standing in for blocking oligos
  // occupying the adapter sequences.
  const HYBRID_FRAGS = [
    { x: 90, y: 55, w: 130 },
    { x: 280, y: 155, w: 110 },
    { x: 440, y: 65, w: 150 },
    { x: 560, y: 160, w: 100 }
  ];

  function buildHybridizationAnimation(svg) {
    svg.innerHTML = '';
    const height = 6, gap = 5;

    const label1 = DNA.el('text', {
      x: STAGE_W / 2, y: 24, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 16, fill: 'var(--ink-soft)'
    }, svg);
    label1.textContent = 'Pooled library';
    const label2 = DNA.el('text', {
      x: STAGE_W / 2, y: 24, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 15, fill: 'var(--ink-soft)', opacity: 0
    }, svg);
    label2.textContent = 'Denatured -- baits + blockers binding';

    const frags = HYBRID_FRAGS.map(f => {
      const topY = f.y - gap / 2 - height / 2, botY = f.y + gap / 2 + height / 2;

      const topG = DNA.group(svg, {});
      DNA.el('rect', { x: f.x, y: topY - height / 2, width: f.w, height, rx: 2, fill: 'var(--mol-backbone)' }, topG);
      const capTopL = DNA.el('circle', { cx: f.x, cy: topY, r: 5, fill: 'var(--ink-faint)', stroke: 'var(--bg-raised)', 'stroke-width': 1, opacity: 0 }, topG);
      const capTopR = DNA.el('circle', { cx: f.x + f.w, cy: topY, r: 5, fill: 'var(--ink-faint)', stroke: 'var(--bg-raised)', 'stroke-width': 1, opacity: 0 }, topG);

      const botG = DNA.group(svg, {});
      DNA.el('rect', { x: f.x, y: botY - height / 2, width: f.w, height, rx: 2, fill: 'var(--mol-backbone)' }, botG);
      const capBotL = DNA.el('circle', { cx: f.x, cy: botY, r: 5, fill: 'var(--ink-faint)', stroke: 'var(--bg-raised)', 'stroke-width': 1, opacity: 0 }, botG);
      const capBotR = DNA.el('circle', { cx: f.x + f.w, cy: botY, r: 5, fill: 'var(--ink-faint)', stroke: 'var(--bg-raised)', 'stroke-width': 1, opacity: 0 }, botG);

      const baitW = f.w * 0.42, baitX = f.x + (f.w - baitW) / 2;
      const baitG = DNA.group(svg, {});
      DNA.el('rect', { x: baitX, y: topY - height / 2, width: baitW, height, rx: 2, fill: 'var(--mol-highlight)' }, baitG);
      gsap.set(baitG, { y: -30, opacity: 0 });

      return { topG, botG, baitG, caps: [capTopL, capTopR, capBotL, capBotR] };
    });

    const tl = gsap.timeline({ paused: true });
    const t0 = 0.5;
    tl.to(label1, { opacity: 0, duration: 0.3 }, t0);
    frags.forEach(f => {
      tl.to(f.topG, { y: -7, duration: 0.6, ease: 'power2.out' }, t0 + 0.1)
        .to(f.botG, { y: 7, duration: 0.6, ease: 'power2.out' }, t0 + 0.1);
    });
    tl.to(label2, { opacity: 1, duration: 0.3 }, t0 + 0.6);
    frags.forEach((f, i) => {
      const at = t0 + 0.9 + i * 0.15;
      tl.to(f.baitG, { y: -7, opacity: 1, duration: 0.6, ease: 'back.out(1.4)' }, at)
        .to(f.caps, { opacity: 1, duration: 0.4 }, at + 0.2);
    });

    return { timeline: tl };
  }

  // ---------- bead capture and washes, animated ----------
  // Six fixed fragments, half already bait-bound from the previous step
  // (highlighted sub-stripe) and half not (plain). Magnetic beads attach to
  // the bait-bound ones and pull them toward a magnet bar; the rest fade
  // out, standing in for the wash steps discarding unbound DNA.
  const BEAD_FRAGS = [
    { x: 150, y: 50, w: 110, hasBait: true },
    { x: 340, y: 150, w: 90, hasBait: false },
    { x: 480, y: 55, w: 130, hasBait: true },
    { x: 570, y: 160, w: 75, hasBait: false },
    { x: 230, y: 170, w: 100, hasBait: true },
    { x: 410, y: 70, w: 70, hasBait: false }
  ];

  function buildBeadCaptureAnimation(svg) {
    svg.innerHTML = '';
    const height = 7, gap = 5;

    const label = DNA.el('text', {
      x: STAGE_W / 2, y: 24, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 15, fill: 'var(--ink-soft)'
    }, svg);
    label.textContent = 'Bait-bound and unbound DNA, mixed';

    const magnetBar = DNA.el('rect', { x: 18, y: 20, width: 9, height: STAGE_H - 40, rx: 4, fill: 'var(--ink-faint)', opacity: 0 }, svg);
    const magnetLabel = DNA.el('text', {
      x: 22, y: 16, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 11, fill: 'var(--ink-faint)', opacity: 0
    }, svg);
    magnetLabel.textContent = 'magnet';

    const items = BEAD_FRAGS.map(f => {
      const g = DNA.group(svg, {});
      DNA.fragmentOverhang(g, { x: f.x, y: f.y, width: f.w, height, gap, overhangs: {} });
      let bead = null;
      if (f.hasBait) {
        const baitW = f.w * 0.4, baitX = f.x + (f.w - baitW) / 2;
        DNA.el('rect', { x: baitX, y: f.y - gap / 2 - height, width: baitW, height, rx: 2, fill: 'var(--mol-highlight)' }, g);
        bead = DNA.el('circle', { cx: f.x + f.w + 12, cy: f.y, r: 7, fill: 'var(--ink-soft)', opacity: 0 }, g);
      }
      return { g, f, bead };
    });

    const finalLabel = DNA.el('text', {
      x: STAGE_W / 2, y: STAGE_H - 10, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 13, fill: 'var(--ink-soft)', opacity: 0
    }, svg);
    finalLabel.textContent = 'Captured fragments held back; unbound DNA washed away';

    const tl = gsap.timeline({ paused: true });
    const t0 = 0.5;
    tl.to(label, { opacity: 0, duration: 0.3 }, t0);
    items.filter(it => it.bead).forEach(it => {
      tl.to(it.bead, { opacity: 1, duration: 0.3 }, t0 + 0.2);
    });
    tl.to([magnetBar, magnetLabel], { opacity: 1, duration: 0.3 }, t0 + 0.6);
    items.forEach(it => {
      if (it.f.hasBait) {
        tl.to(it.g, { x: 55 - it.f.x, duration: 0.9, ease: 'power2.inOut' }, t0 + 1.0);
      } else {
        tl.to(it.g, { opacity: 0, duration: 0.8, ease: 'power1.in' }, t0 + 1.0);
      }
    });
    tl.to(finalLabel, { opacity: 1, duration: 0.4 }, t0 + 2.1);

    return { timeline: tl };
  }

  // ---------- Library PCR: lighter doubling-grid animation (same pattern
  // as the RAD-seq module -- amplification itself isn't capture-specific) ----------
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

  // Final step: a static version of the pool from "Pool libraries for
  // capture," now captured, amplified and checked -- same visual callback
  // the RAD-seq module uses for its own final step.
  function drawFinalCapturePool(svg) {
    svg.innerHTML = '';
    const n = CAPTURE_SAMPLES.length;
    const centerX = STAGE_W / 2, y = MID_Y - 10;
    const pooledW = 220, pooledH = 28;
    const g = DNA.group(svg, {});
    DNA.el('rect', { x: centerX - pooledW / 2, y: y - pooledH / 2, width: pooledW, height: pooledH, rx: pooledH / 2, fill: 'var(--mol-backbone)' }, g);
    const chipW = (pooledW - 14) / n;
    CAPTURE_SAMPLES.forEach((s, i) => {
      DNA.el('rect', { x: centerX - pooledW / 2 + 7 + i * chipW, y: y - pooledH / 2 + 4, width: chipW - 3, height: pooledH - 8, rx: 2, fill: s.color }, g);
    });
    DNA.el('text', {
      x: centerX, y: y + pooledH / 2 + 28, 'text-anchor': 'middle', 'font-family': "'IBM Plex Mono', monospace",
      'font-size': 14, fill: 'var(--ink-soft)'
    }, svg).textContent = 'Captured, amplified pool -- ready to sequence';
  }

  // ---------- on-target enrichment widget (hybridization capture sub-section) ----------
  function buildEnrichWidget(mount, data) {
    mount.innerHTML = `
      <div class="breakit-head"><h3>${data.title}</h3></div>
      <p class="breakit-text">${data.caption}</p>
      <div class="fragqc-visual">
        <div class="stage-card">
          <div class="enrich-factors"></div>
        </div>
        <div class="data-panel">
          <p class="data-panel-title mono">Predicted on-target rate</p>
          <div class="enrich-gauge"><div class="enrich-gauge-ontarget"></div></div>
          <div class="enrich-gauge-label"><span>On-target reads</span><strong class="enrich-pct mono"></strong></div>
          <p class="breakit-mitigation enrich-note"></p>
        </div>
      </div>
    `;
    const factorsMount = mount.querySelector('.enrich-factors');
    const gaugeFill = mount.querySelector('.enrich-gauge-ontarget');
    const pctLabel = mount.querySelector('.enrich-pct');
    const noteEl = mount.querySelector('.enrich-note');

    const state = {};
    data.factors.forEach(f => { state[f.id] = f.default; });
    const buttons = {};

    function recompute() {
      let pct = data.baseline;
      const notes = [];
      data.factors.forEach(f => {
        const opt = f.options.find(o => o.id === state[f.id]);
        pct += opt.delta;
        notes.push(`<strong>${f.label}: ${opt.label}.</strong> ${opt.note}`);
      });
      pct = Math.max(5, Math.min(95, pct));
      gaugeFill.style.width = pct + '%';
      pctLabel.textContent = pct + '%';
      noteEl.innerHTML = notes.join(' ');
    }

    data.factors.forEach(f => {
      const row = document.createElement('div');
      row.innerHTML = `<p class="enrich-factor-label mono">${f.label}</p><div class="enrich-factor-row"></div>`;
      const btnRow = row.querySelector('.enrich-factor-row');
      buttons[f.id] = {};
      f.options.forEach(opt => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'enrich-btn';
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          state[f.id] = opt.id;
          Object.values(buttons[f.id]).forEach(b => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          recompute();
        });
        btnRow.appendChild(btn);
        buttons[f.id][opt.id] = btn;
      });
      factorsMount.appendChild(row);
    });

    data.factors.forEach(f => { buttons[f.id][f.default].classList.add('is-active'); });
    recompute();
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

  // ---------- reveal on scroll (identical to Modules 1 and 2) ----------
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
    const hasDataPanel = !!(step.trace || step.qc || step.pcrCycles);
    section.innerHTML = `
      <div class="step-head">
        <span class="step-eyebrow mono">Step ${index + 1} of ${content.steps.length}</span>
        <h2>${step.title}</h2>
      </div>
      <p class="step-caption">${step.caption}</p>
      <div class="step-visual${hasDataPanel ? '' : ' step-visual-solo'}">
        <div class="stage-card">
          <div class="stage-svg-wrap">
            <svg class="step-stage" id="${stageSvgId}" viewBox="0 0 ${STAGE_W} ${STAGE_H}" role="img" aria-label="Diagram at: ${step.title}"></svg>
            ${step.animated ? `<button type="button" class="stage-play-btn" aria-label="Play animation">${ICON_PLAY}</button>` : ''}
          </div>
          ${step.baitMethods ? '<div class="stage-methods"></div>' : ''}
        </div>
        ${hasDataPanel ? `
        <div class="data-panel">
          ${step.trace ? `<p class="data-panel-title mono">DNA fragment distribution</p><svg class="step-trace" viewBox="0 0 ${TRACE_W} ${TRACE_VIEW_H}" role="img" aria-label="Fragment size distribution at: ${step.title}"></svg>` : ''}
          <div class="step-widgets"></div>
        </div>` : ''}
      </div>
      ${step.recapLink ? `<p class="recap-link-wrap"><a class="recap-link" href="${step.recapLink.href}">${step.recapLink.label}</a></p>` : ''}
      ${step.enrichWidget ? '<div class="breakit-block enrich-widget-block"></div>' : ''}
    `;
    container.appendChild(section);

    const stageSvg = section.querySelector(`#${stageSvgId}`);
    const traceSvg = section.querySelector('.step-trace');
    const widgets = section.querySelector('.step-widgets');
    const stageMethods = section.querySelector('.stage-methods');

    // --- stage ---
    if (step.id === 'step0') {
      drawRecapPipeline(stageSvg, step.recapStages);
    } else if (step.id === 'step1') {
      const pool = buildCapturePoolAnimation(stageSvg);
      wirePlayButton(section, pool.timeline, 'Play pooling animation', 'Replay pooling animation');
    } else if (step.id === 'step2') {
      const hyb = buildHybridizationAnimation(stageSvg);
      wirePlayButton(section, hyb.timeline, 'Play hybridization animation', 'Replay hybridization animation');
    } else if (step.id === 'step3') {
      const bead = buildBeadCaptureAnimation(stageSvg);
      wirePlayButton(section, bead.timeline, 'Play bead-capture animation', 'Replay bead-capture animation');
    } else if (step.id === 'step4') {
      const pcr = buildPCRAnimation(stageSvg, step.pcrCycles);
      wirePlayButton(section, pcr.timeline, 'Play PCR animation', 'Replay PCR animation');
    } else if (step.id === 'step5') {
      drawFinalCapturePool(stageSvg);
    }

    // --- trace ---
    if (traceSvg && step.trace) {
      buildTrace(traceSvg, step.trace.peaks);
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

    // --- methods ---
    if (step.baitMethods) {
      buildMethodAccordion(stageMethods, step.baitMethods, step.id);
    }

    // --- sub-sections ---
    if (step.enrichWidget) {
      buildEnrichWidget(section.querySelector('.enrich-widget-block'), step.enrichWidget);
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
