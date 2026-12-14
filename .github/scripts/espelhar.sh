#!/usr/bin/env bash
# Baixa a versao publicada em agencialoboco.pages.dev para dentro do repositorio.
# Usado uma vez, porque o site no ar foi enviado por upload direto e estava
# mais novo que o GitHub. Nao mexe em functions/, lib/ nem .github/.
set -u
BASE="https://agencialoboco.pages.dev"
cd "$(git rev-parse --show-toplevel)"
baixar () { # caminho_url arquivo_local
  local tmp; tmp=$(mktemp)
  if curl -fsSL --max-time 30 -A "LoboEspelho/1.0" "$BASE$1" -o "$tmp"; then
    mkdir -p "$(dirname "$2")"; mv "$tmp" "$2"; echo "ok  $1 -> $2"
  else rm -f "$tmp"; echo "--  $1 (nao existe no ar)"; fi
}
LISTA=$(cat <<'L'
/ index.html
/404.html 404.html
/sitemap.xml sitemap.xml
/robots.txt robots.txt
/site.webmanifest site.webmanifest
/llms.txt llms.txt
/styles.css styles.css
/lobo-chat.css lobo-chat.css
/lobo-ferramentas.css lobo-ferramentas.css
/script.js script.js
/lobo-config.js lobo-config.js
/lobo-chat.js lobo-chat.js
/lobo-plano.js lobo-plano.js
/lobo-analise.js lobo-analise.js
/lobo-midia.js lobo-midia.js
/lobo-central.js lobo-central.js
/lobo-instagram.js lobo-instagram.js
L
)
echo "$LISTA" | while read -r u f; do baixar "$u" "$f"; done
# Paginas: as que ja existem no repo e as novas que so estavam no ar.
PAGINAS="plano-de-marketing analise-seo-geo simulador-de-midia central-do-empresario avaliacao-instagram"
for f in *.html campanha/*.html; do p="${f%.html}"; [ "$p" = "index" ] || [ "$p" = "404" ] || PAGINAS="$PAGINAS $p"; done
for p in $PAGINAS; do baixar "/$p" "$p.html"; done
baixar /campanha/campanha.css campanha/campanha.css
# Imagens e documentos citados em qualquer pagina, css ou js.
grep -rhoE '/assets/[A-Za-z0-9._/-]+' --include='*.html' --include='*.css' --include='*.js' --include='*.webmanifest' --include='*.xml' . \
  | grep -v '^\./' | sort -u | while read -r a; do baixar "$a" ".${a}"; done
for a in assets/img/* assets/docs/*; do [ -f "$a" ] && baixar "/$a" "$a"; done
echo "Espelho concluido."
