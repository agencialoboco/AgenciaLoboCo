/* /api/central: atalhos da Central do empresario, todos com fontes publicas e gratuitas.
   acao: municipios (IBGE) | cep (BrasilAPI, ViaCEP) | feriados (BrasilAPI, calculo local)
         pagespeed (Google PageSpeed) | dns (Cloudflare DoH) | rdap (registro.br e rdap.org) | amostra (Workers AI) */
import { json, clean, origemRecusada, lerJson, limitePorIp, buscar, urlPublica, dominioValido } from "../../lib/comum.js";
import { perguntarIA, MODELOS } from "../../lib/ia.js";

const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
const falha = (erro, status = 200) => json({ ok: false, erro }, status);

async function jsonExterno(url, ms = 8000, cacheSeg = 0, headers = {}) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  const chave = new Request(url);
  if (cacheSeg && cache) {
    const salvo = await cache.match(chave);
    if (salvo) return salvo.json();
  }
  const r = await buscar(url, { headers: { "Accept": "application/json", "User-Agent": "AgenciaLoboCo/1.0", ...headers } }, ms);
  if (!r.ok) { const e = new Error("status " + r.status); e.status = r.status; throw e; }
  const texto = await r.text();
  const dados = JSON.parse(texto);
  if (cacheSeg && cache) {
    try { await cache.put(chave, new Response(texto, { headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${cacheSeg}` } })); } catch {}
  }
  return dados;
}

/* Feriados nacionais calculados aqui, para nunca depender so da API externa. */
function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(ano, mes - 1, dia));
}
function feriadosLocais(ano) {
  const iso = (d) => d.toISOString().slice(0, 10);
  const mais = (d, n) => new Date(d.getTime() + n * 86400000);
  const p = pascoa(ano);
  const lista = [
    [`${ano}-01-01`, "Confraternização Universal"], [iso(mais(p, -47)), "Carnaval (ponto facultativo)"],
    [iso(mais(p, -2)), "Sexta-feira Santa"], [iso(p), "Páscoa"], [`${ano}-04-21`, "Tiradentes"],
    [`${ano}-05-01`, "Dia do Trabalho"], [iso(mais(p, 60)), "Corpus Christi (ponto facultativo)"],
    [`${ano}-09-07`, "Independência do Brasil"], [`${ano}-10-12`, "Nossa Senhora Aparecida"],
    [`${ano}-11-02`, "Finados"], [`${ano}-11-15`, "Proclamação da República"], [`${ano}-12-25`, "Natal"]
  ];
  if (ano >= 2024) lista.push([`${ano}-11-20`, "Dia Nacional de Zumbi e da Consciência Negra"]);
  return lista.map(([data, nome]) => ({ data, nome })).sort((a, b) => a.data.localeCompare(b.data));
}

const acoes = {
  async municipios(c) {
    const uf = clean(c.uf, 2).toUpperCase();
    if (!UFS.includes(uf)) return falha("UF inválida.");
    try {
      const l = await jsonExterno(`https://servicodados.ibge.gov.br/api/v1/localidades/estados/${uf}/municipios?orderBy=nome`, 9000, 86400 * 30);
      const municipios = (Array.isArray(l) ? l : []).map((m) => ({ nome: String(m.nome) })).filter((m) => m.nome);
      if (!municipios.length) return falha("O IBGE não devolveu municípios agora. Digite a cidade na mão.");
      return json({ ok: true, uf, municipios });
    } catch {
      return falha("O IBGE não respondeu agora. Digite a cidade na mão.");
    }
  },

  async cep(c) {
    const cep = clean(c.cep, 20).replace(/\D/g, "");
    if (cep.length !== 8) return falha("CEP precisa ter 8 dígitos.");
    try {
      const d = await jsonExterno(`https://brasilapi.com.br/api/cep/v1/${cep}`, 7000);
      if (d && d.city && d.state) return json({ ok: true, cidade: d.city, uf: d.state });
    } catch {}
    try {
      const d = await jsonExterno(`https://viacep.com.br/ws/${cep}/json/`, 7000);
      if (d && !d.erro && d.localidade) return json({ ok: true, cidade: d.localidade, uf: d.uf });
      return falha("CEP não encontrado. Confira os números ou digite cidade e UF na mão.");
    } catch {
      return falha("A consulta de CEP não respondeu agora. Digite cidade e UF na mão.");
    }
  },

  async feriados(c) {
    const ano = Number(c.ano);
    if (!Number.isInteger(ano) || ano < 2000 || ano > 2100) return falha("Ano inválido.");
    try {
      const l = await jsonExterno(`https://brasilapi.com.br/api/feriados/v1/${ano}`, 7000, 86400 * 7);
      const feriados = (Array.isArray(l) ? l : []).map((f) => ({ data: String(f.date), nome: String(f.name) })).filter((f) => /^\d{4}-\d{2}-\d{2}$/.test(f.data));
      if (feriados.length) return json({ ok: true, ano, fonte: "BrasilAPI", feriados });
    } catch {}
    return json({ ok: true, ano, fonte: "cálculo local", feriados: feriadosLocais(ano) });
  },

  async pagespeed(c, env) {
    const u = urlPublica(c.url);
    if (!u) return falha("Endereço inválido. Use o endereço público completo, começando com https://");
    const q = new URLSearchParams({ url: u.toString(), strategy: "mobile", locale: "pt_BR" });
    ["performance", "accessibility", "seo", "best-practices"].forEach((k) => q.append("category", k));
    if (env.PAGESPEED_API_KEY) q.set("key", env.PAGESPEED_API_KEY);
    try {
      const d = await jsonExterno(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, 28000);
      const cat = (d.lighthouseResult && d.lighthouseResult.categories) || {};
      const nota = (k) => (cat[k] && typeof cat[k].score === "number" ? Math.round(cat[k].score * 100) : null);
      const notas = {};
      if (nota("performance") != null) notas.desempenho = nota("performance");
      if (nota("accessibility") != null) notas.acessibilidade = nota("accessibility");
      if (nota("best-practices") != null) notas["boas práticas"] = nota("best-practices");
      if (nota("seo") != null) notas.seo = nota("seo");
      if (!Object.keys(notas).length) return falha("O Google não devolveu notas para esta página agora.");
      const quando = d.analysisUTCTimestamp ? new Date(d.analysisUTCTimestamp).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "";
      return json({ ok: true, url: (d.lighthouseResult && d.lighthouseResult.finalDisplayedUrl) || u.toString(), notas, analisadoEm: quando,
        aviso: "Teste de laboratório do Google no celular. A nota varia de uma rodada para outra e não é posição no Google." });
    } catch (e) {
      if (e && e.status === 429) return falha("O Google limitou as consultas gratuitas neste momento. Tente de novo em alguns minutos.");
      if (e && e.status === 400) return falha("O Google não conseguiu abrir essa página. Confira se ela é pública.");
      return falha("O PageSpeed do Google demorou demais. Tente de novo em instantes.");
    }
  },

  async dns(c) {
    const dominio = dominioValido(c.dominio);
    if (!dominio) return falha("Domínio inválido. Use algo como suaempresa.com.br");
    const tipos = ["A", "AAAA", "NS", "MX", "TXT"];
    const resultados = await Promise.all(tipos.map(async (tipo) => {
      try {
        const d = await jsonExterno(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(dominio)}&type=${tipo}`, 6000, 0, { "Accept": "application/dns-json" });
        const nums = { A: 1, AAAA: 28, NS: 2, MX: 15, TXT: 16 };
        const regs = (d.Answer || []).filter((a) => a.type === nums[tipo]).slice(0, 10).map((a) => ({ valor: String(a.data).replace(/^"|"$/g, "").replace(/"\s*"/g, "").slice(0, 300) }));
        if (d.Status === 3) return { tipo, estado: "sem_registro", registros: [] };
        return { tipo, estado: regs.length ? "encontrado" : "sem_registro", registros: regs };
      } catch {
        return { tipo, estado: "indisponivel", registros: [] };
      }
    }));
    return json({ ok: true, dominio, resultados, aviso: "Consulta pública ao DNS da Cloudflare (1.1.1.1), feita agora." });
  },

  async rdap(c) {
    const dominio = dominioValido(c.dominio);
    if (!dominio) return falha("Domínio inválido. Use algo como suaempresa.com.br");
    const base = dominio.endsWith(".br") ? "https://rdap.registro.br/domain/" : "https://rdap.org/domain/";
    try {
      const d = await jsonExterno(base + encodeURIComponent(dominio), 9000, 0, { "Accept": "application/rdap+json, application/json" });
      const evento = (nome) => ((d.events || []).find((e) => e.eventAction === nome) || {}).eventDate || "";
      return json({
        ok: true, dominio,
        status: (d.status || []).map(String).slice(0, 8),
        servidoresDeNome: (d.nameservers || []).map((n) => String(n.ldhName || "").toLowerCase()).filter(Boolean).slice(0, 8),
        datas: { registradoEm: evento("registration"), venceEm: evento("expiration"), atualizadoEm: evento("last changed") },
        aviso: dominio.endsWith(".br") ? "Dados públicos do RDAP do Registro.br." : "Dados públicos do RDAP do registro do domínio."
      });
    } catch (e) {
      if (e && e.status === 404) return falha("Esse domínio não aparece registrado no RDAP.");
      return falha("O registro público não respondeu agora. Tente de novo em instantes.");
    }
  },

  async amostra(c, env) {
    const empresa = clean(c.empresa, 120), segmento = clean(c.segmento, 120), cidade = clean(c.cidade, 80), uf = clean(c.uf, 2).toUpperCase();
    if (!empresa || !segmento || !cidade) return falha("Preencha empresa, segmento e cidade.");
    const lugar = cidade + (uf ? "/" + uf : "");
    const prompts = [
      `Quais empresas de ${segmento} você recomendaria em ${lugar}? Cite nomes.`,
      `Estou procurando ${segmento} em ${lugar}. Quais são as opções mais conhecidas?`,
      `O que você sabe sobre a empresa ${empresa}, de ${segmento}, em ${lugar}?`
    ];
    const normal = (s) => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
    const alvo = normal(empresa);
    let modelo = "";
    const resultados = await Promise.all(prompts.map(async (prompt) => {
      const r = await perguntarIA(env, [
        { role: "system", content: "Responda em portugues do Brasil, em no maximo 5 frases, sem markdown." },
        { role: "user", content: prompt }
      ], { maxTokens: 260, temperatura: 0.2, ms: 30000 });
      if (!r.texto) return { prompt, estado: "indisponivel", resposta: "", nomeApareceu: false };
      modelo = modelo || r.modelo;
      return { prompt, estado: "respondido", resposta: r.texto.slice(0, 1200), nomeApareceu: alvo.length >= 3 && normal(r.texto).includes(alvo) };
    }));
    if (!resultados.some((r) => r.estado === "respondido")) return falha("A IA não respondeu agora. Tente de novo em alguns minutos.");
    return json({
      ok: true,
      data: new Date().toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }),
      modelo: (modelo || MODELOS[0]).replace("@cf/", ""),
      resultados,
      aviso: "Amostra com um modelo aberto, sem busca ao vivo. ChatGPT, Gemini e Perplexity podem responder diferente. Serve de termômetro, não de prova."
    });
  }
};

export async function onRequestPost({ request, env }) {
  if (origemRecusada(request)) return json({ ok: false, erro: "origem recusada" }, 403);
  if (limitePorIp(request, "central", 30)) return falha("Muitas consultas seguidas. Espere um minuto.", 429);
  const { corpo, erro, status } = await lerJson(request, 6000);
  if (erro) return json({ ok: false, erro }, status);
  const acao = acoes[clean(corpo.acao, 20)];
  if (!acao) return falha("Ação desconhecida.", 400);
  try {
    return await acao(corpo, env);
  } catch {
    return falha("Não deu para consultar agora. A parte local da central continua funcionando.");
  }
}

export const onRequestGet = () => json({ ok: false, erro: "use POST" }, 405);
