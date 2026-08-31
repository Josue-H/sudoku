// Remanso — Buscaminas
(function () {
  "use strict";

  const DIFFICULTIES = {
    easy: { rows: 9, cols: 9, mines: 10, maxBoard: 380 },
    medium: { rows: 11, cols: 11, mines: 20, maxBoard: 400 },
    hard: { rows: 14, cols: 14, mines: 38, maxBoard: 420 },
  };

  const boardEl = document.getElementById("board");
  const mineCountEl = document.getElementById("mine-count");
  const timerEl = document.getElementById("timer");
  const faceBtn = document.getElementById("btn-reset");
  const difficultyGroup = document.getElementById("difficulty-group");
  const endOverlay = document.getElementById("end-overlay");
  const endTitle = document.getElementById("end-title");
  const endMessage = document.getElementById("end-message");

  let state = {
    difficulty: Remanso.get("buscaminas:difficulty", "easy"),
    rows: 0,
    cols: 0,
    mines: 0,
    cells: [], // {mine, revealed, flagged, adjacent}
    started: false,
    over: false,
    seconds: 0,
    timerHandle: null,
    flagsPlaced: 0,
    revealedCount: 0,
  };

  function idx(r, c) {
    return r * state.cols + c;
  }

  function neighbors(r, c) {
    const out = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < state.rows && nc >= 0 && nc < state.cols) out.push([nr, nc]);
      }
    }
    return out;
  }

  function setupBoard(difficulty) {
    const cfg = DIFFICULTIES[difficulty];
    state.difficulty = difficulty;
    Remanso.set("buscaminas:difficulty", difficulty);
    setActiveDifficultyButton(difficulty);

    state.rows = cfg.rows;
    state.cols = cfg.cols;
    state.mines = cfg.mines;
    state.cells = Array.from({ length: cfg.rows * cfg.cols }, () => ({
      mine: false,
      revealed: false,
      flagged: false,
      adjacent: 0,
    }));
    state.started = false;
    state.over = false;
    state.flagsPlaced = 0;
    state.revealedCount = 0;

    stopTimer();
    state.seconds = 0;
    timerEl.textContent = "00:00";
    faceBtn.textContent = "🙂";
    endOverlay.classList.remove("show");
    mineCountEl.textContent = state.mines;

    boardEl.style.setProperty("--board-max", cfg.maxBoard + "px");
    boardEl.style.gridTemplateColumns = `repeat(${cfg.cols}, 1fr)`;
    boardEl.innerHTML = "";

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const el = document.createElement("div");
        el.className = "ms-cell covered";
        el.dataset.r = r;
        el.dataset.c = c;
        el.addEventListener("click", () => onLeftClick(r, c));
        el.addEventListener("contextmenu", (e) => {
          e.preventDefault();
          onFlag(r, c);
        });
        attachLongPress(el, r, c);
        boardEl.appendChild(el);
      }
    }

    syncCellFont();
  }

  function syncCellFont() {
    if (!state.cols) return;
    const cellPx = boardEl.clientWidth / state.cols;
    boardEl.style.setProperty("--cell-font", Math.max(9, cellPx * 0.45) + "px");
  }

  function attachLongPress(el, r, c) {
    let timer = null;
    el.addEventListener("touchstart", () => {
      timer = setTimeout(() => onFlag(r, c), 420);
    });
    el.addEventListener("touchend", () => clearTimeout(timer));
    el.addEventListener("touchmove", () => clearTimeout(timer));
  }

  function placeMines(excludeR, excludeC) {
    const excluded = new Set(neighbors(excludeR, excludeC).map(([r, c]) => idx(r, c)));
    excluded.add(idx(excludeR, excludeC));

    const candidates = [];
    for (let i = 0; i < state.cells.length; i++) {
      if (!excluded.has(i)) candidates.push(i);
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    for (let i = 0; i < state.mines; i++) {
      state.cells[candidates[i]].mine = true;
    }
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        if (state.cells[idx(r, c)].mine) continue;
        let count = 0;
        for (const [nr, nc] of neighbors(r, c)) {
          if (state.cells[idx(nr, nc)].mine) count++;
        }
        state.cells[idx(r, c)].adjacent = count;
      }
    }
  }

  function onLeftClick(r, c) {
    if (state.over) return;
    const cell = state.cells[idx(r, c)];
    if (cell.flagged || cell.revealed) return;

    if (!state.started) {
      placeMines(r, c);
      state.started = true;
      startTimer();
    }

    if (cell.revealed === false && cell.mine) {
      revealAllMines();
      endGame(false);
      return;
    }

    if (cell.revealed && cell.adjacent > 0) {
      chordReveal(r, c);
      return;
    }

    revealFlood(r, c);
    checkWin();
  }

  function chordReveal(r, c) {
    const flaggedAround = neighbors(r, c).filter(([nr, nc]) => state.cells[idx(nr, nc)].flagged).length;
    const cell = state.cells[idx(r, c)];
    if (flaggedAround !== cell.adjacent) return;
    for (const [nr, nc] of neighbors(r, c)) {
      const n = state.cells[idx(nr, nc)];
      if (!n.revealed && !n.flagged) {
        if (n.mine) {
          revealAllMines();
          endGame(false);
          return;
        }
        revealFlood(nr, nc);
      }
    }
    checkWin();
  }

  function revealFlood(startR, startC) {
    const stack = [[startR, startC]];
    while (stack.length) {
      const [r, c] = stack.pop();
      const cell = state.cells[idx(r, c)];
      if (cell.revealed || cell.flagged) continue;
      cell.revealed = true;
      state.revealedCount++;
      updateCellDom(r, c);
      if (cell.adjacent === 0) {
        for (const [nr, nc] of neighbors(r, c)) {
          const n = state.cells[idx(nr, nc)];
          if (!n.revealed && !n.mine) stack.push([nr, nc]);
        }
      }
    }
  }

  function onFlag(r, c) {
    if (state.over) return;
    const cell = state.cells[idx(r, c)];
    if (cell.revealed) return;
    cell.flagged = !cell.flagged;
    state.flagsPlaced += cell.flagged ? 1 : -1;
    mineCountEl.textContent = state.mines - state.flagsPlaced;
    updateCellDom(r, c);
  }

  function updateCellDom(r, c) {
    const cell = state.cells[idx(r, c)];
    const el = boardEl.children[idx(r, c)];
    el.classList.toggle("covered", !cell.revealed);
    el.classList.toggle("revealed", cell.revealed);
    el.classList.toggle("flag", cell.flagged && !cell.revealed);
    el.classList.toggle("mine", cell.revealed && cell.mine);
    el.className = el.className; // no-op, keeps lint happy
    el.classList.remove("n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8");

    if (cell.revealed) {
      if (cell.mine) {
        el.innerHTML = RemansoIcons.mine();
      } else if (cell.adjacent > 0) {
        el.textContent = cell.adjacent;
        el.classList.add("n" + cell.adjacent);
      } else {
        el.textContent = "";
      }
    } else if (cell.flagged) {
      el.innerHTML = RemansoIcons.flag();
    } else {
      el.textContent = "";
    }
  }

  function revealAllMines() {
    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cell = state.cells[idx(r, c)];
        if (cell.mine) {
          cell.revealed = true;
          updateCellDom(r, c);
        }
      }
    }
  }

  function checkWin() {
    const totalSafe = state.rows * state.cols - state.mines;
    if (state.revealedCount >= totalSafe) {
      endGame(true);
    }
  }

  function endGame(won) {
    state.over = true;
    stopTimer();
    faceBtn.textContent = won ? "😎" : "😵";
    endTitle.textContent = won ? "🌿 ¡Campo despejado!" : "💥 Boom";
    endMessage.textContent = won
      ? `Lo lograste en ${Remanso.formatTime(state.seconds)}.`
      : "Encontraste una mina. Respira y vuelve a intentarlo.";
    endOverlay.classList.add("show");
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

  faceBtn.addEventListener("click", () => setupBoard(state.difficulty));
  document.getElementById("btn-again").addEventListener("click", () => setupBoard(state.difficulty));
  window.addEventListener("resize", syncCellFont);

  setupBoard(state.difficulty);
})();
