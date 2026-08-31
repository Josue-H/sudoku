// Remanso — Sopa de Letras
(function () {
  "use strict";

  const WORD_POOL = [
    "SOL", "MAR", "RIO", "PAZ", "LUZ", "OLAS", "LUNA", "FLOR", "NUBE", "AGUA",
    "LAGO", "ALBA", "ISLA", "DUNA", "LOTO", "PINO", "VELA", "BRISA", "HOJAS",
    "CALMA", "ARBOL", "PRADO", "ROCIO", "VALLE", "PLAYA", "ORILLA", "NIEBLA",
    "ROSAL", "MUSGO", "RAMA", "RAIZ", "BROTE", "PETALO", "POLEN", "ABEJA",
    "GRILLO", "CORAL", "ESPUMA", "MAREA", "RAYO", "TRUENO", "LLUVIA", "GOTA",
    "COPO", "CIELO", "OASIS", "CUEVA", "GRUTA", "BAHIA", "SAUCE", "CEDRO",
    "ABETO", "HIEDRA", "JAZMIN", "LAVANDA", "ROMERO", "MENTA", "CANELA",
    "INCIENSO", "VIENTO", "CASCADA", "ARMONIA", "QUIETUD", "MONTANA",
    "COLINA", "HORIZONTE", "TULIPAN", "GIRASOL", "HELECHO", "SEMILLA",
    "CAPULLO", "LUCIERNAGA", "COLIBRI", "GAVIOTA", "DELFIN", "TORTUGA",
    "CONCHA", "ARCOIRIS", "ESCARCHA", "INVIERNO", "VERANO", "OTONO",
    "PRIMAVERA", "CONSTELACION", "COMETA", "ECLIPSE", "CREPUSCULO",
    "DESIERTO", "ACANTILADO", "VOLCAN", "GLACIAR", "TUNDRA", "SABANA",
    "SELVA", "JUNGLA", "PANTANO", "ESTANQUE", "MANANTIAL", "ARROYO",
    "TORRENTE", "REMANSO", "ENSENADA", "FIORDO", "ORQUIDEA", "BAMBU",
    "LIQUEN", "VAINILLA", "JARDIN", "BOSQUE", "ARENA", "AURORA",
    "MEDITAR", "RESPIRAR", "RELAJAR", "DESCANSAR", "EQUILIBRIO",
    "BIENESTAR", "GRATITUD", "TERNURA", "DULZURA", "CARICIA", "ABRAZO",
    "SONRISA", "ALEGRIA", "ESPERANZA", "CONFIANZA", "LIBERTAD", "PLENITUD",
    "INSPIRAR", "DESCANSO", "SERENIDAD", "AMANECER", "ATARDECER",
    "MARIPOSA", "ESTRELLA",

    "ANIMAL", "AMISTAD", "FAMILIA", "HOGAR", "CASA", "PUERTA", "VENTANA",
    "LIBRO", "MUSICA", "PINTURA", "COLOR", "ARTE", "DANZA", "CANCION",
    "POEMA", "HISTORIA", "VIAJE", "CAMINO", "PUENTE", "FARO", "BARCO",
    "VELERO", "ANCLA", "TIMON", "BRUJULA", "MAPA", "TESORO", "AVENTURA",
    "EXPLORAR", "REFUGIO", "ABRIGO", "MANTA", "CHIMENEA", "CAFE",
    "CHOCOLATE", "GALLETA", "PASTEL", "FRUTA", "MANZANA", "NARANJA",
    "LIMON", "FRESA", "UVA", "SANDIA", "PLATANO", "COCO", "ALMENDRA",
    "NUEZ", "CASTANA", "MIEL", "AZUCAR", "TOMILLO", "ALBAHACA", "CRISTAL",
    "ESPEJO", "LAMPARA", "FAROL", "CANDIL", "ANTORCHA", "CHISPA", "LLAMA",
    "CENIZA", "HUMO", "NIEVE", "HIELO", "CARAMBANO", "TORMENTA", "HURACAN",
    "TIFON", "CICLON", "RELAMPAGO", "OCASO", "PENUMBRA", "SOMBRA",
    "REFLEJO", "ECO", "SILENCIO", "SUSURRO", "MURMULLO", "CANTO", "TRINO",
    "ALETEO", "VUELO", "NIDO", "PICO", "GARRA", "HUELLA", "SENDERO",
    "CAMINATA", "EXCURSION", "MOCHILA", "FOGATA", "LINTERNA", "METEORO",
    "GALAXIA", "PLANETA", "SATELITE", "ORBITA", "TELESCOPIO", "UNIVERSO",
    "MOMENTO", "INSTANTE", "RECUERDO", "NOSTALGIA", "VALENTIA", "CORAJE",
    "FORTALEZA", "HUMILDAD", "SABIDURIA", "PACIENCIA", "GENEROSIDAD",
    "HONESTIDAD", "LEALTAD", "RESPETO", "EMPATIA", "COMPASION",
  ];

  const RECENT_CAP = 90; // words kept in "don't repeat yet" memory

  const DIRS = {
    E: [0, 1], W: [0, -1], S: [1, 0], N: [-1, 0],
    SE: [1, 1], SW: [1, -1], NE: [-1, 1], NW: [-1, -1],
  };

  const DIFFICULTIES = {
    easy: { size: 9, words: 6, dirs: ["E", "S"], maxBoard: 380 },
    medium: { size: 11, words: 8, dirs: ["E", "S", "SE", "NE"], maxBoard: 400 },
    hard: { size: 13, words: 10, dirs: ["E", "W", "S", "N", "SE", "SW", "NE", "NW"], maxBoard: 420 },
  };

  const boardEl = document.getElementById("board");
  const wordListEl = document.getElementById("word-list");
  const timerEl = document.getElementById("timer");
  const foundEl = document.getElementById("found");
  const difficultyGroup = document.getElementById("difficulty-group");
  const winOverlay = document.getElementById("win-overlay");
  const winMessage = document.getElementById("win-message");

  let state = {
    difficulty: Remanso.get("sopa:difficulty", "easy"),
    size: 0,
    grid: [],
    placements: [], // {word, cells: [[r,c],...]}
    foundWords: new Set(),
    seconds: 0,
    timerHandle: null,
    started: false,
    selecting: false,
    startCell: null,
    currentPath: [],
  };

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function pickCandidates(size, needed) {
    const eligible = WORD_POOL.filter((w) => w.length <= size);
    const recent = new Set(Remanso.get("sopa:recent", []));
    let fresh = eligible.filter((w) => !recent.has(w));

    // once we've cycled through everything eligible for this grid size, start over
    if (fresh.length < needed) fresh = eligible.slice();

    return shuffle(fresh)
      .slice(0, Math.min(fresh.length, needed * 3)) // buffer in case some fail to place
      .sort((a, b) => b.length - a.length);
  }

  function rememberUsedWords(words) {
    const recent = Remanso.get("sopa:recent", []);
    const updated = [...recent, ...words].slice(-RECENT_CAP);
    Remanso.set("sopa:recent", updated);
  }

  function generatePuzzle(cfg) {
    const size = cfg.size;
    const grid = Array.from({ length: size }, () => new Array(size).fill(""));
    const candidates = pickCandidates(size, cfg.words);

    const placements = [];
    const dirVectors = cfg.dirs.map((d) => DIRS[d]);

    for (const word of candidates) {
      if (placements.length >= cfg.words) break;
      let placed = false;
      for (let attempt = 0; attempt < 200 && !placed; attempt++) {
        const [dr, dc] = dirVectors[Math.floor(Math.random() * dirVectors.length)];
        const startRow = Math.floor(Math.random() * size);
        const startCol = Math.floor(Math.random() * size);
        const endRow = startRow + dr * (word.length - 1);
        const endCol = startCol + dc * (word.length - 1);
        if (endRow < 0 || endRow >= size || endCol < 0 || endCol >= size) continue;

        const cells = [];
        let ok = true;
        for (let i = 0; i < word.length; i++) {
          const r = startRow + dr * i;
          const c = startCol + dc * i;
          const existing = grid[r][c];
          if (existing !== "" && existing !== word[i]) {
            ok = false;
            break;
          }
          cells.push([r, c]);
        }
        if (!ok) continue;

        for (let i = 0; i < word.length; i++) {
          const [r, c] = cells[i];
          grid[r][c] = word[i];
        }
        placements.push({ word, cells });
        placed = true;
      }
    }

    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (grid[r][c] === "") grid[r][c] = alphabet[Math.floor(Math.random() * alphabet.length)];
      }
    }

    rememberUsedWords(placements.map((p) => p.word));
    return { grid, placements };
  }

  function setupBoard(difficulty) {
    const cfg = DIFFICULTIES[difficulty];
    state.difficulty = difficulty;
    Remanso.set("sopa:difficulty", difficulty);
    setActiveDifficultyButton(difficulty);

    const { grid, placements } = generatePuzzle(cfg);
    state.size = cfg.size;
    state.grid = grid;
    state.placements = placements;
    state.foundWords = new Set();
    state.started = false;
    state.selecting = false;
    state.currentPath = [];

    stopTimer();
    state.seconds = 0;
    timerEl.textContent = "00:00";
    foundEl.textContent = `0/${placements.length}`;
    winOverlay.classList.remove("show");

    boardEl.style.setProperty("--board-max", cfg.maxBoard + "px");
    boardEl.style.gridTemplateColumns = `repeat(${cfg.size}, 1fr)`;
    boardEl.innerHTML = "";

    for (let r = 0; r < cfg.size; r++) {
      for (let c = 0; c < cfg.size; c++) {
        const el = document.createElement("div");
        el.className = "w-cell";
        el.textContent = grid[r][c];
        el.dataset.r = r;
        el.dataset.c = c;
        boardEl.appendChild(el);
      }
    }

    syncCellFont();

    wordListEl.innerHTML = "";
    placements.forEach((p) => {
      const li = document.createElement("li");
      li.textContent = p.word;
      li.dataset.word = p.word;
      wordListEl.appendChild(li);
    });

    attachPointerHandlers();
  }

  function cellAt(r, c) {
    return boardEl.children[r * state.size + c];
  }

  function syncCellFont() {
    if (!state.size) return;
    const cellPx = boardEl.clientWidth / state.size;
    boardEl.style.setProperty("--cell-font", Math.max(9, cellPx * 0.5) + "px");
  }

  function attachPointerHandlers() {
    boardEl.onpointerdown = (e) => {
      const target = e.target.closest(".w-cell");
      if (!target) return;
      state.selecting = true;
      state.startCell = [Number(target.dataset.r), Number(target.dataset.c)];
      updatePath(state.startCell);
      if (!state.started) {
        state.started = true;
        startTimer();
      }
    };
    boardEl.onpointermove = (e) => {
      if (!state.selecting) return;
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const cellEl = el && el.closest ? el.closest(".w-cell") : null;
      if (!cellEl || !boardEl.contains(cellEl)) return;
      updatePath([Number(cellEl.dataset.r), Number(cellEl.dataset.c)]);
    };
    window.addEventListener("pointerup", () => {
      if (!state.selecting) return;
      state.selecting = false;
      finalizeSelection();
    });
  }

  function updatePath(endCell) {
    const [sr, sc] = state.startCell;
    const [er, ec] = endCell;
    let dr = er - sr;
    let dc = ec - sc;

    if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) {
      return; // not a straight line, ignore until it is
    }
    const steps = Math.max(Math.abs(dr), Math.abs(dc));
    const stepR = steps === 0 ? 0 : dr / steps;
    const stepC = steps === 0 ? 0 : dc / steps;

    const path = [];
    for (let i = 0; i <= steps; i++) {
      path.push([sr + stepR * i, sc + stepC * i]);
    }

    clearPathHighlight();
    state.currentPath = path;
    for (const [r, c] of path) {
      cellAt(r, c).classList.add("selecting");
    }
  }

  function clearPathHighlight() {
    for (const [r, c] of state.currentPath) {
      cellAt(r, c).classList.remove("selecting");
    }
    state.currentPath = [];
  }

  function finalizeSelection() {
    const path = state.currentPath;
    clearPathHighlight();
    if (path.length < 2) return;

    const match = state.placements.find((p) => {
      if (p.cells.length !== path.length) return false;
      const forward = p.cells.every(([r, c], i) => r === path[i][0] && c === path[i][1]);
      const backward = p.cells.every(([r, c], i) => {
        const rev = path[path.length - 1 - i];
        return r === rev[0] && c === rev[1];
      });
      return forward || backward;
    });

    if (match && !state.foundWords.has(match.word)) {
      state.foundWords.add(match.word);
      for (const [r, c] of match.cells) {
        cellAt(r, c).classList.add("found");
      }
      const li = wordListEl.querySelector(`li[data-word="${match.word}"]`);
      if (li) li.classList.add("found");
      foundEl.textContent = `${state.foundWords.size}/${state.placements.length}`;
      checkWin();
    }
  }

  function checkWin() {
    if (state.foundWords.size < state.placements.length) return;
    stopTimer();
    winMessage.textContent = `Encontraste las ${state.placements.length} palabras en ${Remanso.formatTime(state.seconds)}. 🌿`;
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

  window.addEventListener("resize", syncCellFont);

  document.getElementById("btn-new").addEventListener("click", () => setupBoard(state.difficulty));
  document.getElementById("btn-again").addEventListener("click", () => setupBoard(state.difficulty));

  setupBoard(state.difficulty);
})();
