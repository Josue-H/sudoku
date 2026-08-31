// Remanso — dato curioso del día (Wikipedia en español, con respaldo local si falla la conexión)
const RemansoFact = (function () {
  "use strict";

  const FALLBACKS = [
    "Los pulpos tienen tres corazones y sangre de color azul.",
    "El sonido no puede viajar por el vacío del espacio: allá arriba todo es silencio.",
    "Un día en Venus dura más que un año completo en Venus.",
    "Los árboles de un mismo bosque se \"comunican\" entre sí a través de redes de hongos bajo tierra.",
    "El corazón de una ballena azul puede pesar tanto como un auto pequeño.",
    "Groenlandia es la isla más grande del mundo que no es considerada un continente.",
    "Las nutrias marinas se toman de la mano mientras duermen para no separarse con la corriente.",
    "Hay más estrellas en el universo observable que granos de arena en todas las playas de la Tierra.",
    "La miel es uno de los pocos alimentos que, bien sellado, prácticamente no caduca.",
    "Los flamencos nacen de color gris y se vuelven rosados por los pigmentos de su dieta.",
    "Islandia genera casi toda su electricidad a partir de energía geotérmica e hidráulica.",
    "Las mariposas pueden saborear con las patas.",
  ];

  function stripTags(html) {
    const div = document.createElement("div");
    div.innerHTML = html || "";
    return div.textContent || div.innerText || "";
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  async function fetchRandomFact() {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch("https://es.wikipedia.org/api/rest_v1/page/random/summary");
        if (!res.ok) continue;
        const data = await res.json();
        if (data.type === "standard" && data.extract && data.extract.length > 60) {
          const title = data.displaytitle ? stripTags(data.displaytitle) : data.title;
          const url = data.content_urls && data.content_urls.desktop && data.content_urls.desktop.page;
          return { title, extract: data.extract, url };
        }
      } catch (e) {
        break; // sin conexión o CORS bloqueado: no insistir
      }
    }
    return null;
  }

  async function getTodayFact() {
    const cached = Remanso.get("fact:cache", null);
    if (cached && cached.day === todayKey()) return cached;

    const fresh = await fetchRandomFact();
    if (fresh) {
      const entry = { day: todayKey(), title: fresh.title, extract: fresh.extract, url: fresh.url || null, source: "wikipedia" };
      Remanso.set("fact:cache", entry);
      return entry;
    }

    const idx = new Date().getDate() % FALLBACKS.length;
    return { day: todayKey(), title: null, extract: FALLBACKS[idx], url: null, source: "local" };
  }

  return { getTodayFact };
})();
