
"use strict";

var Sounds = (function () {
  let audio = null;
  let unlocked = false;
  let muted = false;

  try {
    muted = localStorage.getItem("christmas-merge-muted") === "true";
  } catch (error) {
    muted = false;
  }

  function getAudio() {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
    }

    if (audio.state === "suspended") {
      audio.resume();
    }

    return audio;
  }

  function updateButton() {
    const button = document.getElementById("sound-toggle");
    if (!button) return;

    button.textContent = muted ? "Sound: Off" : "Sound: On";
    button.setAttribute("aria-pressed", String(muted));
  }

  function unlockAudio() {
    try {
      getAudio();
      unlocked = true;
    } catch (error) {
      // Sound is optional if the browser does not support it.
    }
  }

  document.addEventListener("pointerdown", unlockAudio);
  document.addEventListener("keydown", unlockAudio);

  const soundButton = document.getElementById("sound-toggle");

  if (soundButton) {
    soundButton.addEventListener("click", function () {
      muted = !muted;

      try {
        localStorage.setItem("christmas-merge-muted", String(muted));
      } catch (error) {
        // The game still works if storage is unavailable.
      }

      updateButton();
    });
  }

  function tone(frequency, start, duration, volume) {
    if (!unlocked || muted) return;

    try {
      const ctx = getAudio();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(frequency, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

      oscillator.connect(gain);
      gain.connect(ctx.destination);

      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
    } catch (error) {
      // Ignore audio errors so the game can continue.
    }
  }

  function playPop(bigMerge) {
    if (!unlocked || muted) return;

    const ctx = getAudio();
    const now = ctx.currentTime + 0.02;

    tone(440, now, 0.12, 0.10);
    tone(660, now + 0.07, 0.18, 0.085);
    tone(880, now + 0.13, 0.22, 0.065);

    if (bigMerge) {
      tone(1047, now + 0.20, 0.32, 0.045);
    }
  }

  updateButton();

  return {
    playMove: function () {
      if (!unlocked || muted) return;
      const ctx = getAudio();
      tone(520, ctx.currentTime + 0.02, 0.07, 0.035);
    },

    playMerge: function () {
      const bigMerge =
        typeof State !== "undefined" &&
        State.mergedIndexes &&
        State.mergedIndexes.length >= 2;

      playPop(bigMerge);
    },

    playGameOver: function () {
      if (!unlocked || muted) return;
      const ctx = getAudio();
      tone(440, ctx.currentTime + 0.02, 0.20, 0.045);
      tone(330, ctx.currentTime + 0.22, 0.28, 0.035);
    },

    playNewGame: function () {
      // No sound needed when starting a new game.
    }
  };
})();
