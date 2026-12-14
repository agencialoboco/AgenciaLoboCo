/* /api/ia: duvida livre do chat que as regras do site nao cobrem.
   Entrada: { pergunta, historico: [{ quem, texto }] }  Saida: { resposta } */
import { json, clean, semDadoPessoal, origemRecusada, lerJson, limitePorIp } from "../../lib/comum.js";
import { perguntarIA, SOBRE_A_LOBO } from "../../lib/ia.js";

const SISTEMA = `${SOBRE_A_LOBO}
Voce e a assistente virtual do site (nao e humana e nao finge ser). Responda em portugues do Brasil, tom humano, direto e gentil.
Responda em no maximo 3 frases curtas, sem listas, sem markdown e sem emojis.
Se a pergunta for de marketing em geral, de uma resposta util e pratica. Se fugir de marketing e negocios, diga com educacao que so ajuda com marketing.
Nao peca dados pessoais; o proprio chat do site cuida disso.`;

export async function onRequestPost({ request, env }) {
  if (origemRecusada(request)) return json({ erro: "origem recusada" }, 403);
  if (limitePorIp(request, "ia", 12)) return json({ erro: "muitas perguntas seguidas, espere um minuto" }, 429);
  const { corpo, erro, status } = await lerJson(request, 12000);
  if (erro) return json({ erro }, status);

  const pergunta = semDadoPessoal(clean(corpo.pergunta, 500));
  if (pergunta.length < 2) return json({ erro: "pergunta vazia" }, 400);

  const historico = (Array.isArray(corpo.historico) ? corpo.historico : [])
    .slice(-6)
    .map((h) => ({
      role: h && h.quem === "user" ? "user" : "assistant",
      content: semDadoPessoal(clean(h && h.texto, 300))
    }))
    .filter((m) => m.content);
  /* O historico ja termina com a pergunta atual; evita repetir. */
  if (historico.length && historico[historico.length - 1].role === "user" && historico[historico.length - 1].content === pergunta) historico.pop();

  const r = await perguntarIA(env, [{ role: "system", content: SISTEMA }, ...historico, { role: "user", content: pergunta }], { maxTokens: 260, ms: 13000 });
  if (!r.texto) return json({ erro: "a IA nao respondeu agora" }, 503);
  return json({ resposta: r.texto.slice(0, 900) });
}

export const onRequestGet = () => json({ erro: "use POST" }, 405);
