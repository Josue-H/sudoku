// Remanso — pequeñas utilidades compartidas para guardar progreso local

const Remanso = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem("remanso:" + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem("remanso:" + key, JSON.stringify(value));
    } catch (e) {
      /* almacenamiento no disponible, no pasa nada */
    }
  },
  formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  },
};
