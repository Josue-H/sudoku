// Remanso — Memoria
(function () {
  "use strict";

  const DIFFICULTIES = {
    easy: { cols: 4, rows: 3 },
    medium: { cols: 4, rows: 4 },
    hard: { cols: 6, rows: 4 },
  };

  const SYMBOLS = RemansoFlowers.keys();

  const boardEl = document.getElementById("board");
  const movesEl = document.getElementById("moves");
  const timerEl = document.getElementById("timer");
  const pairsEl = document.getElementById("pairs");
  const difficultyGroup = document.getElementById("difficulty-group");
  const winOverlay = document.getElementById("win-overlay");
  const winMessage = document.getElementById("win-message");

  let state = {
    difficulty: Remanso.get("memoria:difficulty", "easy"),
    cards: [],
    flipped: [],
    matchedCount: 0,
    totalPairs: 0,
    moves: 0,
    seconds: 0,
    timerHandle: null,
    started: false,
    locked: false,
  };

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function setupBoard(difficulty) {
    const cfg = DIFFICULTIES[difficulty];
    state.difficulty = difficulty;
    Remanso.set("memoria:difficulty", difficulty);
    setActiveDifficultyButton(difficulty);

    const totalCards = cfg.cols * cfg.rows;
    const pairCount = totalCards / 2;
    const symbols = shuffle(SYMBOLS.slice()).slice(0, pairCount);
    const deck = shuffle([...symbols, ...symbols]);

    state.cards = deck.map((symbol, i) => ({ id: i, symbol, matched: false, flipped: false }));
    state.flipped = [];
    state.matchedCount = 0;
    state.totalPairs = pairCount;
    state.moves = 0;
    state.started = false;
    state.locked = false;

    stopTimer();
    state.seconds = 0;
    timerEl.textContent = "00:00";
    movesEl.textContent = "0";
    pairsEl.textContent = `0/${pairCount}`;
    winOverlay.classList.remove("show");

    boardEl.style.gridTemplateColumns = `repeat(${cfg.cols}, 1fr)`;
    boardEl.innerHTML = "";

    state.cards.forEach((card) => {
      const el = document.createElement("div");
      el.className = "m-card";
      el.innerHTML = `
        <div class="m-card-inner">
          <div class="m-face m-face-back">${RemansoIcons.brand()}</div>
          <div class="m-face m-face-front">${RemansoFlowers.get(card.symbol)}</div>
        </div>`;
      el.addEventListener("click", () => onCardClick(card.id, el));
      card.el = el;
      boardEl.appendChild(el);
    });
  }

  function onCardClick(id, el) {
    if (state.locked) return;
    const card = state.cards[id];
    if (card.matched || card.flipped) return;
    if (state.flipped.length === 2) return;

    if (!state.started) {
      state.started = true;
      startTimer();
    }

    card.flipped = true;
    el.classList.add("flipped");
    state.flipped.push(card);

    if (state.flipped.length === 2) {
      state.moves++;
      movesEl.textContent = state.moves;
      const [a, b] = state.flipped;
      if (a.symbol === b.symbol) {
        a.matched = true;
        b.matched = true;
        a.el.classList.add("matched");
        b.el.classList.add("matched");
        state.matchedCount++;
        pairsEl.textContent = `${state.matchedCount}/${state.totalPairs}`;
        state.flipped = [];
        checkWin();
      } else {
        state.locked = true;
        setTimeout(() => {
          a.flipped = false;
          b.flipped = false;
          a.el.classList.remove("flipped");
          b.el.classList.remove("flipped");
          state.flipped = [];
          state.locked = false;
        }, 850);
      }
    }
  }

  function checkWin() {
    if (state.matchedCount < state.totalPairs) return;
    stopTimer();
    winMessage.textContent = `Lo lograste en ${state.moves} movimientos y ${Remanso.formatTime(state.seconds)}. 🌿`;
    winOverlay.classList.add("show");
  }

  function startTimer() {
    stopTimer();
    state.timerHandle = setInterval(() => {
      state.seconds++;
      timerEl.textContent = Remanso.formatTime(state.seconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerHandle) clearInterval(state.timerHandle);
    state.timerHandle = null;
  }

  function setActiveDifficultyButton(difficulty) {
    for (const btn of difficultyGroup.children) {
      btn.classList.toggle("active", btn.dataset.level === difficulty);
    }
  }

  difficultyGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-level]");
    if (!btn) return;
    setupBoard(btn.dataset.level);
  });

  document.getElementById("btn-again").addEventListener("click", () => setupBoard(state.difficulty));

  setupBoard(state.difficulty);
})();
