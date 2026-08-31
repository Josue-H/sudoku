// Remanso — set de íconos propios en SVG (trazo minimalista, sin depender de emojis)
const RemansoIcons = (function () {
  "use strict";

  const SVG_OPEN = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"';

  // ---- Íconos de juego (portada + favoritos de UI) ----
  const GAME = {
    sudoku: `<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/><rect x="9" y="9" width="6" height="6" fill="currentColor" opacity="0.15" stroke="none"/>`,
    buscaminas: `<circle cx="12" cy="13" r="6"/><path d="M8.5 17.7l-1.2 1.6M12 19v1.8M15.5 17.7l1.2 1.6M6.4 13H4.6M17.6 13h1.8"/><path d="M12.8 7.3c1.6-.6 1.7-2.4.2-3.4"/><path d="M13.2 3.4l-1-1.2M13.2 3.4l1.7-.1M13.2 3.4l.1 1.6"/>`,
    g2048: `<rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5" opacity="0.55"/><rect x="8" y="3" width="8" height="8" rx="1.5" opacity="0.8"/>`,
    memoria: `<rect x="3" y="7" width="11" height="14" rx="2"/><rect x="10" y="3" width="11" height="14" rx="2"/>`,
    sopa: `<path d="M4 4h6v6H4zM4 14h6v6H4zM14 4h6v6h-6z"/><circle cx="17" cy="17" r="3.1"/><path d="M19.4 19.4L22 22"/>`,
  };

  // ---- Íconos de Buscaminas (celda) ----
  const MINE = GAME.buscaminas;
  const FLAG = `<path d="M6 21V4"/><path d="M6 4h11l-3 4 3 4H6"/>`;

  // ---- Set de símbolos de Memoria (naturaleza / calma) ----
  const MEMORY_SET = {
    leaf: `<path d="M4 20C4 12 9 4 20 4C20 12 15 20 4 20Z"/><path d="M4 20C8 16 12 12 20 4"/>`,
    flower: `<circle cx="12" cy="12" r="2.1"/><circle cx="12" cy="6" r="2.5"/><circle cx="17" cy="9" r="2.5"/><circle cx="15" cy="16" r="2.5"/><circle cx="9" cy="16" r="2.5"/><circle cx="7" cy="9" r="2.5"/>`,
    wave: `<path d="M2 9c2-3 4-3 6 0s4 3 6 0 4-3 6 0 4 3 6 0"/><path d="M2 15c2-3 4-3 6 0s4 3 6 0 4-3 6 0 4 3 6 0"/>`,
    moon: `<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 1 0 10.5 10.5Z"/>`,
    star: `<path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.7 7-6.3-3.9-6.3 3.9 1.7-7L2 9.2l7.1-.6z"/>`,
    mushroom: `<path d="M4 11C4 6 8 3 12 3s8 3 8 8H4Z"/><path d="M9 11v6a3 3 0 0 0 6 0v-6"/>`,
    butterfly: `<path d="M12 5v14"/><path d="M12 8c-2-5-9-5-9 0c0 4 4 6 9 4"/><path d="M12 8c2-5 9-5 9 0c0 4-4 6-9 4"/><path d="M12 13c-1-3-7-3-7 1c0 3 3 4 7 2"/><path d="M12 13c1-3 7-3 7 1c0 3-3 4-7 2"/>`,
    fern: `<path d="M12 21V9"/><path d="M12 9C8 9 6 6 6 3c4 0 6 3 6 6Z"/><path d="M12 13C16 13 18 10 18 7c-4 0-6 3-6 6Z"/>`,
    shell: `<path d="M12 21c-5 0-9-3-9-8a9 9 0 0 1 18 0c0 1-.2 2-.5 3"/><path d="M12 21V9"/><path d="M8 21c0-6 2-9 4-12"/><path d="M16 21c0-6-2-9-4-12"/>`,
    sun: `<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>`,
    cloud: `<path d="M7 18a4 4 0 1 1 .6-8A5.5 5.5 0 0 1 18 12a3.5 3.5 0 0 1-1 6.9H7Z"/>`,
    mountain: `<path d="M3 20 9 8l4 6 2-3 6 9H3Z"/>`,
    feather: `<path d="M20 4c-8 0-14 6-16 16 10-2 16-8 16-16Z"/><path d="M14 10 4 20"/><path d="M11 13l3 3M8 16l3 3"/>`,
    droplet: `<path d="M12 3s7 8 7 13a7 7 0 0 1-14 0c0-5 7-13 7-13Z"/>`,
    acorn: `<path d="M12 22c-3 0-5-3-5-6.5S9 9 12 9s5 3 5 6.5S15 22 12 22Z"/><path d="M7 9c0-3 2-5 5-5s5 2 5 5"/><path d="M9 6h6"/>`,
    snowflake: `<path d="M12 2v20"/><path d="M4.2 7l15.6 10"/><path d="M4.2 17l15.6-10"/><path d="M12 6l-2 1.2M12 6l2 1.2M12 18l-2-1.2M12 18l2-1.2"/>`,
  };

  function svg(inner, extraAttrs) {
    return `<svg ${SVG_OPEN}${extraAttrs ? " " + extraAttrs : ""}>${inner}</svg>`;
  }

  return {
    game: (name) => svg(GAME[name] || ""),
    mine: () => svg(MINE),
    flag: () => svg(FLAG),
    memorySymbols: () => Object.keys(MEMORY_SET),
    memory: (key) => svg(MEMORY_SET[key] || ""),
    brand: () => svg(MEMORY_SET.leaf),
  };
})();
