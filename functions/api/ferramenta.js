/* /api/ferramenta: leitura da IA para o plano, o simulador de midia e a avaliacao do Instagram.
   Entrada: { tipo: "plano" | "midia" | "instagram", dados }  Saida: { resposta } */
import { json, clean, semDadoPessoal, origemRecusada, lerJson, limitePorIp } from "../../lib/comum.js";
import { perguntarIA, SOBRE_A_LOBO } from "../../lib/ia.js";

const BASE = `${SOBRE_A_LOBO}
Responda em portugues do Brasil, sem markdown (nada de asteriscos ou #), sem emojis. Use frases curtas.
Nunca invente numero de resultado, CPC, CPA, volume de busca ou previsao. So use os numeros que vierem nos dados.`;

const TAREFAS = {
  plano: `Com as escolhas do visitante abaixo, escreva a estrategia de marketing em ate 6 linhas numeradas (1., 2., ...), na ordem em que faz sentido executar. Cada linha: o que fazer e por que, em uma frase. Termine com uma linha "Primeiro passo esta semana:" com uma acao concreta.`,
  midia: `Com a simulacao de midia abaixo (divisao sugerida entre Google Ads e Meta Ads), escreva uma leitura em ate 5 linhas numeradas: se a divisao faz sentido para o segmento, o primeiro teste, o que medir nas 2 primeiras semanas, o maior risco e o que arrumar antes de gastar.`,
  instagram: `Com a avaliacao guiada do Instagram abaixo, escreva uma leitura em ate 5 linhas numeradas: as 3 prioridades em ordem, uma ideia de conteudo para esta semana ligada ao segmento e o ajuste de bio ou destaque mais urgente.`
};

const aplainar = (v, prof = 0) => {
  if (prof > 2 || v == null) return "";
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => aplainar(x, prof + 1)).filter(Boolean).join(", ");
  if (typeof v === "object") return Object.keys(v).slice(0, 25).map((k) => `${clean(k, 40)}: ${aplainar(v[k], prof + 1)}`).join("\n");
  return clean(v, 1800);
};

export async function onRequestPost({ request, env }) {
  if (origemRecusada(request)) return json({ erro: "origem recusada" }, 403);
  if (limitePorIp(request, "ferramenta", 8)) return json({ erro: "muitos pedidos seguidos, espere um minuto" }, 429);
  const { corpo, erro, status } = await lerJson(request, 15000);
  if (erro) return json({ erro }, status);

  const tipo = clean(corpo.tipo, 20);
  if (!TAREFAS[tipo]) return json({ erro: "tipo desconhecido" }, 400);
  const dados = semDadoPessoal(aplainar(corpo.dados)).slice(0, 2500);
  if (dados.length < 5) return json({ erro: "dados insuficientes" }, 400);

  const r = await perguntarIA(env, [
    { role: "system", content: BASE },
    { role: "user", content: `${TAREFAS[tipo]}\n\nDados do visitante:\n${dados}` }
  ], { maxTokens: 520, temperatura: 0.35, ms: 25000 });
  if (!r.texto) return json({ erro: "a IA nao respondeu agora" }, 503);
  return json({ resposta: r.texto.slice(0, 2200) });
}

export const onRequestGet = () => json({ erro: "use POST" }, 405);
