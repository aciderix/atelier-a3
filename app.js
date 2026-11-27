(() => {
  "use strict";

  const A3_SHORT_CM = 29.7;
  const A3_LONG_CM = 42.0;
  const CM_PER_INCH = 2.54;

  const SAMPLE_TEXTURES = [
    { id: "terrazzo", name: "Terrazzo minéral", src: "./assets/terrazzo.jpg" },
    { id: "oak", name: "Chêne scandinave", src: "./assets/oak.jpg" },
    { id: "mosaic", name: "Mosaïque terracotta", src: "./assets/mosaic.jpg" },
  ];

  const state = {
    textureImg: null,
    textureName: "Terrazzo minéral",
    textureSampleId: "terrazzo",
    tileHeightCm: 35,
    surfaceMode: "dimensions", // "dimensions" | "area"
    totalWidthCm: 120,
    totalHeightCm: 84,
    totalAreaM2: 2.5,
    areaRatio: "4:3", // "4:3" | "1:1" | "3:4" | "16:9" | "fixed"
    fixedWidthCm: 200,
    orientation: "auto", // "auto" | "portrait" | "landscape"
    marginPreset: "none", // "none" | "standard_4476" | "custom"
    marginLeftMm: 0,
    marginRightMm: 0,
    marginTopMm: 0,
    marginBottomMm: 0,
    overlapCm: 0,
    showCutMarks: true,
    dpi: 300,
    plan: null,
    inspectedIndex: 0,
    isExporting: false,
  };

  // DOM refs
  const els = {
    topSummaryPill: document.getElementById("topSummaryPill"),
    topSummaryText: document.getElementById("topSummaryText"),
    seamlessCanvas: document.getElementById("seamlessPreviewCanvas"),
    dropzone: document.getElementById("dropzone"),
    fileInput: document.getElementById("textureFileInput"),
    textureNameLabel: document.getElementById("textureNameLabel"),
    textureDimsLabel: document.getElementById("textureDimsLabel"),
    sampleGrid: document.getElementById("sampleGrid"),
    tileHeightInput: document.getElementById("tileHeightInput"),
    tileHeightSlider: document.getElementById("tileHeightSlider"),
    tileHeightChips: document.getElementById("tileHeightChips"),
    tileWidthSummary: document.getElementById("tileWidthSummary"),
    dpiQualityBadge: document.getElementById("dpiQualityBadge"),
    heroSheetCount: document.getElementById("heroSheetCount"),
    heroSheetDetails: document.getElementById("heroSheetDetails"),
    heroGridBadge: document.getElementById("heroGridBadge"),
    modeDimensionsBox: document.getElementById("modeDimensionsBox"),
    modeAreaBox: document.getElementById("modeAreaBox"),
    totalWidthInput: document.getElementById("totalWidthInput"),
    totalHeightInput: document.getElementById("totalHeightInput"),
    surfacePresetChips: document.getElementById("surfacePresetChips"),
    totalAreaInput: document.getElementById("totalAreaInput"),
    areaRatioChips: document.getElementById("areaRatioChips"),
    fixedWidthBox: document.getElementById("fixedWidthBox"),
    fixedWidthInput: document.getElementById("fixedWidthInput"),
    computedDimsLabel: document.getElementById("computedDimsLabel"),
    toggleOptionsBtn: document.getElementById("toggleOptionsBtn"),
    advancedOptionsBody: document.getElementById("advancedOptionsBody"),
    optionsSummaryText: document.getElementById("optionsSummaryText"),
    optionsChevron: document.getElementById("optionsChevron"),
    orientationSegmented: document.getElementById("orientationSegmented"),
    marginPresetChips: document.getElementById("marginPresetChips"),
    customMarginsBox: document.getElementById("customMarginsBox"),
    marginLeftInput: document.getElementById("marginLeftInput"),
    marginRightInput: document.getElementById("marginRightInput"),
    marginTopInput: document.getElementById("marginTopInput"),
    marginBottomInput: document.getElementById("marginBottomInput"),
    printableAreaNote: document.getElementById("printableAreaNote"),
    overlapChips: document.getElementById("overlapChips"),
    cutMarksToggle: document.getElementById("cutMarksToggle"),
    qualitySegmented: document.getElementById("qualitySegmented"),
    planGridBadge: document.getElementById("planGridBadge"),
    assemblyCanvas: document.getElementById("assemblyCanvas"),
    planOrientLabel: document.getElementById("planOrientLabel"),
    metricZone: document.getElementById("metricZone"),
    metricArea: document.getElementById("metricArea"),
    metricRepeats: document.getElementById("metricRepeats"),
    exportPdfBtn: document.getElementById("exportPdfBtn"),
    exportZipPngBtn: document.getElementById("exportZipPngBtn"),
    exportZipJpgBtn: document.getElementById("exportZipJpgBtn"),
    exportProgressBox: document.getElementById("exportProgressBox"),
    exportProgressLabel: document.getElementById("exportProgressLabel"),
    exportProgressCount: document.getElementById("exportProgressCount"),
    exportProgressFill: document.getElementById("exportProgressFill"),
    sheetModal: document.getElementById("sheetModal"),
    modalSheetTitle: document.getElementById("modalSheetTitle"),
    modalSheetSubtitle: document.getElementById("modalSheetSubtitle"),
    singleSheetCanvas: document.getElementById("singleSheetCanvas"),
    modalCounter: document.getElementById("modalCounter"),
    prevSheetBtn: document.getElementById("prevSheetBtn"),
    nextSheetBtn: document.getElementById("nextSheetBtn"),
    closeModalBtn: document.getElementById("closeModalBtn"),
  };

  function colLabel(colIndex) {
    let n = colIndex;
    let out = "";
    while (n >= 0) {
      out = String.fromCharCode(65 + (n % 26)) + out;
      n = Math.floor(n / 26) - 1;
    }
    return out;
  }

  function formatFr(num, decimals = 1) {
    return num.toLocaleString("fr-FR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function resolveTargetDimensions() {
    if (state.surfaceMode === "dimensions") {
      if (state.totalWidthCm > 0 && state.totalHeightCm > 0) {
        return { widthCm: state.totalWidthCm, heightCm: state.totalHeightCm };
      }
      return null;
    }
    if (!(state.totalAreaM2 > 0)) return null;
    const areaCm2 = state.totalAreaM2 * 10000;
    if (state.areaRatio === "fixed") {
      if (!(state.fixedWidthCm > 0)) return null;
      return { widthCm: state.fixedWidthCm, heightCm: areaCm2 / state.fixedWidthCm };
    }
    const ratios = { "4:3": 4 / 3, "1:1": 1, "3:4": 3 / 4, "16:9": 16 / 9 };
    const ratio = ratios[state.areaRatio] || 1;
    return {
      widthCm: Math.sqrt(areaCm2 * ratio),
      heightCm: Math.sqrt(areaCm2 / ratio),
    };
  }

  function getResolvedMarginsCm() {
    let leftMm = 0;
    let rightMm = 0;
    let topMm = 0;
    let bottomMm = 0;
    if (state.marginPreset === "standard_4476") {
      leftMm = 4;
      rightMm = 4;
      topMm = 7;
      bottomMm = 6;
    } else if (state.marginPreset === "custom") {
      leftMm = Math.min(50, Math.max(0, state.marginLeftMm || 0));
      rightMm = Math.min(50, Math.max(0, state.marginRightMm || 0));
      topMm = Math.min(50, Math.max(0, state.marginTopMm || 0));
      bottomMm = Math.min(50, Math.max(0, state.marginBottomMm || 0));
    }
    return {
      leftCm: leftMm / 10,
      rightCm: rightMm / 10,
      topCm: topMm / 10,
      bottomCm: bottomMm / 10,
      hasAny: leftMm > 0 || rightMm > 0 || topMm > 0 || bottomMm > 0,
      leftMm,
      rightMm,
      topMm,
      bottomMm,
    };
  }

  function computeGrid(totalW, totalH, orientation, overlap, margins) {
    const sheetW = orientation === "portrait" ? A3_SHORT_CM : A3_LONG_CM;
    const sheetH = orientation === "portrait" ? A3_LONG_CM : A3_SHORT_CM;
    const printableW = Math.max(5, sheetW - margins.leftCm - margins.rightCm);
    const printableH = Math.max(5, sheetH - margins.topCm - margins.bottomCm);
    const stepX = Math.max(1, printableW - overlap);
    const stepY = Math.max(1, printableH - overlap);
    const eps = 1e-6;
    const cols = totalW <= printableW + eps ? 1 : 1 + Math.ceil((totalW - printableW - eps) / stepX);
    const rows = totalH <= printableH + eps ? 1 : 1 + Math.ceil((totalH - printableH - eps) / stepY);
    const coveredW = printableW + (cols - 1) * stepX;
    const coveredH = printableH + (rows - 1) * stepY;
    return {
      orientation,
      sheetWidthCm: sheetW,
      sheetHeightCm: sheetH,
      printableWidthCm: printableW,
      printableHeightCm: printableH,
      columns: cols,
      rows,
      totalSheets: cols * rows,
      coveredWidthCm: coveredW,
      coveredHeightCm: coveredH,
      coveredAreaCm2: coveredW * coveredH,
      stepX,
      stepY,
    };
  }

  function computeTilingPlan() {
    const img = state.textureImg;
    const dims = resolveTargetDimensions();
    if (!img || !dims || !(state.tileHeightCm > 0)) return null;

    const overlap = Math.min(5, Math.max(0, state.overlapCm));
    const margins = getResolvedMarginsCm();
    const aspect = img.naturalWidth / img.naturalHeight;
    const tileWidthCm = state.tileHeightCm * aspect;

    const portrait = computeGrid(dims.widthCm, dims.heightCm, "portrait", overlap, margins);
    const landscape = computeGrid(dims.widthCm, dims.heightCm, "landscape", overlap, margins);

    let chosen;
    if (state.orientation === "portrait") chosen = portrait;
    else if (state.orientation === "landscape") chosen = landscape;
    else {
      if (landscape.totalSheets < portrait.totalSheets) chosen = landscape;
      else if (portrait.totalSheets < landscape.totalSheets) chosen = portrait;
      else chosen = landscape.coveredAreaCm2 < portrait.coveredAreaCm2 ? landscape : portrait;
    }

    const sheets = [];
    let idx = 0;
    for (let r = 0; r < chosen.rows; r++) {
      const originY = r * chosen.stepY;
      const activeH = Math.max(0, Math.min(chosen.printableHeightCm, dims.heightCm - originY));
      for (let c = 0; c < chosen.columns; c++) {
        const originX = c * chosen.stepX;
        const activeW = Math.max(0, Math.min(chosen.printableWidthCm, dims.widthCm - originX));
        sheets.push({
          index: idx++,
          col: c,
          row: r,
          code: `${colLabel(c)}${r + 1}`,
          originXCm: originX,
          originYCm: originY,
          activeWidthCm: activeW,
          activeHeightCm: activeH,
        });
      }
    }

    const effectiveDpi = Math.max(1, Math.round(img.naturalHeight / (state.tileHeightCm / CM_PER_INCH)));
    return {
      tileHeightCm: state.tileHeightCm,
      tileWidthCm,
      totalWidthCm: dims.widthCm,
      totalHeightCm: dims.heightCm,
      totalAreaM2: (dims.widthCm * dims.heightCm) / 10000,
      effectiveOrientation: chosen.orientation,
      sheetWidthCm: chosen.sheetWidthCm,
      sheetHeightCm: chosen.sheetHeightCm,
      marginLeftCm: margins.leftCm,
      marginRightCm: margins.rightCm,
      marginTopCm: margins.topCm,
      marginBottomCm: margins.bottomCm,
      printableWidthCm: chosen.printableWidthCm,
      printableHeightCm: chosen.printableHeightCm,
      overlapCm: overlap,
      columns: chosen.columns,
      rows: chosen.rows,
      totalSheets: chosen.totalSheets,
      coveredWidthCm: chosen.coveredWidthCm,
      coveredHeightCm: chosen.coveredHeightCm,
      repeatsX: dims.widthCm / tileWidthCm,
      repeatsY: dims.heightCm / state.tileHeightCm,
      effectiveDpi,
      sheets,
    };
  }

  function renderSeamlessPreview() {
    const canvas = els.seamlessCanvas;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width * window.devicePixelRatio));
    const h = Math.max(140, Math.round(rect.height * window.devicePixelRatio));
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);

    const img = state.textureImg;
    if (!img) return;
    const tileH = h / 2;
    const tileW = tileH * (img.naturalWidth / img.naturalHeight);
    const pattern = ctx.createPattern(img, "repeat");
    if (pattern && typeof DOMMatrix !== "undefined") {
      pattern.setTransform(new DOMMatrix().scale(tileW / img.naturalWidth, tileH / img.naturalHeight));
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function renderAssemblyPreview() {
    const canvas = els.assemblyCanvas;
    const plan = state.plan;
    const img = state.textureImg;
    if (!plan || !img) return;

    const maxW = 720;
    const maxH = 480;
    const ratio = plan.coveredWidthCm / plan.coveredHeightCm;
    let cw = maxW;
    let ch = Math.round(cw / ratio);
    if (ch > maxH) {
      ch = maxH;
      cw = Math.round(ch * ratio);
    }
    canvas.width = Math.max(160, cw);
    canvas.height = Math.max(160, ch);

    const ctx = canvas.getContext("2d");
    const pxPerCmX = canvas.width / plan.coveredWidthCm;
    const pxPerCmY = canvas.height / plan.coveredHeightCm;
    const activeW = Math.min(canvas.width, plan.totalWidthCm * pxPerCmX);
    const activeH = Math.min(canvas.height, plan.totalHeightCm * pxPerCmY);

    ctx.fillStyle = "#eae4d7";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw tiled seamless texture clipped to target area
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, activeW, activeH);
    ctx.clip();
    const pattern = ctx.createPattern(img, "repeat");
    if (pattern && typeof DOMMatrix !== "undefined") {
      const tileWPx = plan.tileWidthCm * pxPerCmX;
      const tileHPx = plan.tileHeightCm * pxPerCmY;
      pattern.setTransform(new DOMMatrix().scale(tileWPx / img.naturalWidth, tileHPx / img.naturalHeight));
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, activeW, activeH);
    }
    ctx.restore();

    // Target area border
    ctx.strokeStyle = "#d6512b";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, activeW, activeH);

    // Draw A3 printable zones grid
    for (const sheet of plan.sheets) {
      const left = sheet.originXCm * pxPerCmX;
      const top = sheet.originYCm * pxPerCmY;
      const w = plan.printableWidthCm * pxPerCmX;
      const h = plan.printableHeightCm * pxPerCmY;

      if (plan.overlapCm > 0) {
        ctx.fillStyle = "rgba(30, 80, 226, 0.14)";
        if (sheet.col > 0) ctx.fillRect(left, top, plan.overlapCm * pxPerCmX, h);
        if (sheet.row > 0) ctx.fillRect(left, top, w, plan.overlapCm * pxPerCmY);
      }

      ctx.save();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(left, top, w, h);

      ctx.strokeStyle = "#1e50e2";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(left, top, w, h);
      ctx.restore();

      if (plan.totalSheets <= 36 && w > 30 && h > 24) {
        const fontSize = Math.max(10, Math.min(14, Math.round(Math.min(w, h) * 0.2)));
        ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
        const metrics = ctx.measureText(sheet.code);
        const pw = metrics.width + 10;
        const ph = fontSize + 7;
        const px = left + (w - pw) / 2;
        const py = top + (h - ph) / 2;
        ctx.fillStyle = "rgba(22, 25, 34, 0.82)";
        ctx.beginPath();
        ctx.roundRect(px, py, pw, ph, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.textBaseline = "middle";
        ctx.fillText(sheet.code, px + 5, py + ph / 2 + 0.5);
      }
    }
  }

  function renderSingleSheetToCanvas(canvas, plan, sheet, targetW, targetH, includeMarks) {
    const img = state.textureImg;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetW, targetH);

    const pxPerCmX = targetW / plan.sheetWidthCm;
    const pxPerCmY = targetH / plan.sheetHeightCm;
    const mLeftPx = plan.marginLeftCm * pxPerCmX;
    const mTopPx = plan.marginTopCm * pxPerCmY;
    const printableWPx = plan.printableWidthCm * pxPerCmX;
    const printableHPx = plan.printableHeightCm * pxPerCmY;
    const activeW = Math.min(printableWPx, sheet.activeWidthCm * pxPerCmX);
    const activeH = Math.min(printableHPx, sheet.activeHeightCm * pxPerCmY);

    if (activeW > 0 && activeH > 0) {
      const tileWPx = plan.tileWidthCm * pxPerCmX;
      const tileHPx = plan.tileHeightCm * pxPerCmY;
      const offsetX = mLeftPx - sheet.originXCm * pxPerCmX;
      const offsetY = mTopPx - sheet.originYCm * pxPerCmY;

      const pattern = ctx.createPattern(img, "repeat");
      if (pattern && typeof DOMMatrix !== "undefined") {
        const matrix = new DOMMatrix()
          .translate(offsetX, offsetY)
          .scale(tileWPx / img.naturalWidth, tileHPx / img.naturalHeight);
        pattern.setTransform(matrix);
        ctx.fillStyle = pattern;
        ctx.fillRect(mLeftPx, mTopPx, activeW, activeH);
      }
    }

    if (!includeMarks) return;

    const rightEdge = mLeftPx + activeW;
    const bottomEdge = mTopPx + activeH;
    const hasPrinterMargins =
      plan.marginLeftCm > 0 || plan.marginRightCm > 0 || plan.marginTopCm > 0 || plan.marginBottomCm > 0;

    // Trim outline if sheet is partially used or has white printer margins to cut away
    if (hasPrinterMargins || activeW < printableWPx - 1 || activeH < printableHPx - 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(214, 81, 43, 0.85)";
      ctx.lineWidth = Math.max(1.5, targetW / 450);
      ctx.setLineDash([targetW / 70, targetW / 100]);
      ctx.strokeRect(mLeftPx, mTopPx, activeW, activeH);
      ctx.restore();
    }

    // Overlap guide lines
    if (plan.overlapCm > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(30, 80, 226, 0.72)";
      ctx.lineWidth = Math.max(1.2, targetW / 500);
      ctx.setLineDash([targetW / 90, targetW / 110]);
      if (sheet.col < plan.columns - 1) {
        const x = mLeftPx + printableWPx - plan.overlapCm * pxPerCmX;
        if (x > mLeftPx && x < rightEdge) {
          ctx.beginPath();
          ctx.moveTo(x, mTopPx);
          ctx.lineTo(x, bottomEdge);
          ctx.stroke();
        }
      }
      if (sheet.row < plan.rows - 1) {
        const y = mTopPx + printableHPx - plan.overlapCm * pxPerCmY;
        if (y > mTopPx && y < bottomEdge) {
          ctx.beginPath();
          ctx.moveTo(mLeftPx, y);
          ctx.lineTo(rightEdge, y);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Corner crop marks inside printable active region
    const markLen = targetW * 0.028;
    const inset = targetW * 0.012;
    const corners = [
      [mLeftPx + inset, mTopPx + inset, 1, 1],
      [rightEdge - inset, mTopPx + inset, -1, 1],
      [mLeftPx + inset, bottomEdge - inset, 1, -1],
      [rightEdge - inset, bottomEdge - inset, -1, -1],
    ];
    for (const [x, y, dx, dy] of corners) {
      ctx.strokeStyle = "rgba(255,255,255,0.75)";
      ctx.lineWidth = Math.max(2.6, targetW / 240);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * markLen, y);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + dy * markLen);
      ctx.stroke();

      ctx.strokeStyle = "rgba(22,25,34,0.88)";
      ctx.lineWidth = Math.max(1.3, targetW / 460);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * markLen, y);
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + dy * markLen);
      ctx.stroke();
    }

    // Badge inside printable active region
    const label = `${sheet.code} • ${sheet.index + 1}/${plan.totalSheets} • ${formatFr(sheet.activeWidthCm, 1)}×${formatFr(sheet.activeHeightCm, 1)} cm`;
    const fontSize = Math.max(11, Math.min(34, Math.round(targetW * 0.018)));
    ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
    const tw = ctx.measureText(label).width;
    const padX = fontSize * 0.6;
    const padY = fontSize * 0.4;
    const bx = mLeftPx + inset * 1.4;
    const by = mTopPx + inset * 1.4;
    ctx.fillStyle = "rgba(22, 25, 34, 0.82)";
    ctx.beginPath();
    ctx.roundRect(bx, by, tw + padX * 2, fontSize + padY * 2, fontSize * 0.35);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.fillText(label, bx + padX, by + (fontSize + padY * 2) / 2);
  }

  function updateUI() {
    state.plan = computeTilingPlan();
    const plan = state.plan;

    // Texture labels
    if (state.textureImg) {
      els.textureNameLabel.textContent = state.textureName;
      els.textureDimsLabel.textContent = `${state.textureImg.naturalWidth} × ${state.textureImg.naturalHeight} px • Répétition 2×2`;
    }

    if (state.surfaceMode === "area") {
      const dims = resolveTargetDimensions();
      els.computedDimsLabel.textContent = dims
        ? `Dimensions calculées : ${formatFr(dims.widthCm, 1)} × ${formatFr(dims.heightCm, 1)} cm`
        : "Entrez une surface valide";
    }

    const orientLabels = { auto: "Auto", portrait: "Portrait", landscape: "Paysage" };
    const overlapStr = state.overlapCm === 0 ? "0 cm" : `${formatFr(state.overlapCm, 1)} cm`;
    const margins = getResolvedMarginsCm();
    const marginBadge = margins.hasAny
      ? ` • Marges ${margins.leftMm}/${margins.rightMm}/${margins.topMm}/${margins.bottomMm} mm`
      : "";
    els.optionsSummaryText.textContent = `${orientLabels[state.orientation]} • Collage ${overlapStr}${marginBadge} • ${state.dpi} PPP`;

    if (plan) {
      els.printableAreaNote.textContent = `Zone imprimable utile : ${formatFr(plan.printableWidthCm, 1)} × ${formatFr(plan.printableHeightCm, 1)} cm par A3`;
      const orientText = plan.effectiveOrientation === "portrait" ? "Portrait" : "Paysage";
      const sheetWord = plan.totalSheets > 1 ? "feuilles" : "feuille";
      const reqWord = plan.totalSheets > 1 ? "requises" : "requise";

      els.topSummaryText.textContent = `${plan.totalSheets} A3 • ${formatFr(plan.totalAreaM2, 2)} m²`;
      els.heroSheetCount.textContent = `${plan.totalSheets} ${sheetWord} A3 ${reqWord}`;
      els.heroSheetDetails.textContent = `Grille ${plan.columns} × ${plan.rows} (${orientText}) • ${formatFr(plan.totalAreaM2, 2)} m²`;
      els.heroGridBadge.textContent = `${plan.columns}×${plan.rows}`;

      els.tileWidthSummary.textContent = `Largeur proportionnelle : ${formatFr(plan.tileWidthCm, 1)} cm • ${formatFr(plan.repeatsX, 1)} × ${formatFr(plan.repeatsY, 1)} motifs`;

      let qClass = "quality-excellent";
      let qText = "Excellente";
      if (plan.effectiveDpi < 100) {
        qClass = "quality-low";
        qText = "Basse";
      } else if (plan.effectiveDpi < 200) {
        qClass = "quality-good";
        qText = "Correcte";
      }
      els.dpiQualityBadge.className = `quality-badge ${qClass}`;
      els.dpiQualityBadge.textContent = `${qText} • ${plan.effectiveDpi} PPP`;

      els.planGridBadge.textContent = `${plan.columns} col × ${plan.rows} lig = ${plan.totalSheets} A3`;
      els.planOrientLabel.textContent = plan.effectiveOrientation === "portrait"
        ? "A3 Portrait (29,7×42)"
        : "A3 Paysage (42×29,7)";
      els.metricZone.textContent = `${Math.round(plan.totalWidthCm)} × ${Math.round(plan.totalHeightCm)} cm`;
      els.metricArea.textContent = `${formatFr(plan.totalAreaM2, 2)} m²`;
      els.metricRepeats.textContent = `${formatFr(plan.repeatsX, 1)} × ${formatFr(plan.repeatsY, 1)}`;
    } else {
      els.topSummaryText.textContent = "Incomplet";
      els.heroSheetCount.textContent = "Paramètres incomplets";
      els.heroSheetDetails.textContent = "Vérifiez la hauteur du motif et la surface";
      els.heroGridBadge.textContent = "—";
    }

    const canExport = Boolean(plan && !state.isExporting);
    els.exportPdfBtn.disabled = !canExport;
    els.exportZipPngBtn.disabled = !canExport;
    els.exportZipJpgBtn.disabled = !canExport;

    renderSeamlessPreview();
    renderAssemblyPreview();
  }

  function loadImageFromSrc(src, name, sampleId = null) {
    const img = new Image();
    img.onload = () => {
      state.textureImg = img;
      state.textureName = name;
      state.textureSampleId = sampleId;
      document.querySelectorAll(".sample-tile").forEach((el) => {
        el.classList.toggle("active", el.dataset.sampleId === sampleId);
      });
      updateUI();
    };
    img.src = src;
  }

  function handleUploadedFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const cleanName = file.name.replace(/\.[^/.]+$/, "") || "Texture importée";
      loadImageFromSrc(reader.result, cleanName, null);
    };
    reader.readAsDataURL(file);
  }

  function buildSampleGrid() {
    SAMPLE_TEXTURES.forEach((sample) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-tile" + (sample.id === state.textureSampleId ? " active" : "");
      btn.dataset.sampleId = sample.id;

      const img = document.createElement("img");
      img.src = sample.src;
      img.alt = sample.name;

      const span = document.createElement("span");
      span.textContent = sample.name;

      btn.appendChild(img);
      btn.appendChild(span);
      btn.addEventListener("click", () => loadImageFromSrc(sample.src, sample.name, sample.id));
      els.sampleGrid.appendChild(btn);
    });
  }

  function setMobileTab(tab) {
    document.body.setAttribute("data-mobile-tab", tab);
    document.querySelectorAll(".mobile-tab").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });
    if (tab !== "plan") {
      setLeftTab(tab);
    }
    requestAnimationFrame(() => {
      renderSeamlessPreview();
      renderAssemblyPreview();
    });
  }

  function setLeftTab(tab) {
    document.querySelectorAll(".step-switch-btn").forEach((b) => {
      const active = b.dataset.leftTab === tab;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    document.getElementById("panelTexture").classList.toggle("active", tab === "texture");
    document.getElementById("panelSurface").classList.toggle("active", tab === "surface");
  }

  function openSheetModal(index) {
    const plan = state.plan;
    if (!plan || !plan.sheets[index]) return;
    state.inspectedIndex = index;
    const sheet = plan.sheets[index];

    els.modalSheetTitle.textContent = `Feuille A3 • ${sheet.code}`;
    els.modalSheetSubtitle.textContent = `Page ${index + 1}/${plan.totalSheets} • Zone active : ${formatFr(sheet.activeWidthCm, 1)} × ${formatFr(sheet.activeHeightCm, 1)} cm`;
    els.modalCounter.textContent = `${index + 1} / ${plan.totalSheets}`;
    els.prevSheetBtn.disabled = index === 0;
    els.nextSheetBtn.disabled = index === plan.sheets.length - 1;

    const isPortrait = plan.effectiveOrientation === "portrait";
    const longPx = 1100;
    const targetW = isPortrait ? Math.round(longPx * (plan.sheetWidthCm / plan.sheetHeightCm)) : longPx;
    const targetH = isPortrait ? longPx : Math.round(longPx * (plan.sheetHeightCm / plan.sheetWidthCm));
    renderSingleSheetToCanvas(els.singleSheetCanvas, plan, sheet, targetW, targetH, state.showCutMarks);

    els.sheetModal.classList.remove("hidden");
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function canvasToBlob(canvas, mime, quality) {
    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), mime, quality);
    });
  }

  async function runExport(mode) {
    const plan = state.plan;
    if (!plan || !state.textureImg || state.isExporting) return;
    if (plan.totalSheets > 150) {
      alert(`Le projet demande ${plan.totalSheets} feuilles A3 (limite navigateur : 150 feuilles). Réduisez la surface ou augmentez la taille.`);
      return;
    }

    state.isExporting = true;
    updateUI();
    els.exportProgressBox.classList.remove("hidden");

    const pxPerCm = state.dpi / CM_PER_INCH;
    const sheetPxW = Math.max(100, Math.round(plan.sheetWidthCm * pxPerCm));
    const sheetPxH = Math.max(100, Math.round(plan.sheetHeightCm * pxPerCm));
    const offscreen = document.createElement("canvas");

    try {
      if (mode === "pdf") {
        const { jsPDF } = window.jspdf;
        const pdfOrient = plan.effectiveOrientation === "portrait" ? "p" : "l";
        const pdf = new jsPDF({
          orientation: pdfOrient,
          unit: "mm",
          format: "a3",
          compress: true,
        });
        const pageWmm = plan.effectiveOrientation === "portrait" ? 297 : 420;
        const pageHmm = plan.effectiveOrientation === "portrait" ? 420 : 297;

        for (let i = 0; i < plan.sheets.length; i++) {
          const sheet = plan.sheets[i];
          els.exportProgressLabel.textContent = `Rendu PDF — Feuille ${sheet.code}`;
          els.exportProgressCount.textContent = `${i + 1} / ${plan.totalSheets}`;
          els.exportProgressFill.style.width = `${Math.round(((i + 1) / plan.totalSheets) * 100)}%`;
          await new Promise((r) => setTimeout(r, 0));

          renderSingleSheetToCanvas(offscreen, plan, sheet, sheetPxW, sheetPxH, state.showCutMarks);
          const dataUrl = offscreen.toDataURL("image/jpeg", 0.94);
          if (i > 0) pdf.addPage("a3", pdfOrient);
          pdf.addImage(dataUrl, "JPEG", 0, 0, pageWmm, pageHmm);
        }

        pdf.save(`AtelierA3_${plan.columns}x${plan.rows}_${state.dpi}ppp.pdf`);
      } else {
        const isPng = mode === "zip-png";
        const mime = isPng ? "image/png" : "image/jpeg";
        const ext = isPng ? "png" : "jpg";
        const zip = new window.JSZip();
        const folder = zip.folder(`AtelierA3_${plan.columns}x${plan.rows}`);

        for (let i = 0; i < plan.sheets.length; i++) {
          const sheet = plan.sheets[i];
          els.exportProgressLabel.textContent = `Rendu ${ext.toUpperCase()} — Feuille ${sheet.code}`;
          els.exportProgressCount.textContent = `${i + 1} / ${plan.totalSheets}`;
          els.exportProgressFill.style.width = `${Math.round(((i + 1) / plan.totalSheets) * 90)}%`;
          await new Promise((r) => setTimeout(r, 0));

          renderSingleSheetToCanvas(offscreen, plan, sheet, sheetPxW, sheetPxH, state.showCutMarks);
          const blob = await canvasToBlob(offscreen, mime, 0.94);
          const num = String(i + 1).padStart(2, "0");
          folder.file(`AtelierA3_${num}_${sheet.code}.${ext}`, blob);
        }

        els.exportProgressLabel.textContent = "Compression de l'archive ZIP…";
        els.exportProgressFill.style.width = "100%";
        const zipBlob = await zip.generateAsync({ type: "blob" });
        downloadBlob(zipBlob, `AtelierA3_${ext.toUpperCase()}_${plan.columns}x${plan.rows}_${state.dpi}ppp.zip`);
      }
    } catch (err) {
      alert("Erreur lors de l'export : " + (err && err.message ? err.message : err));
    } finally {
      offscreen.width = 1;
      offscreen.height = 1;
      state.isExporting = false;
      els.exportProgressBox.classList.add("hidden");
      els.exportProgressFill.style.width = "0%";
      updateUI();
    }
  }

  function wireEvents() {
    document.querySelectorAll(".mobile-tab").forEach((btn) => {
      btn.addEventListener("click", () => setMobileTab(btn.dataset.tab));
    });
    document.querySelectorAll(".step-switch-btn").forEach((btn) => {
      btn.addEventListener("click", () => setLeftTab(btn.dataset.leftTab));
    });
    els.topSummaryPill.addEventListener("click", () => setMobileTab("plan"));
    document.getElementById("nextToSurfaceBtn").addEventListener("click", () => setMobileTab("surface"));
    document.getElementById("nextToPlanBtn").addEventListener("click", () => setMobileTab("plan"));

    els.fileInput.addEventListener("change", (e) => handleUploadedFile(e.target.files[0]));
    els.dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      els.dropzone.classList.add("drag-over");
    });
    els.dropzone.addEventListener("dragleave", () => els.dropzone.classList.remove("drag-over"));
    els.dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      els.dropzone.classList.remove("drag-over");
      handleUploadedFile(e.dataTransfer.files[0]);
    });

    const syncTileHeight = (val) => {
      state.tileHeightCm = val;
      els.tileHeightInput.value = val;
      els.tileHeightSlider.value = Math.min(150, Math.max(5, Math.round(val)));
      els.tileHeightChips.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("active", Number(c.dataset.height) === val);
      });
      updateUI();
    };

    els.tileHeightInput.addEventListener("input", () => {
      const v = parseFloat(els.tileHeightInput.value);
      state.tileHeightCm = Number.isFinite(v) && v > 0 ? v : 0;
      if (state.tileHeightCm > 0) {
        els.tileHeightSlider.value = Math.min(150, Math.max(5, Math.round(state.tileHeightCm)));
      }
      els.tileHeightChips.querySelectorAll(".chip").forEach((c) => {
        c.classList.toggle("active", Number(c.dataset.height) === state.tileHeightCm);
      });
      updateUI();
    });
    els.tileHeightSlider.addEventListener("input", () => syncTileHeight(Number(els.tileHeightSlider.value)));
    els.tileHeightChips.querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => syncTileHeight(Number(c.dataset.height)));
    });

    // Surface mode
    document.querySelectorAll("[data-surface-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.surfaceMode;
        if (mode === "area" && state.surfaceMode === "dimensions") {
          const dims = resolveTargetDimensions();
          if (dims) {
            state.totalAreaM2 = Number(((dims.widthCm * dims.heightCm) / 10000).toFixed(2));
            els.totalAreaInput.value = state.totalAreaM2;
          }
        } else if (mode === "dimensions" && state.surfaceMode === "area") {
          const dims = resolveTargetDimensions();
          if (dims) {
            state.totalWidthCm = Math.round(dims.widthCm);
            state.totalHeightCm = Math.round(dims.heightCm);
            els.totalWidthInput.value = state.totalWidthCm;
            els.totalHeightInput.value = state.totalHeightCm;
          }
        }
        state.surfaceMode = mode;
        document.querySelectorAll("[data-surface-mode]").forEach((b) => b.classList.toggle("active", b.dataset.surfaceMode === mode));
        els.modeDimensionsBox.classList.toggle("hidden", mode !== "dimensions");
        els.modeAreaBox.classList.toggle("hidden", mode !== "area");
        updateUI();
      });
    });

    els.totalWidthInput.addEventListener("input", () => {
      state.totalWidthCm = parseFloat(els.totalWidthInput.value) || 0;
      updateUI();
    });
    els.totalHeightInput.addEventListener("input", () => {
      state.totalHeightCm = parseFloat(els.totalHeightInput.value) || 0;
      updateUI();
    });
    els.surfacePresetChips.querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => {
        state.totalWidthCm = Number(c.dataset.w);
        state.totalHeightCm = Number(c.dataset.h);
        els.totalWidthInput.value = state.totalWidthCm;
        els.totalHeightInput.value = state.totalHeightCm;
        els.surfacePresetChips.querySelectorAll(".chip").forEach((b) => b.classList.toggle("active", b === c));
        updateUI();
      });
    });

    els.totalAreaInput.addEventListener("input", () => {
      state.totalAreaM2 = parseFloat(els.totalAreaInput.value) || 0;
      updateUI();
    });
    els.areaRatioChips.querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => {
        state.areaRatio = c.dataset.ratio;
        els.areaRatioChips.querySelectorAll(".chip").forEach((b) => b.classList.toggle("active", b === c));
        els.fixedWidthBox.classList.toggle("hidden", state.areaRatio !== "fixed");
        updateUI();
      });
    });
    els.fixedWidthInput.addEventListener("input", () => {
      state.fixedWidthCm = parseFloat(els.fixedWidthInput.value) || 0;
      updateUI();
    });

    // Options accordion
    els.toggleOptionsBtn.addEventListener("click", () => {
      const open = els.advancedOptionsBody.classList.toggle("hidden") === false;
      els.toggleOptionsBtn.setAttribute("aria-expanded", open ? "true" : "false");
      els.optionsChevron.textContent = open ? "▴" : "▾";
    });

    els.orientationSegmented.querySelectorAll(".seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.orientation = b.dataset.orient;
        els.orientationSegmented.querySelectorAll(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        updateUI();
      });
    });

    els.marginPresetChips.querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => {
        state.marginPreset = c.dataset.marginPreset;
        if (state.marginPreset === "standard_4476") {
          state.marginLeftMm = 4;
          state.marginRightMm = 4;
          state.marginTopMm = 7;
          state.marginBottomMm = 6;
        } else if (state.marginPreset === "custom") {
          state.marginLeftMm = parseFloat(els.marginLeftInput.value) || 0;
          state.marginRightMm = parseFloat(els.marginRightInput.value) || 0;
          state.marginTopMm = parseFloat(els.marginTopInput.value) || 0;
          state.marginBottomMm = parseFloat(els.marginBottomInput.value) || 0;
        }
        els.marginPresetChips.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
        els.customMarginsBox.classList.toggle("hidden", state.marginPreset !== "custom");
        updateUI();
      });
    });

    const wireCustomMargin = (inputEl, key) => {
      inputEl.addEventListener("input", () => {
        const v = parseFloat(inputEl.value);
        state[key] = Number.isFinite(v) && v >= 0 ? Math.min(50, v) : 0;
        updateUI();
      });
    };
    wireCustomMargin(els.marginLeftInput, "marginLeftMm");
    wireCustomMargin(els.marginRightInput, "marginRightMm");
    wireCustomMargin(els.marginTopInput, "marginTopMm");
    wireCustomMargin(els.marginBottomInput, "marginBottomMm");

    els.overlapChips.querySelectorAll(".chip").forEach((c) => {
      c.addEventListener("click", () => {
        state.overlapCm = Number(c.dataset.overlap);
        els.overlapChips.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
        updateUI();
      });
    });

    els.cutMarksToggle.addEventListener("change", () => {
      state.showCutMarks = els.cutMarksToggle.checked;
      updateUI();
    });

    els.qualitySegmented.querySelectorAll(".seg-btn").forEach((b) => {
      b.addEventListener("click", () => {
        state.dpi = Number(b.dataset.dpi);
        els.qualitySegmented.querySelectorAll(".seg-btn").forEach((x) => x.classList.toggle("active", x === b));
        updateUI();
      });
    });

    // Interactive sheet click on assembly canvas
    els.assemblyCanvas.addEventListener("click", (e) => {
      const plan = state.plan;
      if (!plan) return;
      const rect = els.assemblyCanvas.getBoundingClientRect();
      const xCm = ((e.clientX - rect.left) / rect.width) * plan.coveredWidthCm;
      const yCm = ((e.clientY - rect.top) / rect.height) * plan.coveredHeightCm;
      let hit = null;
      for (const s of plan.sheets) {
        if (xCm >= s.originXCm && xCm <= s.originXCm + plan.printableWidthCm && yCm >= s.originYCm && yCm <= s.originYCm + plan.printableHeightCm) {
          hit = s;
        }
      }
      if (hit) openSheetModal(hit.index);
    });

    els.closeModalBtn.addEventListener("click", () => els.sheetModal.classList.add("hidden"));
    els.sheetModal.addEventListener("click", (e) => {
      if (e.target === els.sheetModal) els.sheetModal.classList.add("hidden");
    });
    els.prevSheetBtn.addEventListener("click", () => {
      if (state.inspectedIndex > 0) openSheetModal(state.inspectedIndex - 1);
    });
    els.nextSheetBtn.addEventListener("click", () => {
      if (state.plan && state.inspectedIndex < state.plan.sheets.length - 1) {
        openSheetModal(state.inspectedIndex + 1);
      }
    });

    els.exportPdfBtn.addEventListener("click", () => runExport("pdf"));
    els.exportZipPngBtn.addEventListener("click", () => runExport("zip-png"));
    els.exportZipJpgBtn.addEventListener("click", () => runExport("zip-jpg"));

    window.addEventListener("resize", () => {
      renderSeamlessPreview();
      renderAssemblyPreview();
    });
  }

  buildSampleGrid();
  wireEvents();
  loadImageFromSrc(SAMPLE_TEXTURES[0].src, SAMPLE_TEXTURES[0].name, SAMPLE_TEXTURES[0].id);
})();
