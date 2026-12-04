// Utilidades compartidas por el robot de becas (sin dependencias: Node 20+)
import { readFileSync, writeFileSync } from "node:fs";

export const REPO = process.env.GITHUB_REPOSITORY || "saliflajayeg/estudiar-en-turquia";
export const TOKEN = process.env.GITHUB_TOKEN || "";
export const hoy = () => new Date().toISOString().slice(0, 10);

export const leerJSON = (f) => JSON.parse(readFileSync(f, "utf8"));
export const guardarJSON = (f, o) => writeFileSync(f, JSON.stringify(o, null, 2) + "\n");

const MESES_ES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const fechaES = (iso) => { const [y, m, d] = iso.split("-"); return `${+d} de ${MESES_ES[+m - 1]} de ${y}`; };

// Fechas en inglés: "18 January 2027", "January 15, 2027", "January 24th 2027", "18 Jan 2027"
const MES = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const M = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const RE_DMY = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?${M}\\.?,?\\s+(20\\d\\d)`, "gi");
const RE_MDY = new RegExp(`\\b${M}\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+(20\\d\\d)`, "gi");
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const mesN = (s) => MES[s.toLowerCase().slice(0, s.toLowerCase().startsWith("sept") ? 4 : 3)] || MES[s.toLowerCase().slice(0, 3)];

export function fechasEn(texto) {
  const out = [];
  for (const m of texto.matchAll(RE_DMY)) out.push(iso(m[3], mesN(m[2]), m[1]));
  for (const m of texto.matchAll(RE_MDY)) out.push(iso(m[3], mesN(m[1]), m[2]));
  return [...new Set(out)].filter((f) => !isNaN(new Date(f))).sort();
}

export const diasEntre = (a, b) => Math.round((new Date(b) - new Date(a)) / 864e5);

export async function gh(ruta, opciones = {}) {
  if (!TOKEN) throw new Error("Falta GITHUB_TOKEN");
  const r = await fetch(`https://api.github.com/repos/${REPO}${ruta}`, {
    ...opciones,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json", "User-Agent": "robot-becas" },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  if (!r.ok) throw new Error(`GitHub ${r.status} ${ruta}: ${await r.text()}`);
  return r.status === 204 ? null : r.json();
}
