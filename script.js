(() => {
  'use strict';

  const STORAGE_KEY = 'rust-print-workspace-v1';
  const DEFAULT_SIZE = 128;
  const ALLOWED_SIZES = new Set([32, 64, 96, 128]);
  const MAX_HISTORY = 24;
  const $ = (selector) => document.querySelector(selector);

  const ui = {
    saveIndicator: $('#saveIndicator'), saveText: $('#saveText'),
    importButton: $('#importButton'), imageInput: $('#imageInput'), imageInfo: $('#imageInfo'),
    imageName: $('#imageName'), imageDimensions: $('#imageDimensions'), imageOptions: $('#imageOptions'),
    removeImageButton: $('#removeImageButton'), fitMode: $('#fitMode'), paletteLimit: $('#paletteLimit'),
    ditherToggle: $('#ditherToggle'), gridSize: $('#gridSize'), paletteFieldRow: $('#paletteFieldRow'),
    algorithmNote: $('#algorithmNote'),
    toolButtons: [...document.querySelectorAll('[data-tool]')], toolHint: $('#toolHint'),
    brushSize: $('#brushSize'), brushSizeValue: $('#brushSizeValue'),
    colorModeButtons: [...document.querySelectorAll('[data-color-mode]')],
    hexColorControls: $('#hexColorControls'), monoColorStatus: $('#monoColorStatus'), monoSwatch: $('#monoSwatch'),
    paletteHeadingText: $('#paletteHeadingText'),
    colorForm: $('#colorForm'), hexInput: $('#hexInput'), hexError: $('#hexError'),
    colorSwatch: $('#colorSwatch'), currentHex: $('#currentHex'), palette: $('#palette'),
    gridToggle: $('#gridToggle'), canvas: $('#paintCanvas'), canvasFrame: $('.canvas-frame'),
    boardStage: $('#dropTarget'), dropMessage: $('#dropMessage'), emptyHint: $('#emptyHint'),
    resolutionLabel: $('#resolutionLabel'), coordinateLabel: $('#coordinateLabel'),
    placeAtButton: $('#placeAtButton'), filledCount: $('#filledCount'), colorCount: $('#colorCount'),
    progressPercent: $('#progressPercent'), undoButton: $('#undoButton'), redoButton: $('#redoButton'),
    boardUndoButton: $('#boardUndoButton'), clearButton: $('#clearButton'), exportButton: $('#exportButton'),
    reportButton: $('#reportButton'), boardReportButton: $('#boardReportButton'), reportShortcut: $('#reportShortcut'),
    reportDialog: $('#reportDialog'), closeReportButton: $('#closeReportButton'), closeReportFooter: $('#closeReportFooter'),
    reportSummary: $('#reportSummary'), reportProgressLabel: $('#reportProgressLabel'),
    reportProgressBar: $('#reportProgressBar'), activityList: $('#activityList'),
    downloadReportButton: $('#downloadReportButton'), toast: $('#toast')
  };

  function validGridSize(value) {
    const parsed = Number(value);
    return ALLOWED_SIZES.has(parsed) ? parsed : DEFAULT_SIZE;
  }

  function normalizeHex(value) {
    let hex = String(value ?? '').trim().replace(/^#/, '').replace(/\s/g, '').toUpperCase();
    if (/^[0-9A-F]{3}$/.test(hex)) hex = [...hex].map((character) => character + character).join('');
    return /^[0-9A-F]{6}$/.test(hex) ? `#${hex}` : null;
  }

  function normalizePixelColor(value) {
    if (typeof value !== 'string') return null;
    const hex = value.trim().replace(/^#/, '').toUpperCase();
    if (/^[0-9A-F]{6}$/.test(hex)) return `#${hex}`;
    if (/^[0-9A-F]{8}$/.test(hex)) {
      const alpha = Number.parseInt(hex.slice(6), 16);
      if (alpha < 8) return null;
      return alpha === 255 ? `#${hex.slice(0, 6)}` : `#${hex}`;
    }
    return null;
  }

  function readSavedState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!saved || typeof saved !== 'object') return null;
      const size = validGridSize(saved.size);
      const source = Array.isArray(saved.pixels) ? saved.pixels : [];
      const pixels = Array.from({ length: size * size }, (_, index) => normalizePixelColor(source[index]));
      const events = Array.isArray(saved.activity) ? saved.activity.slice(0, 40).filter((event) => event && typeof event.message === 'string') : [];
      return {
        size,
        pixels,
        color: normalizeHex(saved.color) || '#E96B4B',
        brush: Math.max(1, Math.min(12, Number(saved.brush) || 1)),
        grid: saved.grid !== false,
        fitMode: saved.fitMode === 'cover' ? 'cover' : 'contain',
        paletteLimit: [0, 16, 32, 64, 128, 256].includes(Number(saved.paletteLimit)) ? Number(saved.paletteLimit) : 256,
        dither: saved.dither !== false,
        colorMode: saved.colorMode === 'mono' ? 'mono' : 'color',
        imageName: typeof saved.imageName === 'string' ? saved.imageName.slice(0, 180) : '',
        sourceDimensions: typeof saved.sourceDimensions === 'string' ? saved.sourceDimensions.slice(0, 60) : '',
        conversionInfo: typeof saved.conversionInfo === 'string' ? saved.conversionInfo.slice(0, 180) : '',
        activity: events.map((event) => ({ at: typeof event.at === 'string' ? event.at : new Date().toISOString(), message: event.message.slice(0, 220) }))
      };
    } catch (error) {
      console.warn('Не удалось загрузить рабочее поле', error);
      return null;
    }
  }

  const savedState = readSavedState();
  let gridSize = savedState?.size ?? DEFAULT_SIZE;
  let pixels = savedState?.pixels ?? Array(gridSize * gridSize).fill(null);
  let activeColor = savedState?.color ?? '#E96B4B';
  let brushSize = savedState?.brush ?? 1;
  let showGrid = savedState?.grid ?? true;
  let fitMode = savedState?.fitMode ?? 'contain';
  let paletteLimit = savedState?.paletteLimit ?? 256;
  let useDither = savedState?.dither ?? true;
  let colorMode = savedState?.colorMode ?? 'color';
  let sourceName = savedState?.imageName ?? '';
  let sourceDimensions = savedState?.sourceDimensions ?? '';
  let conversionInfo = savedState?.conversionInfo ?? '';
  let activity = savedState?.activity ?? [];
  let currentSourceFile = null;
  let activeTool = 'draw';
  let selectedCell = null;
  let hoverCell = null;
  let pointerDown = false;
  let lastCell = null;
  let strokeChanged = false;
  let strokeTouched = new Set();
  let history = [];
  let historyIndex = -1;
  let renderQueued = false;
  let saveTimer = null;
  let toastTimer = null;
  let importSequence = 0;

  function snapshot() {
    return { size: gridSize, pixels: pixels.slice() };
  }

  function updateHistoryButtons() {
    const canUndo = historyIndex > 0;
    const canRedo = historyIndex >= 0 && historyIndex < history.length - 1;
    ui.undoButton.disabled = !canUndo;
    ui.boardUndoButton.disabled = !canUndo;
    ui.redoButton.disabled = !canRedo;
  }

  function pushHistory() {
    if (historyIndex < history.length - 1) history = history.slice(0, historyIndex + 1);
    history.push(snapshot());
    if (history.length > MAX_HISTORY) history.shift();
    historyIndex = history.length - 1;
    updateHistoryButtons();
  }

  function updateSaveStatus(status) {
    ui.saveIndicator.classList.toggle('saving', status === 'saving');
    ui.saveIndicator.classList.toggle('error', status === 'error');
    ui.saveText.textContent = status === 'saving' ? 'Сохраняю…' : status === 'error' ? 'Не сохранено' : 'Локально · сохранено';
  }

  function updateColorModeUI() {
    const oneColor = colorMode === 'mono';
    ui.colorModeButtons.forEach((button) => {
      const active = button.dataset.colorMode === colorMode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    ui.hexColorControls.hidden = oneColor;
    ui.monoColorStatus.hidden = !oneColor;
    ui.paletteFieldRow.hidden = oneColor;
    ui.paletteHeadingText.textContent = oneColor ? 'Один цвет · выберите оттенок' : 'Быстрые цвета';
    ui.palette.setAttribute('aria-label', oneColor ? 'Выбрать единственный цвет рисунка' : 'Готовые цвета');
    ui.monoSwatch.style.backgroundColor = activeColor;
    ui.algorithmNote.textContent = oneColor
      ? 'Одноцветный шаблон: тёмные участки картинки становятся выбранным цветом, светлые — прозрачными. Дизеринг сохраняет полутона точками.'
      : 'Картинка уменьшается с сохранением пропорций, затем умный дизеринг распределяет цветовую ошибку по соседним пикселям.';
    document.body.classList.toggle('one-color-mode', oneColor);
  }

  function saveNow() {
    clearTimeout(saveTimer);
    const state = {
      size: gridSize,
      pixels,
      color: activeColor,
      brush: brushSize,
      grid: showGrid,
      fitMode,
      paletteLimit,
      dither: useDither,
      colorMode,
      imageName: sourceName,
      sourceDimensions,
      conversionInfo,
      activity: activity.slice(0, 40)
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      updateSaveStatus('saved');
    } catch (error) {
      console.warn('Не удалось сохранить рисунок', error);
      updateSaveStatus('error');
    }
  }

  function scheduleSave() {
    updateSaveStatus('saving');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 180);
  }

  function recordActivity(message) {
    activity.unshift({ at: new Date().toISOString(), message: String(message).slice(0, 220) });
    activity = activity.slice(0, 40);
    scheduleSave();
  }

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 2500);
  }

  function countStats() {
    let filled = 0;
    const colors = new Set();
    for (const pixel of pixels) {
      if (pixel) {
        filled += 1;
        colors.add(pixel);
      }
    }
    const total = gridSize * gridSize;
    return { filled, total, colors: colors.size, percent: total ? Math.round((filled / total) * 100) : 0 };
  }

  function updateImageInfo() {
    const hasSourceName = Boolean(sourceName);
    ui.imageInfo.hidden = !hasSourceName;
    ui.imageOptions.hidden = !currentSourceFile;
    if (hasSourceName) {
      ui.imageName.textContent = sourceName;
      const details = [sourceDimensions, conversionInfo].filter(Boolean).join(' · ');
      ui.imageDimensions.textContent = details || 'Импортировано в поле';
    }
  }

  function updateStats() {
    const stats = countStats();
    ui.filledCount.textContent = stats.filled.toLocaleString('ru-RU');
    ui.colorCount.textContent = stats.colors.toLocaleString('ru-RU');
    ui.progressPercent.textContent = `${stats.percent}%`;
    ui.resolutionLabel.textContent = `${gridSize} × ${gridSize}`;
    ui.emptyHint.hidden = stats.filled > 0;
    updateImageInfo();
    updateHistoryButtons();
    return stats;
  }

  function requestRender() {
    if (renderQueued) return;
    renderQueued = true;
    requestAnimationFrame(() => {
      renderQueued = false;
      renderCanvas();
    });
  }

  function renderCanvas() {
    const canvas = ui.canvas;
    const rect = canvas.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.max(1, Math.round(rect.width * dpr));
    const pixelHeight = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const ctx = canvas.getContext('2d', { alpha: true });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    const cellW = rect.width / gridSize;
    const cellH = rect.height / gridSize;

    for (let y = 0; y < gridSize; y += 1) {
      for (let x = 0; x < gridSize; x += 1) {
        const index = y * gridSize + x;
        const color = pixels[index];
        ctx.fillStyle = color || ((x + y) % 2 === 0 ? '#292c2d' : '#232627');
        ctx.fillRect(x * cellW, y * cellH, cellW + 0.25, cellH + 0.25);
      }
    }

    if (showGrid) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = gridSize > 96 ? 'rgba(10,11,11,.42)' : 'rgba(10,11,11,.58)';
      ctx.lineWidth = gridSize > 96 ? 0.55 : 0.7;
      for (let i = 0; i <= gridSize; i += 1) {
        const x = Math.round(i * cellW) + 0.5;
        const y = Math.round(i * cellH) + 0.5;
        ctx.moveTo(x, 0);
        ctx.lineTo(x, rect.height);
        ctx.moveTo(0, y);
        ctx.lineTo(rect.width, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (selectedCell) drawCellMarker(ctx, selectedCell, cellW, cellH, '#f6c05d', 2);
    if (hoverCell && !pointerDown) {
      const markerColor = activeTool === 'pick' ? '#f6c05d' : activeTool === 'erase' ? '#efefeb' : activeColor;
      drawCellMarker(ctx, hoverCell, cellW, cellH, markerColor, 1.25);
    }
  }

  function drawCellMarker(ctx, cell, cellW, cellH, color, lineWidth) {
    const left = cell.x * cellW;
    const top = cell.y * cellH;
    ctx.save();
    ctx.fillStyle = `${color}2b`;
    ctx.fillRect(left + 1, top + 1, Math.max(0, cellW - 2), Math.max(0, cellH - 2));
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(left + lineWidth / 2, top + lineWidth / 2, Math.max(0, cellW - lineWidth), Math.max(0, cellH - lineWidth));
    ctx.restore();
  }

  function cellFromEvent(event) {
    const rect = ui.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = Math.floor(((event.clientX - rect.left) / rect.width) * gridSize);
    const y = Math.floor(((event.clientY - rect.top) / rect.height) * gridSize);
    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return null;
    return { x, y };
  }

  function coordinateText(cell) {
    if (!cell) return activeTool === 'pick' ? 'Нажмите на поле, чтобы выбрать точку' : 'Выберите точку или начните рисовать';
    return `X ${String(cell.x + 1).padStart(2, '0')}  ·  Y ${String(cell.y + 1).padStart(2, '0')}`;
  }

  function updateCoordinateLabel(cell = hoverCell || selectedCell) {
    ui.coordinateLabel.textContent = coordinateText(cell);
    ui.placeAtButton.disabled = !selectedCell;
  }

  function setTool(tool) {
    activeTool = tool;
    const labels = {
      draw: 'Клик или ведение по сетке · линия без пропусков',
      pick: 'Нажмите на поле, чтобы выбрать точку',
      fill: 'Заливка соседних пикселей одинакового цвета',
      erase: 'Клик или ведение по полю, чтобы стереть'
    };
    ui.toolButtons.forEach((button) => {
      const active = button.dataset.tool === tool;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    ui.toolHint.textContent = labels[tool] || labels.draw;
    ui.canvas.style.cursor = tool === 'pick' ? 'cell' : tool === 'fill' ? 'crosshair' : 'crosshair';
    updateCoordinateLabel();
    requestRender();
  }

  function paintCell(x, y, color) {
    if (x < 0 || y < 0 || x >= gridSize || y >= gridSize) return false;
    const index = y * gridSize + x;
    if (pixels[index] === color) return false;
    pixels[index] = color;
    strokeTouched.add(index);
    strokeChanged = true;
    return true;
  }

  function paintSquare(centerX, centerY, color) {
    const offset = Math.floor((brushSize - 1) / 2);
    const left = centerX - offset;
    const top = centerY - offset;
    let changed = false;
    for (let y = top; y < top + brushSize; y += 1) {
      for (let x = left; x < left + brushSize; x += 1) changed = paintCell(x, y, color) || changed;
    }
    if (changed) requestRender();
    return changed;
  }

  function paintLine(from, to, color) {
    let x0 = from.x;
    let y0 = from.y;
    const x1 = to.x;
    const y1 = to.y;
    const dx = Math.abs(x1 - x0);
    const sx = x0 < x1 ? 1 : -1;
    const dy = -Math.abs(y1 - y0);
    const sy = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    while (true) {
      paintSquare(x0, y0, color);
      if (x0 === x1 && y0 === y1) break;
      const twiceError = 2 * error;
      if (twiceError >= dy) { error += dy; x0 += sx; }
      if (twiceError <= dx) { error += dx; y0 += sy; }
    }
  }

  function finishStroke() {
    if (!pointerDown) return;
    pointerDown = false;
    lastCell = null;
    if (strokeChanged) {
      pushHistory();
      const count = strokeTouched.size;
      const action = activeTool === 'erase' ? `Стерто ${count} пикс. · кисть ${brushSize} × ${brushSize}` : `Нарисовано ${count} пикс. · ${activeColor}`;
      recordActivity(action);
      updateStats();
    }
    strokeChanged = false;
    strokeTouched = new Set();
    requestRender();
  }

  function onCanvasPointerDown(event) {
    if (event.button !== 0 && event.pointerType !== 'touch') return;
    const cell = cellFromEvent(event);
    if (!cell) return;
    event.preventDefault();
    hoverCell = cell;
    if (activeTool === 'pick') {
      selectedCell = cell;
      updateCoordinateLabel(cell);
      recordActivity(`Выбрана точка X ${cell.x + 1}, Y ${cell.y + 1}`);
      requestRender();
      return;
    }
    if (activeTool === 'fill') {
      floodFill(cell.x, cell.y);
      return;
    }
    pointerDown = true;
    strokeChanged = false;
    strokeTouched = new Set();
    lastCell = cell;
    try { ui.canvas.setPointerCapture(event.pointerId); } catch (_) { /* touch fallback */ }
    paintSquare(cell.x, cell.y, activeTool === 'erase' ? null : activeColor);
  }

  function onCanvasPointerMove(event) {
    const cell = cellFromEvent(event);
    if (!cell) {
      if (!pointerDown) {
        hoverCell = null;
        updateCoordinateLabel(selectedCell);
        requestRender();
      }
      return;
    }
    hoverCell = cell;
    updateCoordinateLabel(cell);
    if (pointerDown && lastCell) {
      paintLine(lastCell, cell, activeTool === 'erase' ? null : activeColor);
      lastCell = cell;
    } else {
      requestRender();
    }
  }

  function floodFill(startX, startY) {
    const startIndex = startY * gridSize + startX;
    const target = pixels[startIndex];
    const replacement = activeTool === 'erase' ? null : activeColor;
    if (target === replacement) return;
    const queue = new Int32Array(pixels.length);
    let head = 0;
    let tail = 0;
    queue[tail++] = startIndex;
    pixels[startIndex] = replacement;
    while (head < tail) {
      const current = queue[head++];
      const x = current % gridSize;
      const y = Math.floor(current / gridSize);
      const neighbors = [x > 0 ? current - 1 : -1, x + 1 < gridSize ? current + 1 : -1, y > 0 ? current - gridSize : -1, y + 1 < gridSize ? current + gridSize : -1];
      for (const neighbor of neighbors) {
        if (neighbor >= 0 && pixels[neighbor] === target) {
          pixels[neighbor] = replacement;
          queue[tail++] = neighbor;
        }
      }
    }
    pushHistory();
    recordActivity(`Залито ${tail} пикс. · ${replacement || 'прозрачный фон'}`);
    updateStats();
    requestRender();
  }

  function placeAtSelectedPoint() {
    if (!selectedCell) return;
    strokeTouched = new Set();
    strokeChanged = false;
    paintSquare(selectedCell.x, selectedCell.y, activeColor);
    if (!strokeChanged) {
      showToast('В выбранной точке уже этот цвет');
      return;
    }
    const count = strokeTouched.size;
    pushHistory();
    recordActivity(`Квадрат ${brushSize} × ${brushSize} поставлен в X ${selectedCell.x + 1}, Y ${selectedCell.y + 1} · ${count} пикс. · ${activeColor}`);
    updateStats();
    requestRender();
  }

  function restoreHistory(index, actionLabel) {
    if (index < 0 || index >= history.length || index === historyIndex) return;
    historyIndex = index;
    const state = history[historyIndex];
    gridSize = state.size;
    pixels = state.pixels.slice();
    if (colorMode === 'mono') pixels = pixels.map((pixel) => pixel ? activeColor : null);
    ui.gridSize.value = String(gridSize);
    if (selectedCell) {
      selectedCell = { x: Math.min(selectedCell.x, gridSize - 1), y: Math.min(selectedCell.y, gridSize - 1) };
    }
    updateHistoryButtons();
    updateStats();
    updateCoordinateLabel();
    requestRender();
    recordActivity(actionLabel);
  }

  function undo() { if (historyIndex > 0) restoreHistory(historyIndex - 1, 'Отменено последнее действие'); }
  function redo() { if (historyIndex < history.length - 1) restoreHistory(historyIndex + 1, 'Повторено действие'); }

  function resizePixels(nextSize) {
    const previousSize = gridSize;
    const previousPixels = pixels;
    const resized = Array(nextSize * nextSize).fill(null);
    for (let y = 0; y < nextSize; y += 1) {
      const oldY = Math.min(previousSize - 1, Math.floor(((y + 0.5) * previousSize) / nextSize));
      for (let x = 0; x < nextSize; x += 1) {
        const oldX = Math.min(previousSize - 1, Math.floor(((x + 0.5) * previousSize) / nextSize));
        resized[y * nextSize + x] = previousPixels[oldY * previousSize + oldX];
      }
    }
    gridSize = nextSize;
    pixels = resized;
    if (selectedCell) {
      selectedCell = {
        x: Math.min(nextSize - 1, Math.floor((selectedCell.x + 0.5) * nextSize / previousSize)),
        y: Math.min(nextSize - 1, Math.floor((selectedCell.y + 0.5) * nextSize / previousSize))
      };
    }
    pushHistory();
    recordActivity(`Размер поля изменён: ${previousSize} × ${previousSize} → ${nextSize} × ${nextSize}`);
    updateStats();
    requestRender();
  }

  function recolorExistingPixels(color) {
    let changed = 0;
    pixels = pixels.map((pixel) => {
      if (!pixel) return null;
      if (pixel === color) return pixel;
      changed += 1;
      return color;
    });
    if (!changed) return;
    pushHistory();
    recordActivity(`Все пиксели объединены в один цвет · ${changed} шт.`);
    updateStats();
    requestRender();
  }

  function setColorMode(mode) {
    const nextMode = mode === 'mono' ? 'mono' : 'color';
    if (nextMode === colorMode) return;
    colorMode = nextMode;
    updateColorModeUI();
    recordActivity(nextMode === 'mono' ? 'Включён режим одного цвета' : 'Включён цветной режим');
    if (nextMode === 'mono' && !currentSourceFile) recolorExistingPixels(activeColor);
    scheduleSave();
    if (currentSourceFile) processImageFile(currentSourceFile, true);
    else {
      updateStats();
      requestRender();
    }
    showToast(nextMode === 'mono' ? 'Один цвет: выберите оттенок в палитре' : 'Цветной режим включён');
  }

  function setActiveColor(color, updateInput = true) {
    const changed = activeColor.toUpperCase() !== color.toUpperCase();
    activeColor = color;
    if (updateInput) ui.hexInput.value = color.slice(1);
    ui.colorSwatch.style.backgroundColor = color;
    ui.currentHex.textContent = color;
    ui.hexError.textContent = '';
    ui.palette.querySelectorAll('[data-color]').forEach((button) => {
      button.classList.toggle('selected', `#${button.dataset.color}`.toUpperCase() === color.toUpperCase());
    });
    updateColorModeUI();
    requestRender();
    scheduleSave();
    if (changed && colorMode === 'mono') {
      if (currentSourceFile) processImageFile(currentSourceFile, true);
      else recolorExistingPixels(color);
    }
  }

  function applyHexInput(showError = true) {
    const color = normalizeHex(ui.hexInput.value);
    if (!color) {
      if (showError) {
        ui.hexError.textContent = 'Введите 3 или 6 символов: 0–9, A–F. Без #.';
        ui.hexInput.focus();
      }
      return false;
    }
    setActiveColor(color);
    return true;
  }

  function rgbaHex(red, green, blue, alpha = 255) {
    const part = (number) => Math.max(0, Math.min(255, Math.round(number))).toString(16).padStart(2, '0').toUpperCase();
    const base = `#${part(red)}${part(green)}${part(blue)}`;
    return alpha >= 255 ? base : `${base}${part(alpha)}`;
  }

  function colorParts(color) {
    const hex = color.slice(1);
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
      a: hex.length === 8 ? Number.parseInt(hex.slice(6, 8), 16) : 255
    };
  }

  function clampByte(value) { return Math.max(0, Math.min(255, value)); }

  function medianCutPalette(data, maxColors) {
    const histogram = new Map();
    for (let offset = 0; offset < data.length; offset += 4) {
      if (data[offset + 3] < 8) continue;
      const r = data[offset];
      const g = data[offset + 1];
      const b = data[offset + 2];
      const key = (r << 16) | (g << 8) | b;
      const entry = histogram.get(key);
      if (entry) entry.count += 1;
      else histogram.set(key, { r, g, b, count: 1 });
    }
    const colors = [...histogram.values()];
    if (colors.length <= maxColors) return colors.map(({ r, g, b }) => ({ r, g, b }));
    let boxes = [colors];
    while (boxes.length < maxColors) {
      let selectedIndex = -1;
      let selectedScore = -1;
      let selectedChannel = 'r';
      for (let index = 0; index < boxes.length; index += 1) {
        const box = boxes[index];
        if (box.length < 2) continue;
        let minR = 255, maxR = 0, minG = 255, maxG = 0, minB = 255, maxB = 0;
        let weight = 0;
        for (const color of box) {
          minR = Math.min(minR, color.r); maxR = Math.max(maxR, color.r);
          minG = Math.min(minG, color.g); maxG = Math.max(maxG, color.g);
          minB = Math.min(minB, color.b); maxB = Math.max(maxB, color.b);
          weight += color.count;
        }
        const ranges = { r: maxR - minR, g: maxG - minG, b: maxB - minB };
        const channel = Object.keys(ranges).sort((a, b) => ranges[b] - ranges[a])[0];
        const score = ranges[channel] * Math.log2(weight + 1);
        if (score > selectedScore) {
          selectedScore = score;
          selectedIndex = index;
          selectedChannel = channel;
        }
      }
      if (selectedIndex < 0) break;
      const box = boxes.splice(selectedIndex, 1)[0];
      box.sort((a, b) => a[selectedChannel] - b[selectedChannel]);
      const totalWeight = box.reduce((sum, color) => sum + color.count, 0);
      let accumulated = 0;
      let splitAt = 1;
      for (let index = 0; index < box.length - 1; index += 1) {
        accumulated += box[index].count;
        splitAt = index + 1;
        if (accumulated >= totalWeight / 2) break;
      }
      splitAt = Math.max(1, Math.min(box.length - 1, splitAt));
      boxes.push(box.slice(0, splitAt), box.slice(splitAt));
    }
    return boxes.map((box) => {
      let r = 0, g = 0, b = 0, weight = 0;
      for (const color of box) {
        r += color.r * color.count;
        g += color.g * color.count;
        b += color.b * color.count;
        weight += color.count;
      }
      return { r: Math.round(r / weight), g: Math.round(g / weight), b: Math.round(b / weight) };
    });
  }

  function closestPaletteColor(red, green, blue, palette) {
    let closest = palette[0];
    let bestDistance = Infinity;
    for (const color of palette) {
      const dr = red - color.r;
      const dg = green - color.g;
      const db = blue - color.b;
      const distance = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11;
      if (distance < bestDistance) {
        bestDistance = distance;
        closest = color;
      }
    }
    return closest;
  }

  function quantizeImage(imageData, size, maxColors, dither) {
    const data = imageData.data;
    const total = size * size;
    const result = Array(total).fill(null);
    if (!maxColors) {
      for (let index = 0, offset = 0; index < total; index += 1, offset += 4) {
        const alpha = data[offset + 3];
        if (alpha >= 8) result[index] = rgbaHex(data[offset], data[offset + 1], data[offset + 2], alpha);
      }
      return result;
    }

    const palette = medianCutPalette(data, maxColors);
    if (!palette.length) return result;
    const work = new Float32Array(total * 3);
    for (let index = 0; index < total; index += 1) {
      const sourceOffset = index * 4;
      const workOffset = index * 3;
      work[workOffset] = data[sourceOffset];
      work[workOffset + 1] = data[sourceOffset + 1];
      work[workOffset + 2] = data[sourceOffset + 2];
    }

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = y * size + x;
        const sourceOffset = index * 4;
        const workOffset = index * 3;
        const alpha = data[sourceOffset + 3];
        if (alpha < 8) continue;
        const red = clampByte(work[workOffset]);
        const green = clampByte(work[workOffset + 1]);
        const blue = clampByte(work[workOffset + 2]);
        const match = closestPaletteColor(red, green, blue, palette);
        result[index] = rgbaHex(match.r, match.g, match.b, alpha);
        if (!dither) continue;
        const errorR = red - match.r;
        const errorG = green - match.g;
        const errorB = blue - match.b;
        const spread = (nextIndex, factor) => {
          if (nextIndex < 0 || nextIndex >= total || data[nextIndex * 4 + 3] < 8) return;
          const nextOffset = nextIndex * 3;
          work[nextOffset] += errorR * factor;
          work[nextOffset + 1] += errorG * factor;
          work[nextOffset + 2] += errorB * factor;
        };
        if (x + 1 < size) spread(index + 1, 7 / 16);
        if (y + 1 < size) {
          if (x > 0) spread(index + size - 1, 3 / 16);
          spread(index + size, 5 / 16);
          if (x + 1 < size) spread(index + size + 1, 1 / 16);
        }
      }
    }
    return result;
  }

  function monochromeImage(imageData, size, inkColor, dither) {
    const data = imageData.data;
    const total = size * size;
    const grayscale = new Float32Array(total);
    const result = Array(total).fill(null);
    for (let index = 0; index < total; index += 1) {
      const offset = index * 4;
      const alpha = data[offset + 3];
      if (alpha < 8) {
        grayscale[index] = 255;
        continue;
      }
      const luminance = data[offset] * 0.2126 + data[offset + 1] * 0.7152 + data[offset + 2] * 0.0722;
      const opacity = alpha / 255;
      grayscale[index] = luminance * opacity + 255 * (1 - opacity);
    }

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const index = y * size + x;
        if (data[index * 4 + 3] < 8) continue;
        const value = clampByte(grayscale[index]);
        const isInk = value < 128;
        if (isInk) result[index] = inkColor;
        if (!dither) continue;
        const error = value - (isInk ? 0 : 255);
        const spread = (nextIndex, factor) => {
          if (nextIndex < 0 || nextIndex >= total || data[nextIndex * 4 + 3] < 8) return;
          grayscale[nextIndex] += error * factor;
        };
        if (x + 1 < size) spread(index + 1, 7 / 16);
        if (y + 1 < size) {
          if (x > 0) spread(index + size - 1, 3 / 16);
          spread(index + size, 5 / 16);
          if (x + 1 < size) spread(index + size + 1, 1 / 16);
        }
      }
    }
    return result;
  }

  function loadImageFile(file) {
    return new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error('Не удалось прочитать это изображение. Попробуйте PNG, JPG или WEBP.'));
      };
      image.src = objectUrl;
    });
  }

  async function processImageFile(file, isReprocess = false) {
    if (!file || !String(file.type || '').startsWith('image/')) {
      showToast('Выберите файл изображения: PNG, JPG, WEBP или GIF.');
      return;
    }
    currentSourceFile = file;
    const sequence = ++importSequence;
    updateImageInfo();
    updateSaveStatus('saving');
    try {
      const image = await loadImageFile(file);
      if (sequence !== importSequence) return;
      const workingCanvas = document.createElement('canvas');
      workingCanvas.width = gridSize;
      workingCanvas.height = gridSize;
      const ctx = workingCanvas.getContext('2d', { willReadFrequently: true });
      ctx.clearRect(0, 0, gridSize, gridSize);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const scale = fitMode === 'cover'
        ? Math.max(gridSize / image.naturalWidth, gridSize / image.naturalHeight)
        : Math.min(gridSize / image.naturalWidth, gridSize / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      ctx.drawImage(image, (gridSize - drawWidth) / 2, (gridSize - drawHeight) / 2, drawWidth, drawHeight);
      const imageData = ctx.getImageData(0, 0, gridSize, gridSize);
      const importedPixels = colorMode === 'mono'
        ? monochromeImage(imageData, gridSize, activeColor, useDither)
        : quantizeImage(imageData, gridSize, paletteLimit, useDither);
      if (sequence !== importSequence) return;
      pixels = importedPixels;
      sourceName = file.name || 'Вставленное изображение';
      sourceDimensions = `${image.naturalWidth} × ${image.naturalHeight}`;
      const paletteLabel = paletteLimit ? `${paletteLimit} цв.` : 'оригинальные цвета';
      const ditherLabel = useDither ? 'дизеринг' : 'без дизеринга';
      conversionInfo = colorMode === 'mono'
        ? `${fitMode === 'cover' ? 'обрезка' : 'вписано'} · 1 цвет ${activeColor} · ${useDither ? 'моно-дизеринг' : 'пороговый режим'}`
        : `${fitMode === 'cover' ? 'обрезка' : 'вписано'} · ${paletteLabel} · ${ditherLabel}`;
      selectedCell = null;
      pushHistory();
      recordActivity(`${isReprocess ? 'Пересчитано' : 'Импортировано'} «${sourceName}» · ${sourceDimensions} → ${gridSize} × ${gridSize} · ${conversionInfo}`);
      updateStats();
      updateCoordinateLabel();
      requestRender();
      showToast(isReprocess ? 'Картинка пересчитана с новыми настройками' : 'Картинка аккуратно перенесена на поле');
    } catch (error) {
      console.error(error);
      updateSaveStatus('error');
      showToast(error.message || 'Не удалось обработать изображение.');
    }
  }

  function handleGridResize() {
    const nextSize = validGridSize(ui.gridSize.value);
    if (nextSize === gridSize) return;
    if (currentSourceFile) {
      gridSize = nextSize;
      processImageFile(currentSourceFile, true);
      return;
    }
    resizePixels(nextSize);
  }

  function handleImageOptionChange() {
    fitMode = ui.fitMode.value === 'cover' ? 'cover' : 'contain';
    paletteLimit = Number(ui.paletteLimit.value) || 0;
    useDither = ui.ditherToggle.checked;
    scheduleSave();
    if (currentSourceFile) processImageFile(currentSourceFile, true);
  }

  function openFilePicker() { ui.imageInput.click(); }

  function getExportName() {
    const base = sourceName ? sourceName.replace(/\.[^.]+$/, '') : 'rust-print';
    const safe = base.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-').trim().slice(0, 70) || 'rust-print';
    return `${safe}-pixel.png`;
  }

  function exportPng() {
    const exportCanvas = document.createElement('canvas');
    const scale = Math.max(1, Math.floor(2048 / gridSize));
    exportCanvas.width = gridSize * scale;
    exportCanvas.height = gridSize * scale;
    const ctx = exportCanvas.getContext('2d');
    ctx.clearRect(0, 0, exportCanvas.width, exportCanvas.height);
    ctx.imageSmoothingEnabled = false;
    const colorCache = new Map();
    for (let y = 0; y < gridSize; y += 1) {
      for (let x = 0; x < gridSize; x += 1) {
        const color = pixels[y * gridSize + x];
        if (!color) continue;
        if (!colorCache.has(color)) colorCache.set(color, color);
        ctx.fillStyle = colorCache.get(color);
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    exportCanvas.toBlob((blob) => {
      if (!blob) {
        showToast('Не удалось создать PNG. Попробуйте ещё раз.');
        return;
      }
      downloadBlob(blob, getExportName());
      recordActivity(`Экспорт PNG · ${gridSize} × ${gridSize} → ${exportCanvas.width} × ${exportCanvas.height} · прозрачный фон`);
      showToast(`PNG ${exportCanvas.width} × ${exportCanvas.height} готов`);
    }, 'image/png');
  }

  function downloadBlob(blob, fileName) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
  }

  function formatDate(iso, includeDate = false) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('ru-RU', includeDate
      ? { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
      : { hour: '2-digit', minute: '2-digit' }).format(date);
  }

  function buildReportText() {
    const stats = countStats();
    const date = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short' }).format(new Date());
    const recent = activity.slice(0, 20);
    const eventLines = recent.length
      ? recent.map((event) => `• ${formatDate(event.at, true)} — ${event.message}`).join('\n')
      : '• Действий пока нет.';
    return [
      'RUST PRINT — ОТЧЁТ ПО РАБОТЕ',
      `Сформирован: ${date}`,
      '',
      `Поле: ${gridSize} × ${gridSize} (${stats.total.toLocaleString('ru-RU')} ячеек)`,
      `Заполнено: ${stats.filled.toLocaleString('ru-RU')} пикс. (${stats.percent}%)`,
      `Уникальных цветов: ${stats.colors}`,
      `Режим цвета: ${colorMode === 'mono' ? 'один цвет' : 'цветной'}`,
      `Текущий цвет кисти: ${activeColor}`,
      `Источник: ${sourceName || 'ручной рисунок'}`,
      `Размер исходника: ${sourceDimensions || '—'}`,
      `Обработка: ${conversionInfo || 'ручное рисование'}`,
      `Экспорт PNG: ${gridSize * Math.max(1, Math.floor(2048 / gridSize))} × ${gridSize * Math.max(1, Math.floor(2048 / gridSize))}, прозрачный фон`,
      '',
      'ХОД РАБОТЫ (последние 20 действий)',
      eventLines,
      '',
      'Файл сформирован локально в браузере RUST PRINT.'
    ].join('\n');
  }

  function renderReport() {
    const stats = countStats();
    const entries = [
      ['Размер поля', `${gridSize} × ${gridSize}`],
      ['Заполнено', `${stats.filled.toLocaleString('ru-RU')} / ${stats.total.toLocaleString('ru-RU')}`],
      ['Уникальных цветов', String(stats.colors)],
      ['Режим цвета', colorMode === 'mono' ? 'Один цвет' : 'Цветной'],
      ['Источник', sourceName || 'Ручной рисунок'],
      ['Исходный размер', sourceDimensions || '—'],
      ['Обработка', conversionInfo || 'Ручной режим']
    ];
    ui.reportSummary.innerHTML = entries.map(([label, value]) => `<div class="report-stat"><span>${escapeHtml(label)}</span><strong title="${escapeHtml(value)}">${escapeHtml(value)}</strong></div>`).join('');
    ui.reportProgressLabel.textContent = `${stats.percent}%`;
    ui.reportProgressBar.style.width = `${stats.percent}%`;
    if (!activity.length) {
      ui.activityList.innerHTML = '<li class="empty-activity">Работа начнётся после первого штриха или импорта изображения.</li>';
    } else {
      ui.activityList.innerHTML = activity.slice(0, 20).map((event) => `<li><time>${escapeHtml(formatDate(event.at, true))}</time><span>${escapeHtml(event.message)}</span></li>`).join('');
    }
  }

  function openReport() {
    renderReport();
    if (typeof ui.reportDialog.showModal === 'function') ui.reportDialog.showModal();
    else ui.reportDialog.setAttribute('open', '');
  }

  function closeReport() {
    if (typeof ui.reportDialog.close === 'function' && ui.reportDialog.open) ui.reportDialog.close();
    else ui.reportDialog.removeAttribute('open');
  }

  function downloadReport() {
    const report = `\uFEFF${buildReportText()}`;
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const date = new Date().toISOString().slice(0, 10);
    downloadBlob(blob, `rust-print-report-${date}.txt`);
    showToast('Рабочий отчёт скачан');
  }

  function clearCanvas() {
    if (!pixels.some(Boolean)) {
      showToast('Поле уже пустое');
      return;
    }
    pixels = Array(gridSize * gridSize).fill(null);
    selectedCell = null;
    pushHistory();
    recordActivity(`Поле ${gridSize} × ${gridSize} очищено`);
    updateStats();
    updateCoordinateLabel();
    requestRender();
    showToast('Поле очищено · можно отменить');
  }

  function onFileSelected(event) {
    const file = event.target.files?.[0];
    if (file) processImageFile(file);
    event.target.value = '';
  }

  function acceptDroppedFiles(files) {
    const file = [...files].find((candidate) => String(candidate.type || '').startsWith('image/'));
    if (!file) {
      showToast('Перетащите файл изображения: PNG, JPG или WEBP.');
      return;
    }
    processImageFile(file);
  }

  function bindEvents() {
    ui.importButton.addEventListener('click', openFilePicker);
    ui.imageInput.addEventListener('change', onFileSelected);
    ui.gridSize.addEventListener('change', handleGridResize);
    ui.fitMode.addEventListener('change', handleImageOptionChange);
    ui.paletteLimit.addEventListener('change', handleImageOptionChange);
    ui.ditherToggle.addEventListener('change', handleImageOptionChange);
    ui.removeImageButton.addEventListener('click', () => {
      currentSourceFile = null;
      sourceName = '';
      sourceDimensions = '';
      conversionInfo = '';
      updateImageInfo();
      recordActivity('Убрана подпись исходного изображения');
      showToast('Подпись источника убрана, пиксели оставлены на поле');
    });
    ui.colorModeButtons.forEach((button) => button.addEventListener('click', () => setColorMode(button.dataset.colorMode)));

    ui.toolButtons.forEach((button) => button.addEventListener('click', () => setTool(button.dataset.tool)));
    ui.brushSize.addEventListener('input', () => {
      brushSize = Number(ui.brushSize.value);
      ui.brushSizeValue.textContent = `${brushSize} × ${brushSize}`;
      requestRender();
      scheduleSave();
    });

    ui.colorForm.addEventListener('submit', (event) => {
      event.preventDefault();
      applyHexInput(true);
    });
    ui.hexInput.addEventListener('input', () => {
      const cleaned = ui.hexInput.value.replace(/^#/, '').replace(/[^0-9a-f]/gi, '').slice(0, 6).toUpperCase();
      if (cleaned !== ui.hexInput.value) ui.hexInput.value = cleaned;
      ui.hexError.textContent = '';
      if (cleaned.length === 6) applyHexInput(false);
    });
    ui.hexInput.addEventListener('blur', () => {
      if (ui.hexInput.value && !normalizeHex(ui.hexInput.value)) ui.hexError.textContent = 'Нужно 3 или 6 символов: 0–9, A–F.';
    });
    ui.palette.addEventListener('click', (event) => {
      const button = event.target.closest('[data-color]');
      if (button) setActiveColor(`#${button.dataset.color.toUpperCase()}`);
    });

    ui.gridToggle.addEventListener('change', () => {
      showGrid = ui.gridToggle.checked;
      requestRender();
      scheduleSave();
    });
    ui.canvas.addEventListener('pointerdown', onCanvasPointerDown);
    ui.canvas.addEventListener('pointermove', onCanvasPointerMove);
    ui.canvas.addEventListener('pointerup', finishStroke);
    ui.canvas.addEventListener('pointercancel', finishStroke);
    ui.canvas.addEventListener('lostpointercapture', finishStroke);
    ui.canvas.addEventListener('pointerleave', () => {
      if (pointerDown) return;
      hoverCell = null;
      updateCoordinateLabel(selectedCell);
      requestRender();
    });
    ui.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    ui.placeAtButton.addEventListener('click', placeAtSelectedPoint);

    ui.undoButton.addEventListener('click', undo);
    ui.boardUndoButton.addEventListener('click', undo);
    ui.redoButton.addEventListener('click', redo);
    ui.clearButton.addEventListener('click', clearCanvas);
    ui.exportButton.addEventListener('click', exportPng);
    ui.reportButton.addEventListener('click', openReport);
    ui.boardReportButton.addEventListener('click', openReport);
    ui.reportShortcut.addEventListener('click', openReport);
    ui.closeReportButton.addEventListener('click', closeReport);
    ui.closeReportFooter.addEventListener('click', closeReport);
    ui.downloadReportButton.addEventListener('click', downloadReport);
    ui.reportDialog.addEventListener('click', (event) => {
      if (event.target === ui.reportDialog) closeReport();
    });

    ['dragenter', 'dragover'].forEach((type) => ui.boardStage.addEventListener(type, (event) => {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
      ui.boardStage.classList.add('dragging');
    }));
    ['dragleave', 'drop'].forEach((type) => ui.boardStage.addEventListener(type, (event) => {
      event.preventDefault();
      if (type === 'drop') acceptDroppedFiles(event.dataTransfer.files);
      ui.boardStage.classList.remove('dragging');
    }));
    window.addEventListener('dragover', (event) => event.preventDefault());
    window.addEventListener('drop', (event) => event.preventDefault());

    document.addEventListener('paste', (event) => {
      const imageItem = [...(event.clipboardData?.items || [])].find((item) => item.type.startsWith('image/'));
      if (!imageItem) return;
      const file = imageItem.getAsFile();
      if (!file) return;
      event.preventDefault();
      processImageFile(file);
    });

    document.addEventListener('keydown', (event) => {
      const target = event.target;
      const isTyping = target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));
      if (!(event.metaKey || event.ctrlKey) || isTyping) return;
      const key = event.key.toLowerCase();
      if (key === 'z' && event.shiftKey) {
        event.preventDefault();
        redo();
      } else if (key === 'z') {
        event.preventDefault();
        undo();
      } else if (key === 'y') {
        event.preventDefault();
        redo();
      }
    });
    window.addEventListener('resize', requestRender, { passive: true });
  }

  function initialize() {
    ui.gridSize.value = String(gridSize);
    ui.brushSize.value = String(brushSize);
    ui.brushSizeValue.textContent = `${brushSize} × ${brushSize}`;
    ui.gridToggle.checked = showGrid;
    ui.fitMode.value = fitMode;
    ui.paletteLimit.value = String(paletteLimit);
    ui.ditherToggle.checked = useDither;
    ui.hexInput.value = activeColor.slice(1);
    ui.colorSwatch.style.backgroundColor = activeColor;
    ui.currentHex.textContent = activeColor;
    ui.palette.querySelectorAll('[data-color]').forEach((button) => {
      button.classList.toggle('selected', `#${button.dataset.color}`.toUpperCase() === activeColor.toUpperCase());
    });
    if (colorMode === 'mono') pixels = pixels.map((pixel) => pixel ? activeColor : null);
    updateColorModeUI();
    history = [snapshot()];
    historyIndex = 0;
    updateHistoryButtons();
    updateStats();
    updateCoordinateLabel();
    bindEvents();
    requestRender();
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(requestRender);
      observer.observe(ui.canvas);
    }
  }

  initialize();
})();
