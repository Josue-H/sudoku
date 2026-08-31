// Remanso — Sudoku
(function () {
  "use strict";

  const DIFFICULTIES = {
    easy: { label: "Fácil", clues: 42 },
    medium: { label: "Medio", clues: 34 },
    hard: { label: "Difícil", clues: 28 },
    expert: { label: "Experto", clues: 24 },
  };

  const boardEl = document.getElementById("board");
  const numpadEl = document.getElementById("numpad");
  const timerEl = document.getElementById("timer");
  const mistakesEl = document.getElementById("mistakes");
  const difficultyGroup = document.getElementById("difficulty-group");
  const winOverlay = document.getElementById("win-overlay");
  const winMessage = document.getElementById("win-message");

  let state = {
    puzzle: null, // givens, 0 = empty
    solution: null, // full solved board
    userBoard: null, // current values
    notes: null, // array of Set<number>
    selected: -1,
    notesMode: false,
    mistakes: 0,
    seconds: 0,
    timerHandle: null,
    solved: false,
    difficulty: Remanso.get("sudoku:difficulty", "medium"),
  };

  // ---------- Sudoku generation & solving ----------

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function candidatesMask(board, row, col) {
    let used = 0;
    for (let i = 0; i < 9; i++) {
      used |= 1 << board[row * 9 + i];
      used |= 1 << board[i * 9 + col];
    }
    const br = Math.floor(row / 3) * 3;
    const bc = Math.floor(col / 3) * 3;
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) {
        used |= 1 << board[r * 9 + c];
      }
    }
    return ~used & 0b1111111110; // bits 1..9
  }

  function generateFullBoard() {
    const board = new Array(81).fill(0);

    function fill(pos) {
      if (pos === 81) return true;
      const row = Math.floor(pos / 9);
      const col = pos % 9;
      const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const mask = candidatesMask(board, row, col);
      for (const d of digits) {
        if (mask & (1 << d)) {
          board[pos] = d;
          if (fill(pos + 1)) return true;
          board[pos] = 0;
        }
      }
      return false;
    }

    fill(0);
    return board;
  }

  function countSolutions(board, cap) {
    let count = 0;

    function solve() {
      if (count >= cap) return;
      let bestPos = -1;
      let bestMask = 0;
      let bestCount = 10;
      for (let pos = 0; pos < 81; pos++) {
        if (board[pos] !== 0) continue;
        const row = Math.floor(pos / 9);
        const col = pos % 9;
        const mask = candidatesMask(board, row, col);
        const n = popcount(mask);
        if (n === 0) return; // dead end
        if (n < bestCount) {
          bestCount = n;
          bestPos = pos;
          bestMask = mask;
          if (n === 1) break;
        }
      }
      if (bestPos === -1) {
        count++;
        return;
      }
      for (let d = 1; d <= 9; d++) {
        if (bestMask & (1 << d)) {
          board[bestPos] = d;
          solve();
          board[bestPos] = 0;
          if (count >= cap) return;
        }
      }
    }

    solve();
    return count;
  }

  function popcount(mask) {
    let n = 0;
    while (mask) {
      n += mask & 1;
      mask >>= 1;
    }
    return n;
  }

  function generatePuzzle(clues) {
    const solution = generateFullBoard();
    const puzzle = solution.slice();
    const target = 81 - clues;
    let removed = 0;
    let progress = true;

    while (removed < target && progress) {
      progress = false;
      const order = shuffle([...Array(81).keys()]);
      for (const pos of order) {
        if (removed >= target) break;
        if (puzzle[pos] === 0) continue;
        const backup = puzzle[pos];
        puzzle[pos] = 0;
        const copy = puzzle.slice();
        if (countSolutions(copy, 2) === 1) {
          removed++;
          progress = true;
        } else {
          puzzle[pos] = backup;
        }
      }
    }

    return { puzzle, solution };
  }

  // ---------- Rendering ----------

  function buildBoardDom() {
    boardEl.innerHTML = "";
    for (let row = 0; row < 9; row++) {
      for (let col = 0; col < 9; col++) {
        const idx = row * 9 + col;
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.dataset.index = idx;
        if ((row + 1) % 3 === 0 && row !== 8) cell.classList.add("row-thick");
        cell.addEventListener("click", () => selectCell(idx));
        boardEl.appendChild(cell);
      }
    }
  }

  function buildNumpad() {
    numpadEl.innerHTML = "";
    for (let d = 1; d <= 9; d++) {
      const btn = document.createElement("button");
      btn.textContent = d;
      btn.dataset.digit = d;
      btn.addEventListener("click", () => inputDigit(d));
      numpadEl.appendChild(btn);
    }
  }

  function renderBoard() {
    const cells = boardEl.children;
    for (let idx = 0; idx < 81; idx++) {
      const cell = cells[idx];
      const given = state.puzzle[idx] !== 0;
      const value = state.userBoard[idx];
      cell.classList.toggle("given", given);
      cell.classList.toggle("selected", idx === state.selected);

      cell.innerHTML = "";
      if (value !== 0) {
        cell.textContent = value;
      } else if (state.notes[idx] && state.notes[idx].size > 0) {
        const grid = document.createElement("div");
        grid.className = "notes-grid";
        for (let d = 1; d <= 9; d++) {
          const span = document.createElement("span");
          span.textContent = state.notes[idx].has(d) ? d : "";
          grid.appendChild(span);
        }
        cell.appendChild(grid);
      } else {
        cell.textContent = "";
      }
    }
    applySelectionHighlights();
    updateConflicts();
    updateNumpadState();
  }

  function applySelectionHighlights() {
    const cells = boardEl.children;
    for (let idx = 0; idx < 81; idx++) {
      cells[idx].classList.remove("peer", "same-value");
    }
    if (state.selected === -1) return;
    const row = Math.floor(state.selected / 9);
    const col = state.selected % 9;
    const val = state.userBoard[state.selected];

    for (let idx = 0; idx < 81; idx++) {
      const r = Math.floor(idx / 9);
      const c = idx % 9;
      const sameRow = r === row;
      const sameCol = c === col;
      const sameBox = Math.floor(r / 3) === Math.floor(row / 3) && Math.floor(c / 3) === Math.floor(col / 3);
      if (idx !== state.selected && (sameRow || sameCol || sameBox)) {
        cells[idx].classList.add("peer");
      }
      if (val !== 0 && idx !== state.selected && state.userBoard[idx] === val) {
        cells[idx].classList.add("same-value");
      }
    }
  }

  function updateConflicts() {
    const cells = boardEl.children;
    const conflictSet = new Set();
    for (let unit = 0; unit < 9; unit++) {
      checkUnitConflicts(rowIndices(unit), conflictSet);
      checkUnitConflicts(colIndices(unit), conflictSet);
      checkUnitConflicts(boxIndices(unit), conflictSet);
    }
    for (let idx = 0; idx < 81; idx++) {
      cells[idx].classList.toggle("conflict", conflictSet.has(idx));
    }
  }

  function rowIndices(r) {
    return Array.from({ length: 9 }, (_, c) => r * 9 + c);
  }
  function colIndices(c) {
    return Array.from({ length: 9 }, (_, r) => r * 9 + c);
  }
  function boxIndices(b) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const out = [];
    for (let r = br; r < br + 3; r++) {
      for (let c = bc; c < bc + 3; c++) out.push(r * 9 + c);
    }
    return out;
  }

  function checkUnitConflicts(indices, conflictSet) {
    const seen = new Map();
    for (const idx of indices) {
      const v = state.userBoard[idx];
      if (v === 0) continue;
      if (seen.has(v)) {
        conflictSet.add(idx);
        conflictSet.add(seen.get(v));
      } else {
        seen.set(v, idx);
      }
    }
  }

  function updateNumpadState() {
    const counts = new Array(10).fill(0);
    for (const v of state.userBoard) if (v !== 0) counts[v]++;
    for (const btn of numpadEl.children) {
      const d = Number(btn.dataset.digit);
      btn.classList.toggle("depleted", counts[d] >= 9);
    }
  }

  // ---------- Interaction ----------

  function selectCell(idx) {
    if (state.solved) return;
    state.selected = idx;
    renderBoard();
  }

  function inputDigit(d) {
    if (state.solved || state.selected === -1) return;
    const idx = state.selected;
    if (state.puzzle[idx] !== 0) return; // given cell, immutable

    if (state.notesMode) {
      if (state.userBoard[idx] !== 0) return;
      const set = state.notes[idx];
      if (set.has(d)) set.delete(d);
      else set.add(d);
      renderBoard();
      return;
    }

    const wasEmpty = state.userBoard[idx] === 0;
    state.userBoard[idx] = d;
    state.notes[idx].clear();

    if (d !== state.solution[idx]) {
      state.mistakes++;
      updateMistakes();
    } else {
      clearNoteFromPeers(idx, d);
    }

    renderBoard();
    checkWin();
  }

  function clearNoteFromPeers(idx, d) {
    const row = Math.floor(idx / 9);
    const col = idx % 9;
    const peers = new Set([...rowIndices(row), ...colIndices(col), ...boxIndices(Math.floor(row / 3) * 3 + Math.floor(col / 3))]);
    for (const p of peers) {
      if (state.notes[p]) state.notes[p].delete(d);
    }
  }

  function eraseCell() {
    if (state.solved || state.selected === -1) return;
    const idx = state.selected;
    if (state.puzzle[idx] !== 0) return;
    state.userBoard[idx] = 0;
    state.notes[idx].clear();
    renderBoard();
  }

  function giveHint() {
    if (state.solved) return;
    let idx = state.selected;
    if (idx === -1 || state.userBoard[idx] !== 0) {
      const empties = [];
      for (let i = 0; i < 81; i++) if (state.userBoard[i] === 0) empties.push(i);
      if (empties.length === 0) return;
      idx = empties[Math.floor(Math.random() * empties.length)];
      state.selected = idx;
    }
    state.userBoard[idx] = state.solution[idx];
    state.notes[idx].clear();
    clearNoteFromPeers(idx, state.solution[idx]);
    renderBoard();
    const cell = boardEl.children[idx];
    cell.classList.add("hint-fill");
    setTimeout(() => cell.classList.remove("hint-fill"), 300);
    checkWin();
  }

  function updateMistakes() {
    mistakesEl.textContent = `${Math.min(state.mistakes, 99)}`;
  }

  function checkWin() {
    if (state.userBoard.includes(0)) return;
    for (let i = 0; i < 81; i++) {
      if (state.userBoard[i] !== state.solution[i]) return;
    }
    state.solved = true;
    stopTimer();
    winMessage.textContent = `Lo lograste en ${Remanso.formatTime(state.seconds)} con ${state.mistakes} error(es). 🌿`;
    winOverlay.classList.add("show");
  }

  // ---------- Timer ----------

  function startTimer() {
    stopTimer();
    state.seconds = 0;
    timerEl.textContent = "00:00";
    state.timerHandle = setInterval(() => {
      state.seconds++;
      timerEl.textContent = Remanso.formatTime(state.seconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerHandle) clearInterval(state.timerHandle);
    state.timerHandle = null;
  }

  // ---------- Game lifecycle ----------

  function newGame(difficulty) {
    state.difficulty = difficulty;
    Remanso.set("sudoku:difficulty", difficulty);
    setActiveDifficultyButton(difficulty);
    winOverlay.classList.remove("show");

    boardEl.classList.add("generating");
    setTimeout(() => {
      const { puzzle, solution } = generatePuzzle(DIFFICULTIES[difficulty].clues);
      state.puzzle = puzzle;
      state.solution = solution;
      state.userBoard = puzzle.slice();
      state.notes = Array.from({ length: 81 }, () => new Set());
      state.selected = -1;
      state.mistakes = 0;
      state.solved = false;
      updateMistakes();
      renderBoard();
      startTimer();
      boardEl.classList.remove("generating");
    }, 10);
  }

  function setActiveDifficultyButton(difficulty) {
    for (const btn of difficultyGroup.children) {
      btn.classList.toggle("active", btn.dataset.level === difficulty);
    }
  }

  function toggleNotesMode() {
    state.notesMode = !state.notesMode;
    document.getElementById("btn-notes").classList.toggle("active", state.notesMode);
  }

  // ---------- Wiring ----------

  buildBoardDom();
  buildNumpad();

  difficultyGroup.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-level]");
    if (!btn) return;
    newGame(btn.dataset.level);
  });

  document.getElementById("btn-erase").addEventListener("click", eraseCell);
  document.getElementById("btn-notes").addEventListener("click", toggleNotesMode);
  document.getElementById("btn-hint").addEventListener("click", giveHint);
  document.getElementById("btn-new").addEventListener("click", () => newGame(state.difficulty));
  document.getElementById("btn-again").addEventListener("click", () => newGame(state.difficulty));

  document.addEventListener("keydown", (e) => {
    if (state.selected === -1) return;
    if (e.key >= "1" && e.key <= "9") {
      inputDigit(Number(e.key));
    } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
      eraseCell();
    } else if (e.key.startsWith("Arrow")) {
      e.preventDefault();
      const row = Math.floor(state.selected / 9);
      const col = state.selected % 9;
      let nr = row, nc = col;
      if (e.key === "ArrowUp") nr = Math.max(0, row - 1);
      if (e.key === "ArrowDown") nr = Math.min(8, row + 1);
      if (e.key === "ArrowLeft") nc = Math.max(0, col - 1);
      if (e.key === "ArrowRight") nc = Math.min(8, col + 1);
      selectCell(nr * 9 + nc);
    }
  });

  newGame(state.difficulty);
})();
