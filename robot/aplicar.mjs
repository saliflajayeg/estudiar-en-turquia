// Se ejecuta cuando el dueño comenta en un aviso del robot.
// "aprobar" -> cambia las fechas en becas.json, lo publica y cierra el aviso.
// "aprobar cierra=AAAA-MM-DD abre=AAAA-MM-DD" -> igual, con las fechas corregidas.
// "rechazar" -> cierra el aviso sin tocar nada.
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { hoy, leerJSON, guardarJSON, fechaES, gh } from "./comun.mjs";

const ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
const n = ev.issue.number;
const texto = ev.comment.body.trim();
const responder = (body) => gh(`/issues/${n}/comments`, { method: "POST", body: { body } });
const cerrar = (motivo = "completed") => gh(`/issues/${n}`, { method: "PATCH", body: { state: "closed", state_reason: motivo } });

async function main() {
  if (/^rechaza/i.test(texto)) { await cerrar("not_planned"); console.log("Rechazado"); return; }
  if (!/^aprob/i.test(texto)) { console.log("Comentario sin orden, no hago nada"); return; }

  const m = ev.issue.body.match(/<!--propuesta (\{.*?\})-->/);
  if (!m) { await responder("No encuentro la propuesta en este aviso, así que no he cambiado nada."); return; }
  const prop = JSON.parse(m[1]);
  for (const [, campo, valor] of texto.matchAll(/\b(abre|cierra)\s*=\s*(\d{4}-\d{2}-\d{2})/gi)) prop[campo.toLowerCase()] = valor;
  if (prop.abre && prop.abre >= prop.cierra) { await responder(`La apertura (${fechaES(prop.abre)}) no puede ser después del cierre (${fechaES(prop.cierra)}). Corrígelo, por ejemplo: \`aprobar abre=2027-01-10 cierra=2027-02-20\``); return; }

  const datos = leerJSON("becas.json");
  const b = datos.becas.find((x) => x.id === prop.id);
  if (!b) { await responder(`La beca «${prop.id}» ya no está en la lista, no he cambiado nada.`); return; }
  b.cierra = prop.cierra;
  if (prop.abre) b.abre = prop.abre;
  datos.actualizado = hoy();
  guardarJSON("becas.json", datos);

  const sh = (c) => execSync(c, { stdio: "inherit" });
  sh('git config user.name "robot-becas"');
  sh('git config user.email "41898282+github-actions[bot]@users.noreply.github.com"');
  sh("git add becas.json");
  sh(`git commit -m "Becas: ${b.nombre} cierra el ${prop.cierra} (aprobado en #${n})"`);
  try { sh("git push"); } catch { sh("git pull --rebase"); sh("git push"); }
  try { await gh("/pages/builds", { method: "POST" }); } catch (e) { console.log("Aviso: no pude pedir la publicación de Pages:", e.message); }

  await responder(`✅ Hecho. **${b.nombre}** ahora ${b.abre ? `abre el ${fechaES(b.abre)} y ` : ""}cierra el **${fechaES(b.cierra)}**. En 1–2 minutos se ve en https://turquia.mercadosemu.com/becas.html`);
  await cerrar();
}

main().catch(async (e) => { console.error(e); try { await responder(`⚠️ No he podido aplicar el cambio: ${e.message}`); } catch {} process.exit(1); });
