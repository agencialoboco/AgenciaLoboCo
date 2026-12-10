/* Cloudflare Pages Function: salva a conversa e envia o registro por e-mail.
   Configuracao necessaria no painel do Cloudflare, nunca neste arquivo:
   binding KV LOBO_LEADS; segredo RESEND_API_KEY; variaveis LEAD_EMAIL_TO e LEAD_EMAIL_FROM. */
const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
});
const clean = (v, max = 1000) => String(v || "").trim().slice(0, max);
const esc = (v) => clean(v, 4000).replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get("Origin");
  if (origin && new URL(origin).host !== new URL(request.url).host) return json({ erro: "origem recusada" }, 403);
  if (Number(request.headers.get("Content-Length") || 0) > 30000) return json({ erro: "pedido grande demais" }, 413);

  let body;
  try { body = await request.json(); } catch { return json({ erro: "JSON invalido" }, 400); }
  if (body.website) return json({ salvo: false, emailEnviado: false });
  const d = body.dados || {};
  if (d.consentimento !== true) return json({ erro: "consentimento necessario" }, 400);
  const dados = {
    nome: clean(d.nome, 160), negocio: clean(d.negocio, 500), objetivo: clean(d.objetivo, 300),
    contexto: clean(d.contexto, 1500), contato: clean(d.contato, 300),
    proximoPasso: clean(d.proximoPasso, 300), pagina: clean(d.pagina, 500)
  };
  if (!dados.nome || !dados.negocio || !dados.objetivo || !dados.contato) return json({ erro: "dados incompletos" }, 400);
  const conversa = Array.isArray(body.conversa) ? body.conversa.slice(0, 40).map(m => ({
    quem: m.quem === "visitante" ? "visitante" : "lobo", texto: clean(m.texto, 1000), em: clean(m.em, 60)
  })) : [];
  const id = crypto.randomUUID();
  const registro = { id, criadoEm: new Date().toISOString(), sessao: clean(body.sessao, 120), cookiesAnalytics: body.cookiesAnalytics === true, dados, conversa };

  let salvo = false;
  let emailEnviado = false;
  const falhas = [];
  if (env.LOBO_LEADS) {
    try {
      await env.LOBO_LEADS.put("lead:" + registro.criadoEm + ":" + id, JSON.stringify(registro));
      salvo = true;
    } catch { falhas.push("armazenamento"); }
  } else falhas.push("binding KV LOBO_LEADS ausente");

  if (env.RESEND_API_KEY && env.LEAD_EMAIL_TO && env.LEAD_EMAIL_FROM) {
    const linhas = conversa.map(m => "<p><strong>" + esc(m.quem) + ":</strong> " + esc(m.texto) + "</p>").join("");
    try {
      const r = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { "Authorization": "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: env.LEAD_EMAIL_FROM,
          to: [env.LEAD_EMAIL_TO],
          subject: "Novo atendimento no site da Lobo: " + dados.nome,
          html: "<h1>Novo atendimento no site da Lobo</h1>" +
            "<p><strong>Nome:</strong> " + esc(dados.nome) + "</p><p><strong>Negocio:</strong> " + esc(dados.negocio) +
            "</p><p><strong>O que quer:</strong> " + esc(dados.objetivo) + "</p><p><strong>Momento:</strong> " + esc(dados.contexto) +
            "</p><p><strong>Contato:</strong> " + esc(dados.contato) + "</p><p><strong>Proximo passo:</strong> " + esc(dados.proximoPasso) +
            "</p><p><strong>Pagina:</strong> " + esc(dados.pagina) + "</p><h2>Conversa completa</h2>" + linhas
        })
      });
      emailEnviado = r.ok;
      if (!r.ok) falhas.push("servico de e-mail recusou o envio");
    } catch { falhas.push("servico de e-mail indisponivel"); }
  } else falhas.push("e-mail nao configurado no Cloudflare");

  if (!salvo && !emailEnviado) return json({ salvo, emailEnviado, falhas }, 503);
  return json({ salvo, emailEnviado, falhas, id });
}
export const onRequestGet = () => json({ erro: "metodo nao permitido" }, 405);
