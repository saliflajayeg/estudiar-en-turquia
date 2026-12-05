// Menú: desplegables "Becas" y "Más". En móvil se muestran abiertos dentro del menú.
(() => {
  const dds = [...document.querySelectorAll("#menu .dd")];
  if (!dds.length) return;
  const mq = matchMedia("(max-width:860px)");
  const sync = () => dds.forEach((d) => { d.open = mq.matches; });
  sync();
  mq.addEventListener("change", sync);
  dds.forEach((d) => {
    d.querySelector("summary").addEventListener("click", (e) => { if (mq.matches) e.preventDefault(); });
    d.addEventListener("toggle", () => { if (d.open && !mq.matches) dds.forEach((o) => o !== d && (o.open = false)); });
    d.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => { if (!mq.matches) d.open = false; }));
  });
  document.addEventListener("click", (e) => { if (!mq.matches && !e.target.closest(".dd")) dds.forEach((d) => (d.open = false)); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !mq.matches) dds.forEach((d) => (d.open = false)); });
})();
