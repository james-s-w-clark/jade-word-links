import { WORD_POOL } from "./words.js";
import { getClueSuggestions, lookupClueMeta } from "./hints.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const CARD_SIDES = 4; // Universal 4-word square cards across all placemat shapes

const BOARD_CONFIGS = {
  3: {
    sides: 3,
    name: "三才玉印",
    cx: 500,
    cy: 535,
    startAngleDeg: -90,
    cardRadius: 126,
    ringRadius: 152,
    clueOffset: 122,
    holeRadius: 13,
    wordRadiusFactor: 0.64,
    wordBoxW: 82,
    wordBoxH: 38,
    zhSize: 20,
    subSize: 10,
    sideNames: ["右斜边", "底边", "左斜边"],
  },
  4: {
    sides: 4,
    name: "海棠花窗",
    cx: 500,
    cy: 500,
    startAngleDeg: -135,
    cardRadius: 146,
    ringRadius: 158,
    clueOffset: 98,
    holeRadius: 16,
    wordRadiusFactor: 0.65,
    wordBoxW: 96,
    wordBoxH: 44,
    zhSize: 24,
    subSize: 11.5,
    sideNames: ["上边", "右边", "下边", "左边"],
  },
  5: {
    sides: 5,
    name: "五瓣梅花",
    cx: 500,
    cy: 512,
    startAngleDeg: -90,
    cardRadius: 106,
    ringRadius: 166,
    clueOffset: 126,
    holeRadius: 12,
    wordRadiusFactor: 0.64,
    wordBoxW: 72,
    wordBoxH: 34,
    zhSize: 17.5,
    subSize: 9.5,
    sideNames: ["右上瓣", "右下瓣", "底瓣", "左下瓣", "左上瓣"],
  },
};

// Application State
const state = {
  sides: 4,
  showPinyin: true,
  showEnglish: false,
  mode: "edit", // "edit" | "guess"
  customPool: null, // array of { zh, py, en } or null
  cards: [], // all cards in current session: { id, words: [{zh, py, en}, ...] }
  slots: [], // length = sides, each null or { cardId, rotation }
  tray: [], // array of cardIds
  clues: [], // length = sides, string
  selected: null, // null | { source: "slot", index } | { source: "tray", cardId }
  highlightedEdge: null, // null | sideIndex
  solution: null, // saved slots snapshot when entering guess mode
  checkFeedback: null, // null | { matches: boolean[], score: number }
  party: null, // null | { players, phase, currentIdx, boards }
};

let nextCardNum = 1;
let lastTapSlot = { index: -1, time: 0 };

// DOM references
const els = {
  placematLayer: document.getElementById("placemat-layer"),
  slotsLayer: document.getElementById("slots-layer"),
  cardsLayer: document.getElementById("cards-layer"),
  clueOverlay: document.getElementById("clue-overlay"),
  cardControlsOverlay: document.getElementById("card-controls-overlay"),
  cardTray: document.getElementById("card-tray"),
  trayCount: document.getElementById("tray-count"),
  edgeSummaryList: document.getElementById("edge-summary-list"),
  modeBadge: document.getElementById("mode-badge"),
  boardHint: document.getElementById("board-hint"),
  playtestDesc: document.getElementById("playtest-desc"),
  playtestActions: document.getElementById("playtest-actions"),
  guessResult: document.getElementById("guess-result"),
  chkDecoy: document.getElementById("chk-decoy"),
  togglePinyin: document.getElementById("toggle-pinyin"),
  toggleEnglish: document.getElementById("toggle-english"),
  helpDialog: document.getElementById("help-dialog"),
  partyDialog: document.getElementById("party-dialog"),
  partyPlayerCount: document.getElementById("party-player-count"),
  partyNamesGrid: document.getElementById("party-names-grid"),
  privacyCurtain: document.getElementById("privacy-curtain"),
  privacyKicker: document.getElementById("privacy-kicker"),
  privacyTitle: document.getElementById("privacy-title"),
  privacyDesc: document.getElementById("privacy-desc"),
  btnPrivacyReady: document.getElementById("btn-privacy-ready"),
  hintDialog: document.getElementById("hint-dialog"),
  hintDialogBody: document.getElementById("hint-dialog-body"),
  customWordsInput: document.getElementById("custom-words-input"),
  announcer: document.getElementById("live-announcer"),
};

// Utilities
function degToRad(deg) {
  return (deg * Math.PI) / 180;
}

function createSvgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function announce(msg) {
  els.announcer.textContent = "";
  requestAnimationFrame(() => {
    els.announcer.textContent = msg;
  });
}

function getActiveWordPool() {
  return state.customPool && state.customPool.length >= CARD_SIDES
    ? state.customPool
    : WORD_POOL;
}

function getCardById(cardId) {
  return state.cards.find((c) => c.id === cardId) || null;
}

// Geometry helpers: N-sided placemat with N universal 4-word square cards
function getGeometry(sides) {
  const cfg = BOARD_CONFIGS[sides];
  const boardStep = 360 / sides;
  const cardStep = 360 / CARD_SIDES; // 90 deg for square cards
  const slots = [];
  const edges = [];

  for (let k = 0; k < sides; k++) {
    const cornerAngleDeg = cfg.startAngleDeg + k * boardStep;
    const cornerRad = degToRad(cornerAngleDeg);
    const x = cfg.cx + cfg.ringRadius * Math.cos(cornerRad);
    const y = cfg.cy + cfg.ringRadius * Math.sin(cornerRad);

    // Square card vertices: vertex 0 points outward along cornerAngleDeg
    const vertices = [];
    for (let v = 0; v < CARD_SIDES; v++) {
      const a = degToRad(cornerAngleDeg + v * cardStep);
      vertices.push({
        x: x + cfg.cardRadius * Math.cos(a),
        y: y + cfg.cardRadius * Math.sin(a),
      });
    }

    // Local edge midpoints & outward normals (j = 0..3)
    // Edge 0 faces outer side k; Edge 3 faces outer side (k - 1 + sides) % sides.
    const apothem = cfg.cardRadius * Math.cos(Math.PI / CARD_SIDES);
    const localEdges = [];
    for (let j = 0; j < CARD_SIDES; j++) {
      const normalDeg = cornerAngleDeg + cardStep / 2 + j * cardStep;
      const normalRad = degToRad(normalDeg);
      const wordDist = apothem * cfg.wordRadiusFactor;
      localEdges.push({
        j,
        normalDeg,
        wordX: x + wordDist * Math.cos(normalRad),
        wordY: y + wordDist * Math.sin(normalRad),
        midX: x + apothem * Math.cos(normalRad),
        midY: y + apothem * Math.sin(normalRad),
        isOuter: j === 0 || j === CARD_SIDES - 1,
        outerSideIndex: j === 0 ? k : j === CARD_SIDES - 1 ? (k - 1 + sides) % sides : null,
      });
    }

    slots.push({
      index: k,
      x,
      y,
      cornerAngleDeg,
      vertices,
      localEdges,
    });
  }

  // Outer edges (k connects slot k's local edge 0 and slot (k+1)%sides's local edge 3)
  const bigRadius = cfg.ringRadius + cfg.cardRadius;
  const bigApothem = bigRadius * Math.cos(Math.PI / sides);

  for (let k = 0; k < sides; k++) {
    const nextK = (k + 1) % sides;
    const normalDeg = cfg.startAngleDeg + boardStep / 2 + k * boardStep;
    const normalRad = degToRad(normalDeg);
    const midX = cfg.cx + bigApothem * Math.cos(normalRad);
    const midY = cfg.cy + bigApothem * Math.sin(normalRad);
    const clueX = cfg.cx + (bigApothem + cfg.clueOffset) * Math.cos(normalRad);
    const clueY = cfg.cy + (bigApothem + cfg.clueOffset) * Math.sin(normalRad);

    // Bracket anchor points near the two outer word midpoints
    const pA = slots[k].localEdges[0];
    const pB = slots[nextK].localEdges[CARD_SIDES - 1];

    edges.push({
      index: k,
      name: cfg.sideNames[k],
      normalDeg,
      midX,
      midY,
      clueX,
      clueY,
      slotA: k,
      edgeA: 0,
      slotB: nextK,
      edgeB: CARD_SIDES - 1,
      anchorA: { x: pA.midX, y: pA.midY },
      anchorB: { x: pB.midX, y: pB.midY },
    });
  }

  return { cfg, slots, edges, bigRadius, bigApothem };
}

function getWordOnEdge(slotData, localEdgeIndex) {
  if (!slotData) return null;
  const card = getCardById(slotData.cardId);
  if (!card) return null;
  const wordIndex = (localEdgeIndex - slotData.rotation + CARD_SIDES * 4) % CARD_SIDES;
  return card.words[wordIndex];
}

function getOuterEdgePair(edgeIndex) {
  const geom = getGeometry(state.sides);
  const edge = geom.edges[edgeIndex];
  const wordA = getWordOnEdge(state.slots[edge.slotA], edge.edgeA);
  const wordB = getWordOnEdge(state.slots[edge.slotB], edge.edgeB);
  return { wordA, wordB };
}

// Dealing & Game Actions
function dealNewCards({ autoPlace = true } = {}) {
  const sides = state.sides;
  const pool = shuffle(getActiveWordPool());
  const needed = sides * CARD_SIDES;

  // Repeat pool if custom pool is smaller than needed
  const wordsStream = [];
  while (wordsStream.length < needed) {
    wordsStream.push(...shuffle(pool));
  }

  nextCardNum = 1;
  state.cards = [];
  for (let i = 0; i < sides; i++) {
    state.cards.push({
      id: `card-${nextCardNum++}`,
      label: `卡 ${i + 1}`,
      words: wordsStream.slice(i * CARD_SIDES, (i + 1) * CARD_SIDES),
    });
  }

  state.mode = "edit";
  state.solution = null;
  state.checkFeedback = null;
  state.selected = null;
  state.highlightedEdge = null;
  state.clues = Array(sides).fill("");

  if (autoPlace) {
    state.slots = state.cards.map((c) => ({
      cardId: c.id,
      rotation: Math.floor(Math.random() * CARD_SIDES),
    }));
    state.tray = [];
  } else {
    state.slots = Array(sides).fill(null);
    state.tray = state.cards.map((c) => c.id);
  }

  renderAll();
  announce(`已发出 ${sides} 张新词卡。`);
}

function drawExtraCard() {
  const usedWords = new Set(
    state.cards.flatMap((c) => c.words.map((w) => w.zh))
  );
  const pool = getActiveWordPool();
  const fresh = shuffle(pool.filter((w) => !usedWords.has(w.zh)));
  const fallback = shuffle(pool);
  const words = [...fresh, ...fallback].slice(0, CARD_SIDES);

  const card = {
    id: `card-${nextCardNum++}`,
    label: `新卡 ${nextCardNum - 1}`,
    words,
  };
  state.cards.push(card);
  state.tray.push(card.id);
  state.selected = { source: "tray", cardId: card.id };
  renderAll();
  announce(`已抽出一张替换词卡放入手牌区。`);
}

function autoPlaceCards() {
  const sides = state.sides;
  const available = [...state.tray];
  const shuffledTray = shuffle(available);

  for (let i = 0; i < sides; i++) {
    if (!state.slots[i] && shuffledTray.length > 0) {
      const cardId = shuffledTray.shift();
      state.slots[i] = {
        cardId,
        rotation: Math.floor(Math.random() * CARD_SIDES),
      };
    }
  }
  state.tray = shuffledTray;
  state.selected = null;
  state.checkFeedback = null;
  renderAll();
  announce("已自动摆放剩余词卡。");
}

function clearBoard() {
  const placedIds = state.slots.filter(Boolean).map((s) => s.cardId);
  state.tray = [...state.tray, ...placedIds];
  state.slots = Array(state.sides).fill(null);
  state.selected = null;
  state.checkFeedback = null;
  renderAll();
  announce("已将底盘上的词卡全部收回手牌区。");
}

function rotateSlot(slotIndex, delta) {
  const slot = state.slots[slotIndex];
  if (!slot) return;
  slot.rotation = (slot.rotation + delta + CARD_SIDES) % CARD_SIDES;
  state.checkFeedback = null;
  renderAll();
  announce(`已旋转第 ${slotIndex + 1} 号卡槽的词卡。`);
}

function removeSlotToTray(slotIndex) {
  const slot = state.slots[slotIndex];
  if (!slot) return;
  state.tray.push(slot.cardId);
  state.slots[slotIndex] = null;
  state.selected = null;
  state.checkFeedback = null;
  renderAll();
  announce(`已将词卡移回手牌区。`);
}

function handleSlotClick(slotIndex) {
  const current = state.slots[slotIndex];

  if (!state.selected) {
    if (current) {
      state.selected = { source: "slot", index: slotIndex };
      renderAll();
    }
    return;
  }

  // Clicking the already-selected slot deselects it (double-tap or right-click rotates)
  if (state.selected.source === "slot" && state.selected.index === slotIndex) {
    state.selected = null;
    renderAll();
    return;
  }

  // Place from tray into slot (swapping existing card back to tray)
  if (state.selected.source === "tray") {
    const incomingId = state.selected.cardId;
    state.tray = state.tray.filter((id) => id !== incomingId);
    if (current) {
      state.tray.push(current.cardId);
    }
    state.slots[slotIndex] = { cardId: incomingId, rotation: 0 };
    state.selected = { source: "slot", index: slotIndex };
    state.checkFeedback = null;
    renderAll();
    announce(`已放入第 ${slotIndex + 1} 号卡槽。`);
    return;
  }

  // Swap two slots
  if (state.selected.source === "slot") {
    const fromIdx = state.selected.index;
    const fromData = state.slots[fromIdx];
    state.slots[fromIdx] = current;
    state.slots[slotIndex] = fromData;
    state.selected = { source: "slot", index: slotIndex };
    state.checkFeedback = null;
    renderAll();
    announce(`已交换第 ${fromIdx + 1} 与第 ${slotIndex + 1} 号卡槽的词卡。`);
  }
}

function handleTrayCardClick(cardId) {
  if (state.selected && state.selected.source === "tray" && state.selected.cardId === cardId) {
    state.selected = null;
    renderAll();
    return;
  }

  // If a slot was selected, swap that slot's card with this tray card
  if (state.selected && state.selected.source === "slot") {
    const slotIndex = state.selected.index;
    const prevSlot = state.slots[slotIndex];
    state.tray = state.tray.filter((id) => id !== cardId);
    if (prevSlot) {
      state.tray.push(prevSlot.cardId);
    }
    state.slots[slotIndex] = { cardId, rotation: 0 };
    state.selected = { source: "slot", index: slotIndex };
    state.checkFeedback = null;
    renderAll();
    announce(`已将手牌放入第 ${slotIndex + 1} 号卡槽。`);
    return;
  }

  state.selected = { source: "tray", cardId };
  renderAll();
}

// Guess / Playtest Mode
function startGuessMode() {
  const allPlaced = state.slots.every(Boolean);
  if (!allPlaced) {
    announce("请先将底盘上的所有卡槽都放满词卡，再开始猜题测试。");
    els.guessResult.hidden = false;
    els.guessResult.className = "guess-result";
    els.guessResult.textContent = "请先放满所有卡槽（可以点击「随机摆牌」），再开始猜题测试。";
    return;
  }

  // Save solution snapshot
  state.solution = state.slots.map((s) => ({ ...s }));
  const cardIds = state.slots.map((s) => s.cardId);

  // Optionally add 1 fresh decoy card
  if (els.chkDecoy.checked) {
    const usedWords = new Set(
      state.cards.flatMap((c) => c.words.map((w) => w.zh))
    );
    const pool = getActiveWordPool();
    const fresh = shuffle(pool.filter((w) => !usedWords.has(w.zh)));
    const fallback = shuffle(pool);
    const decoy = {
      id: `decoy-${nextCardNum++}`,
      label: "干扰牌?",
      words: [...fresh, ...fallback].slice(0, CARD_SIDES),
      isDecoy: true,
    };
    state.cards.push(decoy);
    cardIds.push(decoy.id);
  }

  // Relabel cards neutrally during guess mode so card numbers don't spoil slot order
  const shuffledIds = shuffle(cardIds);
  shuffledIds.forEach((id, idx) => {
    const c = getCardById(id);
    if (c) c.guessLabel = `词卡 ${String.fromCharCode(65 + idx)}`;
  });

  state.mode = "guess";
  state.slots = Array(state.sides).fill(null);
  state.tray = shuffledIds;
  state.selected = null;
  state.checkFeedback = null;
  renderAll();
  announce("已进入猜题测试模式，请根据四周线索还原词卡位置与朝向。");
}

function checkGuessAnswer() {
  if (!state.solution) return;
  const matches = state.slots.map((slot, i) => {
    const sol = state.solution[i];
    return Boolean(slot && sol && slot.cardId === sol.cardId && slot.rotation === sol.rotation);
  });
  const score = matches.filter(Boolean).length;
  state.checkFeedback = { matches, score };
  renderAll();
  announce(`核对完成：答对 ${score} / ${state.sides} 张词卡。`);
}

function revealSolution() {
  if (!state.solution) return;
  const solutionIds = new Set(state.solution.map((s) => s.cardId));
  state.slots = state.solution.map((s) => ({ ...s }));
  state.tray = state.cards
    .filter((c) => !solutionIds.has(c.id))
    .map((c) => c.id);
  state.checkFeedback = {
    matches: Array(state.sides).fill(true),
    score: state.sides,
  };
  state.selected = null;
  renderAll();
  announce("已显示原题正确摆放与旋转朝向。");
}

function exitGuessMode() {
  if (state.solution) {
    state.slots = state.solution.map((s) => ({ ...s }));
  }
  // Remove decoy cards
  state.cards = state.cards.filter((c) => !c.isDecoy);
  const placedIds = new Set(state.slots.filter(Boolean).map((s) => s.cardId));
  state.tray = state.cards.filter((c) => !placedIds.has(c.id)).map((c) => c.id);
  state.mode = "edit";
  state.solution = null;
  state.checkFeedback = null;
  state.selected = null;
  renderAll();
  announce("已返回出题模式。");
}

// Rendering: Decorative Chinese Placemat SVG
function renderPlacemat(geom) {
  const layer = els.placematLayer;
  layer.innerHTML = "";
  const { cfg, slots, edges, bigRadius } = geom;

  const group = createSvgEl("g", { filter: "url(#board-shadow)" });

  if (cfg.sides === 4) {
    // 海棠花窗 (Chinese 4-lobed Begonia Window Plaque)
    const pad = 42;
    const half = geom.bigApothem + pad;
    const cx = cfg.cx;
    const cy = cfg.cy;
    const lobe = 34;
    const corner = 54;

    // Outer begonia frame using smooth curves
    const d = [
      `M ${cx - half + corner} ${cy - half}`,
      `Q ${cx} ${cy - half - lobe} ${cx + half - corner} ${cy - half}`,
      `Q ${cx + half} ${cy - half} ${cx + half} ${cy - half + corner}`,
      `Q ${cx + half + lobe} ${cy} ${cx + half} ${cy + half - corner}`,
      `Q ${cx + half} ${cy + half} ${cx + half - corner} ${cy + half}`,
      `Q ${cx} ${cy + half + lobe} ${cx - half + corner} ${cy + half}`,
      `Q ${cx - half} ${cy + half} ${cx - half} ${cy + half - corner}`,
      `Q ${cx - half - lobe} ${cy} ${cx - half} ${cy - half + corner}`,
      `Q ${cx - half} ${cy - half} ${cx - half + corner} ${cy - half}`,
      "Z",
    ].join(" ");

    group.appendChild(
      createSvgEl("path", {
        d,
        fill: "url(#jade-grad)",
        stroke: "url(#gold-grad)",
        "stroke-width": 7,
      })
    );

    // Inner gold filigree border
    const inHalf = geom.bigApothem + 22;
    group.appendChild(
      createSvgEl("rect", {
        x: cx - inHalf,
        y: cy - inHalf,
        width: inHalf * 2,
        height: inHalf * 2,
        rx: 28,
        fill: "none",
        stroke: "rgba(229, 197, 126, 0.45)",
        "stroke-width": 2,
      })
    );

    // Central traditional square-coin medallion
    group.appendChild(
      createSvgEl("circle", {
        cx,
        cy,
        r: 22,
        fill: "#14362f",
        stroke: "url(#gold-grad)",
        "stroke-width": 2.5,
      })
    );
    group.appendChild(
      createSvgEl("rect", {
        x: cx - 7,
        y: cy - 7,
        width: 14,
        height: 14,
        fill: "none",
        stroke: "#e5c57e",
        "stroke-width": 2,
      })
    );
  } else if (cfg.sides === 3) {
    // 三才玉印 (Rounded Triangular Jade Seal)
    const R = bigRadius + 78;
    const pts = [];
    for (let k = 0; k < 3; k++) {
      const a = degToRad(cfg.startAngleDeg + k * 120);
      pts.push({
        x: cfg.cx + R * Math.cos(a),
        y: cfg.cy + R * Math.sin(a),
      });
    }

    // Smooth rounded triangle path
    const lerp = (p1, p2, t) => ({
      x: p1.x + (p2.x - p1.x) * t,
      y: p1.y + (p2.y - p1.y) * t,
    });
    const t = 0.16;
    const dParts = [];
    for (let i = 0; i < 3; i++) {
      const prev = pts[(i + 2) % 3];
      const curr = pts[i];
      const next = pts[(i + 1) % 3];
      const pStart = lerp(curr, prev, t);
      const pEnd = lerp(curr, next, t);
      if (i === 0) dParts.push(`M ${pStart.x} ${pStart.y}`);
      else dParts.push(`L ${pStart.x} ${pStart.y}`);
      dParts.push(`Q ${curr.x} ${curr.y} ${pEnd.x} ${pEnd.y}`);
    }
    dParts.push("Z");

    group.appendChild(
      createSvgEl("path", {
        d: dParts.join(" "),
        fill: "url(#jade-grad)",
        stroke: "url(#gold-grad)",
        "stroke-width": 7,
        "stroke-linejoin": "round",
      })
    );

    // Central golden seal medallion
    group.appendChild(
      createSvgEl("circle", {
        cx: cfg.cx,
        cy: cfg.cy,
        r: 30,
        fill: "#14362f",
        stroke: "url(#gold-grad)",
        "stroke-width": 2.5,
      })
    );
    const centerText = createSvgEl("text", {
      x: cfg.cx,
      y: cfg.cy + 1,
      fill: "#e5c57e",
      "font-size": 18,
      "font-family": "var(--font-serif)",
      "font-weight": 700,
      "text-anchor": "middle",
      "dominant-baseline": "central",
    });
    centerText.textContent = "三才";
    group.appendChild(centerText);
  } else if (cfg.sides === 5) {
    // 五瓣梅花 (Five-Petal Plum Blossom Jade Plaque)
    const cx = cfg.cx;
    const cy = cfg.cy;

    // 5 lush blossom petals centered slightly outward along each slot corner
    for (let k = 0; k < 5; k++) {
      const s = slots[k];
      group.appendChild(
        createSvgEl("circle", {
          cx: s.x,
          cy: s.y,
          r: cfg.cardRadius + 38,
          fill: "url(#jade-grad)",
          stroke: "url(#gold-grad)",
          "stroke-width": 6,
        })
      );
    }

    // Inner fill union so petal seams blend seamlessly into one jade blossom
    for (let k = 0; k < 5; k++) {
      const s = slots[k];
      group.appendChild(
        createSvgEl("circle", {
          cx: s.x,
          cy: s.y,
          r: cfg.cardRadius + 34,
          fill: "url(#jade-grad)",
        })
      );
    }
    group.appendChild(
      createSvgEl("circle", {
        cx,
        cy,
        r: cfg.ringRadius * 0.85,
        fill: "url(#jade-grad)",
      })
    );

    // Central golden plum blossom stamen
    group.appendChild(
      createSvgEl("circle", {
        cx,
        cy,
        r: 22,
        fill: "#14362f",
        stroke: "url(#gold-grad)",
        "stroke-width": 2.5,
      })
    );
    for (let k = 0; k < 5; k++) {
      const a = degToRad(cfg.startAngleDeg + k * 72);
      const sx = cx + 38 * Math.cos(a);
      const sy = cy + 38 * Math.sin(a);
      group.appendChild(
        createSvgEl("line", {
          x1: cx + 22 * Math.cos(a),
          y1: cy + 22 * Math.sin(a),
          x2: sx,
          y2: sy,
          stroke: "#e5c57e",
          "stroke-width": 1.8,
        })
      );
      group.appendChild(
        createSvgEl("circle", {
          cx: sx,
          cy: sy,
          r: 4,
          fill: "#e5c57e",
        })
      );
    }
  }

  layer.appendChild(group);

  // Decorative brackets connecting each pair of outer words to its clue box
  edges.forEach((edge) => {
    const isHi = state.highlightedEdge === edge.index;
    const rad = degToRad(edge.normalDeg);
    const outDist = 26;
    const ax = edge.anchorA.x + outDist * Math.cos(rad);
    const ay = edge.anchorA.y + outDist * Math.sin(rad);
    const bx = edge.anchorB.x + outDist * Math.cos(rad);
    const by = edge.anchorB.y + outDist * Math.sin(rad);
    const mx = (ax + bx) / 2;
    const my = (ay + by) / 2;
    const tipX = mx + 22 * Math.cos(rad);
    const tipY = my + 22 * Math.sin(rad);

    const pathD = `M ${edge.anchorA.x} ${edge.anchorA.y} L ${ax} ${ay} L ${bx} ${by} L ${edge.anchorB.x} ${edge.anchorB.y} M ${mx} ${my} L ${tipX} ${tipY}`;
    layer.appendChild(
      createSvgEl("path", {
        d: pathD,
        class: `edge-bracket${isHi ? " is-highlighted" : ""}`,
      })
    );
  });
}

// Rendering: Slots & Placed Cards
function renderSlotsAndCards(geom) {
  els.slotsLayer.innerHTML = "";
  els.cardsLayer.innerHTML = "";
  els.cardControlsOverlay.innerHTML = "";

  const { cfg, slots } = geom;

  slots.forEach((slotGeom) => {
    const slotData = state.slots[slotGeom.index];
    const ptsStr = slotGeom.vertices.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

    // Empty slot drop target
    const slotPoly = createSvgEl("polygon", {
      points: ptsStr,
      class: `slot-polygon${state.selected && !slotData ? " drop-target" : ""}`,
      "data-slot-index": slotGeom.index,
      role: "button",
      tabindex: "0",
      "aria-label": `卡槽 ${slotGeom.index + 1}${slotData ? "（已放置词卡）" : "（空）"}`,
    });

    slotPoly.addEventListener("click", () => handleSlotClick(slotGeom.index));
    slotPoly.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSlotClick(slotGeom.index);
      }
    });
    slotPoly.addEventListener("dragover", (e) => {
      e.preventDefault();
      slotPoly.classList.add("drop-target");
    });
    slotPoly.addEventListener("dragleave", () => {
      slotPoly.classList.remove("drop-target");
    });
    slotPoly.addEventListener("drop", (e) => {
      e.preventDefault();
      slotPoly.classList.remove("drop-target");
      const draggedCardId = e.dataTransfer.getData("text/plain");
      if (draggedCardId) {
        placeCardByDrag(draggedCardId, slotGeom.index);
      }
    });

    els.slotsLayer.appendChild(slotPoly);

    if (!slotData) {
      const label = createSvgEl("text", {
        x: slotGeom.x,
        y: slotGeom.y,
        class: "slot-label",
      });
      label.textContent = `卡槽 ${slotGeom.index + 1}`;
      els.slotsLayer.appendChild(label);
      return;
    }

    // Placed Card Group
    const isSelected =
      state.selected &&
      state.selected.source === "slot" &&
      state.selected.index === slotGeom.index;

    let feedbackClass = "";
    let feedbackLabel = "";
    if (state.checkFeedback) {
      const isMatch = state.checkFeedback.matches[slotGeom.index];
      feedbackClass = isMatch ? " correct" : " incorrect";
      feedbackLabel = isMatch ? "，核对结果：正确" : "，核对结果：位置或朝向有误";
    }

    const cardG = createSvgEl("g", {
      class: `card-group${isSelected ? " selected" : ""}${feedbackClass}`,
      filter: "url(#card-shadow)",
      role: "button",
      tabindex: "0",
      "aria-label": `第 ${slotGeom.index + 1} 号卡槽的词卡，单击选中，双击或右键顺时针旋转${feedbackLabel}`,
    });

    cardG.addEventListener("click", () => handleSlotClick(slotGeom.index));
    cardG.addEventListener("dblclick", (e) => {
      e.preventDefault();
      e.stopPropagation();
      state.selected = { source: "slot", index: slotGeom.index };
      rotateSlot(slotGeom.index, 1);
    });
    cardG.addEventListener("touchend", (e) => {
      const now = Date.now();
      if (lastTapSlot.index === slotGeom.index && now - lastTapSlot.time < 320) {
        e.preventDefault();
        lastTapSlot = { index: -1, time: 0 };
        state.selected = { source: "slot", index: slotGeom.index };
        rotateSlot(slotGeom.index, 1);
      } else {
        lastTapSlot = { index: slotGeom.index, time: now };
      }
    });
    cardG.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      state.selected = { source: "slot", index: slotGeom.index };
      rotateSlot(slotGeom.index, 1);
    });
    cardG.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleSlotClick(slotGeom.index);
      }
    });
    cardG.addEventListener("dragover", (e) => e.preventDefault());
    cardG.addEventListener("drop", (e) => {
      e.preventDefault();
      const draggedCardId = e.dataTransfer.getData("text/plain");
      if (draggedCardId) {
        placeCardByDrag(draggedCardId, slotGeom.index);
      }
    });

    // Card polygon body
    cardG.appendChild(
      createSvgEl("polygon", {
        points: ptsStr,
        class: "card-body",
      })
    );

    // Subtle inner decorative frame
    const innerPts = slotGeom.vertices
      .map((p) => {
        const ix = slotGeom.x + (p.x - slotGeom.x) * 0.9;
        const iy = slotGeom.y + (p.y - slotGeom.y) * 0.9;
        return `${ix.toFixed(1)},${iy.toFixed(1)}`;
      })
      .join(" ");
    cardG.appendChild(
      createSvgEl("polygon", {
        points: innerPts,
        class: "card-inner-frame",
      })
    );

    // Center punched hole (with non-color ✓ / ✗ indicator in Guess Mode feedback)
    cardG.appendChild(
      createSvgEl("circle", {
        cx: slotGeom.x,
        cy: slotGeom.y,
        r: cfg.holeRadius,
        class: "card-hole",
      })
    );
    if (state.checkFeedback && !isSelected) {
      const isMatch = state.checkFeedback.matches[slotGeom.index];
      const badge = createSvgEl("text", {
        x: slotGeom.x,
        y: slotGeom.y + 1,
        class: `card-status-badge ${isMatch ? "correct" : "incorrect"}`,
        "aria-hidden": "true",
      });
      badge.textContent = isMatch ? "✓" : "✗";
      cardG.appendChild(badge);
    }

    // Render each word on its local edge
    slotGeom.localEdges.forEach((le) => {
      const word = getWordOnEdge(slotData, le.j);
      if (!word) return;

      const isHighlighted =
        le.isOuter && state.highlightedEdge === le.outerSideIndex;

      const wordG = createSvgEl("g", {
        class: `card-word-group ${le.isOuter ? "is-outer" : "is-inner"}${
          isHighlighted ? " is-highlighted" : ""
        }`,
      });

      const showSub =
        (state.showPinyin && word.py) || (state.showEnglish && word.en);
      const bothSubs = state.showPinyin && word.py && state.showEnglish && word.en;
      const boxH = showSub ? cfg.wordBoxH + 10 : cfg.wordBoxH - 4;
      const baseW = word.zh.length >= 4 ? cfg.wordBoxW + 14 : cfg.wordBoxW;
      const boxW = bothSubs ? baseW + 24 : baseW;

      wordG.appendChild(
        createSvgEl("rect", {
          x: le.wordX - boxW / 2,
          y: le.wordY - boxH / 2,
          width: boxW,
          height: boxH,
          class: "card-word-bg",
        })
      );

      const zhY = showSub ? le.wordY - 8 : le.wordY;
      const zhText = createSvgEl("text", {
        x: le.wordX,
        y: zhY,
        class: "card-word-zh",
        "font-size": word.zh.length >= 4 ? cfg.zhSize - 3 : cfg.zhSize,
      });
      zhText.textContent = word.zh;
      wordG.appendChild(zhText);

      if (showSub) {
        const subParts = [];
        if (state.showPinyin && word.py) subParts.push(word.py);
        if (state.showEnglish && word.en) subParts.push(word.en);
        const subText = createSvgEl("text", {
          x: le.wordX,
          y: le.wordY + 12,
          class: "card-word-sub",
          "font-size": bothSubs ? Math.max(8.5, cfg.subSize - 1.5) : cfg.subSize,
        });
        subText.textContent = subParts.join(" · ");
        wordG.appendChild(subText);
      }

      cardG.appendChild(wordG);
    });

    els.cardsLayer.appendChild(cardG);

    // Floating mini rotate/remove controls when selected
    if (isSelected) {
      const bar = document.createElement("div");
      bar.className = "card-mini-controls";
      bar.style.left = `${(slotGeom.x / 1000) * 100}%`;
      bar.style.top = `${(slotGeom.y / 1000) * 100}%`;

      const btnCCW = document.createElement("button");
      btnCCW.type = "button";
      btnCCW.className = "mini-btn";
      btnCCW.textContent = "↺";
      btnCCW.setAttribute("aria-label", `逆时针旋转卡槽 ${slotGeom.index + 1}`);
      btnCCW.addEventListener("click", (e) => {
        e.stopPropagation();
        rotateSlot(slotGeom.index, -1);
      });

      const btnCW = document.createElement("button");
      btnCW.type = "button";
      btnCW.className = "mini-btn";
      btnCW.textContent = "↻";
      btnCW.setAttribute("aria-label", `顺时针旋转卡槽 ${slotGeom.index + 1}`);
      btnCW.addEventListener("click", (e) => {
        e.stopPropagation();
        rotateSlot(slotGeom.index, 1);
      });

      const btnRemove = document.createElement("button");
      btnRemove.type = "button";
      btnRemove.className = "mini-btn";
      btnRemove.textContent = "↓";
      btnRemove.setAttribute("aria-label", `移回手牌区`);
      btnRemove.addEventListener("click", (e) => {
        e.stopPropagation();
        removeSlotToTray(slotGeom.index);
      });

      bar.append(btnCCW, btnCW, btnRemove);
      els.cardControlsOverlay.appendChild(bar);
    }
  });
}

function placeCardByDrag(draggedCardId, targetSlotIndex) {
  const fromSlotIdx = state.slots.findIndex((s) => s && s.cardId === draggedCardId);
  const targetSlot = state.slots[targetSlotIndex];

  if (fromSlotIdx !== -1) {
    if (fromSlotIdx === targetSlotIndex) return;
    state.slots[targetSlotIndex] = state.slots[fromSlotIdx];
    state.slots[fromSlotIdx] = targetSlot;
  } else {
    state.tray = state.tray.filter((id) => id !== draggedCardId);
    if (targetSlot) {
      state.tray.push(targetSlot.cardId);
    }
    state.slots[targetSlotIndex] = { cardId: draggedCardId, rotation: 0 };
  }

  state.selected = { source: "slot", index: targetSlotIndex };
  state.checkFeedback = null;
  renderAll();
}

// Rendering: Outer Edge Clue Inputs
function renderClues(geom) {
  const activeInputId = document.activeElement?.id;
  els.clueOverlay.innerHTML = "";

  geom.edges.forEach((edge) => {
    const { wordA, wordB } = getOuterEdgePair(edge.index);
    const isHi = state.highlightedEdge === edge.index;

    const box = document.createElement("div");
    box.className = `clue-box${isHi ? " is-highlighted" : ""}`;
    box.style.left = `${(edge.clueX / 1000) * 100}%`;
    box.style.top = `${(edge.clueY / 1000) * 100}%`;

    const inputId = `clue-input-${edge.index}`;
    const label = document.createElement("label");
    label.className = "clue-pair-label";
    label.setAttribute("for", inputId);

    if (wordA || wordB) {
      const spanA = document.createElement("span");
      spanA.textContent = wordA ? wordA.zh : "—";
      const dot = document.createElement("span");
      dot.className = "pair-dot";
      dot.textContent = "+";
      const spanB = document.createElement("span");
      spanB.textContent = wordB ? wordB.zh : "—";
      label.append(spanA, dot, spanB);
    } else {
      label.textContent = `${edge.name} · 线索`;
    }

    const input = document.createElement("input");
    input.type = "text";
    input.id = inputId;
    input.className = "clue-input";
    input.value = state.clues[edge.index] || "";
    input.placeholder = "输入联想词";
    input.readOnly = state.mode === "guess";
    input.autocomplete = "off";

    input.addEventListener("focus", () => {
      if (state.highlightedEdge !== edge.index) {
        state.highlightedEdge = edge.index;
        updateHighlightOnly();
      }
    });
    input.addEventListener("blur", () => {
      if (state.highlightedEdge === edge.index) {
        state.highlightedEdge = null;
        updateHighlightOnly();
      }
    });
    input.addEventListener("input", (e) => {
      state.clues[edge.index] = e.target.value;
      updateClueGloss(glossEl, e.target.value);
      renderEdgeSummary(geom);
    });

    const glossEl = document.createElement("div");
    glossEl.className = "clue-gloss";
    updateClueGloss(glossEl, state.clues[edge.index] || "");

    box.addEventListener("mouseenter", () => {
      if (state.highlightedEdge !== edge.index) {
        state.highlightedEdge = edge.index;
        updateHighlightOnly();
      }
    });
    box.addEventListener("mouseleave", () => {
      if (document.activeElement !== input && state.highlightedEdge === edge.index) {
        state.highlightedEdge = null;
        updateHighlightOnly();
      }
    });

    const inputRow = document.createElement("div");
    inputRow.className = "clue-input-row";
    inputRow.appendChild(input);

    if (state.mode === "edit") {
      const helpBtn = document.createElement("button");
      helpBtn.type = "button";
      helpBtn.className = "clue-help-btn";
      helpBtn.textContent = "?";
      helpBtn.disabled = !(wordA && wordB);
      helpBtn.setAttribute(
        "aria-label",
        wordA && wordB
          ? `查看「${wordA.zh}」与「${wordB.zh}」的词义和连词示例`
          : `${edge.name} 词义与连词示例（需先放满两张词卡）`
      );
      helpBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        openHintDialog(edge.index);
      });
      inputRow.appendChild(helpBtn);
    }

    box.append(label, inputRow, glossEl);
    els.clueOverlay.appendChild(box);
  });

  if (activeInputId) {
    const toRestore = document.getElementById(activeInputId);
    if (toRestore) {
      toRestore.focus({ preventScroll: true });
    }
  }
}

function formatClueGloss(clueText) {
  const meta = lookupClueMeta(clueText);
  if (!meta) return "";
  const parts = [];
  if (state.showPinyin && meta.py) parts.push(meta.py);
  if (state.showEnglish && meta.en) parts.push(meta.en);
  return parts.join(" · ");
}

function updateClueGloss(el, clueText) {
  const text = formatClueGloss(clueText);
  el.textContent = text;
  el.hidden = !text;
}

function updateHighlightOnly() {
  const geom = getGeometry(state.sides);
  renderPlacemat(geom);
  renderSlotsAndCards(geom);
  renderEdgeSummary(geom);

  // Sync clue-box highlight classes without rebuilding inputs (preserves IME composition!)
  const boxes = els.clueOverlay.querySelectorAll(".clue-box");
  boxes.forEach((box, i) => {
    box.classList.toggle("is-highlighted", state.highlightedEdge === i);
  });
}

// Rendering: Card Tray
function renderTray() {
  els.cardTray.innerHTML = "";
  els.trayCount.textContent = `${state.tray.length} 张`;

  if (state.tray.length === 0) {
    const empty = document.createElement("div");
    empty.className = "tray-empty";
    empty.textContent =
      state.mode === "guess"
        ? "所有词卡已放上底盘，点击「核对答案」验证！"
        : "所有词卡都已摆在玉盘上。可点击卡片上的 ↓ 收回，或点右上角抽新牌。";
    els.cardTray.appendChild(empty);
    return;
  }

  state.tray.forEach((cardId) => {
    const card = getCardById(cardId);
    if (!card) return;

    const isSelected =
      state.selected &&
      state.selected.source === "tray" &&
      state.selected.cardId === cardId;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `tray-card-item${isSelected ? " selected" : ""}`;
    btn.draggable = true;
    btn.setAttribute("aria-pressed", String(Boolean(isSelected)));

    btn.addEventListener("click", () => handleTrayCardClick(cardId));
    btn.addEventListener("dragstart", (e) => {
      e.dataTransfer.setData("text/plain", cardId);
      e.dataTransfer.effectAllowed = "move";
    });

    const top = document.createElement("div");
    top.className = "tray-card-top";
    const title = document.createElement("span");
    title.textContent = state.mode === "guess" ? card.guessLabel || "词卡" : card.label;
    const hint = document.createElement("span");
    hint.textContent = isSelected ? "点击底盘卡槽放置" : "点选或拖拽";
    top.append(title, hint);

    const wordsWrap = document.createElement("div");
    wordsWrap.className = "tray-card-words";
    card.words.forEach((w) => {
      const chip = document.createElement("span");
      chip.className = "tray-word-chip";
      chip.textContent = w.zh;
      wordsWrap.appendChild(chip);
    });

    btn.append(top, wordsWrap);
    els.cardTray.appendChild(btn);
  });
}

// Rendering: Edge Summary
function renderEdgeSummary(geom) {
  els.edgeSummaryList.innerHTML = "";

  if (
    state.party &&
    (state.party.phase === "write-handoff" || state.party.phase === "reveal-handoff")
  ) {
    const li = document.createElement("li");
    li.className = "tray-empty";
    li.textContent = "屏幕交接中，已隐藏上一位玩家的词卡与线索。";
    els.edgeSummaryList.appendChild(li);
    return;
  }

  geom.edges.forEach((edge) => {
    const { wordA, wordB } = getOuterEdgePair(edge.index);
    const clue = (state.clues[edge.index] || "").trim();

    const li = document.createElement("li");
    li.className = "edge-summary-item";

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `edge-summary-btn${state.highlightedEdge === edge.index ? " is-highlighted" : ""}`;

    btn.addEventListener("mouseenter", () => {
      state.highlightedEdge = edge.index;
      updateHighlightOnly();
    });
    btn.addEventListener("mouseleave", () => {
      state.highlightedEdge = null;
      updateHighlightOnly();
    });
    btn.addEventListener("click", () => {
      const input = document.getElementById(`clue-input-${edge.index}`);
      if (input) input.focus();
    });

    const wordsEl = document.createElement("span");
    wordsEl.className = "edge-summary-words";
    const aText = wordA ? wordA.zh : "空";
    const bText = wordB ? wordB.zh : "空";
    wordsEl.innerHTML = `<span>${aText}</span><span class="sep">+</span><span>${bText}</span>`;

    const clueWrap = document.createElement("span");
    clueWrap.className = "edge-summary-clue-wrap";

    const clueEl = document.createElement("span");
    clueEl.className = `edge-summary-clue${clue ? "" : " empty"}`;
    clueEl.textContent = clue || "待填写";
    clueWrap.appendChild(clueEl);

    const gloss = formatClueGloss(clue);
    if (gloss) {
      const glossEl = document.createElement("span");
      glossEl.className = "edge-summary-gloss";
      glossEl.textContent = gloss;
      clueWrap.appendChild(glossEl);
    }

    btn.append(wordsEl, clueWrap);
    li.appendChild(btn);
    els.edgeSummaryList.appendChild(li);
  });
}

// Rendering: Mode, Party Round & Playtest Controls
function renderPrivacyCurtain() {
  const p = state.party;
  if (!p || (p.phase !== "write-handoff" && p.phase !== "reveal-handoff" && p.phase !== "summary")) {
    els.privacyCurtain.hidden = true;
    return;
  }

  els.privacyCurtain.hidden = false;
  const playerName = p.players[p.currentIdx] || "";

  if (p.phase === "write-handoff") {
    els.privacyKicker.textContent = `阶段 1 / 2 · 秘密出题（第 ${p.currentIdx + 1} / ${p.players.length} 位）`;
    els.privacyTitle.textContent = `请将屏幕交给 ${playerName}`;
    els.privacyDesc.textContent =
      "其他玩家请暂时回避。点击下方按钮查看你的专属词卡并写下每条边的联想词。";
    els.btnPrivacyReady.textContent = `我是 ${playerName} · 开始出题`;
  } else if (p.phase === "reveal-handoff") {
    els.privacyKicker.textContent = `阶段 2 / 2 · 逐盘揭晓（第 ${p.currentIdx + 1} / ${p.players.length} 盘）`;
    els.privacyTitle.textContent = `即将揭晓：${playerName} 的玉盘`;
    els.privacyDesc.textContent =
      `${playerName} 保持微笑不要提示，其余玩家一起讨论并移动/旋转词卡还原！`;
    els.btnPrivacyReady.textContent = `开始猜 ${playerName} 的玉盘`;
  } else if (p.phase === "summary") {
    const totalScore = p.boards.reduce((acc, b) => acc + (b.score || 0), 0);
    const maxScore = p.boards.length * state.sides;
    els.privacyKicker.textContent = "多人派对局 · 本局总结";
    els.privacyTitle.textContent = `团队总分：${totalScore} / ${maxScore}`;
    els.privacyDesc.textContent =
      totalScore === maxScore
        ? "默契满分！所有玉盘全部精准还原！"
        : "可以在右侧查看每盘得分，或直接再来一局！";
    els.btnPrivacyReady.textContent = "再来一局（同批玩家）";
  }
}

function renderModeUI() {
  renderPrivacyCurtain();

  if (state.party) {
    renderPartyModeUI();
    return;
  }

  if (state.mode === "edit") {
    els.modeBadge.textContent = `出题模式 · ${BOARD_CONFIGS[state.sides].name}（${state.sides}边）`;
    els.modeBadge.classList.remove("guessing");
    els.boardHint.textContent =
      "双击或右键词卡可顺时针旋转（选中后也可按 R）；单击两张词卡可互换位置，或拖拽摆放。";
    els.playtestDesc.textContent =
      "放满词卡并写好每条边的联想词后，可以打乱词卡自己试猜，或交给朋友还原！";
    els.playtestActions.innerHTML = "";

    const btnStart = document.createElement("button");
    btnStart.type = "button";
    btnStart.className = "btn btn-accent";
    btnStart.textContent = "打乱词卡 · 开始猜题";
    btnStart.addEventListener("click", startGuessMode);
    els.playtestActions.appendChild(btnStart);

    els.guessResult.hidden = true;
  } else {
    els.modeBadge.textContent = "猜题测试模式 · 根据线索还原词卡";
    els.modeBadge.classList.add("guessing");
    els.boardHint.textContent =
      "从右侧手牌区点选或拖拽词卡到底盘，双击或右键已放词卡调整朝向，全部放好后核对答案！";
    els.playtestDesc.textContent =
      "线索已锁定。试着把词卡放回原位并旋转到正确方向，看看中文联想是否准确！";
    els.playtestActions.innerHTML = "";

    const btnCheck = document.createElement("button");
    btnCheck.type = "button";
    btnCheck.className = "btn btn-primary";
    btnCheck.textContent = "核对答案";
    btnCheck.addEventListener("click", checkGuessAnswer);

    const btnReveal = document.createElement("button");
    btnReveal.type = "button";
    btnReveal.className = "btn btn-secondary";
    btnReveal.textContent = "显示原解";
    btnReveal.addEventListener("click", revealSolution);

    const btnExit = document.createElement("button");
    btnExit.type = "button";
    btnExit.className = "btn btn-ghost";
    btnExit.textContent = "返回出题";
    btnExit.addEventListener("click", exitGuessMode);

    els.playtestActions.append(btnCheck, btnReveal, btnExit);

    if (state.checkFeedback) {
      els.guessResult.hidden = false;
      const isWin = state.checkFeedback.score === state.sides;
      els.guessResult.className = `guess-result${isWin ? " win" : ""}`;
      els.guessResult.textContent = isWin
        ? `全部还原成功！${state.checkFeedback.score} / ${state.sides} 张词卡位置与朝向完全正确！`
        : `当前正确：${state.checkFeedback.score} / ${state.sides} 张（绿框正确，红框位置或朝向有误）。`;
    } else {
      els.guessResult.hidden = true;
    }
  }
}

function renderAll() {
  const geom = getGeometry(state.sides);
  renderPlacemat(geom);
  renderSlotsAndCards(geom);
  renderClues(geom);
  renderTray();
  renderEdgeSummary(geom);
  renderModeUI();
}

function renderPartyModeUI() {
  const p = state.party;
  const playerName = p.players[p.currentIdx] || "";
  els.playtestActions.innerHTML = "";

  if (p.phase === "write" || p.phase === "write-handoff") {
    els.modeBadge.textContent = `多人出题 · ${playerName}（${p.currentIdx + 1}/${p.players.length}）`;
    els.modeBadge.classList.remove("guessing");
    els.boardHint.textContent =
      "双击或右键词卡顺时针旋转，写好每条边的联想词后点击右侧「提交我的玉盘」。";
    els.playtestDesc.textContent =
      `正在为 ${playerName} 秘密出题。写完后屏幕会自动遮挡并交给下一位玩家。`;

    const btnSubmit = document.createElement("button");
    btnSubmit.type = "button";
    btnSubmit.className = "btn btn-accent";
    btnSubmit.textContent = `提交 ${playerName} 的玉盘`;
    btnSubmit.addEventListener("click", submitPartyWriteBoard);

    const btnQuit = document.createElement("button");
    btnQuit.type = "button";
    btnQuit.className = "btn btn-ghost";
    btnQuit.textContent = "退出多人局";
    btnQuit.addEventListener("click", exitPartyMode);

    els.playtestActions.append(btnSubmit, btnQuit);
    els.guessResult.hidden = true;
  } else if (p.phase === "reveal" || p.phase === "reveal-handoff") {
    const board = p.boards[p.currentIdx];
    els.modeBadge.textContent = `逐盘猜题 · ${playerName} 的玉盘（${p.currentIdx + 1}/${p.players.length}）`;
    els.modeBadge.classList.add("guessing");
    els.boardHint.textContent =
      "大家一起讨论，点选或拖拽手牌到底盘，双击或右键旋转词卡，确定后锁定计分！";
    els.playtestDesc.textContent =
      `正在还原 ${playerName} 的玉盘线索。还原完成后点击「锁定并计分」。`;

    const btnLock = document.createElement("button");
    btnLock.type = "button";
    btnLock.className = "btn btn-primary";
    btnLock.textContent = "锁定并计分";
    btnLock.addEventListener("click", lockPartyGuess);

    const btnReveal = document.createElement("button");
    btnReveal.type = "button";
    btnReveal.className = "btn btn-secondary";
    btnReveal.textContent = "显示原解";
    btnReveal.addEventListener("click", revealSolution);

    els.playtestActions.append(btnLock, btnReveal);

    if (board && board.score !== null) {
      const isLast = p.currentIdx >= p.players.length - 1;
      const btnNext = document.createElement("button");
      btnNext.type = "button";
      btnNext.className = "btn btn-accent";
      btnNext.textContent = isLast ? "查看本局总分" : `下一盘（${p.players[p.currentIdx + 1]}）`;
      btnNext.addEventListener("click", advancePartyReveal);
      els.playtestActions.appendChild(btnNext);
    }

    const btnQuit = document.createElement("button");
    btnQuit.type = "button";
    btnQuit.className = "btn btn-ghost";
    btnQuit.textContent = "退出多人局";
    btnQuit.addEventListener("click", exitPartyMode);
    els.playtestActions.appendChild(btnQuit);

    if (state.checkFeedback) {
      els.guessResult.hidden = false;
      const isWin = state.checkFeedback.score === state.sides;
      els.guessResult.className = `guess-result${isWin ? " win" : ""}`;
      els.guessResult.textContent = isWin
        ? `${playerName} 的玉盘全部还原！得 ${state.checkFeedback.score} / ${state.sides} 分！`
        : `${playerName} 的玉盘得分：${state.checkFeedback.score} / ${state.sides}（✓ 正确，✗ 有误）。`;
    } else {
      els.guessResult.hidden = true;
    }
  } else if (p.phase === "summary") {
    const totalScore = p.boards.reduce((acc, b) => acc + (b.score || 0), 0);
    const maxScore = p.boards.length * state.sides;
    els.modeBadge.textContent = `多人局结束 · 团队总分 ${totalScore} / ${maxScore}`;
    els.modeBadge.classList.remove("guessing");
    els.playtestDesc.textContent = "所有玉盘已揭晓完毕，下面是本局每盘的还原得分：";

    const btnReplay = document.createElement("button");
    btnReplay.type = "button";
    btnReplay.className = "btn btn-accent";
    btnReplay.textContent = "再来一局";
    btnReplay.addEventListener("click", () => startPartyRound(p.players));

    const btnQuit = document.createElement("button");
    btnQuit.type = "button";
    btnQuit.className = "btn btn-ghost";
    btnQuit.textContent = "返回自由练习";
    btnQuit.addEventListener("click", exitPartyMode);

    els.playtestActions.append(btnReplay, btnQuit);

    els.guessResult.hidden = false;
    els.guessResult.className = `guess-result${totalScore === maxScore ? " win" : ""}`;
    els.guessResult.innerHTML = "";
    const title = document.createElement("div");
    title.textContent = `团队合作总分：${totalScore} / ${maxScore}`;
    const list = document.createElement("ul");
    list.className = "party-score-list";
    p.boards.forEach((b) => {
      const li = document.createElement("li");
      li.className = "party-score-row";
      li.innerHTML = `<span>${b.playerName}</span><strong>${b.score ?? 0} / ${state.sides}</strong>`;
      list.appendChild(li);
    });
    els.guessResult.append(title, list);
  }
}

// Party Round Flow Actions (Wavelength-inspired: All Write -> Reveal 1 by 1 -> Discuss & Score)
function renderPartyNameInputs() {
  const count = Number(els.partyPlayerCount.value) || 3;
  const existing = [...els.partyNamesGrid.querySelectorAll("input")].map((i) => i.value.trim());
  els.partyNamesGrid.innerHTML = "";
  for (let i = 0; i < count; i++) {
    const wrap = document.createElement("div");
    wrap.className = "party-name-field";
    const id = `party-player-${i + 1}`;
    const label = document.createElement("label");
    label.setAttribute("for", id);
    label.textContent = `玩家 ${i + 1}`;
    const input = document.createElement("input");
    input.type = "text";
    input.id = id;
    input.value = existing[i] || `玩家 ${i + 1}`;
    input.maxLength = 16;
    wrap.append(label, input);
    els.partyNamesGrid.appendChild(wrap);
  }
}

function startPartyRound(playerNames) {
  const players = playerNames.map((n, i) => (n && n.trim()) || `玩家 ${i + 1}`);
  state.party = {
    players,
    phase: "write-handoff",
    currentIdx: 0,
    boards: [],
  };
  state.mode = "edit";
  state.solution = null;
  state.checkFeedback = null;
  state.selected = null;
  renderAll();
  announce(`多人派对局开始，共 ${players.length} 位玩家，请将屏幕交给 ${players[0]}。`);
}

function handlePrivacyReady() {
  const p = state.party;
  if (!p) return;

  if (p.phase === "write-handoff") {
    p.phase = "write";
    dealNewCards({ autoPlace: true });
    announce(`轮到 ${p.players[p.currentIdx]} 秘密出题。`);
  } else if (p.phase === "reveal-handoff") {
    loadPartyRevealBoard(p.currentIdx);
  } else if (p.phase === "summary") {
    startPartyRound(p.players);
  }
}

function submitPartyWriteBoard() {
  const p = state.party;
  if (!p || p.phase !== "write") return;

  if (!state.slots.every(Boolean)) {
    els.guessResult.hidden = false;
    els.guessResult.className = "guess-result";
    els.guessResult.textContent = "请先放满所有卡槽，再提交你的玉盘。";
    return;
  }

  const missingClues = state.clues.filter((c) => !c.trim()).length;
  if (missingClues > 0) {
    els.guessResult.hidden = false;
    els.guessResult.className = "guess-result";
    els.guessResult.textContent = `还有 ${missingClues} 条边未填写联想词（可点击输入框旁的 ? 获取灵感）。`;
    return;
  }

  p.boards.push({
    playerName: p.players[p.currentIdx],
    cards: state.cards.map((c) => ({ ...c, words: [...c.words] })),
    solution: state.slots.map((s) => ({ ...s })),
    clues: [...state.clues],
    score: null,
  });

  if (p.currentIdx + 1 < p.players.length) {
    p.currentIdx += 1;
    p.phase = "write-handoff";
    state.selected = null;
    renderAll();
    announce(`已提交，请将屏幕交给 ${p.players[p.currentIdx]}。`);
  } else {
    p.currentIdx = 0;
    p.phase = "reveal-handoff";
    state.selected = null;
    renderAll();
    announce(`所有玩家已完成出题，准备逐盘揭晓！`);
  }
}

function loadPartyRevealBoard(boardIndex) {
  const p = state.party;
  if (!p) return;
  const board = p.boards[boardIndex];
  if (!board) return;

  p.phase = "reveal";
  state.mode = "guess";
  state.cards = board.cards.map((c) => ({ ...c, words: [...c.words] }));
  state.solution = board.solution.map((s) => ({ ...s }));
  state.clues = [...board.clues];

  const cardIds = board.solution.map((s) => s.cardId);

  if (els.chkDecoy.checked) {
    const usedWords = new Set(
      state.cards.flatMap((c) => c.words.map((w) => w.zh))
    );
    const pool = getActiveWordPool();
    const fresh = shuffle(pool.filter((w) => !usedWords.has(w.zh)));
    const fallback = shuffle(pool);
    const decoy = {
      id: `decoy-${nextCardNum++}`,
      label: "干扰牌?",
      words: [...fresh, ...fallback].slice(0, CARD_SIDES),
      isDecoy: true,
    };
    state.cards.push(decoy);
    cardIds.push(decoy.id);
  }

  const shuffledIds = shuffle(cardIds);
  shuffledIds.forEach((id, idx) => {
    const c = getCardById(id);
    if (c) c.guessLabel = `词卡 ${String.fromCharCode(65 + idx)}`;
  });

  state.slots = Array(state.sides).fill(null);
  state.tray = shuffledIds;
  state.selected = null;
  state.checkFeedback = null;
  renderAll();
  announce(`已揭晓 ${board.playerName} 的玉盘，开始讨论并还原词卡！`);
}

function lockPartyGuess() {
  const p = state.party;
  if (!p || p.phase !== "reveal") return;
  checkGuessAnswer();
  const board = p.boards[p.currentIdx];
  if (board && state.checkFeedback && board.score === null) {
    board.score = state.checkFeedback.score;
  }
  renderModeUI();
}

function advancePartyReveal() {
  const p = state.party;
  if (!p) return;
  if (p.currentIdx + 1 < p.players.length) {
    p.currentIdx += 1;
    p.phase = "reveal-handoff";
    state.selected = null;
    state.checkFeedback = null;
    renderAll();
    announce(`准备揭晓下一盘：${p.players[p.currentIdx]} 的玉盘。`);
  } else {
    p.phase = "summary";
    state.selected = null;
    renderAll();
    announce("全部玉盘已揭晓，显示团队总分。");
  }
}

function exitPartyMode() {
  state.party = null;
  dealNewCards({ autoPlace: true });
  announce("已返回自由练习模式。");
}

// Hint / Explainer Dialog
let activeHintState = null; // { edgeIndex, wordA, wordB, suggestions, idx }

function openHintDialog(edgeIndex) {
  const { wordA, wordB } = getOuterEdgePair(edgeIndex);
  if (!wordA || !wordB) return;

  const suggestions = getClueSuggestions(wordA, wordB);
  activeHintState = { edgeIndex, wordA, wordB, suggestions, idx: 0 };
  renderHintDialogBody();
  els.hintDialog.showModal();
}

function renderHintDialogBody() {
  if (!activeHintState) return;
  const { edgeIndex, wordA, wordB, suggestions, idx } = activeHintState;
  const current = suggestions[idx];
  const body = els.hintDialogBody;
  body.innerHTML = "";

  const pairGrid = document.createElement("div");
  pairGrid.className = "hint-pair-grid";

  const makeWordCard = (w) => {
    const card = document.createElement("div");
    card.className = "hint-word-card";
    const zh = document.createElement("div");
    zh.className = "hint-word-zh";
    zh.textContent = w.zh;
    card.appendChild(zh);
    if (w.py) {
      const py = document.createElement("div");
      py.className = "hint-word-py";
      py.textContent = w.py;
      card.appendChild(py);
    }
    const en = document.createElement("div");
    en.className = "hint-word-en";
    en.textContent = w.en || "自定义词";
    card.appendChild(en);
    return card;
  };

  const plus = document.createElement("div");
  plus.className = "hint-plus";
  plus.setAttribute("aria-hidden", "true");
  plus.textContent = "+";

  pairGrid.append(makeWordCard(wordA), plus, makeWordCard(wordB));
  body.appendChild(pairGrid);

  if (current) {
    const box = document.createElement("div");
    box.className = "hint-example-box";

    const kicker = document.createElement("div");
    kicker.className = "hint-example-kicker";
    kicker.textContent = "参考联想词 · Example Connecting Clue";

    const mainRow = document.createElement("div");
    mainRow.className = "hint-example-main";

    const zhEl = document.createElement("span");
    zhEl.className = "hint-example-zh";
    zhEl.textContent = current.zh;

    const metaEl = document.createElement("span");
    metaEl.className = "hint-example-meta";
    metaEl.textContent = `${current.py} · ${current.en}`;

    mainRow.append(zhEl, metaEl);

    const whyZh = document.createElement("p");
    whyZh.className = "hint-why-zh";
    whyZh.textContent = current.whyZh;

    const whyEn = document.createElement("p");
    whyEn.className = "hint-why-en";
    whyEn.textContent = current.whyEn;

    box.append(kicker, mainRow, whyZh, whyEn);
    body.appendChild(box);

    const actions = document.createElement("div");
    actions.className = "modal-actions";

    const btnUse = document.createElement("button");
    btnUse.type = "button";
    btnUse.className = "btn btn-primary";
    btnUse.textContent = `填入「${current.zh}」`;
    btnUse.addEventListener("click", () => {
      state.clues[edgeIndex] = current.zh;
      els.hintDialog.close();
      renderAll();
      announce(`已填入参考联想词「${current.zh}」。`);
    });
    actions.appendChild(btnUse);

    if (suggestions.length > 1) {
      const btnNext = document.createElement("button");
      btnNext.type = "button";
      btnNext.className = "btn btn-secondary";
      btnNext.textContent = "换一个思路";
      btnNext.addEventListener("click", () => {
        activeHintState.idx = (activeHintState.idx + 1) % suggestions.length;
        renderHintDialogBody();
      });
      actions.appendChild(btnNext);

      const counter = document.createElement("span");
      counter.className = "hint-counter";
      counter.textContent = `${idx + 1} / ${suggestions.length}`;
      actions.appendChild(counter);
    }

    body.appendChild(actions);
  }
}

// Event Wiring
function setupEvents() {
  // Shape switcher
  document.querySelectorAll(".shape-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sides = Number(btn.dataset.sides);
      if (sides === state.sides) return;
      state.sides = sides;
      state.party = null;
      document.querySelectorAll(".shape-btn").forEach((b) => {
        b.setAttribute("aria-pressed", String(Number(b.dataset.sides) === sides));
      });
      dealNewCards({ autoPlace: true });
    });
  });

  // Display toggles
  els.togglePinyin.addEventListener("click", () => {
    state.showPinyin = !state.showPinyin;
    els.togglePinyin.setAttribute("aria-pressed", String(state.showPinyin));
    renderAll();
  });

  els.toggleEnglish.addEventListener("click", () => {
    state.showEnglish = !state.showEnglish;
    els.toggleEnglish.setAttribute("aria-pressed", String(state.showEnglish));
    renderAll();
  });

  // Board toolbar buttons
  document.getElementById("btn-new-deal").addEventListener("click", () => {
    dealNewCards({ autoPlace: true });
  });
  document.getElementById("btn-auto-place").addEventListener("click", autoPlaceCards);
  document.getElementById("btn-clear-board").addEventListener("click", clearBoard);
  document.getElementById("btn-draw-extra").addEventListener("click", drawExtraCard);

  // Help & custom pool dialog
  document.getElementById("open-help-btn").addEventListener("click", () => {
    els.helpDialog.showModal();
  });

  // Party Round dialog
  document.getElementById("open-party-btn").addEventListener("click", () => {
    renderPartyNameInputs();
    els.partyDialog.showModal();
  });
  els.partyPlayerCount.addEventListener("change", renderPartyNameInputs);
  document.getElementById("btn-start-party").addEventListener("click", () => {
    const names = [...els.partyNamesGrid.querySelectorAll("input")].map((i) => i.value.trim());
    els.partyDialog.close();
    startPartyRound(names);
  });
  document.getElementById("btn-cancel-party").addEventListener("click", () => {
    els.partyDialog.close();
    if (state.party) exitPartyMode();
  });
  els.btnPrivacyReady.addEventListener("click", handlePrivacyReady);

  document.getElementById("btn-apply-custom-pool").addEventListener("click", () => {
    const raw = els.customWordsInput.value.trim();
    if (!raw) {
      state.customPool = null;
    } else {
      const tokens = raw
        .split(/[\n,，、;；\s]+/)
        .map((t) => t.trim())
        .filter(Boolean);
      const unique = [...new Set(tokens)];
      if (unique.length < CARD_SIDES) {
        announce(`请至少输入 ${CARD_SIDES} 个词。`);
        return;
      }
      state.customPool = unique.map((zh) => ({ zh, py: "", en: "" }));
    }
    els.helpDialog.close();
    dealNewCards({ autoPlace: true });
  });

  document.getElementById("btn-reset-default-pool").addEventListener("click", () => {
    state.customPool = null;
    els.customWordsInput.value = "";
    els.helpDialog.close();
    dealNewCards({ autoPlace: true });
  });

  // Keyboard shortcuts when not typing in an input/textarea
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.key === "Escape") {
      state.selected = null;
      renderAll();
      return;
    }

    if (state.selected && state.selected.source === "slot") {
      if (e.key === "r" || e.key === "R" || e.key === "ArrowRight") {
        e.preventDefault();
        rotateSlot(state.selected.index, e.shiftKey ? -1 : 1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        rotateSlot(state.selected.index, -1);
      } else if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        removeSlotToTray(state.selected.index);
      }
    }
  });
}

// Init
setupEvents();
dealNewCards({ autoPlace: true });
