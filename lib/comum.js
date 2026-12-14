/* Utilitarios compartilhados pelas Pages Functions da Lobo.
   Fica fora de /functions para nao virar rota. */

export const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extra
    }
  });

export const clean = (v, max = 1000) => String(v == null ? "" : v).trim().slice(0, max);

/* Tira telefone, e-mail e CPF antes de mandar qualquer texto para a IA. */
export const semDadoPessoal = (t) =>
  clean(t, 4000)
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, "[e-mail]")
    .replace(/\d{3}\.?\d{3}\.?\d{3}-?\d{2}/g, "[documento]")
    .replace(/(?:\+?55[\s.-]?)?\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/g, "[telefone]");

/* Mesma origem: so o proprio site chama as APIs pelo navegador. */
export function origemRecusada(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return false;
  try {
    const o = new URL(origin).host;
    const h = new URL(request.url).host;
    return !(o === h || o.endsWith(".agencialoboco.pages.dev") || o === "agencialoboco.pages.dev" || o.startsWith("localhost") || o.startsWith("127.0.0.1"));
  } catch {
    return true;
  }
}

export async function lerJson(request, limite = 20000) {
  if (Number(request.headers.get("Content-Length") || 0) > limite) return { erro: "pedido grande demais", status: 413 };
  try {
    const texto = await request.text();
    if (texto.length > limite) return { erro: "pedido grande demais", status: 413 };
    return { corpo: JSON.parse(texto || "{}") };
  } catch {
    return { erro: "JSON invalido", status: 400 };
  }
}

/* Limite simples por IP e por minuto, guardado na memoria da instancia.
   Nao e a prova de tudo, mas segura rajadas e protege a cota gratuita. */
const janelas = new Map();
export function limitePorIp(request, chave, maxPorMinuto) {
  const ip = request.headers.get("CF-Connecting-IP") || "anon";
  const agora = Date.now();
  const id = chave + ":" + ip;
  const j = janelas.get(id);
  if (!j || agora - j.inicio > 60000) {
    janelas.set(id, { inicio: agora, n: 1 });
    if (janelas.size > 5000) janelas.clear();
    return false;
  }
  j.n += 1;
  return j.n > maxPorMinuto;
}

export async function comTempo(promessa, ms) {
  let timer;
  const limite = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error("tempo")), ms); });
  try { return await Promise.race([promessa, limite]); } finally { clearTimeout(timer); }
}

export async function buscar(url, opcoes = {}, ms = 10000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opcoes, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

/* Bloqueia endereco interno, IP cru e porta estranha antes de ler pagina de terceiro. */
export function urlPublica(bruta) {
  let s = clean(bruta, 2000);
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch { return null; }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  if (u.port && u.port !== "80" && u.port !== "443") return null;
  const h = u.hostname.toLowerCase();
  if (!h.includes(".") || h.endsWith(".local") || h.endsWith(".internal") || h.endsWith(".localhost") || h === "localhost") return null;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":") || h.startsWith("[")) return null;
  u.hash = "";
  return u;
}

export const dominioValido = (d) => {
  const s = clean(d, 253).toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "").replace(/^www\./, "");
  return /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(s) ? s : "";
};
