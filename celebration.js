
"use strict";

(function () {
  const milestones = [
    { score: 500, message: "Festive streak! 🎄" },
    { score: 1000, message: "Jingle all the way! ✨" },
    { score: 2048, message: "Merry Christmas! ⭐" }
  ];

  const scoreElement = document.getElementById("score");
  if (!scoreElement) return;

  let lastScore = readScore();
  let celebrationTimer;

  function readScore() {
    return Number(scoreElement.textContent.replace(/,/g, "")) || 0;
  }

  function addStyles() {
    const style = document.createElement("style");

    style.textContent = `
      #christmas-celebration {
        position: fixed;
        top: 13%;
        left: 50%;
        transform: translateX(-50%);
        z-index: 9999;
        pointer-events: none;
        text-align: center;
        font-family: Georgia, serif;
        font-size: clamp(22px, 5vw, 36px);
        font-weight: bold;
        color: #f5d36e;
        text-shadow: 0 2px 5px #173b2c, 0 0 14px #c92f3b;
        animation: christmas-message 3s ease both;
        white-space: nowrap;
      }

      .christmas-snowflake {
        position: fixed;
        top: -30px;
        z-index: 9998;
        pointer-events: none;
        color: #fff8e9;
        text-shadow: 0 0 5px #b5dce8;
        animation: christmas-snowfall linear forwards;
      }

      @keyframes christmas-message {
        0% { opacity: 0; margin-top: 15px; }
        15% { opacity: 1; margin-top: 0; }
        80% { opacity: 1; }
        100% { opacity: 0; margin-top: -10px; }
      }

      @keyframes christmas-snowfall {
        to {
          transform: translateY(110vh) rotate(360deg);
          opacity: 0.15;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        #christmas-celebration {
          animation: none;
        }

        .christmas-snowflake {
          display: none;
        }
      }
    `;

    document.head.appendChild(style);
  }

  function celebrate(message) {
    const oldMessage = document.getElementById("christmas-celebration");
    if (oldMessage) oldMessage.remove();

    document.querySelectorAll(".christmas-snowflake").forEach(item => item.remove());

    const messageElement = document.createElement("div");
    messageElement.id = "christmas-celebration";
    messageElement.setAttribute("aria-live", "polite");
    messageElement.textContent = message;
    document.body.appendChild(messageElement);

    for (let i = 0; i < 28; i++) {
      const snowflake = document.createElement("span");
      snowflake.className = "christmas-snowflake";
      snowflake.textContent = Math.random() > 0.5 ? "❄" : "✦";
      snowflake.style.left = Math.random() * 100 + "vw";
      snowflake.style.fontSize = (12 + Math.random() * 15) + "px";
      snowflake.style.opacity = 0.5 + Math.random() * 0.5;
      snowflake.style.animationDuration = (2.5 + Math.random() * 2.5) + "s";
      snowflake.style.animationDelay = Math.random() * 0.5 + "s";
      document.body.appendChild(snowflake);
    }

    clearTimeout(celebrationTimer);

    celebrationTimer = setTimeout(() => {
      const message = document.getElementById("christmas-celebration");
      if (message) message.remove();

      document.querySelectorAll(".christmas-snowflake").forEach(item => item.remove());
    }, 5500);
  }

  addStyles();

  const observer = new MutationObserver(() => {
    const currentScore = readScore();

    if (currentScore < lastScore) {
      // A new game has started. Milestones can be celebrated again.
      lastScore = currentScore;
      return;
    }

    if (currentScore > lastScore) {
      const reached = milestones.filter(
        milestone => lastScore < milestone.score &&
                     currentScore >= milestone.score
      );

      if (reached.length) {
        celebrate(reached[reached.length - 1].message);
      }
    }

    lastScore = currentScore;
  });

  observer.observe(scoreElement, {
    childList: true,
    characterData: true,
    subtree: true
  });
})();
