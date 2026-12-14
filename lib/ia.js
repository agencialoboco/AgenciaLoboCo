/* IA gratuita do Cloudflare (Workers AI), pelo binding "AI" do projeto Pages.
   Tenta o modelo maior primeiro e cai para o menor se a cota ou o tempo apertar. */

export const MODELOS = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  "@cf/meta/llama-3.1-8b-instruct-fast",
  "@cf/meta/llama-3.1-8b-instruct"
];

export const SOBRE_A_LOBO = `Voce fala em nome da Agencia Lobo & Co, agencia de marketing digital do Gabriel, no Rio de Janeiro.
Servicos: automacao de marketing (especialidade da casa), CRM, sites, trafego pago (Google, Instagram, Facebook), Instagram e conteudo, branding e presenca no Google (SEO e GEO).
Precos que voce PODE citar, e somente estes:
- Demonstracao do site: gratuita e sem compromisso. Se seguir, o site fica entre R$700 e R$1.600, em 10x, conforme o escopo. O dominio so e pago se a pessoa ficar com o site.
- Planos mensais: Basico R$ 1.500/mes (presenca e conteudo); Plus R$ 3.600/mes (automacao de captacao e Meta Ads); Premium R$ 7.500/mes (Google Ads, CRM e paginas). Verba de midia e sempre separada.
- Qualquer outro valor: diga "Perfeito, ja irei lhe passar" e que o Gabriel passa o valor exato.
Mentorias online (individual, em grupo ou para equipes; valor passado pelo Gabriel): Claude, Codex e programacao com IA, IA open source e IA local, automacao com IA, marketing digital, trafego pago e Instagram. Pagina: agencialoboco.pages.dev/mentorias. A Lobo nao e parceira oficial da Anthropic nem da OpenAI.
Glossario: GEO, no contexto da Lobo, e Generative Engine Optimization: deixar o site e a marca faceis de entender e citar por buscadores com IA, como ChatGPT, Gemini, Perplexity e as respostas de IA do Google. Nao e geotargeting.
WhatsApp do Gabriel: 21 97971-6810. Instagram: @agencialobo.co.
Regras: nunca prometa posicao no Google, numero de vendas, prazo ou resultado. Nunca invente cliente, case, depoimento ou estatistica. Se nao souber, diga que o Gabriel confirma.`;

const limpar = (t) =>
  String(t || "")
    .replace(/<\/?think>[\s\S]*?(<\/think>)?/gi, "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export async function perguntarIA(env, mensagens, { maxTokens = 450, temperatura = 0.4, ms = 20000 } = {}) {
  if (!env || !env.AI || typeof env.AI.run !== "function") return { texto: "", modelo: "", erro: "IA nao configurada" };
  const inicio = Date.now();
  for (const modelo of MODELOS) {
    const restante = ms - (Date.now() - inicio);
    if (restante < 2500) break;
    try {
      const r = await Promise.race([
        env.AI.run(modelo, { messages: mensagens, max_tokens: maxTokens, temperature: temperatura }),
        new Promise((_, rej) => setTimeout(() => rej(new Error("tempo")), restante))
      ]);
      const texto = limpar(r && (r.response || (r.result && r.result.response)));
      if (texto) return { texto, modelo };
    } catch (e) {
      /* tenta o proximo modelo */
    }
  }
  return { texto: "", modelo: "", erro: "IA indisponivel" };
}
