// Página de becas: lee becas.json, calcula el estado de cada plazo y filtra por nivel
const $ = (id) => document.getElementById(id);
const WHATSAPP = "905466175501";
const nav = $("nav");
$("burger").addEventListener("click", (e) => { const open = nav.classList.toggle("is-open"); e.currentTarget.setAttribute("aria-expanded", open); });
document.querySelectorAll("#menu a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("is-open")));
$("year").textContent = new Date().getFullYear();

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const fecha = (iso) => { const d = new Date(iso + "T12:00:00"); return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
const dias = (iso) => Math.ceil((new Date(iso + "T23:59:59") - new Date()) / 864e5);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// Estado: abierta / próxima / cerrada / variable. Si ya cerró, se supone que vuelve el año que viene.
function estado(b) {
  if (!b.cierra) return { k: "var", txt: "Plazos según la universidad", orden: 3, fecha: null };
  let abre = b.abre, cierra = b.cierra;
  if (dias(cierra) < 0) { const y = (s) => s.replace(/^\d{4}/, (n) => +n + 1); abre = y(abre); cierra = y(cierra); }
  if (dias(abre) > 0) return { k: "prox", txt: `Abre hacia el ${fecha(abre)}`, orden: 1, fecha: abre, cierra };
  const d = dias(cierra);
  return { k: "open", txt: d <= 1 ? "Último día" : `Abierta · quedan ${d} días`, sub: `Cierra hacia el ${fecha(cierra)}`, orden: 0, fecha: cierra, cierra };
}

let DATA = [];
function pintar() {
  const nivel = document.querySelector('input[name="nivel"]:checked').value;
  const soloAbiertas = $("fAbiertas").checked;
  const lista = DATA.map((b) => ({ ...b, st: estado(b) }))
    .filter((b) => !nivel || b.niveles.includes(nivel))
    .filter((b) => !soloAbiertas || (b.st.k === "open" || (b.st.k === "prox" && dias(b.st.fecha) <= 90)))
    .sort((a, b) => a.st.orden - b.st.orden || String(a.st.fecha).localeCompare(String(b.st.fecha)));
  $("bgrid").innerHTML = lista.length ? lista.map((b) => {
    const msg = `${window.visit?.FROM_WEB || "Hola,"} He visto la beca *${b.nombre}* (${b.pais}) en vuestra página de becas y quiero que me ayudéis a solicitarla.`;
    return `<article class="bcard${b.destacada ? " bcard--star" : ""}">
      <div class="bcard__top"><span class="bcard__flag" aria-hidden="true">${b.iso ? `<img src="https://flagcdn.com/w80/${b.iso}.png" alt="" width="40" height="30" loading="lazy">` : b.flag}</span><div><p class="bcard__pais">${esc(b.pais)}</p><h3>${esc(b.nombre)}</h3></div></div>
      <p class="bst bst--${b.st.k}"><b>${esc(b.st.txt)}</b>${b.st.sub ? `<span>${esc(b.st.sub)}</span>` : ""}</p>
      <div class="bcard__lv">${b.niveles.map((n) => `<span>${n}</span>`).join("")}</div>
      <p class="bcard__k">Cubre</p>
      <p class="bcard__cubre">${b.cubre.map(esc).join(" · ")}</p>
      <p class="bcard__req">${esc(b.requisitos)}</p>
      ${b.req ? `<details class="breq"><summary>Requisitos y documentos</summary>
        <p class="breq__k">Requisitos</p><ul>${b.req.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        <p class="breq__k">Documentos habituales</p><ul class="breq__docs">${b.docs.map((r) => `<li>${esc(r)}</li>`).join("")}</ul>
        <p class="breq__n">Resumen orientativo: cada convocatoria puede cambiar detalles. Te confirmamos los requisitos vigentes antes de solicitar.</p>
      </details>` : ""}
      <div class="bcard__act">
        <a class="btn btn--red btn--sm" data-ch="Beca: ${esc(b.nombre)}" data-track="Becas: ${esc(b.nombre)}" href="https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Solicitar ayuda</a>
        ${b.nuestra ? `<a class="btn btn--navy btn--sm" href="${b.nuestra}">Ver requisitos</a>` : ""}
      </div>
    </article>`;
  }).join("") : `<p class="bempty">No hay becas con estos filtros ahora mismo. Prueba con «Todos los niveles».</p>`;
  const abiertas = DATA.filter((b) => estado(b).k === "open").length;
  $("bsum").innerHTML = `<span><b>${DATA.length}</b> becas</span><span><b>${abiertas}</b> con plazo abierto ahora</span>`;
}

fetch("becas.json?v=" + Date.now()).then((r) => r.json()).then((j) => {
  DATA = j.becas;
  $("bnote").textContent = `Fechas orientativas según las convocatorias de años anteriores; contáctanos para confirmar el plazo vigente. Lista revisada el ${fecha(j.actualizado)}.`;
  pintar();
});
document.querySelectorAll('input[name="nivel"]').forEach((i) => i.addEventListener("change", pintar));
$("fAbiertas").addEventListener("change", pintar);
