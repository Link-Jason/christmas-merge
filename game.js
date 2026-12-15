/* ==========================================================================
   Jason's Christmas Merge
   Christmas artwork upgrade. Core 2048 rules remain simple and independent
   from the SVG artwork so the game is easy to maintain.
   ========================================================================== */

"use strict";

/* CONFIG */
const CONFIG = {
  size: 4,
  startTiles: 2,
  fourChance: 0.1,
  swipeThreshold: 32,
  bestScoreKey: "jasons-christmas-merge-best"
};

/* STATE */
const State = {
  board: [],
  score: 0,
  best: 0,
  gameOver: false
};

const Input = {
  startX: 0,
  startY: 0,
  tracking: false
};

const ui = {};

/* INPUT */
function isTypingTarget(target) {
  return target && (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function bindInput() {
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;

    const keys = {
      ArrowUp: "up", w: "up", W: "up",
      ArrowDown: "down", s: "down", S: "down",
      ArrowLeft: "left", a: "left", A: "left",
      ArrowRight: "right", d: "right", D: "right"
    };

    const direction = keys[event.key];
    if (!direction) return;
    event.preventDefault();
    move(direction);
  });

  ui.board.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    Input.startX = event.touches[0].clientX;
    Input.startY = event.touches[0].clientY;
    Input.tracking = true;
  }, { passive: true });

  ui.board.addEventListener("touchmove", (event) => {
    if (Input.tracking) event.preventDefault();
  }, { passive: false });

  ui.board.addEventListener("touchend", (event) => {
    if (!Input.tracking || !event.changedTouches.length) return;
    Input.tracking = false;

    const dx = event.changedTouches[0].clientX - Input.startX;
    const dy = event.changedTouches[0].clientY - Input.startY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < CONFIG.swipeThreshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      move(dx > 0 ? "right" : "left");
    } else {
      move(dy > 0 ? "down" : "up");
    }
  }, { passive: true });

  ui.board.addEventListener("touchcancel", () => {
    Input.tracking = false;
  });

  ui.newGame.addEventListener("click", startGame);
  ui.playAgain.addEventListener("click", startGame);
}

/* GAME LOGIC */
function emptyBoard() {
  return Array(CONFIG.size * CONFIG.size).fill(0);
}

function emptyCellIndexes(board) {
  const indexes = [];
  board.forEach((value, index) => {
    if (value === 0) indexes.push(index);
  });
  return indexes;
}

function spawnTile() {
  const empty = emptyCellIndexes(State.board);
  if (!empty.length) return;

  const index = empty[Math.floor(Math.random() * empty.length)];
  State.board[index] = Math.random() < CONFIG.fourChance ? 4 : 2;
}

function startGame() {
  State.board = emptyBoard();
  State.score = 0;
  State.gameOver = false;

  for (let i = 0; i < CONFIG.startTiles; i++) spawnTile();
  render();

  if (window.Sounds && typeof Sounds.playNewGame === "function") Sounds.playNewGame();
}

function move(direction) {
  if (State.gameOver) return;

  const result = slideBoard(State.board, direction);
  if (!result.changed) return;

  State.board = result.board;
  State.score += result.scoreGain;

  if (State.score > State.best) {
    State.best = State.score;
    saveBest();
  }

  spawnTile();
  State.gameOver = isGameOver(State.board);

  if (result.scoreGain > 0 && window.Sounds && typeof Sounds.playMerge === "function") {
    Sounds.playMerge();
  } else if (window.Sounds && typeof Sounds.playMove === "function") {
    Sounds.playMove();
  }

  if (State.gameOver && window.Sounds && typeof Sounds.playGameOver === "function") {
    Sounds.playGameOver();
  }

  render();
}

function slideBoard(board, direction) {
  const next = emptyBoard();
  let scoreGain = 0;

  for (let line = 0; line < CONFIG.size; line++) {
    const indexes = [];
    for (let offset = 0; offset < CONFIG.size; offset++) {
      indexes.push(indexFor(line, offset, direction));
    }

    const values = indexes.map(index => board[index]);
    const slid = slideLine(values);
    scoreGain += slid.scoreGain;

    indexes.forEach((index, offset) => {
      next[index] = slid.values[offset];
    });
  }

  return {
    board: next,
    scoreGain,
    changed: next.some((value, index) => value !== board[index])
  };
}

function indexFor(line, offset, direction) {
  if (direction === "left") return line * 4 + offset;
  if (direction === "right") return line * 4 + (3 - offset);
  if (direction === "up") return offset * 4 + line;
  return (3 - offset) * 4 + line;
}

function slideLine(values) {
  const compact = values.filter(value => value !== 0);
  const merged = [];
  let scoreGain = 0;

  for (let i = 0; i < compact.length; i++) {
    if (compact[i] === compact[i + 1]) {
      const doubled = compact[i] * 2;
      merged.push(doubled);
      scoreGain += doubled;
      i++;
    } else {
      merged.push(compact[i]);
    }
  }

  while (merged.length < CONFIG.size) merged.push(0);
  return { values: merged, scoreGain };
}

function isGameOver(board) {
  if (board.some(value => value === 0)) return false;

  for (let row = 0; row < CONFIG.size; row++) {
    for (let col = 0; col < CONFIG.size; col++) {
      const index = row * CONFIG.size + col;
      const value = board[index];
      if (col < CONFIG.size - 1 && value === board[index + 1]) return false;
      if (row < CONFIG.size - 1 && value === board[index + CONFIG.size]) return false;
    }
  }
  return true;
}

function loadBest() {
  try {
    State.best = Number(localStorage.getItem(CONFIG.bestScoreKey)) || 0;
  } catch (error) {
    State.best = 0;
  }
}

function saveBest() {
  try {
    localStorage.setItem(CONFIG.bestScoreKey, String(State.best));
  } catch (error) {
    // The game remains playable when browser storage is unavailable.
  }
}

/* SVG CHRISTMAS TILE ART */
function tileArtwork(value, index) {
  const id = "tile" + index;
  const label = value >= 2048 ? "North Star" : ({
    2: "Candy Cane", 4: "Gingerbread Man", 8: "Christmas Bauble",
    16: "Christmas Stocking", 32: "Wrapped Present", 64: "Snowman",
    128: "Toy Train", 256: "Reindeer", 512: "Nutcracker", 1024: "Santa Claus"
  }[value] || "Christmas Treasure");

  let art = "";

  switch (value) {
    case 2:
      art = `<path d="M37 78V31a16 16 0 0 1 32 0v8" fill="none" stroke="#fff8e9" stroke-width="17" stroke-linecap="round"/><path d="M37 78V31a16 16 0 0 1 32 0v8" fill="none" stroke="#c92f3b" stroke-width="17" stroke-linecap="round" stroke-dasharray="14 14"/><path d="M31 77h12" stroke="#c92f3b" stroke-width="5" stroke-linecap="round"/>`;
      break;
    case 4:
      art = `<circle cx="50" cy="27" r="18" fill="#b96c3e"/><rect x="31" y="41" width="38" height="36" rx="13" fill="#b96c3e"/><circle cx="43" cy="26" r="2.5" fill="#38251c"/><circle cx="57" cy="26" r="2.5" fill="#38251c"/><path d="M44 34q6 6 12 0" fill="none" stroke="#fff0d6" stroke-width="2.5" stroke-linecap="round"/><path d="M36 48l-8 12m36-12 8 12M39 76l-4 8m26-8 4 8" stroke="#b96c3e" stroke-width="8" stroke-linecap="round"/><path d="M39 52h22" stroke="#f8e3b5" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 8:
      art = `<path d="M43 17h14v10H43z" fill="#e5b84f"/><path d="M50 27v7" stroke="#e5b84f" stroke-width="5"/><circle cx="50" cy="55" r="29" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><path d="M32 40q10-14 25-8" fill="none" stroke="#ffb0a7" stroke-width="6" stroke-linecap="round"/><ellipse cx="38" cy="47" rx="5" ry="9" fill="#fff" opacity=".35"/>`;
      break;
    case 16:
      art = `<path d="M28 22h42l-5 25q-2 9 8 16l-8 18H28l-8-18q10-7 8-16z" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><path d="M28 22h42l-3 15H31z" fill="#f7eee0"/><path d="M36 50q14 10 27 0" fill="none" stroke="#e7b94f" stroke-width="5"/><path d="M49 49v15m0-15-8-5m8 5 8-5" stroke="#e7b94f" stroke-width="3" stroke-linecap="round"/>`;
      break;
    case 32:
      art = `<rect x="19" y="36" width="62" height="44" rx="6" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><path d="M44 36h12v44H44z" fill="#e8bd54"/><path d="M19 48h62V35H19z" fill="#e8bd54"/><path d="M50 35c-20-18-27 4-6 7m6-7c20-18 27 4 6 7" fill="none" stroke="#f4d57c" stroke-width="6" stroke-linecap="round"/>`;
      break;
    case 64:
      art = `<circle cx="50" cy="31" r="19" fill="#fff8e9" stroke="#c8d8dc" stroke-width="2"/><circle cx="50" cy="65" r="25" fill="#fff8e9" stroke="#c8d8dc" stroke-width="2"/><circle cx="43" cy="29" r="2.5" fill="#273c3a"/><circle cx="57" cy="29" r="2.5" fill="#273c3a"/><path d="M50 34l13 4-13 4z" fill="#e58b32"/><path d="M36 54h28" stroke="#c92f3b" stroke-width="7"/><circle cx="50" cy="65" r="2.5" fill="#c5a35b"/><circle cx="50" cy="77" r="2.5" fill="#c5a35b"/><path d="M33 15l-6-9m40 9 6-9" stroke="#70452d" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 128:
      art = `<rect x="19" y="47" width="62" height="27" rx="5" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><rect x="28" y="30" width="38" height="20" rx="4" fill="#1e6247" stroke="#154632" stroke-width="3"/><rect x="33" y="35" width="11" height="10" rx="2" fill="#d9eef0"/><rect x="48" y="35" width="11" height="10" rx="2" fill="#d9eef0"/><path d="M18 77h66" stroke="#e8bd54" stroke-width="5" stroke-linecap="round"/><circle cx="33" cy="77" r="7" fill="#263b35" stroke="#e8bd54" stroke-width="3"/><circle cx="68" cy="77" r="7" fill="#263b35" stroke="#e8bd54" stroke-width="3"/><path d="M68 29V17h9" fill="none" stroke="#d7e8e7" stroke-width="5"/>`;
      break;
    case 256:
      art = `<path d="M32 41Q14 31 18 12q14 2 19 23M68 41Q86 31 82 12Q68 14 63 35" fill="#a96c43" stroke="#75452f" stroke-width="4"/><path d="M27 44q23-19 46 0v26q-5 13-23 13T27 70z" fill="#a96c43"/><ellipse cx="50" cy="59" rx="17" ry="13" fill="#e9c79c"/><circle cx="43" cy="46" r="3" fill="#241f1a"/><circle cx="57" cy="46" r="3" fill="#241f1a"/><ellipse cx="50" cy="60" rx="5" ry="4" fill="#c92f3b"/><path d="M37 77v8m26-8v8" stroke="#75452f" stroke-width="6" stroke-linecap="round"/><path d="M24 24l-8-5m60 5 8-5" stroke="#e8bd54" stroke-width="4"/>`;
      break;
    case 512:
      art = `<path d="M29 27h42v12H29z" fill="#e8bd54"/><path d="M35 39h30v42H35z" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><path d="M50 39v42" stroke="#e8bd54" stroke-width="5"/><path d="M29 27l5-13h32l5 13" fill="#1e6247" stroke="#154632" stroke-width="3"/><circle cx="50" cy="52" r="9" fill="#f2d6a2"/><circle cx="47" cy="51" r="1.8" fill="#35251d"/><circle cx="53" cy="51" r="1.8" fill="#35251d"/><path d="M43 62h14" stroke="#e8bd54" stroke-width="4"/><path d="M28 81h44" stroke="#e8bd54" stroke-width="6" stroke-linecap="round"/>`;
      break;
    case 1024:
      art = `<circle cx="50" cy="55" r="30" fill="#f1d8b7"/><path d="M21 49q-8-37 29-37t29 37q-11-12-29-12T21 49" fill="#c92f3b" stroke="#8f1e2b" stroke-width="3"/><path d="M20 49q30-11 60 0v8H20z" fill="#fff8e9"/><circle cx="50" cy="57" r="3" fill="#34251e"/><path d="M38 68q12 10 24 0" fill="none" stroke="#8f1e2b" stroke-width="3" stroke-linecap="round"/><path d="M35 79q15 9 30 0" stroke="#fff8e9" stroke-width="8" stroke-linecap="round"/><circle cx="50" cy="12" r="5" fill="#e8bd54"/>`;
      break;
    default:
      art = `<path d="M50 7l10 27 28 2-22 18 7 28-23-15-23 15 7-28L12 36l28-2z" fill="#f5d36e" stroke="#c18d2e" stroke-width="3"/><path d="M50 20l5 20 19 2-15 12 5 19-14-11-14 11 5-19-15-12 19-2z" fill="#fff2b7"/><circle cx="50" cy="49" r="5" fill="#fff"/>`;
  }

  return `
    <svg class="tile-art" viewBox="0 0 100 100" role="img" aria-label="${label}">
      <defs>
        <radialGradient id="${id}shine" cx="30%" cy="20%" r="80%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".42"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="88" rx="27" ry="5" fill="#10251d" opacity=".16"/>
      ${art}
      <ellipse cx="34" cy="24" rx="17" ry="9" fill="url(#${id}shine)" transform="rotate(-35 34 24)"/>
    </svg>
    <span class="tile-value">${value}</span>`;
}

/* RENDER */
function cacheElements() {
  ui.board = document.getElementById("board");
  ui.cells = document.getElementById("cells");
  ui.tiles = document.getElementById("tiles");
  ui.score = document.getElementById("score");
  ui.best = document.getElementById("best");
  ui.overlay = document.getElementById("overlay");
  ui.newGame = document.getElementById("new-game");
  ui.playAgain = document.getElementById("play-again");
}

function buildCells() {
  ui.cells.innerHTML = "";
  for (let i = 0; i < CONFIG.size * CONFIG.size; i++) {
    const cell = document.createElement("div");
    cell.className = "cell";
    ui.cells.appendChild(cell);
  }
}

function tileModifier(value) {
  return value > 2048 ? "super" : String(value);
}

function render() {
  ui.score.textContent = State.score.toLocaleString();
  ui.best.textContent = State.best.toLocaleString();
  ui.tiles.innerHTML = "";

  State.board.forEach((value, index) => {
    if (value === 0) return;

    const row = Math.floor(index / CONFIG.size);
    const col = index % CONFIG.size;
    const tile = document.createElement("div");
    tile.className = "tile tile-" + tileModifier(value);
    tile.dataset.value = String(value);
    tile.dataset.row = String(row);
    tile.dataset.col = String(col);
    tile.dataset.digits = String(String(value).length);
    tile.style.gridRow = String(row + 1);
    tile.style.gridColumn = String(col + 1);
    tile.setAttribute("aria-label", "Tile value " + value);
    tile.innerHTML = tileArtwork(value, index);
    ui.tiles.appendChild(tile);
  });

  ui.overlay.hidden = !State.gameOver;
}

/* INITIALISATION */
function init() {
  cacheElements();
  buildCells();
  loadBest();
  bindInput();
  startGame();
}

init();
