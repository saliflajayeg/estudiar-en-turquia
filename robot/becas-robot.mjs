// Robot de becas: cada día lee 3 webs que publican convocatorias (RSS) y
//  1) si encuentra un plazo nuevo de una beca que ya está en becas.json, abre un aviso
//     (issue en GitHub) con la fecha propuesta. Se aprueba comentando "aprobar".
//  2) si encuentra becas completas nuevas, las apunta en un aviso "Becas nuevas posibles"
//     para revisarlas a mano (hay que comprobar que aceptan a estudiantes de Guinea Ecuatorial).
// Sin GITHUB_TOKEN funciona en modo prueba: solo enseña lo que haría.
import { readFileSync } from "node:fs";
import { TOKEN, hoy, leerJSON, guardarJSON, fechaES, fechasEn, diasEntre, gh } from "./comun.mjs";

const PRUEBA_FEED = process.argv.find((a) => a.startsWith("--feed="));
const FUENTES = PRUEBA_FEED ? ["file:" + PRUEBA_FEED.slice(7)] : [
  "https://www.opportunitiesforafricans.com/category/scholarships/feed/",
  "https://opportunitydesk.org/category/fellowships-and-scholarships/feed/",
  "https://www.scholars4dev.com/feed/",
];
const ESTADO = "robot/estado.json";
const PRUEBA = !TOKEN || process.argv.includes("--prueba") || !!PRUEBA_FEED;

const limpiar = (s) => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ")
  .replace(/&#8217;|&rsquo;/g, "’").replace(/&#8211;|&ndash;/g, "–").replace(/&#038;|&amp;/g, "&")
  .replace(/&#160;|&nbsp;/g, " ").replace(/&#8230;/g, "…").replace(/&#\d+;/g, "").replace(/\s+/g, " ").trim();

async function leerFeed(url) {
  let xml;
  if (url.startsWith("file:")) xml = readFileSync(url.slice(5), "utf8"); // para pruebas
  else {
    const r = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; robot-becas/1.0)" }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    xml = await r.text();
  }
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const g = (t) => (it.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || "";
    const titulo = limpiar(g("title")), desc = limpiar(g("description")), cuerpo = limpiar(g("content:encoded"));
    const texto = `${desc} ${cuerpo}`;
    // Fecha límite: lo que va justo después de "Deadline"
    const trozo = (texto.match(/deadline[s]?\s*:?([\s\S]{0,160})/i) || [])[1] || "";
    const futuras = fechasEn(trozo).filter((f) => f >= hoy());
    return { titulo, link: limpiar(g("link")), desc: desc.slice(0, 300), texto, limite: futuras[0] || null };
  });
}

// Plazo vigente de una beca, adelantando un año si ya pasó (igual que becas.js)
function plazoActual(b) {
  if (!b.cierra) return null;
  let { abre, cierra } = b;
  const mas1 = (s) => s && s.replace(/^\d{4}/, (n) => +n + 1);
  if (cierra < hoy()) { abre = mas1(abre); cierra = mas1(cierra); }
  return { abre, cierra };
}

// Si cambia el cierre, la apertura se mantiene en su mismo día/mes, antes del nuevo cierre
function abreNueva(abre, cierra) {
  if (!abre) return null;
  const md = abre.slice(5);
  let y = +cierra.slice(0, 4);
  if (`${y}-${md}` >= cierra) y -= 1;
  return `${y}-${md}`;
}

const SOLO_UN_PAIS = /\b(nigerian?s?|kenyans?|ghanaians?|south(ern)? africans?|indians?|pakistanis?|bangladeshis?|filipinos?|indonesians?|ugandans?|zambians?|zimbabweans?|egyptians?|ethiopians?|rwandans?|tanzanians?|malawians?|americans?|canadians?|uk students|eu students|u\.s\. citizens|us citizens)\b/i;
const NO_ES_BECA = /commonwealth|closing soon|top \d+|new scholarships in|job opportunit|prize|award for|startup|accelerator|competition|internship|conference|webinar/i;
const VACIAS = new Set("the a an of for in at and to study students student international scholarship scholarships program programme programs fully funded full new".split(" "));
const claveTitulo = (t) => "t:" + t.toLowerCase().replace(/[’']s\b/g, "").replace(/\(.*?\)|\b20\d\d\b|[^a-z\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !VACIAS.has(w)).slice(0, 3).join(" ");
const COMPLETA = /fully[- ]funded|full scholarships?|full tuition and|full funding|fully funded/i;

async function main() {
  const datos = leerJSON("becas.json");
  const estado = (() => { try { return leerJSON(ESTADO); } catch { return { vistos: {}, propuestas: {} }; } })();
  const items = [];
  for (const f of FUENTES) {
    try { const l = await leerFeed(f); items.push(...l); console.log(`✓ ${f} (${l.length})`); }
    catch (e) { console.log(`✗ ${f}: ${e.message}`); }
  }

  const avisosFecha = [], nuevas = [];
  for (const it of items) {
    if (!it.link || estado.vistos[it.link]) continue;
    estado.vistos[it.link] = hoy();
    if (!it.limite) continue;
    const conocida = datos.becas.find((b) => b.buscar && new RegExp(b.buscar, "i").test(it.titulo));
    if (conocida) {
      const p = plazoActual(conocida);
      if (!p || Math.abs(diasEntre(p.cierra, it.limite)) <= 2) continue;
      const clave = `${conocida.id}:${it.limite}`;
      if (estado.propuestas[clave]) continue;
      estado.propuestas[clave] = hoy();
      avisosFecha.push({ b: conocida, p, nueva: { cierra: it.limite, abre: abreNueva(p.abre, it.limite) }, it });
    } else if (COMPLETA.test(`${it.titulo} ${it.desc}`) && !SOLO_UN_PAIS.test(it.titulo) && !NO_ES_BECA.test(it.titulo)) {
      const k = claveTitulo(it.titulo);
      if (estado.vistos[k]) continue;
      estado.vistos[k] = hoy();
      nuevas.push(it);
    }
  }

  // Limpiar lo visto hace más de 6 meses
  const corte = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10);
  for (const [k, d] of Object.entries(estado.vistos)) if (d < corte) delete estado.vistos[k];
  for (const [k, d] of Object.entries(estado.propuestas)) if (d < corte) delete estado.propuestas[k];

  for (const a of avisosFecha) {
    const propuesta = { id: a.b.id, cierra: a.nueva.cierra, ...(a.nueva.abre ? { abre: a.nueva.abre } : {}) };
    const titulo = `🗓️ ${a.b.nombre}: nuevo plazo hasta el ${fechaES(a.nueva.cierra)}`;
    const cuerpo = [
      `El robot ha visto una convocatoria de **${a.b.nombre}** con un plazo distinto al de la web.`,
      "",
      `| | Ahora en la web | Propuesta |`,
      `|---|---|---|`,
      `| Abre | ${a.p.abre ? fechaES(a.p.abre) : "—"} | ${a.nueva.abre ? fechaES(a.nueva.abre) : "—"} |`,
      `| Cierra | ${fechaES(a.p.cierra)} | **${fechaES(a.nueva.cierra)}** |`,
      "",
      `**Dónde lo ha visto:** [${a.it.titulo}](${a.it.link})`,
      `**Compruébalo en la web oficial:** ${a.b.oficial}`,
      "",
      "### Qué hacer",
      "- Si es correcto, escribe un comentario con la palabra **aprobar** y la web se actualiza sola en 1–2 minutos.",
      "- Si una fecha está mal, corrígela al aprobar, por ejemplo: `aprobar cierra=2027-02-20 abre=2027-01-10`",
      "- Si no te interesa, escribe **rechazar**.",
      "",
      `<!--propuesta ${JSON.stringify(propuesta)}-->`,
    ].join("\n");
    if (PRUEBA) console.log(`\n[PRUEBA] Aviso: ${titulo}\n${JSON.stringify(propuesta)}`);
    else { const i = await gh("/issues", { method: "POST", body: { title: titulo, body: cuerpo, labels: ["robot-becas"] } }); console.log(`Aviso #${i.number}: ${titulo}`); }
  }

  if (nuevas.length) {
    const lista = nuevas.map((n) => `- [ ] **${n.titulo}**\n  Plazo: ${fechaES(n.limite)} · [Ver convocatoria](${n.link})`).join("\n");
    const cabecera = `### ${nuevas.length} posible${nuevas.length > 1 ? "s" : ""} beca${nuevas.length > 1 ? "s" : ""} nueva${nuevas.length > 1 ? "s" : ""} · ${fechaES(hoy())}`;
    const pie = "\n\nEstas no se publican solas: antes hay que comprobar que **aceptan a estudiantes de Guinea Ecuatorial** y leer los requisitos en la web oficial. Si te interesa alguna, pídeme que la añada a la página.";
    if (PRUEBA) console.log(`\n[PRUEBA] ${cabecera}\n${lista}`);
    else {
      const abiertas = await gh("/issues?state=open&labels=becas-nuevas&per_page=1");
      if (abiertas.length) { await gh(`/issues/${abiertas[0].number}/comments`, { method: "POST", body: { body: `${cabecera}\n\n${lista}${pie}` } }); console.log(`Añadidas ${nuevas.length} al aviso #${abiertas[0].number}`); }
      else { const i = await gh("/issues", { method: "POST", body: { title: "🆕 Becas nuevas posibles (revisar)", body: `${cabecera}\n\n${lista}${pie}\n\nEl robot irá añadiendo aquí las nuevas que encuentre. Cierra este aviso cuando lo hayas revisado todo.`, labels: ["becas-nuevas"] } }); console.log(`Aviso #${i.number}: becas nuevas (${nuevas.length})`); }
    }
  }

  console.log(`\nRevisadas ${items.length} convocatorias · ${avisosFecha.length} plazos nuevos · ${nuevas.length} becas nuevas posibles`);
  if (!PRUEBA) guardarJSON(ESTADO, estado);
}

main().catch((e) => { console.error(e); process.exit(1); });
