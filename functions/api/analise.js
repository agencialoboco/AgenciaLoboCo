/* /api/analise: le uma pagina publica e devolve uma nota heuristica de SEO e GEO.
   Entrada: { url }  Saida: { url_final, status, nota, falhas[], acertos[], geo[], dados{}, resumo_ia } */
import { json, clean, origemRecusada, lerJson, limitePorIp, buscar, urlPublica } from "../../lib/comum.js";
import { perguntarIA } from "../../lib/ia.js";

const UA = "Mozilla/5.0 (compatible; LoboAnaliseBot/1.0; +https://agencialoboco.pages.dev/analise-seo-geo)";
const MAX_HTML = 2_500_000;

const decodificar = (s) =>
  String(s || "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();

const attr = (tag, nome) => {
  const m = tag.match(new RegExp(`\\b${nome}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return m ? decodificar(m[2] ?? m[3] ?? m[4] ?? "") : "";
};

const metas = (html) => {
  const out = {};
  for (const m of html.matchAll(/<meta\b[^>]*>/gi)) {
    const tag = m[0];
    const chave = (attr(tag, "name") || attr(tag, "property") || attr(tag, "http-equiv")).toLowerCase();
    if (chave && !(chave in out)) out[chave] = attr(tag, "content");
  }
  return out;
};

async function lerTexto(resp, max) {
  const reader = resp.body && resp.body.getReader ? resp.body.getReader() : null;
  if (!reader) return (await resp.text()).slice(0, max);
  const partes = [];
  let total = 0;
  while (total < max) {
    const { done, value } = await reader.read();
    if (done) break;
    partes.push(value);
    total += value.byteLength;
  }
  try { reader.cancel(); } catch {}
  const junto = new Uint8Array(Math.min(total, max));
  let pos = 0;
  for (const p of partes) {
    const fatia = p.subarray(0, Math.min(p.byteLength, junto.length - pos));
    junto.set(fatia, pos);
    pos += fatia.byteLength;
    if (pos >= junto.length) break;
  }
  return new TextDecoder("utf-8", { fatal: false }).decode(junto);
}

async function lerAuxiliar(url) {
  try {
    const r = await buscar(url, { headers: { "User-Agent": UA }, redirect: "follow" }, 6000);
    if (!r.ok) return { ok: false, status: r.status, texto: "" };
    const tipo = r.headers.get("content-type") || "";
    const texto = await lerTexto(r, 200_000);
    if (/text\/html/i.test(tipo) && /<html/i.test(texto)) return { ok: false, status: r.status, texto: "" };
    return { ok: true, status: r.status, texto };
  } catch {
    return { ok: false, status: 0, texto: "" };
  }
}

export async function onRequestPost({ request, env }) {
  if (origemRecusada(request)) return json({ erro: "origem recusada" }, 403);
  if (limitePorIp(request, "analise", 10)) return json({ erro: "Muitas análises seguidas. Espere um minuto e tente de novo." }, 429);
  const { corpo, erro, status } = await lerJson(request, 4000);
  if (erro) return json({ erro }, status);

  const alvo = urlPublica(corpo.url);
  if (!alvo) return json({ erro: "Endereço inválido. Use o endereço público completo, como https://www.suaempresa.com.br" }, 400);

  const inicio = Date.now();
  let resp;
  try {
    resp = await buscar(alvo.toString(), {
      headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml", "Accept-Language": "pt-BR,pt;q=0.9" },
      redirect: "follow"
    }, 12000);
  } catch {
    return json({ erro: "A página não respondeu em 12 segundos ou recusou a leitura." }, 502);
  }
  const tempoMs = Date.now() - inicio;
  const finalUrl = urlPublica(resp.url) || alvo;
  const tipo = resp.headers.get("content-type") || "";
  if (!/html/i.test(tipo)) return json({ erro: `O endereço respondeu com "${clean(tipo, 60) || "conteúdo desconhecido"}", não com uma página HTML.` }, 422);

  const html = await lerTexto(resp, MAX_HTML);
  const origem = finalUrl.origin;

  const [robots, sitemapPadrao, llms] = await Promise.all([
    lerAuxiliar(origem + "/robots.txt"),
    lerAuxiliar(origem + "/sitemap.xml"),
    lerAuxiliar(origem + "/llms.txt")
  ]);
  let sitemapOk = sitemapPadrao.ok && /<(urlset|sitemapindex)\b/i.test(sitemapPadrao.texto);
  const sitemapNoRobots = robots.ok ? (robots.texto.match(/^\s*sitemap:\s*(\S+)/im) || [])[1] : "";
  if (!sitemapOk && sitemapNoRobots) sitemapOk = true;

  const m = metas(html);
  const titulo = decodificar((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
  const descricao = m["description"] || "";
  const canonTag = (html.match(/<link\b[^>]*rel\s*=\s*["']?canonical["']?[^>]*>/i) || [])[0] || "";
  const canonical = canonTag ? attr(canonTag, "href") : "";
  const lang = attr((html.match(/<html\b[^>]*>/i) || [""])[0], "lang");
  const viewport = m["viewport"] || "";
  const robotsMeta = (m["robots"] || "").toLowerCase();
  const h1s = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((x) => decodificar(x[1].replace(/<[^>]+>/g, " "))).filter(Boolean);
  const h2s = [...html.matchAll(/<h2\b[^>]*>/gi)].length;
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((x) => x[0]);
  const semAlt = imgs.filter((t) => !/\balt\s*=/i.test(t)).length;
  const links = [...html.matchAll(/<a\b[^>]*href\s*=\s*["']([^"'#]+)["'][^>]*>/gi)].map((x) => x[1]);
  let internos = 0, externos = 0;
  for (const l of links) {
    try {
      const u = new URL(l, finalUrl);
      if (!/^https?:$/.test(u.protocol)) continue;
      if (u.hostname.replace(/^www\./, "") === finalUrl.hostname.replace(/^www\./, "")) internos++; else externos++;
    } catch {}
  }
  const ldBlocos = [...html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((x) => x[1]);
  const tiposLd = new Set();
  let ldInvalido = 0;
  const coletarTipos = (o) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(coletarTipos);
    if (o["@type"]) [].concat(o["@type"]).forEach((t) => tiposLd.add(String(t)));
    if (o["@graph"]) coletarTipos(o["@graph"]);
  };
  for (const b of ldBlocos) { try { coletarTipos(JSON.parse(b)); } catch { ldInvalido++; } }
  const og = ["og:title", "og:description", "og:image"].filter((k) => m[k]).length;
  const texto = decodificar(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ").replace(/<[^>]+>/g, " "));
  const palavras = texto ? texto.split(" ").filter((w) => /[a-zA-ZÀ-ÿ]{2,}/.test(w)).length : 0;
  const temFaq = tiposLd.has("FAQPage") || /perguntas frequentes|faq\b|d[úu]vidas frequentes/i.test(texto) || /<details\b/i.test(html);
  const temEntidade = [...tiposLd].some((t) => /Organization|LocalBusiness|Corporation|ProfessionalService|Store|Restaurant|MedicalBusiness|LegalService|Person/i.test(t));
  const temContato = /wa\.me\/|api\.whatsapp\.com|tel:|mailto:/i.test(html);
  const temEndereco = /PostalAddress|addressLocality/i.test(ldBlocos.join(" ")) || /\b(rua|avenida|av\.)\s+[A-ZÀ-Ý]/.test(texto);
  const https = finalUrl.protocol === "https:";

  const botsIA = ["GPTBot", "ClaudeBot", "PerplexityBot", "Google-Extended", "CCBot"];
  const bloqueados = [];
  if (robots.ok) {
    const grupos = robots.texto.split(/\n(?=\s*user-agent:)/i);
    for (const g of grupos) {
      const agentes = [...g.matchAll(/user-agent:\s*(\S+)/gi)].map((x) => x[1].toLowerCase());
      const bloqueiaTudo = /^\s*disallow:\s*\/\s*$/im.test(g);
      if (!bloqueiaTudo) continue;
      for (const b of botsIA) if (agentes.includes(b.toLowerCase())) bloqueados.push(b);
      if (agentes.includes("*")) bloqueados.push("todos os robôs (*)");
    }
  }

  const falhas = [], acertos = [], geo = [];
  let nota = 0;
  const ponto = (ok, peso, bom, ruim) => { if (ok) { nota += peso; if (bom) acertos.push(bom); } else if (ruim) falhas.push(ruim); };

  ponto(resp.status >= 200 && resp.status < 300, 8, `Página respondeu com status ${resp.status}.`, `A página respondeu com status ${resp.status}, não 200.`);
  ponto(https, 6, "Endereço seguro (HTTPS).", "O site não abre em HTTPS. Isso derruba confiança e busca.");
  ponto(!/noindex/.test(robotsMeta), 8, "Página liberada para indexação.", "A página tem noindex: o Google não vai mostrar ela.");
  ponto(titulo.length >= 15 && titulo.length <= 65, 9, `Título com bom tamanho (${titulo.length} caracteres).`,
    titulo ? `Título com ${titulo.length} caracteres. O ideal fica entre 15 e 65.` : "A página não tem título (<title>).");
  ponto(descricao.length >= 70 && descricao.length <= 170, 8, "Meta descrição presente e com bom tamanho.",
    descricao ? `Meta descrição com ${descricao.length} caracteres. O ideal fica entre 70 e 170.` : "Falta a meta descrição, o texto que aparece no Google.");
  ponto(h1s.length === 1, 7, "Um H1 claro na página.", h1s.length ? `A página tem ${h1s.length} títulos H1. O ideal é um só.` : "A página não tem título principal H1.");
  ponto(h2s >= 2, 4, "Subtítulos H2 organizando o conteúdo.", "Poucos subtítulos H2. Organize o conteúdo em seções.");
  ponto(!!canonical, 5, "Canonical definido.", "Falta a tag canonical, que evita página duplicada.");
  ponto(!!viewport, 6, "Página adaptada ao celular (viewport).", "Falta a meta viewport: a página pode quebrar no celular.");
  ponto(!!lang, 3, `Idioma declarado (${lang}).`, "Falta declarar o idioma no <html lang>.");
  ponto(imgs.length === 0 || semAlt / imgs.length <= 0.1, 5, imgs.length ? "Imagens com texto alternativo." : "",
    `${semAlt} de ${imgs.length} imagens sem texto alternativo (alt).`);
  ponto(palavras >= 300, 6, `Conteúdo com corpo (${palavras} palavras).`, `Só ${palavras} palavras de texto. Páginas rasas costumam ranquear mal.`);
  ponto(internos >= 3, 3, "Links internos ligando as páginas.", "Poucos links internos para outras páginas do site.");
  ponto(og >= 3, 4, "Open Graph completo (prévia bonita no WhatsApp e redes).", "Open Graph incompleto: o link sai feio no WhatsApp e nas redes.");
  ponto(robots.ok, 3, "robots.txt acessível.", "Não achei o robots.txt.");
  ponto(sitemapOk, 4, "Sitemap encontrado.", "Não achei sitemap.xml nem sitemap declarado no robots.txt.");
  ponto(tiposLd.size > 0 && !ldInvalido, 6, `Dados estruturados: ${[...tiposLd].slice(0, 5).join(", ")}.`,
    ldInvalido ? "Há dados estruturados (JSON-LD) com erro de sintaxe." : "Sem dados estruturados (Schema.org).");
  ponto(tempoMs < 2500, 5, `Servidor respondeu rápido (${tempoMs} ms).`, `Servidor demorou ${tempoMs} ms para responder. Acima de 2,5 s afasta visitante.`);

  /* GEO: sinais de que buscadores com IA entendem e citam a empresa. */
  geo.push(temEntidade ? "Entidade clara: a empresa está descrita em Schema.org." : "Falta descrever a empresa em Schema.org (Organization ou LocalBusiness).");
  geo.push(temFaq ? "Tem perguntas e respostas, formato que IA cita com facilidade." : "Falta uma seção de perguntas frequentes com respostas diretas.");
  geo.push(llms.ok ? "Tem llms.txt orientando assistentes de IA." : "Não tem llms.txt (opcional, mas ajuda IAs a entender o site).");
  geo.push(bloqueados.length ? `robots.txt bloqueia: ${[...new Set(bloqueados)].join(", ")}.` : "robots.txt não bloqueia os principais robôs de IA.");
  geo.push(temContato ? "Contato direto visível (WhatsApp, telefone ou e-mail)." : "Não achei contato direto clicável na página.");
  geo.push(temEndereco ? "Sinal de localização (endereço ou cidade estruturada)." : "Sem endereço ou cidade estruturada: dificulta busca local.");
  nota += (temEntidade ? 3 : 0) + (temFaq ? 2 : 0) + (llms.ok ? 1 : 0) + (bloqueados.length ? 0 : 2) + (temContato ? 1 : 0) + (temEndereco ? 1 : 0);
  /* 106 pontos tecnicos + 10 de GEO, convertidos para 0 a 100. */
  nota = Math.max(0, Math.min(100, Math.round((nota / 116) * 100)));

  const dados = {
    "Título": titulo || "(sem título)",
    "Meta descrição": descricao || "(sem descrição)",
    "H1": h1s.slice(0, 2).join(" | ") || "(sem H1)",
    "Subtítulos H2": String(h2s),
    "Palavras de texto": String(palavras),
    "Imagens / sem alt": `${imgs.length} / ${semAlt}`,
    "Links internos / externos": `${internos} / ${externos}`,
    "Canonical": canonical || "(não definido)",
    "Dados estruturados": tiposLd.size ? [...tiposLd].slice(0, 8).join(", ") : "(nenhum)",
    "Tempo de resposta": `${tempoMs} ms`,
    "robots.txt": robots.ok ? "encontrado" : "não encontrado",
    "Sitemap": sitemapOk ? "encontrado" : "não encontrado",
    "llms.txt": llms.ok ? "encontrado" : "não encontrado"
  };

  /* Resumo curto da IA, se der tempo. Sem ele a analise vale igual. */
  let resumo_ia = "";
  if (Date.now() - inicio < 17000) {
    const r = await perguntarIA(env, [
      { role: "system", content: "Voce e consultor de SEO e GEO da Agencia Lobo & Co. Responda em portugues do Brasil, em no maximo 3 frases, sem markdown, sem prometer posicao no Google." },
      { role: "user", content: `Site: ${finalUrl.hostname}\nNota heuristica: ${nota}/100\nFalhas: ${falhas.slice(0, 8).join("; ") || "nenhuma grande"}\nGEO: ${geo.join("; ")}\nExplique para o dono do negocio, em linguagem simples, o que corrigir primeiro e por que.` }
    ], { maxTokens: 200, ms: Math.max(3000, 24000 - (Date.now() - inicio)) });
    resumo_ia = r.texto.slice(0, 700);
  }

  return json({ url_final: finalUrl.toString(), status: resp.status, nota, falhas, acertos, geo, dados, resumo_ia });
}

export const onRequestGet = () => json({ erro: "use POST" }, 405);
