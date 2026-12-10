# Atendimento, cookies e Analytics da Lobo

## O que ja esta no codigo

- Botao e chamadas de WhatsApp mantidos para a pessoa chamar o Gabriel. O chatbot termina com um botao de WhatsApp ja preenchido com nome, negocio, objetivo, momento, contato e proximo passo.
- Chatbot virtual da equipe em todas as paginas, uma pergunta por vez, com demonstracao gratuita de site, reuniao ou atendimento. Site pode mostrar R$700 a R$1.600 em 10x. Servico alem de site nao recebe valor no chat; o Gabriel passa o valor exato.
- Banner de cookies com duas escolhas reais: so necessarios ou aceitar analise. A escolha fica no cookie `lobo_consent` por 180 dias. O cookie de sessao `lobo_session` so nasce quando a pessoa aceita salvar a conversa.
- Funcao `functions/api/lead.js` para salvar no Cloudflare KV e enviar o registro completo por e-mail pelo Resend, sem segredo no repositorio.

## O que falta configurar fora do codigo

1. Conectar o Cloudflare ao Muse ou abrir o painel da conta certa.
2. No projeto de previa, criar um namespace KV e ligar o binding com o nome exato `LOBO_LEADS`.
3. Criar ou escolher a conta de envio no Resend, verificar o dominio remetente e cadastrar no Cloudflare o segredo `RESEND_API_KEY` e as variaveis `LEAD_EMAIL_TO` e `LEAD_EMAIL_FROM`. Nao colar a chave no chat nem no GitHub.
4. No Google Analytics, criar ou abrir a propriedade GA4 do site e copiar o ID real de medicao, no formato `G-XXXXXXXXXX`, para `googleAnalyticsId` em `lobo-config.js`. Enquanto estiver vazio, nenhum script do Analytics carrega, mesmo se o visitante aceitar analise.
5. Publicar primeiro na previa, fazer uma conversa de teste, conferir o registro no KV e o e-mail recebido. Producao so depois da aprovacao expressa do Gabriel.

## Observacao de publicacao

O projeto atual e Direct Upload. Antes de considerar a funcao no ar, e preciso confirmar no painel que o pacote enviado incluiu a pasta `functions` e que os bindings da previa estao ativos. Sem isso, o chat mostra com honestidade que nao confirmou o salvamento e entrega a pessoa ao WhatsApp com o resumo preenchido.
