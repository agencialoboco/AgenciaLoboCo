/* Endereco oficial: https://agencialoboco.com.br
   Quem chega pelo endereco antigo (agencialoboco.pages.dev) ou pelo www
   e levado para o mesmo caminho no dominio oficial, com 301, para o Google
   juntar a autoridade num endereco so. Previas (*.agencialoboco.pages.dev)
   e as APIs nao sao redirecionadas. */
const OFICIAL = "agencialoboco.com.br";
const ANTIGOS = new Set(["agencialoboco.pages.dev", "www.agencialoboco.com.br"]);

export async function onRequest({ request, next }) {
  const url = new URL(request.url);
  if (ANTIGOS.has(url.hostname) && !url.pathname.startsWith("/api/") && (request.method === "GET" || request.method === "HEAD")) {
    url.hostname = OFICIAL;
    url.protocol = "https:";
    url.port = "";
    return Response.redirect(url.toString(), 301);
  }
  return next();
}
