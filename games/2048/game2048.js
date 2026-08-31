// Remanso — 2048
(function () {
  "use strict";

  const SIZE = 4;
  const boardEl = document.getElementById("board");
  const scoreEl = document.getElementById("score");
  const bestEl = document.getElementById("best");
  const endOverlay = document.getElementById("end-overlay");
  const endTitle = document.getElementById("end-title");
  const endMessage = document.getElementById("end-message");

  let grid = [];
  let score = 0;
  let best = Remanso.get("2048:best", 0);
  let wonShown = false;
  let over = false;
  let cellEls = [];

  function buildDom() {
    boardEl.innerHTML = "";
    cellEls = [];
    for (let i = 0; i < SIZE * SIZE; i++) {
      const el = document.createElement("div");
      el.className = "g-tile";
      boardEl.appendChild(el);
      cellEls.push(el);
    }
  }

  function emptyGrid() {
    return Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
  }

  function newGame() {
    grid = emptyGrid();
    score = 0;
    over = false;
    wonShown = false;
    endOverlay.classList.remove("show");
    spawnTile();
    spawnTile();
    render();
  }

  function spawnTile() {
    const empties = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) empties.push([r, c]);
      }
    }
    if (empties.length === 0) return;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    grid[r][c] = Math.random() < 0.9 ? 2 : 4;
  }

  function render(changedCells) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const val = grid[r][c];
        const el = cellEls[r * SIZE + c];
        el.className = "g-tile" + (val ? " t-" + val : "");
        el.textContent = val ? val : "";
      }
    }
    if (changedCells) {
      for (const [r, c] of changedCells) {
        const el = cellEls[r * SIZE + c];
        el.classList.remove("pop");
        void el.offsetWidth;
        el.classList.add("pop");
      }
    }
    scoreEl.textContent = score;
    if (score > best) {
      best = score;
      Remanso.set("2048:best", best);
    }
    bestEl.textContent = best;
  }

  function transpose(g) {
    const out = emptyGrid();
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) out[c][r] = g[r][c];
    return out;
  }

  function reverseRows(g) {
    return g.map((row) => row.slice().reverse());
  }

  function compressAndMergeRow(row) {
    const filtered = row.filter((v) => v !== 0);
    let gained = 0;
    for (let i = 0; i < filtered.length - 1; i++) {
      if (filtered[i] !== 0 && filtered[i] === filtered[i + 1]) {
        filtered[i] *= 2;
        gained += filtered[i];
        filtered[i + 1] = 0;
      }
    }
    const merged = filtered.filter((v) => v !== 0);
    while (merged.length < SIZE) merged.push(0);
    return { row: merged, gained };
  }

  function moveLeft(g) {
    let moved = false;
    let gainedTotal = 0;
    const out = g.map((row) => {
      const { row: newRow, gained } = compressAndMergeRow(row);
      gainedTotal += gained;
      if (!moved && newRow.some((v, i) => v !== row[i])) moved = true;
      return newRow;
    });
    return { grid: out, moved, gained: gainedTotal };
  }

  function move(direction) {
    if (over) return;
    let working = grid;
    let transformCount = 0; // how many 90deg rotations were applied via transpose+reverse combos

    if (direction === "up") {
      working = transpose(working);
    } else if (direction === "down") {
      working = reverseRows(transpose(working));
    } else if (direction === "right") {
      working = reverseRows(working);
    }

    const result = moveLeft(working);
    let finalGrid = result.grid;

    if (direction === "up") {
      finalGrid = transpose(finalGrid);
    } else if (direction === "down") {
      finalGrid = transpose(reverseRows(finalGrid));
    } else if (direction === "right") {
      finalGrid = reverseRows(finalGrid);
    }

    if (!result.moved) return;

    grid = finalGrid;
    score += result.gained;
    spawnTile();
    render();
    checkWin();
    checkGameOver();
  }

  function checkWin() {
    if (wonShown) return;
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] >= 2048) {
          wonShown = true;
          endTitle.textContent = "🌸 ¡Llegaste a 2048!";
          endMessage.textContent = "Puedes seguir jugando si quieres.";
          document.getElementById("btn-continue").style.display = "";
          endOverlay.classList.add("show");
          return;
        }
      }
    }
  }

  function canMove() {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) return true;
        if (c < SIZE - 1 && grid[r][c] === grid[r][c + 1]) return true;
        if (r < SIZE - 1 && grid[r][c] === grid[r + 1][c]) return true;
      }
    }
    return false;
  }

  function checkGameOver() {
    if (canMove()) return;
    over = true;
    endTitle.textContent = "🍃 Sin más movimientos";
    endMessage.textContent = `Puntaje final: ${score}.`;
    document.getElementById("btn-continue").style.display = "none";
    endOverlay.classList.add("show");
  }

  document.getElementById("btn-new").addEventListener("click", newGame);
  document.getElementById("btn-again").addEventListener("click", newGame);
  document.getElementById("btn-continue").addEventListener("click", () => {
    endOverlay.classList.remove("show");
  });

  document.addEventListener("keydown", (e) => {
    const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    if (map[e.key]) {
      e.preventDefault();
      move(map[e.key]);
    }
  });

  let touchStartX = 0, touchStartY = 0;
  boardEl.addEventListener("touchstart", (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  });
  boardEl.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;
    const absX = Math.abs(dx), absY = Math.abs(dy);
    if (Math.max(absX, absY) < 24) return;
    if (absX > absY) {
      move(dx > 0 ? "right" : "left");
    } else {
      move(dy > 0 ? "down" : "up");
    }
  });

  buildDom();
  bestEl.textContent = best;
  newGame();
})();
