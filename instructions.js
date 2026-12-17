"use strict";

(function () {
  const STORAGE_KEY = "christmas-merge-instructions-seen";
  const boardWrap = document.querySelector(".board-wrap");

  if (!boardWrap) return;

  let instructionsSeen = false;

  try {
    instructionsSeen = localStorage.getItem(STORAGE_KEY) === "true";
  } catch (error) {}

  if (instructionsSeen) return;

  const style = document.createElement("style");

  style.textContent = `
    .instructions-overlay {
      position: absolute;
      inset: 0;
      z-index: 50;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 4% 4%;
      box-sizing: border-box;
      background: transparent;
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
      touch-action: none;
      overscroll-behavior: contain;
    }

    .instructions-stage {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 52%;
      max-width: 200px;
      flex-shrink: 0;
    }

    .instructions-arrow {
      width: 100%;
      height: auto;
      display: block;
      overflow: visible;
      pointer-events: none;
      animation: instruction-arrow-pulse 3.2s ease-in-out infinite;
    }

    .instructions-arrow path {
      fill: rgba(242, 194, 73, 0.56);
      stroke: #d99208;
      stroke-width: 3.6;
      stroke-linejoin: round;
    }

    .instructions-title {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      margin: 0;
      color: #fffdf7;
      font-family: Georgia, serif;
      font-size: clamp(13.5px, 3.8vw, 18px);
      font-weight: bold;
      letter-spacing: 0.5px;
      text-align: center;
      white-space: nowrap;
      text-shadow:
        1px 0 0 rgba(9, 26, 18, 0.98),
        -1px 0 0 rgba(9, 26, 18, 0.98),
        0 1px 0 rgba(9, 26, 18, 0.98),
        0 -1px 0 rgba(9, 26, 18, 0.98),
        0 2px 6px rgba(6, 18, 13, 0.95),
        0 0 12px rgba(6, 18, 13, 0.85);
      pointer-events: none;
    }

    .instructions-explanation {
      margin: 0 auto;
      padding: 7px 10px;
      width: 100%;
      box-sizing: border-box;
      border: 1px solid rgba(245, 211, 125, 0.65);
      border-radius: 10px;
      background: rgba(8, 29, 20, 0.94);
      color: #ffffff;
      font-family: Arial, sans-serif;
      font-size: clamp(13.5px, 3.6vw, 16px);
      line-height: 1.25;
      text-align: center;
      font-weight: bold;
      text-shadow: 0 1px 2px #000000;
      pointer-events: none;
      flex-shrink: 0;
    }

    .instructions-start {
      margin-top: 2px;
      padding: 8px 24px;
      border: 2px solid #f5d37d;
      border-radius: 12px;
      background: #b92f39;
      color: #fff8e9;
      font-family: Georgia, serif;
      font-size: clamp(13px, 3.6vw, 16.5px);
      font-weight: bold;
      letter-spacing: 0.5px;
      white-space: nowrap;
      box-shadow: 0 3px 9px rgba(0, 0, 0, 0.35);
      cursor: pointer;
      touch-action: manipulation;
      z-index: 2;
      flex-shrink: 0;
    }

    .instructions-start:active {
      transform: scale(0.96);
    }

    @keyframes instruction-arrow-pulse {
      0%, 100% {
        opacity: 0.88;
        filter:
          drop-shadow(0 1px 2px rgba(8, 22, 16, 0.95))
          drop-shadow(0 0 2px rgba(217, 146, 8, 0.45));
      }

      50% {
        opacity: 1;
        filter:
          drop-shadow(0 1px 3px rgba(8, 22, 16, 0.95))
          drop-shadow(0 0 7px rgba(235, 172, 24, 0.75));
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .instructions-arrow {
        animation: none;
        filter: drop-shadow(0 1px 2px rgba(8, 22, 16, 0.95));
      }
    }
  `;

  document.head.appendChild(style);

  const overlay = document.createElement("div");

  overlay.className = "instructions-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-label", "How to play Christmas Merge");

  overlay.innerHTML = `
    <div class="instructions-stage">
      <svg
        class="instructions-arrow"
        viewBox="0 0 200 188"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="
          M100 8
          L72 36
          H88
          V82
          H42
          V66
          L14 94
          L42 122
          V106
          H88
          V152
          H72
          L100 180
          L128 152
          H112
          V106
          H158
          V122
          L186 94
          L158 66
          V82
          H112
          V36
          H128
          Z
        "/>
      </svg>

      <h2 class="instructions-title">SWIPE TO MOVE</h2>
    </div>

    <p class="instructions-explanation">
      All tiles slide in the direction you swipe.
      When identical tiles collide, they merge for points!
    </p>

    <button type="button" class="instructions-start">
      START 🎄
    </button>
  `;

  boardWrap.appendChild(overlay);

  const startButton = overlay.querySelector(".instructions-start");

  function blockGameKeys(event) {
    const key = event.key.toLowerCase();

    const movementKeys = [
      "arrowup",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "w",
      "a",
      "s",
      "d"
    ];

    if (movementKeys.includes(key)) {
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
    }
  }

  function blockPointerOrTouch(event) {
    if (startButton && (event.target === startButton || startButton.contains(event.target))) {
      return;
    }

    event.stopPropagation();
    event.stopImmediatePropagation();
  }

  const pointerAndTouchEvents = [
    "pointerdown",
    "pointermove",
    "pointerup",
    "touchstart",
    "touchmove",
    "touchend"
  ];

  window.addEventListener("keydown", blockGameKeys, true);

  pointerAndTouchEvents.forEach(function (eventName) {
    window.addEventListener(eventName, blockPointerOrTouch, true);
  });

  overlay.addEventListener("click", function (event) {
    if (event.target !== startButton) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  startButton.addEventListener("click", function (event) {
    event.preventDefault();
    event.stopPropagation();

    try {
      localStorage.setItem(STORAGE_KEY, "true");
    } catch (error) {}

    window.removeEventListener("keydown", blockGameKeys, true);

    pointerAndTouchEvents.forEach(function (eventName) {
      window.removeEventListener(eventName, blockPointerOrTouch, true);
    });

    overlay.remove();
  });
})();
