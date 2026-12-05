// Página de universidades públicas: precios oficiales 2026-2027 para estudiantes extranjeros,
// sacados de los documentos de cada universidad. Importes ANUALES en liras (TL) o dólares (USD).
// Al cambiar la lira, actualizar TL_XAF (1 € = 655,957 FCFA; 1 € ≈ 55,5 TL en noviembre de 2026).
const $ = (id) => document.getElementById(id);
const WHATSAPP = "905466175501";
const TL_XAF = 11.8;
const USD_XAF = 570;
const nav = $("nav");
$("burger").addEventListener("click", (e) => { const open = nav.classList.toggle("is-open"); e.currentTarget.setAttribute("aria-expanded", open); });
document.querySelectorAll("#menu a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("is-open")));
$("year").textContent = new Date().getFullYear();

const AREAS = {
  fp: "FP (2 años)",
  educ: "Educación y Magisterio",
  empresa: "Empresa y Economía",
  salud: "Enfermería y Salud",
  ciencias: "Ciencias",
  ing: "Ingeniería",
  derecho: "Derecho",
  med: "Medicina",
};

const UNIS = [
  { n: "Çankırı Karatekin", c: "Çankırı · a 130 km de Ankara", tl: { fp: 22860, salud: 30498, empresa: 34310, derecho: 34310, ciencias: 38054, ing: 45406 },
    nota: "Turismo y Humanidades: 360.000 FCFA. Odontología: 985.000 FCFA.", fuente: "https://yos.karatekin.edu.tr/tr/katki-payi--ogrenim-ucretleri-11927-sayfasi.karatekin" },
  { n: "Universidad de Ordu", c: "Ordu · costa del mar Negro", tl: { fp: 23000, educ: 31000, salud: 31000, empresa: 34500, ciencias: 38500, med: 231000 },
    nota: "Turismo: 365.000 FCFA. Agricultura: 535.000 FCFA.", fuente: "https://ogidb.odu.edu.tr/" },
  { n: "Erzincan Binali Yıldırım", c: "Erzincan · este de Turquía", tl: { fp: 33057, educ: 44101, empresa: 49613, salud: 53901, ciencias: 55025, ing: 65657, derecho: 77175, med: 296740 },
    nota: "Suele abrir varias convocatorias extra hasta octubre.", fuente: "https://uluslararasi.ebyu.edu.tr/" },
  { n: "Eskişehir Osmangazi", c: "Eskişehir · ciudad universitaria, a 1 h 30 de Ankara en tren", tl: { fp: 30000, educ: 40000, empresa: 45000, salud: 55000, ciencias: 55000, ing: 60000, derecho: 80000, med: 390000 },
    nota: "Ingeniería Informática y Arquitectura (en inglés): 945.000 FCFA. Psicología: 825.000 FCFA.", fuente: "https://student.ogu.edu.tr/" },
  { n: "Ankara Sosyal Bilimler", c: "Ankara · la capital", tl: { empresa: 80000, derecho: 70000 }, ingles: true,
    nota: "Carreras en inglés: Economía, Empresa, Relaciones Internacionales y Psicología. Traducción e Interpretación de español: 825.000 FCFA.", fuente: "https://oidb.asbu.edu.tr/" },
  { n: "METU (ODTÜ)", c: "Ankara · una de las mejores del país", usd: { educ: 1600, empresa: 1600, ciencias: 1600, ing: 2400 }, ingles: true, exigente: true,
    nota: "Todas las carreras en inglés. Muy exigente: normalmente pide SAT u otro examen internacional.", fuente: "https://iso.metu.edu.tr/" },
  { n: "Süleyman Demirel", c: "Isparta · oeste de Turquía",
    nota: "Admite solo con la nota del Bachillerato. Tasa de solicitud: unos 9.500 FCFA. Se pueden pedir hasta 15 carreras.", fuente: "https://oidb.sdu.edu.tr/" },
  { n: "Ondokuz Mayıs", c: "Samsun · costa del mar Negro",
    nota: "Solicitud online en su propio portal. Tasa de solicitud: unos 23.500 FCFA.", fuente: "https://iso.omu.edu.tr/" },
  { n: "Karamanoğlu Mehmetbey", c: "Karaman · centro de Turquía",
    nota: "Admite con la nota del Bachillerato; el examen TR-YÖS es opcional.", fuente: "https://kmu.edu.tr/yos/tr" },
  { n: "Bursa Teknik", c: "Bursa · a 2 h de Estambul",
    nota: "Hasta 3 carreras por solicitud. Al ser admitido: unos 23.500 FCFA de orientación y 250 USD del centro de turco.", fuente: "https://intoffice.btu.edu.tr/" },
  { n: "Universidad de Sakarya", c: "Sakarya · a 150 km de Estambul",
    nota: "Gran universidad con solicitud online propia. Precios de 2026 publicados por carrera: te los confirmamos.", fuente: "https://studyatsau.sakarya.edu.tr/" },
];

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fcfa = (u, k) => {
  const v = u.tl?.[k] != null ? u.tl[k] * TL_XAF : u.usd?.[k] != null ? u.usd[k] * USD_XAF : null;
  return v == null ? null : Math.round(v / 5000) * 5000;
};
const fmt = (n) => n.toLocaleString("es-ES").replace(/,/g, ".");
const precios = (u) => Object.keys(AREAS).map((k) => ({ k, v: fcfa(u, k) })).filter((p) => p.v != null);
const desde = (u) => { const p = precios(u).filter((x) => x.k !== "med"); return p.length ? Math.min(...p.map((x) => x.v)) : Infinity; };

function pintar() {
  const area = document.querySelector('input[name="area"]:checked').value;
  const lista = UNIS
    .filter((u) => !area || fcfa(u, area) != null)
    .sort((a, b) => (area ? fcfa(a, area) - fcfa(b, area) : desde(a) - desde(b)));
  $("ugrid").innerHTML = lista.map((u) => {
    const ps = precios(u);
    const msg = `${window.visit?.FROM_WEB || "Hola,"} He visto la universidad pública *${u.n}* en vuestra página y quiero que me ayudéis a solicitar plaza${area ? ` en ${AREAS[area]}` : ""}.`;
    const top = area ? fcfa(u, area) : desde(u);
    const tags = [u.ingles ? "En inglés" : "En turco", u.exigente ? "Muy exigente" : null].filter(Boolean);
    return `<article class="bcard ucard">
      <p class="bcard__pais">${esc(u.c)}</p>
      <h3>${esc(u.n)}</h3>
      <div class="bcard__lv">${tags.map((t) => `<span>${t}</span>`).join("")}</div>
      ${isFinite(top) ? `<p class="uprice"><small>${area ? esc(AREAS[area]) : "Desde"}</small><b>${fmt(top)} FCFA</b><small>al año</small></p>` : `<p class="uprice uprice--na"><b>Precio a confirmar</b><small>te lo decimos por WhatsApp</small></p>`}
      ${ps.length ? `<ul class="ulist">${ps.map((p) => `<li${p.k === area ? ' class="is-on"' : ""}><span>${AREAS[p.k]}</span><b>${fmt(p.v)}</b></li>`).join("")}</ul>` : ""}
      <p class="bcard__req">${esc(u.nota)}</p>
      <div class="bcard__act">
        <a class="btn btn--red btn--sm" data-ch="Pública: ${esc(u.n)}" data-track="Públicas: ${esc(u.n)}" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Solicitar plaza</a>
      </div>
    </article>`;
  }).join("");
}

document.querySelectorAll('input[name="area"]').forEach((i) => i.addEventListener("change", pintar));
pintar();
