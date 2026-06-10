/**
 * ASCII 2D Graphics Editor - Core Logic script
 * Implements shape generation algorithms, state tracking, and UI event binding.
 */

// ==========================================================================
// STATE MANAGEMENT
// ==========================================================================
let shapes = [];            // Array of shape objects
let nextId = 1;             // Auto-increment ID for shapes
let currentTool = 'line';   // Active drawing tool: line, rectangle, circle, triangle
let drawChar = '*';         // Active drawing character
let bgChar = '_';           // Background character

// Interactive Drawing States
let isDrawing = false;      // True if user is dragging mouse
let dragStart = null;       // {x, y} coordinate of mouse down
let dragCurrent = null;     // {x, y} coordinate of current drag
let trianglePoints = [];    // Temporary points for triangle drawing [p1, p2]
let hoveredShapeId = null;  // ID of shape being hovered in list

// Editing States
let editingShapeId = null;  // ID of shape currently being modified, or null

// DOM Elements cache
let canvasGridEl;
let statusMsgEl;
let cursorHudEl;
let shapesCountEl;
let shapesListContainerEl;
let submitShapeTextEl;
let submitShapeIconEl;
let cancelEditBtnEl;
let formTitleEl;
let importModalEl;
let importTextareaEl;
let importErrorEl;

// System Clock Interval
setInterval(updateSystemTime, 1000);

// Initialize on page load
window.addEventListener('DOMContentLoaded', () => {
  initDOMElements();
  bindGlobalEvents();
  renderCoordsForm();
  render();
  updateSystemTime();
  showToast("Terminal online. Welcome to ASCII Graphics Editor.", "info");
});

function initDOMElements() {
  canvasGridEl = document.getElementById('canvas-grid');
  statusMsgEl = document.getElementById('system-status-msg');
  cursorHudEl = document.getElementById('hud-cursor');
  shapesCountEl = document.getElementById('hud-shapes-count');
  shapesListContainerEl = document.getElementById('shape-list-container');
  submitShapeTextEl = document.getElementById('submit-shape-text');
  submitShapeIconEl = document.getElementById('submit-shape-icon');
  cancelEditBtnEl = document.getElementById('btn-cancel-edit');
  formTitleEl = document.getElementById('coordinates-form-title');
  importModalEl = document.getElementById('import-modal');
  importTextareaEl = document.getElementById('textarea-import-json');
  importErrorEl = document.getElementById('import-error-msg');
}

// ==========================================================================
// ALGORITHMS (BRESENHAM & MIDPOINT CIRCLE)
// ==========================================================================

/**
 * Bresenham's Line Algorithm
 */
function getLinePoints(x0, y0, x1, y1) {
  const points = [];
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);

  const dx = Math.abs(x1 - x0);
  const dy = Math.abs(y1 - y0);
  const sx = (x0 < x1) ? 1 : -1;
  const sy = (y0 < y1) ? 1 : -1;
  let err = dx - dy;

  let cx = x0;
  let cy = y0;

  while (true) {
    points.push({ x: cx, y: cy });
    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) {
      err -= dy;
      cx += sx;
    }
    if (e2 < dx) {
      err += dx;
      cy += sy;
    }
  }
  return points;
}

/**
 * Midpoint Circle Drawing Algorithm
 */
function getCirclePoints(xc, yc, r) {
  const points = [];
  xc = Math.round(xc);
  yc = Math.round(yc);
  r = Math.round(r);

  if (r < 0) return points;
  if (r === 0) {
    points.push({ x: xc, y: yc });
    return points;
  }

  let x = 0;
  let y = r;
  let d = 3 - 2 * r;

  const addSymmetricPoints = (cx, cy, px, py) => {
    const pts = [
      { x: cx + px, y: cy + py },
      { x: cx - px, y: cy + py },
      { x: cx + px, y: cy - py },
      { x: cx - px, y: cy - py },
      { x: cx + py, y: cy + px },
      { x: cx - py, y: cy + px },
      { x: cx + py, y: cy - px },
      { x: cx - py, y: cy - px }
    ];
    for (const p of pts) {
      if (!points.some(existing => existing.x === p.x && existing.y === p.y)) {
        points.push(p);
      }
    }
  };

  addSymmetricPoints(xc, yc, x, y);
  while (y >= x) {
    x++;
    if (d > 0) {
      y--;
      d = d + 4 * (x - y) + 10;
    } else {
      d = d + 4 * x + 6;
    }
    addSymmetricPoints(xc, yc, x, y);
  }
  return points;
}

/**
 * Outline Rectangle Drawing
 */
function getRectanglePoints(x0, y0, x1, y1) {
  const points = [];
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);

  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);

  // Top and Bottom edges
  for (let x = minX; x <= maxX; x++) {
    points.push({ x, y: minY });
    if (minY !== maxY) {
      points.push({ x, y: maxY });
    }
  }
  // Left and Right edges
  for (let y = minY + 1; y < maxY; y++) {
    points.push({ x: minX, y });
    if (minX !== maxX) {
      points.push({ x: maxX, y });
    }
  }
  return points;
}

/**
 * Triangle Outline Drawing (Connect three points with Bresenham lines)
 */
function getTrianglePoints(x0, y0, x1, y1, x2, y2) {
  const points = [];
  const edge1 = getLinePoints(x0, y0, x1, y1);
  const edge2 = getLinePoints(x1, y1, x2, y2);
  const edge3 = getLinePoints(x2, y2, x0, y0);

  const merged = [...edge1, ...edge2, ...edge3];
  for (const p of merged) {
    if (!points.some(existing => existing.x === p.x && existing.y === p.y)) {
      points.push(p);
    }
  }
  return points;
}

// ==========================================================================
// RENDER LOOP & CANVAS BUILDER
// ==========================================================================

/**
 * Redraws the canvas and updates shape lists
 */
function render() {
  // 1. Initialize canvas arrays (characters and metadata)
  const canvas = Array(25).fill(null).map(() => Array(80).fill(bgChar));
  const metadata = Array(25).fill(null).map(() => Array(80).fill(null).map(() => ({
    shapeId: null,
    preview: false
  })));

  // 2. Draw all shapes in shapes array
  shapes.forEach(shape => {
    let pts = [];
    if (shape.type === 'line') {
      pts = getLinePoints(shape.x0, shape.y0, shape.x1, shape.y1);
    } else if (shape.type === 'rectangle') {
      pts = getRectanglePoints(shape.x0, shape.y0, shape.x1, shape.y1);
    } else if (shape.type === 'circle') {
      pts = getCirclePoints(shape.xc, shape.yc, shape.r);
    } else if (shape.type === 'triangle') {
      pts = getTrianglePoints(shape.x0, shape.y0, shape.x1, shape.y1, shape.x2, shape.y2);
    }

    pts.forEach(p => {
      if (p.x >= 0 && p.x < 80 && p.y >= 0 && p.y < 25) {
        canvas[p.y][p.x] = shape.char || drawChar;
        metadata[p.y][p.x].shapeId = shape.id;
      }
    });
  });

  // 3. Draw temporary preview points (visual drawing or form input preview)
  let previewPts = [];
  let isPreviewing = false;

  if (isDrawing && dragStart && dragCurrent) {
    isPreviewing = true;
    if (currentTool === 'line') {
      previewPts = getLinePoints(dragStart.x, dragStart.y, dragCurrent.x, dragCurrent.y);
    } else if (currentTool === 'rectangle') {
      previewPts = getRectanglePoints(dragStart.x, dragStart.y, dragCurrent.x, dragCurrent.y);
    } else if (currentTool === 'circle') {
      const r = Math.round(Math.sqrt(Math.pow(dragCurrent.x - dragStart.x, 2) + Math.pow(dragCurrent.y - dragStart.y, 2)));
      previewPts = getCirclePoints(dragStart.x, dragStart.y, r);
    }
  } else if (currentTool === 'triangle' && trianglePoints.length > 0 && dragCurrent) {
    isPreviewing = true;
    if (trianglePoints.length === 1) {
      previewPts = getLinePoints(trianglePoints[0].x, trianglePoints[0].y, dragCurrent.x, dragCurrent.y);
    } else if (trianglePoints.length === 2) {
      previewPts = getTrianglePoints(trianglePoints[0].x, trianglePoints[0].y, trianglePoints[1].x, trianglePoints[1].y, dragCurrent.x, dragCurrent.y);
    }
  } else if (editingShapeId === null) {
    // Read sidebar coordinates to show a soft cyan preview when not drawing manually
    isPreviewing = true;
    const formCoords = getFormCoordinates();
    if (currentTool === 'line' || currentTool === 'rectangle') {
      if (formCoords.hasOwnProperty('x0')) {
        previewPts = (currentTool === 'line') 
          ? getLinePoints(formCoords.x0, formCoords.y0, formCoords.x1, formCoords.y1)
          : getRectanglePoints(formCoords.x0, formCoords.y0, formCoords.x1, formCoords.y1);
      }
    } else if (currentTool === 'circle') {
      if (formCoords.hasOwnProperty('xc')) {
        previewPts = getCirclePoints(formCoords.xc, formCoords.yc, formCoords.r);
      }
    } else if (currentTool === 'triangle') {
      if (formCoords.hasOwnProperty('x2')) {
        previewPts = getTrianglePoints(formCoords.x0, formCoords.y0, formCoords.x1, formCoords.y1, formCoords.x2, formCoords.y2);
      }
    }
  }

  if (isPreviewing) {
    previewPts.forEach(p => {
      if (p.x >= 0 && p.x < 80 && p.y >= 0 && p.y < 25) {
        canvas[p.y][p.x] = drawChar;
        metadata[p.y][p.x].preview = true;
      }
    });
  }

  // 4. Generate HTML code string for rendering
  let html = '';
  for (let y = 0; y < 25; y++) {
    for (let x = 0; x < 80; x++) {
      const char = canvas[y][x];
      const meta = metadata[y][x];
      let className = 'c';
      let shapeAttr = '';

      if (meta.preview) {
        className += ' cell-preview';
      } else if (editingShapeId !== null && meta.shapeId === editingShapeId) {
        className += ' cell-editing';
        shapeAttr = ` data-shape-id="${meta.shapeId}"`;
      } else if (meta.shapeId !== null) {
        className += ' cell-shape';
        shapeAttr = ` data-shape-id="${meta.shapeId}"`;
        if (meta.shapeId === hoveredShapeId) {
          className += ' hovered'; // Highlight on sidebar hover
        }
      } else {
        className += ' cell-empty';
      }

      // Escape special characters just in case
      let renderChar = char;
      if (char === '<') renderChar = '&lt;';
      if (char === '>') renderChar = '&gt;';
      if (char === '&') renderChar = '&amp;';
      if (char === ' ') renderChar = '&nbsp;';

      html += `<span class="${className}" data-x="${x}" data-y="${y}"${shapeAttr}>${renderChar}</span>`;
    }
  }

  // Inject into DOM
  canvasGridEl.innerHTML = html;

  // 5. Update UI layer panels
  updateShapeListPanel();
  shapesCountEl.textContent = shapes.length;
}

/**
 * Renders the Shape card items in the sidebar
 */
function updateShapeListPanel() {
  const container = shapesListContainerEl;
  
  // Keep empty state placeholder if empty
  const emptyState = document.getElementById('shape-list-empty');
  if (shapes.length === 0) {
    emptyState.style.display = 'flex';
    // Remove existing cards
    const cards = container.querySelectorAll('.shape-card');
    cards.forEach(card => card.remove());
    return;
  }
  
  emptyState.style.display = 'none';

  // Remove existing cards first
  const existingCards = container.querySelectorAll('.shape-card');
  existingCards.forEach(c => c.remove());

  // Generate and append cards
  shapes.forEach((shape, index) => {
    const card = document.createElement('div');
    card.className = `shape-card`;
    if (shape.id === editingShapeId) {
      card.classList.add('editing-shape');
    }
    if (shape.id === hoveredShapeId) {
      card.classList.add('hovered');
    }
    card.setAttribute('data-id', shape.id);

    // Format coordinates readable summary
    let coordsSummary = '';
    if (shape.type === 'line' || shape.type === 'rectangle') {
      coordsSummary = `P1: (${shape.x0}, ${shape.y0}) &rarr; P2: (${shape.x1}, ${shape.y1})`;
    } else if (shape.type === 'circle') {
      coordsSummary = `Center: (${shape.xc}, ${shape.yc}), R: ${shape.r}`;
    } else if (shape.type === 'triangle') {
      coordsSummary = `V1: (${shape.x0},${shape.y0}), V2: (${shape.x1},${shape.y1}), V3: (${shape.x2},${shape.y2})`;
    }

    card.innerHTML = `
      <div class="shape-card-header">
        <div class="shape-card-title">
          <span class="shape-id">#${shape.id}</span>
          <span class="shape-type">${shape.type.toUpperCase()}</span>
          <span class="version-badge" style="padding:1px 4px;font-size:0.6rem;border-color:var(--border-color);color:var(--text-muted);">'${shape.char}'</span>
        </div>
        <div class="shape-card-actions">
          <button class="card-btn btn-up" title="Move Up (Draw later / Bring to Front)" onclick="moveShape(${shape.id}, 1)">
            <i class="fa-solid fa-arrow-up"></i>
          </button>
          <button class="card-btn btn-down" title="Move Down (Draw earlier / Send to Back)" onclick="moveShape(${shape.id}, -1)">
            <i class="fa-solid fa-arrow-down"></i>
          </button>
        </div>
      </div>
      <div class="shape-card-details">
        ${coordsSummary}
      </div>
      <div class="shape-card-actions" style="border-top:none;margin-top:0;padding-top:0;">
        <button class="card-btn btn-edit" title="Modify shape coordinates" onclick="startEditShape(${shape.id})">
          <i class="fa-solid fa-pen"></i>
        </button>
        <button class="card-btn btn-delete" title="Delete shape" onclick="deleteShape(${shape.id})">
          <i class="fa-solid fa-trash-can"></i>
        </button>
      </div>
    `;

    // Connect hovering on card to canvas cell highlighting
    card.addEventListener('mouseenter', () => {
      hoveredShapeId = shape.id;
      render();
    });
    card.addEventListener('mouseleave', () => {
      hoveredShapeId = null;
      render();
    });

    container.appendChild(card);
  });
}

// ==========================================================================
// INTERACTIVE EVENT HANDLERS (MOUSE & DRAG-DRAW)
// ==========================================================================

/**
 * Handle mouse clicks/drags on the canvas grid
 */
function bindGlobalEvents() {
  // Canvas Mouse delegation
  canvasGridEl.addEventListener('mousedown', handleCanvasMouseDown);
  canvasGridEl.addEventListener('mousemove', handleCanvasMouseMove);
  window.addEventListener('mouseup', handleCanvasMouseUp);
  canvasGridEl.addEventListener('mouseleave', handleCanvasMouseLeave);

  // Tool buttons selection
  const toolBtns = document.querySelectorAll('.tool-btn');
  toolBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Get button element (handle nesting)
      const targetBtn = e.target.closest('.tool-btn');
      const tool = targetBtn.dataset.tool;
      selectTool(tool);
    });
  });

  // Character inputs
  document.getElementById('input-draw-char').addEventListener('input', (e) => {
    const val = e.target.value;
    if (val.length > 0) {
      drawChar = val;
      render();
    }
  });

  document.getElementById('input-bg-char').addEventListener('input', (e) => {
    const val = e.target.value;
    if (val.length > 0) {
      bgChar = val;
      render();
    }
  });

  // Main Submit Action button (Add/Update Shape)
  document.getElementById('btn-submit-shape').addEventListener('click', submitShapeForm);
  
  // Cancel Edit Mode
  cancelEditBtnEl.addEventListener('click', cancelEditMode);

  // Toggle Manual inputs visibility
  document.getElementById('btn-toggle-coords').addEventListener('click', (e) => {
    const container = document.getElementById('manual-coords-container');
    const icon = e.target.closest('button').querySelector('i');
    
    if (container.style.display === 'none') {
      container.style.display = 'flex';
      icon.className = 'fa-solid fa-chevron-down';
    } else {
      container.style.display = 'none';
      icon.className = 'fa-solid fa-chevron-right';
    }
  });

  // Canvas Actions
  document.getElementById('btn-clear-canvas').addEventListener('click', clearCanvas);
  document.getElementById('btn-copy-ascii').addEventListener('click', copyASCIIArtToClipboard);
  document.getElementById('btn-download-txt').addEventListener('click', exportTxtFile);
  document.getElementById('btn-export-json').addEventListener('click', exportJSONFile);
  
  // Modal toggling
  document.getElementById('btn-import-json-trigger').addEventListener('click', openImportModal);
  document.getElementById('btn-close-modal').addEventListener('click', closeImportModal);
  document.getElementById('btn-close-modal-cancel').addEventListener('click', closeImportModal);
  document.getElementById('btn-submit-import').addEventListener('click', handleJSONImport);
}

function handleCanvasMouseDown(e) {
  const cell = e.target.closest('.c');
  if (!cell) return;

  const x = parseInt(cell.dataset.x);
  const y = parseInt(cell.dataset.y);

  // If in triangle tool, handle step-by-step clicks
  if (currentTool === 'triangle') {
    if (trianglePoints.length === 0) {
      trianglePoints.push({ x, y });
      statusMsgEl.textContent = `V1 placed. Select second vertex.`;
      showToast("Vertex 1 placed. Select vertex 2.", "info");
    } else if (trianglePoints.length === 1) {
      // Check duplicate
      if (trianglePoints[0].x === x && trianglePoints[0].y === y) return;
      trianglePoints.push({ x, y });
      statusMsgEl.textContent = `V2 placed. Select third vertex.`;
      showToast("Vertex 2 placed. Select vertex 3.", "info");
    } else if (trianglePoints.length === 2) {
      if ((trianglePoints[0].x === x && trianglePoints[0].y === y) ||
          (trianglePoints[1].x === x && trianglePoints[1].y === y)) return;
      
      const newTriangle = {
        id: nextId++,
        type: 'triangle',
        x0: trianglePoints[0].x,
        y0: trianglePoints[0].y,
        x1: trianglePoints[1].x,
        y1: trianglePoints[1].y,
        x2: x,
        y2: y,
        char: drawChar
      };
      
      shapes.push(newTriangle);
      trianglePoints = [];
      dragCurrent = null;
      statusMsgEl.textContent = `Triangle shape #${newTriangle.id} added.`;
      showToast(`Triangle #${newTriangle.id} created successfully!`, "success");
      render();
    }
    return;
  }

  // Edit Mode click-to-select: If user clicks on an existing shape, they can edit it
  if (editingShapeId === null && cell.dataset.shapeId) {
    const clickedShapeId = parseInt(cell.dataset.shapeId);
    startEditShape(clickedShapeId);
    return;
  }

  // Standard Drag-Draw trigger
  isDrawing = true;
  dragStart = { x, y };
  dragCurrent = { x, y };
  statusMsgEl.textContent = `Drawing ${currentTool}...`;
}

function handleCanvasMouseMove(e) {
  const cell = e.target.closest('.c');
  if (!cell) return;

  const x = parseInt(cell.dataset.x);
  const y = parseInt(cell.dataset.y);

  // Update HUD
  cursorHudEl.textContent = `X: ${x.toString().padStart(2, '0')}, Y: ${y.toString().padStart(2, '0')}`;

  // If drawing active
  if (isDrawing && dragStart) {
    dragCurrent = { x, y };
    
    // Update coordinates in sidebar inputs in real time for drag preview!
    syncDragCoordsToInputs(dragStart, dragCurrent);
    
    render();
  } else if (currentTool === 'triangle' && trianglePoints.length > 0) {
    dragCurrent = { x, y };
    render();
  }
}

function handleCanvasMouseUp(e) {
  if (!isDrawing || !dragStart || !dragCurrent) {
    isDrawing = false;
    return;
  }

  isDrawing = false;
  const x0 = dragStart.x;
  const y0 = dragStart.y;
  const x1 = dragCurrent.x;
  const y1 = dragCurrent.y;

  // Add the shape (unless it's degenerate/empty click)
  if (x0 === x1 && y0 === y1 && currentTool !== 'circle') {
    // Single cell click, reset
    dragStart = null;
    dragCurrent = null;
    statusMsgEl.textContent = "Ready";
    return;
  }

  let newShape = null;

  if (currentTool === 'line') {
    newShape = { id: nextId++, type: 'line', x0, y0, x1, y1, char: drawChar };
  } else if (currentTool === 'rectangle') {
    newShape = { id: nextId++, type: 'rectangle', x0, y0, x1, y1, char: drawChar };
  } else if (currentTool === 'circle') {
    const r = Math.round(Math.sqrt(Math.pow(x1 - x0, 2) + Math.pow(y1 - y0, 2)));
    if (r >= 0) {
      newShape = { id: nextId++, type: 'circle', xc: x0, yc: y0, r, char: drawChar };
    }
  }

  if (newShape) {
    shapes.push(newShape);
    statusMsgEl.textContent = `${newShape.type.toUpperCase()} shape #${newShape.id} added.`;
    showToast(`${newShape.type.charAt(0).toUpperCase() + newShape.type.slice(1)} #${newShape.id} created!`, "success");
  }

  dragStart = null;
  dragCurrent = null;
  
  // Re-sync form inputs for clean add state
  renderCoordsForm();
  render();
}

function handleCanvasMouseLeave() {
  cursorHudEl.textContent = `X: --, Y: --`;
  if (isDrawing) {
    // If they drag outside screen, cancel visual preview drawing
    isDrawing = false;
    dragStart = null;
    dragCurrent = null;
    render();
  }
}

// ==========================================================================
// TOOLBAR SELECTION & FORM SYNCING
// ==========================================================================

function selectTool(tool) {
  if (editingShapeId !== null) {
    // If editing, don't allow switching tool unless they cancel or finish edit
    showToast("Finish or cancel editing the shape first.", "warning");
    return;
  }

  currentTool = tool;
  
  // Update UI active buttons
  const toolBtns = document.querySelectorAll('.tool-btn');
  toolBtns.forEach(btn => {
    if (btn.dataset.tool === tool) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Triangle draw state reset
  trianglePoints = [];
  dragCurrent = null;

  // Render form fields matching this tool
  renderCoordsForm();

  // Helper tips update
  const tipEl = document.getElementById('tool-tip-text');
  if (tool === 'line') {
    tipEl.textContent = "Drag on the canvas to draw a Line starting at the first click and ending where you release the mouse.";
  } else if (tool === 'rectangle') {
    tipEl.textContent = "Drag on the canvas to define opposite corners of a Rectangle. A bounding outline of '*' characters will draw.";
  } else if (tool === 'circle') {
    tipEl.textContent = "Click to define the Center of a Circle, and drag outward to determine the Radius. Uses Midpoint Circle algorithm.";
  } else if (tool === 'triangle') {
    tipEl.textContent = "Click three distinct vertices on the canvas sequentially to form a Triangle. Previews lines connect active clicks.";
  }

  statusMsgEl.textContent = `Tool changed to ${tool.toUpperCase()}`;
  render();
}

/**
 * Synchronize visual drag coordinates directly into sidebar form input boxes
 */
function syncDragCoordsToInputs(start, current) {
  if (currentTool === 'line' || currentTool === 'rectangle') {
    const fX0 = document.getElementById('field-x0');
    const rX0 = document.getElementById('range-x0');
    const fY0 = document.getElementById('field-y0');
    const rY0 = document.getElementById('range-y0');
    const fX1 = document.getElementById('field-x1');
    const rX1 = document.getElementById('range-x1');
    const fY1 = document.getElementById('field-y1');
    const rY1 = document.getElementById('range-y1');

    if (fX0) { fX0.value = start.x; rX0.value = start.x; }
    if (fY0) { fY0.value = start.y; rY0.value = start.y; }
    if (fX1) { fX1.value = current.x; rX1.value = current.x; }
    if (fY1) { fY1.value = current.y; rY1.value = current.y; }
  } else if (currentTool === 'circle') {
    const fXc = document.getElementById('field-xc');
    const rXc = document.getElementById('range-xc');
    const fYc = document.getElementById('field-yc');
    const rYc = document.getElementById('range-yc');
    const fR = document.getElementById('field-r');
    const rR = document.getElementById('range-r');

    const radius = Math.round(Math.sqrt(Math.pow(current.x - start.x, 2) + Math.pow(current.y - start.y, 2)));

    if (fXc) { fXc.value = start.x; rXc.value = start.x; }
    if (fYc) { fYc.value = start.y; rYc.value = start.y; }
    if (fR) { fR.value = radius; rR.value = radius; }
  }
}

// ==========================================================================
// COORDINATES FORM & MANUAL SUBMISSION
// ==========================================================================

/**
 * Build inputs dynamically for current shape
 */
function renderCoordsForm() {
  const container = document.getElementById('coords-fields');
  const isEditing = editingShapeId !== null;
  const shape = isEditing ? shapes.find(s => s.id === editingShapeId) : null;
  const tool = isEditing ? shape.type : currentTool;

  let html = '';

  if (tool === 'line' || tool === 'rectangle') {
    const x0 = shape ? shape.x0 : (tool === 'line' ? 10 : 20);
    const y0 = shape ? shape.y0 : 5;
    const x1 = shape ? shape.x1 : (tool === 'line' ? 30 : 60);
    const y1 = shape ? shape.y1 : 15;

    html = `
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>Start X (0-79)</label>
          <input type="number" id="field-x0" min="0" max="79" value="${x0}">
          <input type="range" id="range-x0" min="0" max="79" value="${x0}">
        </div>
        <div class="input-field-coords">
          <label>Start Y (0-24)</label>
          <input type="number" id="field-y0" min="0" max="24" value="${y0}">
          <input type="range" id="range-y0" min="0" max="24" value="${y0}">
        </div>
      </div>
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>End X (0-79)</label>
          <input type="number" id="field-x1" min="0" max="79" value="${x1}">
          <input type="range" id="range-x1" min="0" max="79" value="${x1}">
        </div>
        <div class="input-field-coords">
          <label>End Y (0-24)</label>
          <input type="number" id="field-y1" min="0" max="24" value="${y1}">
          <input type="range" id="range-y1" min="0" max="24" value="${y1}">
        </div>
      </div>
    `;
    container.innerHTML = html;

    bindCoords('x0', 0, 79);
    bindCoords('y0', 0, 24);
    bindCoords('x1', 0, 79);
    bindCoords('y1', 0, 24);

  } else if (tool === 'circle') {
    const xc = shape ? shape.xc : 40;
    const yc = shape ? shape.yc : 12;
    const r = shape ? shape.r : 8;

    html = `
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>Center X (0-79)</label>
          <input type="number" id="field-xc" min="0" max="79" value="${xc}">
          <input type="range" id="range-xc" min="0" max="79" value="${xc}">
        </div>
        <div class="input-field-coords">
          <label>Center Y (0-24)</label>
          <input type="number" id="field-yc" min="0" max="24" value="${yc}">
          <input type="range" id="range-yc" min="0" max="24" value="${yc}">
        </div>
      </div>
      <div class="coord-pair">
        <div class="input-field-coords" style="grid-column: span 2;">
          <label>Radius (0-40)</label>
          <input type="number" id="field-r" min="0" max="40" value="${r}">
          <input type="range" id="range-r" min="0" max="40" value="${r}">
        </div>
      </div>
    `;
    container.innerHTML = html;

    bindCoords('xc', 0, 79);
    bindCoords('yc', 0, 24);
    bindCoords('r', 0, 40);

  } else if (tool === 'triangle') {
    const x0 = shape ? shape.x0 : 40;
    const y0 = shape ? shape.y0 : 3;
    const x1 = shape ? shape.x1 : 20;
    const y1 = shape ? shape.y1 : 20;
    const x2 = shape ? shape.x2 : 60;
    const y2 = shape ? shape.y2 : 20;

    html = `
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>Vertex 1 X</label>
          <input type="number" id="field-x0" min="0" max="79" value="${x0}">
          <input type="range" id="range-x0" min="0" max="79" value="${x0}">
        </div>
        <div class="input-field-coords">
          <label>Vertex 1 Y</label>
          <input type="number" id="field-y0" min="0" max="24" value="${y0}">
          <input type="range" id="range-y0" min="0" max="24" value="${y0}">
        </div>
      </div>
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>Vertex 2 X</label>
          <input type="number" id="field-x1" min="0" max="79" value="${x1}">
          <input type="range" id="range-x1" min="0" max="79" value="${x1}">
        </div>
        <div class="input-field-coords">
          <label>Vertex 2 Y</label>
          <input type="number" id="field-y1" min="0" max="24" value="${y1}">
          <input type="range" id="range-y1" min="0" max="24" value="${y1}">
        </div>
      </div>
      <div class="coord-pair">
        <div class="input-field-coords">
          <label>Vertex 3 X</label>
          <input type="number" id="field-x2" min="0" max="79" value="${x2}">
          <input type="range" id="range-x2" min="0" max="79" value="${x2}">
        </div>
        <div class="input-field-coords">
          <label>Vertex 3 Y</label>
          <input type="number" id="field-y2" min="0" max="24" value="${y2}">
          <input type="range" id="range-y2" min="0" max="24" value="${y2}">
        </div>
      </div>
    `;
    container.innerHTML = html;

    bindCoords('x0', 0, 79);
    bindCoords('y0', 0, 24);
    bindCoords('x1', 0, 79);
    bindCoords('y1', 0, 24);
    bindCoords('x2', 0, 79);
    bindCoords('y2', 0, 24);
  }
}

/**
 * Synchs coordinate fields
 */
function bindCoords(prefix, min, max) {
  const field = document.getElementById(`field-${prefix}`);
  const range = document.getElementById(`range-${prefix}`);

  const sync = (val) => {
    let v = parseInt(val);
    if (isNaN(v)) v = min;
    if (v < min) v = min;
    if (v > max) v = max;

    field.value = v;
    range.value = v;

    if (editingShapeId !== null) {
      const shape = shapes.find(s => s.id === editingShapeId);
      if (shape) {
        shape[prefix] = v;
        render();
      }
    } else {
      render();
    }
  };

  field.addEventListener('input', (e) => sync(e.target.value));
  range.addEventListener('input', (e) => sync(e.target.value));
}

/**
 * Read coordinates currently in fields
 */
function getFormCoordinates() {
  const coords = {};
  const inputs = document.querySelectorAll('#coords-fields input[type="number"]');
  inputs.forEach(input => {
    const key = input.id.replace('field-', '');
    coords[key] = parseInt(input.value) || 0;
  });
  return coords;
}

/**
 * Manual "Add Shape" or "Update Shape" submit
 */
function submitShapeForm() {
  const coords = getFormCoordinates();

  if (editingShapeId !== null) {
    // End edit mode, apply updates
    const shape = shapes.find(s => s.id === editingShapeId);
    if (shape) {
      Object.assign(shape, coords);
      shape.char = drawChar;
      statusMsgEl.textContent = `${shape.type.toUpperCase()} shape #${shape.id} updated.`;
      showToast(`${shape.type.charAt(0).toUpperCase() + shape.type.slice(1)} #${shape.id} updated!`, "success");
    }
    
    // Return to Add mode
    cancelEditMode();
  } else {
    // Add shape from form coordinates
    let newShape = null;

    if (currentTool === 'line') {
      newShape = {
        id: nextId++,
        type: 'line',
        x0: coords.x0,
        y0: coords.y0,
        x1: coords.x1,
        y1: coords.y1,
        char: drawChar
      };
    } else if (currentTool === 'rectangle') {
      newShape = {
        id: nextId++,
        type: 'rectangle',
        x0: coords.x0,
        y0: coords.y0,
        x1: coords.x1,
        y1: coords.y1,
        char: drawChar
      };
    } else if (currentTool === 'circle') {
      newShape = {
        id: nextId++,
        type: 'circle',
        xc: coords.xc,
        yc: coords.yc,
        r: coords.r,
        char: drawChar
      };
    } else if (currentTool === 'triangle') {
      newShape = {
        id: nextId++,
        type: 'triangle',
        x0: coords.x0,
        y0: coords.y0,
        x1: coords.x1,
        y1: coords.y1,
        x2: coords.x2,
        y2: coords.y2,
        char: drawChar
      };
    }

    if (newShape) {
      shapes.push(newShape);
      statusMsgEl.textContent = `${newShape.type.toUpperCase()} shape #${newShape.id} added manually.`;
      showToast(`${newShape.type.charAt(0).toUpperCase() + newShape.type.slice(1)} #${newShape.id} added!`, "success");
      render();
    }
  }
}

// ==========================================================================
// SHAPES LAYER MODIFICATION ACTIONS
// ==========================================================================

function deleteShape(id) {
  const index = shapes.findIndex(s => s.id === id);
  if (index !== -1) {
    const shapeType = shapes[index].type;
    shapes.splice(index, 1);
    
    if (editingShapeId === id) {
      cancelEditMode();
    }
    
    statusMsgEl.textContent = `Deleted shape #${id}`;
    showToast(`Deleted ${shapeType} #${id}`, "info");
    render();
  }
}

function startEditShape(id) {
  const shape = shapes.find(s => s.id === id);
  if (!shape) return;

  editingShapeId = id;
  currentTool = shape.type;
  
  // Set draw character input to shape's specific drawing char
  drawChar = shape.char || '*';
  document.getElementById('input-draw-char').value = drawChar;

  // Highlight active tool button (make sure editing tool matches)
  const toolBtns = document.querySelectorAll('.tool-btn');
  toolBtns.forEach(btn => {
    if (btn.dataset.tool === shape.type) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });

  // Stylize canvas to show pink editor border
  canvasGridEl.classList.add('editing-mode');

  // Change Add Shape Button to Update Shape
  formTitleEl.textContent = `MODIFY SHAPE #${id}`;
  submitShapeTextEl.textContent = "Update Shape";
  submitShapeIconEl.className = "fa-solid fa-check";
  cancelEditBtnEl.classList.remove('hidden');

  // Force coordinates container visible
  document.getElementById('manual-coords-container').style.display = 'flex';
  document.getElementById('btn-toggle-coords').querySelector('i').className = 'fa-solid fa-chevron-down';

  // Render inputs with shape coordinates
  renderCoordsForm();
  
  statusMsgEl.textContent = `Editing shape #${id}...`;
  showToast(`Editing ${shape.type} #${id}`, "warning");
  
  render();
}

function cancelEditMode() {
  editingShapeId = null;
  canvasGridEl.classList.remove('editing-mode');
  
  formTitleEl.textContent = "ADD SHAPE DETAILS";
  submitShapeTextEl.textContent = "Add Shape";
  submitShapeIconEl.className = "fa-solid fa-plus";
  cancelEditBtnEl.classList.add('hidden');

  // Re-sync form inputs to active tool defaults
  renderCoordsForm();
  
  statusMsgEl.textContent = "Edit cancelled";
  render();
}

/**
 * Z-order shifting: brings shapes forward or backward in drawings array
 * @param {number} id - Target shape ID
 * @param {number} direction - Shift direction: 1 for forward (draw later), -1 for backward (draw earlier)
 */
function moveShape(id, direction) {
  const index = shapes.findIndex(s => s.id === id);
  if (index === -1) return;

  const newIndex = index + direction;
  
  // Bounds check
  if (newIndex < 0 || newIndex >= shapes.length) {
    showToast(direction > 0 ? "Shape is already at the front layer." : "Shape is already at the bottom layer.", "info");
    return;
  }

  // Swap elements
  const temp = shapes[index];
  shapes[index] = shapes[newIndex];
  shapes[newIndex] = temp;

  statusMsgEl.textContent = `Shifted shape #${id} priority.`;
  render();
}

// ==========================================================================
// SYSTEM OPERATIONS & EXPORT/IMPORT
// ==========================================================================

function clearCanvas() {
  if (shapes.length === 0) return;
  
  if (confirm("Are you sure you want to clear all shapes? This cannot be undone.")) {
    shapes = [];
    nextId = 1;
    cancelEditMode();
    statusMsgEl.textContent = "Canvas cleared. All shapes deleted.";
    showToast("Canvas cleared", "warning");
    render();
  }
}

/**
 * Builds standard 80x25 monospace plain text copyable string
 */
function generateRawASCIIString() {
  const canvas = Array(25).fill(null).map(() => Array(80).fill(bgChar));

  shapes.forEach(shape => {
    let pts = [];
    if (shape.type === 'line') {
      pts = getLinePoints(shape.x0, shape.y0, shape.x1, shape.y1);
    } else if (shape.type === 'rectangle') {
      pts = getRectanglePoints(shape.x0, shape.y0, shape.x1, shape.y1);
    } else if (shape.type === 'circle') {
      pts = getCirclePoints(shape.xc, shape.yc, shape.r);
    } else if (shape.type === 'triangle') {
      pts = getTrianglePoints(shape.x0, shape.y0, shape.x1, shape.y1, shape.x2, shape.y2);
    }

    pts.forEach(p => {
      if (p.x >= 0 && p.x < 80 && p.y >= 0 && p.y < 25) {
        canvas[p.y][p.x] = shape.char || drawChar;
      }
    });
  });

  return canvas.map(row => row.join('')).join('\n');
}

function copyASCIIArtToClipboard() {
  const text = generateRawASCIIString();
  navigator.clipboard.writeText(text).then(() => {
    statusMsgEl.textContent = "ASCII art copied to clipboard.";
    showToast("ASCII Art copied to clipboard!", "success");
  }).catch(err => {
    console.error("Clipboard copy failed: ", err);
    showToast("Failed to copy. Check developer console.", "error");
  });
}

function exportTxtFile() {
  const text = generateRawASCIIString();
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `ascii_art_${Date.now()}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  statusMsgEl.textContent = "Downloaded ASCII Art txt file.";
  showToast("Exported .txt file successfully", "success");
}

function exportJSONFile() {
  const dataStr = JSON.stringify(shapes, null, 2);
  const blob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `ascii_shapes_${Date.now()}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  statusMsgEl.textContent = "Exported shape definitions JSON.";
  showToast("Exported JSON definitions successfully", "success");
}

function openImportModal() {
  importErrorEl.textContent = '';
  importTextareaEl.value = '';
  importModalEl.classList.add('open');
  importTextareaEl.focus();
}

function closeImportModal() {
  importModalEl.classList.remove('open');
}

function handleJSONImport() {
  const rawText = importTextareaEl.value.trim();
  if (!rawText) {
    importErrorEl.textContent = "Input text area cannot be empty.";
    return;
  }

  try {
    const parsed = JSON.parse(rawText);
    
    // Validate JSON structure
    if (!Array.isArray(parsed)) {
      throw new Error("Data must be a JSON array of shapes.");
    }

    parsed.forEach((s, idx) => {
      if (!s.type || !['line', 'rectangle', 'circle', 'triangle'].includes(s.type)) {
        throw new Error(`Item ${idx} has invalid shape type.`);
      }
      
      // Setup default IDs if missing
      if (!s.id) {
        s.id = nextId++;
      } else {
        nextId = Math.max(nextId, s.id + 1);
      }

      if (!s.char) {
        s.char = '*';
      }
    });

    // Successfully validated, override shapes
    shapes = parsed;
    cancelEditMode();
    closeImportModal();
    statusMsgEl.textContent = `Imported ${shapes.length} shapes.`;
    showToast(`Loaded ${shapes.length} shapes!`, "success");
    render();
  } catch (error) {
    importErrorEl.textContent = `JSON Error: ${error.message}`;
  }
}

// ==========================================================================
// TOAST NOTIFICATIONS & CLOCK SYSTEM
// ==========================================================================

function showToast(message, type = "info") {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconClass = 'fa-circle-info';
  if (type === 'success') iconClass = 'fa-circle-check';
  if (type === 'error') iconClass = 'fa-triangle-exclamation';
  if (type === 'warning') iconClass = 'fa-pen-to-square';

  toast.innerHTML = `<i class="fa-solid ${iconClass}"></i> &nbsp; ${message}`;
  container.appendChild(toast);

  // Automatically remove toast after fade animation complete
  setTimeout(() => {
    toast.remove();
  }, 3400); // slightly longer than CSS fade animation
}

function updateSystemTime() {
  const timeEl = document.getElementById('system-time');
  if (timeEl) {
    const now = new Date();
    timeEl.textContent = now.toTimeString().split(' ')[0];
  }
}
