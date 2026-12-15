"use strict";

/* Jason's Christmas Merge
   A 4×4 merge game. Rules live in GAME LOGIC and only see a flat
   array of numbers (0 = empty). RENDER turns that array into tiles,
   so artwork and animation can replace the drawing later. */

/* ============================================================
   1. CONFIG
   ============================================================ */

var CONFIG = {
  size: 4,
  startTiles: 2,
  fourChance: 0.1,
  swipeThreshold: 32,
  bestScoreKey: "jasons-christmas-merge-best"
};

/* ============================================================
   2. STATE
   ============================================================ */

/* board index = row * size + column */
var state = {
  board: [],
  score: 0,
  best: 0,
  gameOver: false
};

/* ============================================================
   3. INPUT
   ============================================================ */

/* One finger gesture. A move is applied once, on touchend. */
var touchStart = null;

function bindInput() {
  document.addEventListener("keydown", onKeyDown);

  var board = document.getElementById("board");
  board.addEventListener("touchstart", onTouchStart, { passive: true });
  board.addEventListener("touchmove", onTouchMove, { passive: false });
  board.addEventListener("touchend", onTouchEnd);
  board.addEventListener("touchcancel", onTouchCancel);

  document.getElementById("new-game").addEventListener("click", startGame);
  document.getElementById("play-again").addEventListener("click", startGame);
}

function onKeyDown(event) {
  if (isTypingTarget(event.target)) return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  var direction = directionFromKey(event.key);
  if (!direction) return;

  event.preventDefault();
  move(direction);
}

/* Leave real typing, and Enter/Space on buttons, to the browser. */
function isTypingTarget(target) {
  if (!target || !target.tagName) return false;
  var tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return Boolean(target.isContentEditable);
}

function directionFromKey(key) {
  switch (String(key).toLowerCase()) {
    case "arrowleft":
    case "a":
      return "left";
    case "arrowright":
    case "d":
      return "right";
    case "arrowup":
    case "w":
      return "up";
    case "arrowdown":
    case "s":
      return "down";
    default:
      return null;
  }
}

function onTouchStart(event) {
  if (event.touches.length !== 1) {
    touchStart = null;
    return;
  }
  var t = event.touches[0];
  touchStart = { x: t.clientX, y: t.clientY, id: t.identifier };
}

function onTouchMove(event) {
  if (!touchStart) return;
  event.preventDefault();
}

function onTouchEnd(event) {
  if (!touchStart) return;

  var start = touchStart;
  touchStart = null;

  var end = null;
  for (var i = 0; i < event.changedTouches.length; i++) {
    if (event.changedTouches[i].identifier === start.id) {
      end = event.changedTouches[i];
      break;
    }
  }
  if (!end) return;

  var dx = end.clientX - start.x;
  var dy = end.clientY - start.y;
  var absX = Math.abs(dx);
  var absY = Math.abs(dy);
  if (Math.max(absX, absY) < CONFIG.swipeThreshold) return;

  /* One axis only, so a diagonal swipe cannot fire two moves. */
  if (absX === absY) return;
  if (absX > absY) move(dx > 0 ? "right" : "left");
  else move(dy > 0 ? "down" : "up");
}

function onTouchCancel() {
  touchStart = null;
}

/* ============================================================
   4. GAME LOGIC
   ============================================================ */

function emptyBoard() {
  var board = [];
  var count = CONFIG.size * CONFIG.size;
  for (var i = 0; i < count; i++) board.push(0);
  return board;
}

function emptyCellIndexes(board) {
  var cells = [];
  for (var i = 0; i < board.length; i++) {
    if (board[i] === 0) cells.push(i);
  }
  return cells;
}

/* Returns false when the board has nowhere to put a tile. */
function spawnTile(board) {
  var cells = emptyCellIndexes(board);
  if (cells.length === 0) return false;
  var index = cells[Math.floor(Math.random() * cells.length)];
  board[index] = Math.random() < CONFIG.fourChance ? 4 : 2;
  return true;
}

/* New Game and Play Again. Best score is kept. */
function startGame() {
  state.board = emptyBoard();
  state.score = 0;
  state.gameOver = false;
  for (var i = 0; i < CONFIG.startTiles; i++) spawnTile(state.board);
  Sounds.playNewGame();
  render();
}

function move(direction) {
  if (state.gameOver) return false;

  var result = slideBoard(state.board, direction);
  if (!result.changed) return false;

  state.board = result.board;
  state.score += result.scoreGain;
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }

  spawnTile(state.board);
  state.gameOver = isGameOver(state.board);

  if (state.gameOver) Sounds.playGameOver();
  else if (result.scoreGain > 0) Sounds.playMerge();
  else Sounds.playMove();

  render();
  return true;
}

/* Pure: does not mutate the board it is given. */
function slideBoard(board, direction) {
  var size = CONFIG.size;
  var next = board.slice();
  var scoreGain = 0;
  var changed = false;

  for (var line = 0; line < size; line++) {
    var values = [];
    var pos;
    for (pos = 0; pos < size; pos++) {
      values.push(next[indexFor(direction, line, pos)]);
    }
    var slid = slideLine(values);
    scoreGain += slid.scoreGain;
    for (pos = 0; pos < size; pos++) {
      var idx = indexFor(direction, line, pos);
      if (next[idx] !== slid.line[pos]) changed = true;
      next[idx] = slid.line[pos];
    }
  }

  return { board: next, scoreGain: scoreGain, changed: changed };
}

/* pos 0 is the edge the tiles travel toward. */
function indexFor(direction, line, pos) {
  var size = CONFIG.size;
  switch (direction) {
    case "left":
      return line * size + pos;
    case "right":
      return line * size + (size - 1 - pos);
    case "up":
      return pos * size + line;
    case "down":
      return (size - 1 - pos) * size + line;
    default:
      throw new Error("Unknown direction: " + direction);
  }
}

/* Each tile merges at most once: 2,2,2,2 becomes 4,4 — not 8. */
function slideLine(line) {
  var tiles = [];
  var i;
  for (i = 0; i < line.length; i++) {
    if (line[i] !== 0) tiles.push(line[i]);
  }

  var merged = [];
  var scoreGain = 0;
  i = 0;
  while (i < tiles.length) {
    if (i + 1 < tiles.length && tiles[i] === tiles[i + 1]) {
      var value = tiles[i] * 2;
      merged.push(value);
      scoreGain += value;
      i += 2;
    } else {
      merged.push(tiles[i]);
      i += 1;
    }
  }

  while (merged.length < line.length) merged.push(0);
  return { line: merged, scoreGain: scoreGain };
}

function isGameOver(board) {
  if (emptyCellIndexes(board).length > 0) return false;

  var size = CONFIG.size;
  for (var row = 0; row < size; row++) {
    for (var col = 0; col < size; col++) {
      var value = board[row * size + col];
      if (col + 1 < size && board[row * size + col + 1] === value) return false;
      if (row + 1 < size && board[(row + 1) * size + col] === value) return false;
    }
  }
  return true;
}

function loadBest() {
  try {
    var raw = localStorage.getItem(CONFIG.bestScoreKey);
    var value = Number(raw);
    if (!Number.isFinite(value) || value <= 0) return 0;
    return Math.floor(value);
  } catch (err) {
    return 0;
  }
}

function saveBest(score) {
  try {
    localStorage.setItem(CONFIG.bestScoreKey, String(score));
  } catch (err) {
    /* Private mode and blocked storage should not stop the game. */
  }
}

/* ============================================================
   5. RENDER
   ============================================================ */

/* Drawing only. Tile text is the placeholder for later artwork. */
var ui = {};

function cacheElements() {
  ui.board = document.getElementById("board");
  ui.cells = document.getElementById("cells");
  ui.tiles = document.getElementById("tiles");
  ui.score = document.getElementById("score");
  ui.best = document.getElementById("best");
  ui.overlay = document.getElementById("overlay");
}

function buildCells() {
  for (var i = 0; i < CONFIG.size * CONFIG.size; i++) {
    var cell = document.createElement("div");
    cell.className = "cell";
    ui.cells.appendChild(cell);
  }
}

function tileModifier(value) {
  if (value <= 2048) return String(value);
  return "super";
}

function render() {
  ui.score.textContent = String(state.score);
  ui.best.textContent = String(state.best);
  ui.tiles.innerHTML = "";

  for (var i = 0; i < state.board.length; i++) {
    var value = state.board[i];
    if (value === 0) continue;

    var row = Math.floor(i / CONFIG.size);
    var col = i % CONFIG.size;
    var tile = document.createElement("div");
    tile.className = "tile tile-" + tileModifier(value);
    tile.dataset.value = String(value);
    tile.dataset.row = String(row);
    tile.dataset.col = String(col);
    tile.dataset.digits = String(value).length;
    tile.style.gridRowStart = String(row + 1);
    tile.style.gridColumnStart = String(col + 1);
    tile.textContent = String(value);
    ui.tiles.appendChild(tile);
  }

  ui.overlay.hidden = !state.gameOver;
}

/* ============================================================
   6. INITIALISATION
   ============================================================ */

function init() {
  cacheElements();
  buildCells();
  state.best = loadBest();
  bindInput();
  startGame();
}

init();
