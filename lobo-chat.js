(function () {
  "use strict";
  var cfg = window.LOBO_CONFIG || {};
  var WA = cfg.whatsapp || "5521979716810";
  /* A Function de lead existe no repositorio, mas o binding KV e as
     variaveis de e-mail nao foram comprovados. Enquanto isso o site nao a
     chama, nao finge salvamento e nao bloqueia o contato: a informacao
     vai na mensagem que a propria pessoa confirma no WhatsApp. */

  /* Icone do WhatsApp desenhado aqui, sem rede externa: balao de conversa
     com a cauda e o telefone dentro. O verde e so o sinal funcional do
     canal; o resto da peca continua preto e platinado. */
  var WA_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M12 2.6a9.3 9.3 0 0 0-8 14L2.7 21.3l4.9-1.3A9.3 9.3 0 1 0 12 2.6z" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/>' +
    '<g transform="translate(6.4 6.4) scale(.467)"><path fill="#fff" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></g></svg>';

  function getCookie(name) {
    return document.cookie.split("; ").reduce(function (found, part) {
      var i = part.indexOf("=");
      return part.slice(0, i) === name ? decodeURIComponent(part.slice(i + 1)) : found;
    }, "");
  }
  function setCookie(name, value, days) {
    var secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = name + "=" + encodeURIComponent(value) + "; Max-Age=" + days * 86400 + "; Path=/; SameSite=Lax" + secure;
  }
  function getConsent() { return getCookie("lobo_consent"); }
  function setConsent(v) {
    setCookie("lobo_consent", v, 180);
    try { localStorage.removeItem("lobo_consent"); } catch (e) {}
  }
  /* Modo de consentimento v2 do Google: o GTM carrega sempre, mas com
     anuncio e analise NEGADOS por padrao. Sem aceite, nenhum cookie de
     analise ou anuncio e gravado; o Google so recebe sinais sem cookie,
     que permitem estimar conversoes. Com o aceite, o consentimento vira
     "granted" e a medicao completa liga. */
  function gtag() { window.dataLayer = window.dataLayer || []; window.dataLayer.push(arguments); }
  function consentState(v) {
    var ok = v === "analytics" ? "granted" : "denied";
    return { ad_storage: ok, analytics_storage: ok, ad_user_data: ok, ad_personalization: ok };
  }
  function loadAnalytics() {
    var id = String(cfg.googleTagManagerId || "").trim();
    if (!/^GTM-[A-Z0-9]{6,}$/i.test(id) || window.__loboGtmLoaded) return;
    window.__loboGtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    var padrao = consentState(getConsent());
    padrao.wait_for_update = 500;
    gtag("consent", "default", padrao);
    gtag("set", "ads_data_redaction", getConsent() !== "analytics");
    gtag("set", "url_passthrough", true);
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function updateConsent() {
    gtag("consent", "update", consentState(getConsent()));
    gtag("set", "ads_data_redaction", getConsent() !== "analytics");
  }
  function track(name, ctaId) {
    /* Evento sempre vai para o dataLayer; as tags do GTM respeitam o consentimento. */
    if (!window.__loboGtmLoaded) return;
    window.dataLayer = window.dataLayer || [];
    var o = origem();
    window.dataLayer.push({ event: name, cta_id: ctaId || "", page_path: location.pathname,
      lead_origem: o.rotulo || "direto", utm_campaign: o.utm_campaign || "", utm_term: o.utm_term || "" });
  }

  /* Origem do visitante: guardada so nesta aba (sessionStorage), sem cookie.
     Serve para a mensagem do WhatsApp dizer de qual anuncio a pessoa veio. */
  function origem() {
    var salvo = {};
    try { salvo = JSON.parse(sessionStorage.getItem("lobo_origem") || "{}") || {}; } catch (e) {}
    return salvo;
  }
  (function capturarOrigem() {
    try {
      var q = new URLSearchParams(location.search), o = {};
      /* Visita com etiqueta de anuncio sempre atualiza a origem; sem etiqueta, mantem a primeira. */
      var temEtiqueta = ["gclid", "gbraid", "wbraid", "fbclid", "utm_source"].some(function (k) { return q.get(k); });
      if (sessionStorage.getItem("lobo_origem") && !temEtiqueta) return;
      ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach(function (k) { if (q.get(k)) o[k] = q.get(k).slice(0, 80); });
      var pagoGoogle = q.get("gclid") || q.get("gbraid") || q.get("wbraid") || (/google/i.test(o.utm_source || "") && /cpc|ppc|paid|ads/i.test(o.utm_medium || ""));
      var pagoMeta = q.get("fbclid") && /cpc|paid|ads/i.test(o.utm_medium || "") || /facebook|instagram|meta/i.test(o.utm_source || "") && /cpc|paid|ads/i.test(o.utm_medium || "");
      o.rotulo = pagoGoogle ? "Google Ads" : pagoMeta ? "Meta Ads" : o.utm_source ? o.utm_source : (document.referrer && !/agencialoboco/.test(document.referrer) ? "site: " + new URL(document.referrer).hostname : "");
      o.entrada = location.pathname;
      sessionStorage.setItem("lobo_origem", JSON.stringify(o));
    } catch (e) {}
  })();
  function origemTexto() {
    var o = origem();
    if (!o.rotulo) return "";
    var partes = [o.rotulo];
    if (o.utm_campaign) partes.push("campanha " + o.utm_campaign);
    if (o.utm_term) partes.push("busca \"" + o.utm_term + "\"");
    if (o.entrada) partes.push("página " + o.entrada);
    return "Origem: " + partes.join(", ");
  }
  window.LOBO_ORIGEM_TEXTO = origemTexto;

  /* Cookies: banner compacto acima da barra de contato, nunca sobre ela.
     O detalhe completo continua na politica de privacidade. */
  var analyticsId = String(cfg.googleTagManagerId || "").trim();
  var banner = document.createElement("section");
  banner.className = "lobo-cookies";
  banner.setAttribute("aria-label", "Escolha de cookies");
  banner.innerHTML = "<p><strong>Cookies, sem letra miúda.</strong> Necessários sempre; Analytics do Google só com o seu aceite. <a href=\"/privacidade\">Privacidade</a>.</p><div class=\"lobo-cookies__buttons\"><button type=\"button\" class=\"lobo-cookies__yes\">Aceitar análise</button><button type=\"button\" class=\"lobo-cookies__no\">Só necessários</button></div>";
  if (/^GTM-[A-Z0-9]{6,}$/i.test(analyticsId)) {
    document.body.appendChild(banner);
    if (!getConsent()) banner.classList.add("is-open");
  }
  banner.querySelector(".lobo-cookies__yes").addEventListener("click", function () {
    setConsent("analytics"); banner.classList.remove("is-open"); updateConsent();
  });
  banner.querySelector(".lobo-cookies__no").addEventListener("click", function () {
    setConsent("necessary"); banner.classList.remove("is-open"); updateConsent();
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-lobo-cookies]"), function (b) {
    b.addEventListener("click", function () {
      banner.classList.add("is-open");
      banner.querySelector(".lobo-cookies__no").focus();
    });
  });
  loadAnalytics();

  /* Barra de contato unica em todas as paginas: WhatsApp do Gabriel, com
     icone reconhecivel e nome escrito, e a assistente. No celular ela e o
     dock; no desktop fica no canto. Some so com a conversa aberta. */
  var actions = document.createElement("div");
  actions.className = "lobo-actions";
  var waLink = document.createElement("a");
  waLink.className = "lobo-whatsapp";
  waLink.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Olá, Gabriel! Vim pelo site da Lobo e quero conversar sobre o meu negócio.");
  waLink.target = "_blank";
  waLink.rel = "noopener";
  waLink.setAttribute("data-cta", "whatsapp-fixo");
  waLink.setAttribute("aria-label", "Falar com o Gabriel no WhatsApp, 21 97971-6810");
    waLink.innerHTML = '<span class="lobo-whatsapp__icon">' + WA_ICON + "</span><span>WhatsApp</span>";
  /* O href fica como reserva sem JavaScript. Com JavaScript o icone nao
     abre um WhatsApp vazio: abre a assistente ja no fluxo de contato. */
  waLink.addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    {
      /* Abre o WhatsApp direto, com a origem do anuncio. */
      try { var u = new URL(waLink.href), ori = origemTexto(); if (ori && (u.searchParams.get("text") || "").indexOf("Origem:") < 0) { u.searchParams.set("text", u.searchParams.get("text") + "\n\n" + ori); waLink.href = u.toString(); } } catch (err) {}
      track("generate_lead", "whatsapp-fixo"); track("whatsapp_click", "whatsapp-fixo");
    }
  });

  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "lobo-chat-launcher";
  launcher.innerHTML = '<span class="lobo-chat-launcher__gem" aria-hidden="true"></span><span>Conversar com a Lobo</span>';
  launcher.setAttribute("aria-haspopup", "dialog");
  actions.appendChild(waLink);
  actions.appendChild(launcher);
  document.body.appendChild(actions);

  var chat = document.createElement("section");
  chat.className = "lobo-chat";
  chat.setAttribute("role", "dialog");
  chat.setAttribute("aria-label", "Assistente virtual da Agência Lobo");
  chat.setAttribute("aria-modal", "true");
  chat.setAttribute("tabindex", "-1");
  chat.hidden = true;
  chat.innerHTML =
    '<header class="lobo-chat__head"><small>Agência Lobo &amp; Co</small><strong>Assistente da Lobo</strong>' +
    "<p>Assistente virtual, não uma pessoa. Pergunte suas dúvidas de marketing no campo abaixo, uma por vez.</p>" +
    '<a class="lobo-chat__direto" data-wa-direto href="https://wa.me/' + WA + "?text=" + encodeURIComponent("Olá, Gabriel! Vim pelo site da Lobo e quero falar direto com você.") + '" target="_blank" rel="noopener">Prefere pular? Falar direto com o Gabriel no WhatsApp</a>' +
    '<div class="lobo-chat__progress"><span class="lobo-chat__step"></span><span class="lobo-chat__bar" aria-hidden="true"><i></i></span>' +
    '<button type="button" class="lobo-chat__restart">Recomeçar</button></div>' +
    '<button type="button" class="lobo-chat__close" aria-label="Fechar a assistente">×</button></header>' +
    '<div class="lobo-chat__messages" aria-live="polite" aria-label="Conversa"></div>' +
    '<div class="lobo-chat__sugestoes" aria-label="Perguntas sugeridas"></div>' +
    '<form class="lobo-chat__form"><input name="mensagem" autocomplete="off" maxlength="800" placeholder="Pergunte qualquer dúvida de marketing" aria-label="Sua mensagem">' +
    '<button class="lobo-chat__send" type="submit">Enviar</button></form>';
  document.body.appendChild(chat);
  var messages = chat.querySelector(".lobo-chat__messages");
  var form = chat.querySelector("form");
  var input = form.querySelector("input");
  var sendButton = form.querySelector("button");
  var stepLabel = chat.querySelector(".lobo-chat__step");
  var barFill = chat.querySelector(".lobo-chat__bar i");
  var direto = chat.querySelector(".lobo-chat__direto");
  direto.addEventListener("click", function () { track("whatsapp_click", "assistente-direto-gabriel"); });
  var historico = [];
  function atualizaWhats() {
    var resumo = historico.slice(-6).map(function (h) { return (h.quem === "user" ? "Eu: " : "Lobo: ") + h.texto; }).join("\n");
    direto.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent("Olá, Gabriel! Conversei com a assistente do site da Lobo." + (resumo ? "\n\nResumo:\n" + resumo.slice(0, 1200) : "") + "\n\nQuero continuar com você.");
    direto.textContent = "Falar com o Gabriel no WhatsApp, com o resumo";
  }
  ["O que é GEO?", "Vocês têm mentoria de IA?", "Como funciona a automação?", "Quanto custa um site?"].forEach(function (q) {
    var b = document.createElement("button"); b.type = "button"; b.textContent = q;
    b.addEventListener("click", function () { answer(q); });
    chat.querySelector(".lobo-chat__sugestoes").appendChild(b);
  });

  /* Conhecimento verdadeiro da Lobo, um caminho por intencao. Preco so o
     oficial do site e os planos ja publicados; o resto o Gabriel passa. */
  var INTENTS = {
    site: {
      label: "Site e demonstração", objetivo: "Site, começando pela demonstração gratuita",
      reply: "Boa escolha para começar sem risco: a gente monta uma demonstração gratuita do seu site, sem compromisso, e você só decide depois de ver. Se seguir, o site fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo, e você só paga o domínio se ficar com ele.",
      question: "Hoje, como o cliente te encontra?",
      choices: ["Ainda não tenho site", "Tenho site, mas ele não traz cliente", "Quero uma página para vender um serviço"],
      next: ["Quero a demonstração gratuita", "Quero falar com o Gabriel antes"]
    },
    automacao: {
      label: "Automação e CRM", objetivo: "Automação de marketing e CRM",
      reply: "É a especialidade da casa. A automação entra onde o trabalho se repete, primeira resposta, qualificação, lembrete, retorno e registro do contato, e para onde a conversa pede julgamento de pessoa.",
      question: "Onde a conversa costuma se perder aí?",
      choices: ["Demoro para responder quem chama", "Contato chega e ninguém acompanha", "Está tudo manual e espalhado"],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    },
    trafego: {
      label: "Tráfego pago", objetivo: "Tráfego pago",
      reply: "A Lobo faz Google, Instagram e Facebook ligados à oferta, à página e ao atendimento, porque anúncio bom com caminho quebrado só aumenta a perda.",
      question: "Você já anuncia hoje?",
      choices: ["Nunca anunciei", "Anuncio, mas não converte", "Funciona e quero escalar"],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    },
    instagram: {
      label: "Instagram e conteúdo", objetivo: "Instagram e conteúdo",
      reply: "A ideia não é postar por postar: é a pessoa certa entender o que você vende, confiar e chamar, com conteúdo desenhado para isso e leitura do que os dados mostraram.",
      question: "O que mais trava o seu perfil hoje?",
      choices: ["Posto sem estratégia", "Não consigo manter o ritmo", "O perfil não passa confiança"],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    },
    branding: {
      label: "Branding", objetivo: "Branding e identidade",
      reply: "Branding aqui não é só logo bonita: é decidir quem a empresa atende, qual problema resolve melhor e como isso aparece igual no site, no Instagram e na conversa de venda. Criar a marca não garante registro no INPI, e isso é dito antes, sem promessa de aprovação.",
      question: "O que mais incomoda na sua marca hoje?",
      choices: ["Sou comparado só pelo preço", "Cada canal tem uma cara", "Estou começando do zero"],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    },
    google: {
      label: "Google e SEO", objetivo: "Presença no Google e SEO",
      reply: "Aparecer no Google começa pela base: site que o Google consegue ler, páginas de serviço claras, informações locais consistentes e caminho curto até o contato. Ninguém sério promete posição nem data, e a gente também não.",
      question: "Hoje, quem procura o seu serviço no Google te encontra?",
      choices: ["Não apareço", "Apareço, mas ninguém chama", "Não sei como estou"],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    },
    planos: {
      label: "Planos e diagnóstico", objetivo: "Entender qual plano faz sentido",
      reply: "Os planos publicados são Básico R$ 1.500/mês, presença e conteúdo; Plus R$ 3.600/mês, com automação de captação e Meta Ads; Premium R$ 7.500/mês, com Google Ads, CRM e páginas. A verba de mídia é separada em todos, e o diagnóstico gratuito existe justamente para não escolher no chute.",
      question: "Qual frase parece mais com o seu momento?",
      choices: ["Preciso de presença consistente", "Recebo contato e perco venda no caminho", "Tenho vários canais sem integração", "Ainda não sei, quero o diagnóstico"],
      next: ["Quero um diagnóstico gratuito", "Quero comparar os planos com o Gabriel"]
    },
    outra: {
      label: "Outra coisa", objetivo: "",
      reply: "Sem problema, me conta com as suas palavras que eu levo o contexto certo para o Gabriel.",
      question: "O que você mais quer resolver agora?",
      choices: [],
      next: ["Quero um diagnóstico gratuito", "Quero marcar uma conversa"]
    }
  };

  var data, transcript, step, busy, finished, started = false, correcting = "", greeted = false, keyboard = false, mode = "assistente";
  function reset() {
    data = { intencao: "", nome: "", negocio: "", numero: "", objetivo: "", contexto: "", proximoPasso: "", pagina: location.href, consentimento: null };
    transcript = []; step = mode === "contato" ? "nome" : "intencao"; busy = false; finished = false; correcting = ""; greeted = false;
    messages.innerHTML = "";
    input.disabled = false; sendButton.disabled = false; form.hidden = false;
  }
  reset();

  function greeting() {
    var h = new Date().getHours();
    return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
  }
  function normalize(v) {
    v = String(v || "").toLowerCase();
    return v.normalize ? v.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : v;
  }
  function scroll() { messages.scrollTop = messages.scrollHeight; }
  function add(text, who) {
    var el = document.createElement("div");
    el.className = "lobo-chat__msg" + (who === "user" ? " lobo-chat__msg--user" : "");
    el.textContent = text;
    messages.appendChild(el);
    transcript.push({ quem: who === "user" ? "visitante" : "lobo", texto: text, em: new Date().toISOString() });
    historico.push({ quem: who || "lobo", texto: String(text).slice(0, 300) }); historico = historico.slice(-10); atualizaWhats();
    scroll();
    return el;
  }
  /* Progresso pelo que ja se sabe, com nome de fase: quando o texto livre
     entrega negocio e nome de uma vez, a barra anda sem o salto estranho
     de um numero de passo para outro. */
  var STEP_LABELS = { intencao: "Seu objetivo", contexto: "Seu momento", negocio: "Sua empresa", nome: "Seu nome", numero: "Seu WhatsApp", necessidade: "Sua necessidade", proximoPasso: "Próximo passo", consentimento: "Quase lá", resumo: "Conferir o resumo" };
  function setProgress() {
    var fields = mode === "contato"
      ? [data.nome, data.negocio, data.numero, data.objetivo, data.consentimento]
      : [data.intencao, data.contexto, data.negocio, data.nome, data.proximoPasso, data.numero, data.consentimento];
    var known = fields.filter(function (v) { return Boolean(v); }).length;
    stepLabel.textContent = finished ? "Conversa pronta" : (STEP_LABELS[step] || "Conversa");
    barFill.style.width = (finished ? 100 : Math.max(8, Math.round(known / (fields.length + 1) * 100))) + "%";
  }
  /* Campo certo para cada pergunta: teclado de telefone no numero,
     preenchimento do aparelho quando a pessoa quiser usar. */
  function setInput() {
    var c = { nome: ["text", "name", "Seu nome"], negocio: ["text", "organization", "Nome da empresa e o que ela vende"],
      numero: ["tel", "tel", "(21) 99999-0000"], necessidade: ["text", "off", "O que você precisa"] }[step] ||
      ["text", "off", "Escreva do seu jeito"];
    input.type = c[0]; input.setAttribute("autocomplete", c[1]); input.placeholder = c[2];
    if (step === "numero") input.setAttribute("inputmode", "tel"); else input.removeAttribute("inputmode");
    input.setAttribute("aria-label", STEP_LABELS[step] || "Sua mensagem");
  }
  function clearChoices() {
    Array.prototype.forEach.call(messages.querySelectorAll(".lobo-chat__choices"), function (b) { b.remove(); });
  }
  function choices(labels, onPick) {
    if (!labels || !labels.length) return false;
    var box = document.createElement("div");
    box.className = "lobo-chat__choices";
    labels.forEach(function (label) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "lobo-chat__choice"; b.textContent = label;
      b.addEventListener("click", function () {
        if (busy) return;
        clearChoices(); add(label, "user"); onPick(label);
      });
      box.appendChild(b);
    });
    messages.appendChild(box); scroll();
    return box;
  }
  /* Uma pergunta por vez, com digitacao curta e contida. O indicador e
     decorativo para o leitor de tela; a mensagem e que e anunciada. */
  function say(text, after) {
    busy = true;
    var t = document.createElement("div");
    t.className = "lobo-chat__typing";
    t.setAttribute("aria-hidden", "true");
    t.innerHTML = "<i></i><i></i><i></i>";
    messages.appendChild(t); scroll();
    window.setTimeout(function () {
      t.remove(); busy = false; add(text);
      if (after) after();
    }, 340);
  }
  /* Foco programatico em escolha so para quem navega de teclado: no toque
     e no mouse o anel forte parecia escolha ja selecionada. Sem teclado, o
     foco fica no dialogo; campo de texto continua recebendo foco. */
  document.addEventListener("keydown", function (e) { if (e.key === "Tab") keyboard = true; });
  document.addEventListener("pointerdown", function () { keyboard = false; });
  function focusChoicesOrInput(box) {
    var el = box ? (keyboard ? box.querySelector("button") : chat) : (!input.disabled ? input : chat.querySelector(".lobo-chat__close"));
    if (el) { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } }
  }

  function intent() { return INTENTS[data.intencao] || INTENTS.outra; }
  /* Dois começos, um fim só. O ícone do WhatsApp vai direto ao contato,
     nome, empresa, número e necessidade; "Conversar com a Lobo" continua
     a assistente interativa e converge para os mesmos dados, sem repetir
     o que a pessoa já disse. O número é obrigatório nos dois, porque é
     ele que deixa o Gabriel responder para a pessoa certa. */
  function missing() {
    if (mode === "contato") {
      if (!data.nome) return "nome";
      if (!data.negocio) return "negocio";
      if (!data.numero) return "numero";
      if (!data.objetivo) return "necessidade";
    } else {
      if (!data.intencao) return "intencao";
      if (!data.contexto) return "contexto";
      if (!data.negocio) return "negocio";
      if (!data.nome) return "nome";
      if (!data.proximoPasso) return "proximoPasso";
      if (!data.numero) return "numero";
    }
    if (data.consentimento !== true) return "consentimento";
    return "resumo";
  }
  function summaryText() {
    var l = ["Confira antes de enviar:", "• Nome: " + data.nome, "• Empresa: " + data.negocio,
      "• Número de WhatsApp: " + data.numero, "• Necessidade: " + data.objetivo];
    if (data.contexto) l.push("• Seu momento: " + data.contexto);
    if (data.proximoPasso) l.push("• Próximo passo: " + data.proximoPasso);
    l.push("• Página de origem: " + data.pagina);
    return l.join("\n");
  }

  function serviceChoices(onPick) {
    return choices(Object.keys(INTENTS).map(function (k) { return INTENTS[k].label; }), function (label) {
      onPick(Object.keys(INTENTS).filter(function (k) { return INTENTS[k].label === label; })[0]);
    });
  }
  function ask(prefix) {
    step = correcting ? step : missing();
    setProgress(); setInput();
    var p = prefix ? prefix + " " : "";
    if (mode === "contato" && !greeted) {
      greeted = true;
      p += greeting() + "! Eu sou a assistente virtual da Lobo. Recolho nome, empresa, número e necessidade, monto a mensagem completa e você confirma o envio no WhatsApp do Gabriel. O site não envia nada sozinho. ";
    }
    if (step === "intencao") {
      var abertura = greeted ? "Me conta o que você procura, tocando numa opção ou escrevendo do seu jeito."
        : greeting() + "! Eu sou a assistente virtual da Lobo. Toque no que você procura ou escreva do seu jeito, que eu entendo e não te faço repetir nada.";
      greeted = true;
      say(p + abertura, function () {
        focusChoicesOrInput(serviceChoices(function (key) { setIntent(key, ""); }));
      });
    } else if (step === "contexto") {
      var q = data.intencao === "outra" && data.objetivo && data.objetivo !== "Conversar sobre o meu negócio" ? "E o que está travando isso hoje?" : intent().question;
      say(p + q, function () {
        focusChoicesOrInput(choices(intent().choices, function (label) { data.contexto = label; ask("Entendi, isso muda a ordem do trabalho."); }));
      });
    } else if (step === "nome") {
      say(p + "Qual é o seu nome?", function () { focusChoicesOrInput(null); });
    } else if (step === "negocio") {
      say(p + (mode === "contato" ? "Qual é a sua empresa e o que ela vende?" : "Qual é o seu negócio e o que vocês vendem? Pode escrever curto, do seu jeito."), function () { focusChoicesOrInput(null); });
    } else if (step === "numero") {
      say(p + "Qual é o seu número de WhatsApp, com DDD? É para o Gabriel responder para você, por exemplo (21) 99999-0000. Se preferir, pode pular.", function () {
        focusChoicesOrInput(choices(["Prefiro não informar agora"], function () {
          data.numero = "Não informado";
          ask("Sem problema. Só para ser transparente: se você enviar a mensagem pelo seu WhatsApp, o Gabriel verá o número de origem por lá.");
        }));
      });
    } else if (step === "necessidade") {
      say(p + "O que você precisa? Toque num serviço ou escreva com as suas palavras.", function () {
        focusChoicesOrInput(serviceChoices(function (key) {
          if (key === "outra") return say("Sem problema. Escreve aqui embaixo o que você precisa, do seu jeito.", function () { focusChoicesOrInput(null); });
          data.intencao = data.intencao || key;
          data.objetivo = INTENTS[key].objetivo;
          ask("Anotado.");
        }));
      });
    } else if (step === "proximoPasso") {
      say(p + (p ? "" : "Prazer, " + data.nome.split(" ")[0] + ". ") + "Qual próximo passo faz mais sentido para você?", function () {
        focusChoicesOrInput(choices(intent().next, function (label) { data.proximoPasso = label; ask("Fechado."); }));
      });
    } else if (step === "consentimento") {
      say(p + "Você autoriza eu montar a mensagem com nome, empresa, número e necessidade para o Gabriel? Nada fica salvo no site e nada é enviado sozinho: você confere o resumo e confirma no WhatsApp.", function () {
        focusChoicesOrInput(choices(["Autorizo montar a mensagem", "Não autorizo"], function (label) {
          if (label === "Autorizo montar a mensagem") { data.consentimento = true; return ask(); }
          declineConsent();
        }));
      });
    } else {
      say((prefix ? prefix + "\n\n" : "") + summaryText() + "\n\nEstá certo assim? Você pode corrigir qualquer campo antes de enviar.", function () {
        focusChoicesOrInput(choices(["Está certo, seguir", "Corrigir algo", "Recomeçar"], function (label) {
          if (label === "Recomeçar") return restart();
          if (label === "Corrigir algo") return askCorrection();
          finish();
        }));
      });
    }
  }
  function declineConsent() {
    data.consentimento = false; step = "consentimento"; setProgress(); setInput();
    say("Tudo bem, eu não monto nem envio nada, e os dados ficam só nesta conversa. Se mudar de ideia, é só autorizar aqui.", function () {
      focusChoicesOrInput(choices(["Autorizo montar a mensagem", "Recomeçar"], function (label) {
        if (label === "Recomeçar") return restart();
        data.consentimento = true; ask();
      }));
    });
  }
  function askCorrection() {
    step = "resumo"; setProgress();
    var fields = [["Nome", "nome"], ["Empresa", "negocio"], ["Número de WhatsApp", "numero"], ["Necessidade", "necessidade"]];
    if (data.contexto) fields.push(["Meu momento", "contexto"]);
    if (data.proximoPasso) fields.push(["Próximo passo", "proximoPasso"]);
    say("Claro. O que você quer corrigir?", function () {
      focusChoicesOrInput(choices(fields.map(function (f) { return f[0]; }), function (label) {
        correcting = fields.filter(function (f) { return f[0] === label; })[0][1];
        if (correcting === "proximoPasso") {
          say("Qual próximo passo você prefere?", function () {
            focusChoicesOrInput(choices(intent().next, function (l) { data.proximoPasso = l; correcting = ""; step = "resumo"; ask("Corrigido."); }));
          });
        } else if (correcting === "necessidade") {
          say("Toque num serviço ou escreve a necessidade certa aqui embaixo.", function () {
            focusChoicesOrInput(serviceChoices(function (key) {
              if (key === "outra") return say("Escreve a necessidade certa aqui embaixo.", function () { focusChoicesOrInput(null); });
              data.objetivo = INTENTS[key].objetivo; correcting = ""; step = "resumo"; ask("Corrigido.");
            }));
          });
        } else promptCorrection("");
      }));
    });
  }
  function promptCorrection(prefix) {
    step = correcting === "numero" ? "numero" : "resumo"; setInput();
    say((prefix ? prefix + " " : "") + "Escreve o certo aqui embaixo que eu troco na hora" + (correcting === "numero" ? ", com DDD, por exemplo (21) 99999-0000" : "") + ".", function () { focusChoicesOrInput(null); });
  }
  function setIntent(key, objetivoLivre, extra) {
    data.intencao = key;
    data.objetivo = INTENTS[key].objetivo || objetivoLivre || "Conversar sobre o meu negócio";
    ask(extra || INTENTS[key].reply);
  }
  function restart() {
    reset();
    ask();
  }
  chat.querySelector(".lobo-chat__restart").addEventListener("click", function () { if (!busy) restart(); });

  function waSummary() {
    var l = ["Olá, Gabriel! Vim pelo site da Lobo e quero conversar.", "Nome: " + data.nome,
      "Empresa: " + data.negocio, "Meu número de WhatsApp: " + data.numero,
      "Necessidade: " + data.objetivo];
    if (data.contexto) l.push("Meu momento: " + data.contexto);
    if (data.proximoPasso) l.push("Próximo passo: " + data.proximoPasso);
    l.push("Página de origem: " + data.pagina);
    if (origemTexto()) l.push(origemTexto());
    return l.join("\n");
  }
  function finish() {
    finished = true; busy = false; setProgress();
    input.disabled = true; sendButton.disabled = true; form.hidden = true;
    say("Pronto, e nada ficou salvo no site. O botão abaixo abre o WhatsApp do Gabriel, 21 97971-6810, com nome, empresa, número, necessidade e página de origem já preenchidos. O site não envia sozinho: você confere e confirma o envio lá no WhatsApp.", function () {
      var box = document.createElement("div");
      box.className = "lobo-chat__choices";
      var wa = document.createElement("a");
      wa.className = "lobo-chat__action";
      wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(waSummary());
      wa.target = "_blank"; wa.rel = "noopener";
      wa.setAttribute("data-cta", "assistente-whatsapp");
      wa.innerHTML = '<span class="lobo-whatsapp__icon">' + WA_ICON + "</span><span>Enviar para o Gabriel no WhatsApp</span>";
      wa.addEventListener("click", function () { track("generate_lead", "assistente-whatsapp"); track("whatsapp_click", "assistente-whatsapp"); });
      var again = document.createElement("button");
      again.type = "button"; again.className = "lobo-chat__choice"; again.textContent = "Começar outra conversa";
      again.addEventListener("click", restart);
      box.appendChild(wa); box.appendChild(again);
      messages.appendChild(box); scroll();
      try { wa.focus({ preventScroll: true }); } catch (e) { wa.focus(); }
    });
  }
  var INTENT_WORDS = [
    ["planos", /plano|diagnostico|pacote|mensalidade/],
    ["automacao", /automa|\bcrm\b|sistema|chatbot|atendimento automatico|funil/],
    ["trafego", /trafego|anuncio|\bads\b|impulsion|patrocinad/],
    ["branding", /branding|identidade visual|\blogo\b|logotipo|posicionamento|\bmarca\b|tom de voz/],
    ["google", /\bseo\b|google|busca organica|indexa|nao apareco|aparecer na busca/],
    ["site", /\bsite\b|landing|loja virtual|e-?commerce|pagina de vendas|demonstra/],
    ["instagram", /instagram|conteudo|redes sociais|social media|perfil|post/]
  ];
  /* Negacao antes da palavra-chave: "quero o Google, mas sem anuncio" nao
     e trafego e "nao quero CRM, quero um site" nao e automacao. O trecho
     negado vai ate a virgula, o "mas" ou o proximo "quero". */
  function detectIntent(v) {
    var excluded = {}, m, re = /\b(?:nao (?:quero|preciso|busco|gostaria|curto)|sem|nada de|dispenso|evitar|longe de)\b/g;
    while ((m = re.exec(v))) {
      var seg = v.slice(m.index + m[0].length).split(/[,;]|\bmas\b|\bquero\b|\bpreciso\b/)[0];
      INTENT_WORDS.forEach(function (w) { if (w[1].test(seg)) excluded[w[0]] = true; });
    }
    for (var i = 0; i < INTENT_WORDS.length; i++)
      if (!excluded[INTENT_WORDS[i][0]] && INTENT_WORDS[i][1].test(v)) return INTENT_WORDS[i][0];
    return "";
  }
  /* Numero brasileiro com validacao leve: aceita +55, DDD entre parenteses,
     espacos, ponto e hifen, celular de 11 digitos comecando em 9 e fixo de
     10. Devolve formatado, ou vazio quando nao parece um numero com DDD. */
  function normalizePhone(value) {
    var d = String(value || "").replace(/\D/g, "");
    if (d.length > 11 && d.slice(0, 2) === "55") d = d.slice(2);
    if ((d.length === 11 || d.length === 12) && d[0] === "0") d = d.slice(1);
    if ("11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99".split(" ").indexOf(d.slice(0, 2)) < 0) return "";
    if (d.length === 11 && d[2] === "9") return "(" + d.slice(0, 2) + ") " + d.slice(2, 7) + "-" + d.slice(7);
    if (d.length === 10 && /[2-9]/.test(d[2])) return "(" + d.slice(0, 2) + ") " + d.slice(2, 6) + "-" + d.slice(6);
    return "";
  }
  /* Lembra o que a pessoa ja disse no texto livre, para nao perguntar de novo. */
  function harvest(value) {
    if (!data.nome) {
      var n = value.match(/(?:me chamo|meu nome (?:é|e)|aqui (?:é|e) (?:o|a)|aqui quem fala (?:é|e) (?:o|a)?|eu sou (?:o|a)|sou (?:o|a))\s+([A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+){0,5})/i)
        || value.match(/\bsou\s+([A-ZÀ-Ý][a-zà-ÿ]+(?:\s+[A-ZÀ-Ý][a-zà-ÿ]+){0,5})/);
      /* "sou a unica pessoa no atendimento" nao e nome de ninguem. */
      if (n && !/^(dono|dona|de|do|da|socio|sócia|sócio|proprietario|proprietário|proprietaria|proprietária|única|unica|único|unico|pessoa|responsável|responsavel|primeira|primeiro|mesma|mesmo|nova|novo|quem|que|mais|gerente|atendente|vendedora|vendedor)$/i.test(n[1].split(" ")[0]))
        data.nome = n[1].replace(/\s+(?:e|que)\s+(?:quero|queria|preciso|busco|gostaria|tenho|trabalho|sou|vendo).*$/i, "").replace(/\s+(?:quero|preciso|busco|gostaria).*$/i, "").replace(/\s+(e|da|do|de|dono|dona)$/i, "").trim();
    }
    if (!data.numero) {
      var tel = value.match(/(?:\+?55[\s.-]?)?\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/);
      if (tel) data.numero = normalizePhone(tel[0]);
    }
    if (data.negocio) return;
    /* Nome proprio antes do que vende fica inteiro: "Loja da Maria, vendo
       roupas femininas" nao vira so "roupas femininas". */
    var named = value.match(/^([A-ZÀ-Ý][^.,;!?]{1,60}),\s*(?:vendo|vendemos|faço|faco|fazemos)\s+([^.,;!?]+)/);
    if (named && !/^(quero|preciso|tenho|oi|ola|olá|bom|boa)\b/i.test(named[1])) {
      data.negocio = (named[1].trim() + ", " + named[2].replace(/\s+(?:e|que)\s+(?:quero|preciso|busco|gostaria).*$/i, "").trim());
      return;
    }
    var empresa = value.match(/(?:minha empresa|a empresa|empresa|meu negócio|meu negocio)\s*(?:é|e|:)\s*([^.,;!?]+)/i);
    if (empresa && empresa[1].trim().length >= 2) { data.negocio = empresa[1].trim(); return; }
    var b = value.match(/(?:sou|eu sou|a gente (?:é|e))\s+(?:o|a)?\s*(?:dono|dona|sócio|sócia|socio|socia|proprietário|proprietária|proprietario|proprietaria)\s+(?:de|do|da)\s+(?:uma|um|o|a)?\s*([^.,;!?]+)/i)
      || value.match(/(?:meu negócio (?:é|e)|meu negocio (?:é|e)|minha empresa (?:é|e)|tenho|temos|somos|trabalho (?:com|numa|num|em)|atuo com|abri|montei)\s+(?:uma|um)?\s*([^.,;!?]+)/i)
      || value.match(/\b(?:vendo|vendemos|faço|faco|fazemos)\s+([^.,;!?]+)/i);
    if (!b) return;
    var negocio = b[1]
      .replace(/\s+(?:e|que)\s+(?:quero|queria|preciso|precisando|estou precisando|busco|gostaria|me chamo|não|nao|nunca|ninguém|ninguem|vende|precisa|quer).*$/i, "")
      .replace(/\s+(?:me chamo|meu nome).*$/i, "")
      .replace(/^(?:uma|um)\s+/i, "").trim();
    /* So colhe quando sobra um negocio de verdade, nao uma palavra solta
       de outra frase como "tenho duvida" ou "faco questao". */
    if (negocio.length >= 3 && !/^(dúvida|duvida|interesse|questão|questao|certeza|pressa|site|instagram|perfil|isso|uma dúvida)/i.test(negocio))
      data.negocio = negocio;
  }
  function knowledge(v) {
    if (/\bvoce\b[^?]{0,20}\b(humana|humano|pessoa|robo|ia|inteligencia artificial)\b|^(humana|humano|robo)\b/.test(v)) return "Não, eu não sou humana. Sou a assistente virtual da Lobo, com inteligência artificial para tirar dúvidas de marketing, sem inventar preço, prazo ou resultado. Quem continua com você no WhatsApp é o Gabriel, pessoa de verdade.";
    if (/mentori|curso|aula|aprender|ensina|treinamento|capacita/.test(v)) return "Tem sim! A Lobo faz mentorias online, individuais, em grupo ou para equipes: Claude, Codex e programação com IA, IA open source, automação com IA, marketing digital, tráfego pago e Instagram. Todas estão em agencialoboco.com.br/mentorias, e o valor o Gabriel passa conforme o formato.";
    if (/prazo|quando fica|demora|em quanto tempo/.test(v)) return "O prazo depende do escopo, então eu não vou chutar uma data aqui. O Gabriel confirma com você depois de entender o que precisa entrar.";
    if (/primeira posicao|primeiro lugar|garantia de|garantem|prometem resultado|quantas vendas/.test(v)) return "A gente não promete primeira posição no Google nem número de venda. Entrega a base encontrável, rápida e clara, e diz o que depende de conteúdo, perfil local e demanda.";
    if (/\bcase|cases|depoimento|clientes de voces|quem ja contratou|avaliacoes/.test(v)) return "Só publicamos cliente, depoimento e resultado com autorização e prova, então eu não vou inventar nenhum aqui. Enquanto isso, você avalia o processo, a demonstração gratuita e o projeto próprio rotulado, que é este site.";
    if (/quanto|preco|valor|custa|investimento|orcamento|mensalidade/.test(v)) {
      var marca = /branding|identidade|\blogo\b|logotipo|\bmarca\b/.test(v);
      var busca = (/\bseo\b|google|aparecer na busca/.test(v) && !/\bads\b|anuncio|trafego/.test(v));
      var pagina = /\bsite\b|demonstra|landing/.test(v);
      if (!marca && !busca && !pagina) {
        marca = data.intencao === "branding"; busca = data.intencao === "google"; pagina = data.intencao === "site";
      }
      var partes = [];
      if (marca) partes.push("Perfeito, já irei lhe passar. Branding não tem preço publicado aqui: o Gabriel avalia posicionamento, identidade e aplicações e passa o valor exato, sem faixa chutada por mim.");
      if (busca) partes.push((partes.length ? "" : "Perfeito, já irei lhe passar. ") + "Presença no Google também não tem preço publicado; o SEO básico entra no escopo do site, com títulos, descrições, URLs limpas, sitemap e dados estruturados verdadeiros, e o trabalho contínuo o Gabriel avalia no diagnóstico.");
      if (pagina) partes.push("A demonstração do site é gratuita e sem compromisso. Se gostar e seguir, o site fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo que você escolher.");
      if (partes.length) return partes.join(" ");
      if (/automa|\bcrm\b|trafego|anuncio|instagram|conteudo|sistema|chatbot/.test(v) && !/plano|mensal|pacote/.test(v)) return "Perfeito, já irei lhe passar. O Gabriel avalia o escopo e passa o valor exato, sem faixa chutada por mim.";
      if (/plano|mensal|pacote/.test(v) || data.intencao === "planos") return "Os planos publicados são Básico R$ 1.500/mês, Plus R$ 3.600/mês e Premium R$ 7.500/mês, com a verba de mídia separada.";
      return "Aqui na conversa eu confirmo estes valores: demonstração do site gratuita e, se seguir, site entre R$700 e R$1.600 em 10x; planos Básico R$ 1.500/mês, Plus R$ 3.600/mês e Premium R$ 7.500/mês, com a verba de mídia separada. Qualquer outro escopo, perfeito, já irei lhe passar: o Gabriel avalia e passa o valor exato, sem faixa chutada por mim.";
    }
    if (/parcel|desconto|forma de pagamento|como (eu )?pago/.test(v)) return "O site, de R$700 a R$1.600, é parcelado em 10x. Outras condições o Gabriel confirma no escopo, sem eu prometer por ele.";
    if (/dominio/.test(v)) return "Você só paga o domínio depois, se ficar com o site. A demonstração antes disso é gratuita e sem vínculo comercial.";
    if (/registro|inpi|registrar/.test(v)) return "Criar a identidade não garante registro nem substitui busca e acompanhamento jurídico. Se o registro no INPI for necessário, isso é dito antes e tratado por quem responde por essa parte, sem promessa nossa de aprovação.";
    if (/branding|identidade visual|\blogo\b|logotipo|posicionamento/.test(v)) return "Branding aqui é a decisão de quem a empresa atende, qual problema resolve melhor e como isso aparece igual no site, no Instagram e na conversa de venda, com mensagem central, tom de voz e direção de identidade aplicada às peças reais.";
    if ((/\bseo\b|google|busca organica|indexa/.test(v)) && !/\bads\b|anuncio|trafego/.test(v)) return "Presença no Google começa pela base: site que o Google consegue ler, título e descrição próprios por página, páginas de serviço claras, informações locais consistentes entre site e perfil da empresa, e caminho curto até o contato. Publicar hoje não garante aparecer hoje, e ninguém sério promete posição nem data.";
    if (/demonstra/.test(v)) return "A demonstração do site é gratuita, sem pagamento e sem vínculo comercial: você vê como ficaria e só decide depois. Se não seguir com o trabalho, ela sai do ar.";
    if (/reuniao|ligacao|chamada|falar com (o )?gabriel|humano|pessoa de verdade/.test(v)) return "Pode sim, e é para isso que eu existo: recolho o seu contexto em poucas perguntas e no final você chama o Gabriel no WhatsApp, 21 97971-6810, sem explicar tudo de novo. O botão verde do site faz o mesmo caminho curto, nome, empresa, número e necessidade.";
    if (/whatsapp de voces|numero de voces|telefone/.test(v)) return "O WhatsApp do Gabriel é 21 97971-6810. O botão verde do site recolhe nome, empresa, número e necessidade e deixa a mensagem pronta para você confirmar lá.";
    if (/instagram de voces|arroba|perfil de voces/.test(v)) return "O Instagram da agência é @agencialobo.co.";
    if (/onde (fica|voces|é|e)|endereco|rio de janeiro/.test(v)) return "A Agência Lobo & Co é do Gabriel, no Rio de Janeiro, e atende negócio local e empresa que vende com processo.";
    if (/servico|voces fazem|o que voces|como funciona|quem (sao|e a lobo|é a lobo)/.test(v)) return "A Lobo faz sites, automação de marketing, CRM, sistemas, Instagram com conteúdo e gestão, tráfego pago, branding e presença no Google, com a automação como especialidade da casa.";
    return "";
  }
  /* Pergunta e pergunta em qualquer passo, tambem no de negocio e no de
     nome: nunca vira campo. Com interrogacao, ou comecando como pergunta
     de verdade, sem confundir "quando posto ninguem curte" com duvida. */
  function looksLikeQuestion(value, v) {
    if (/\?/.test(value)) return true;
    if (/^(quanto|quantos|quantas|qual|quais|onde|quem|por que|o que|voces|posso|da pra|e possivel|preciso saber|queria saber|gostaria de saber)\b/.test(v)) return true;
    if (/^(como (funciona|voces|e|faz|faco|posso|consigo|comeco|comeca)|quando (fica|voces|da|posso|comeca|entrega|termina)|tem (como|case|depoimento|desconto|prazo|preco|garantia)|me (fala|diz|conta|passa))\b/.test(v)) return true;
    if (/\bduvidas?\b/.test(v)) return true;
    if (/^(e\s+)?(o\s+)?(preco|valor|prazo|custo|orcamento)[?!. ]*$/.test(v)) return true;
    if (/\b(custa quanto|sai quanto|fica quanto|quanto sai)\b/.test(v)) return true;
    return /\b(quanto custa|qual o preco|qual o valor|qual o prazo|preco do|preco da|precos|valores|valor do|valor da|como funciona|voces fazem|voces tem|tem case|parcelam|orcamento)\b/.test(v);
  }
  function cleanName(value) {
    return value.replace(/^(meu nome (é|e)|me chamo|eu sou|sou o|sou a|sou)\s+/i, "").replace(/[.!]+$/, "").trim();
  }
  function validName(value) { return (value.match(/[A-Za-zÀ-ÿ]/g) || []).length >= 2; }
  var PHONE_ERROR = "Esse número não parece completo. Escreve o seu WhatsApp com DDD, por exemplo (21) 99999-0000. Nada do que você já disse se perde.";
  /* IA opcional so para duvida que as regras nao conhecem. Telefone e
     e-mail sao removidos tambem no servidor; qualquer falha volta ao
     roteiro atual, sem travar o fluxo de lead. */
  function askAI(value, fallback) {
    busy = true;
    /* Indicador de digitacao enquanto a IA pensa, para a tela nao parecer travada. */
    var pensando = document.createElement("div");
    pensando.className = "lobo-chat__typing lobo-chat__typing--ia";
    pensando.setAttribute("role", "status");
    pensando.innerHTML = "<i></i><i></i><i></i><span class=\"lobo-chat__sr\">Pensando na resposta</span>";
    messages.appendChild(pensando); scroll();
    var done = function (texto) {
      if (pensando.parentNode) pensando.remove();
      busy = false;
      /* ask() ja mostra a digitacao curta; a resposta entra e o roteiro segue. */
      ask(texto || fallback);
    };
    if (!window.fetch) return done("");
    var ctrl = window.AbortController ? new AbortController() : null;
    var timer = window.setTimeout(function () { if (ctrl) ctrl.abort(); }, 15000);
    fetch("/api/ia", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pergunta: String(value).slice(0, 500), historico: historico.slice(-6) }), signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (r) { window.clearTimeout(timer); done(r && r.resposta); })
      .catch(function () { window.clearTimeout(timer); done(""); });
  }
  function answer(value) {
    value = String(value || "").trim();
    if (!value || finished || busy) return;
    clearChoices(); add(value, "user");
    var v = normalize(value);
    if (/^(recomecar|comecar de novo|reiniciar)$/.test(v)) return restart();
    if (!correcting && /^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai|tudo bem)[?!. ]*$/.test(v)) return ask(greeting() + "! Que bom te ver por aqui.");
    var known = knowledge(v);
    var isQuestion = looksLikeQuestion(value, v);
    var reply = known || "Essa eu não tenho confirmada aqui, e não vou chutar. O Gabriel te responde com certeza na conversa; eu recolho o seu contexto para você não explicar tudo de novo.";
    if (correcting) {
      if (/^(cancelar|voltar|deixa|esquece)[!. ]*$/.test(v)) { correcting = ""; step = "resumo"; return ask("Sem problema, ficou como estava."); }
      if (isQuestion) return promptCorrection(reply);
      if (correcting === "numero") {
        var tel = normalizePhone(value);
        if (!tel) return say(PHONE_ERROR, function () { focusChoicesOrInput(null); });
        data.numero = tel;
      } else if (correcting === "nome") {
        if (!validName(cleanName(value))) return say("Escreve o seu nome, por favor, para o Gabriel já te responder pelo nome.", function () { focusChoicesOrInput(null); });
        data.nome = cleanName(value);
      } else if (correcting === "necessidade") data.objetivo = value;
      else data[correcting] = value;
      correcting = ""; step = "resumo"; return ask("Corrigido.");
    }
    /* Pergunta em qualquer passo, empresa e nome incluidos: responde o que
       e verdade, ou admite o que nao sabe, e volta para a mesma pergunta
       sem gravar a duvida como campo e sem repetir a saudacao. */
    if (isQuestion && !known && step !== "numero" && step !== "consentimento") return askAI(value, reply);
    if (isQuestion && step !== "intencao" && step !== "numero") return ask(reply);
    if (step === "consentimento") {
      if (/nao tem problema|sem problema|pode sim|com certeza/.test(v)) { data.consentimento = true; return ask(); }
      if (/\b(nao|nunca|prefiro nao)\b/.test(v)) return declineConsent();
      if (/autorizo|pode|sim|ok|claro|manda/.test(v)) { data.consentimento = true; return ask(); }
      return ask("Só para não montar nada sem você querer.");
    }
    harvest(value);
    if (step === "intencao") {
      var key = detectIntent(v);
      if (key && !/\bduvidas?\b/.test(v)) return setIntent(key, "", isQuestion ? reply : "");
      if (isQuestion) return ask(reply);
      data.intencao = "outra"; data.objetivo = value; data.contexto = "";
      return ask("Anotado com as suas palavras.");
    }
    if (step === "contexto") { data.contexto = value; return ask("Entendi."); }
    if (step === "nome") {
      if (!data.nome) {
        if (!validName(cleanName(value))) return say("Escreve o seu nome, por favor, para o Gabriel já te responder pelo nome.", function () { focusChoicesOrInput(null); });
        data.nome = cleanName(value);
      }
      return ask(mode === "contato" ? "Prazer, " + data.nome.split(" ")[0] + "." : "");
    }
    if (step === "negocio") {
      if (!data.negocio) {
        if (value.length < 2) return say("Escreve o nome da empresa e o que ela vende, pode ser curto.", function () { focusChoicesOrInput(null); });
        data.negocio = value;
      }
      return ask("Boa, já imagino o caminho.");
    }
    if (step === "numero") {
      if (/\b(nao quero|prefiro nao|nao vou passar|nao informo|sem numero|pular)\b/.test(v)) {
        data.numero = "Não informado";
        return ask("Sem problema. Só para ser transparente: se você enviar pelo seu WhatsApp, o Gabriel verá o número de origem por lá.");
      }
      var numero = normalizePhone(value) || data.numero;
      if (!numero) return ask(isQuestion ? reply + " " + PHONE_ERROR : PHONE_ERROR);
      data.numero = numero; return ask("Anotado.");
    }
    if (step === "necessidade") {
      data.intencao = data.intencao || detectIntent(v);
      data.objetivo = value;
      return ask("Anotado com as suas palavras.");
    }
    if (step === "proximoPasso") { data.proximoPasso = value; return ask("Fechado."); }
    /* Resumo em texto livre: sim segue, corrigir abre a correcao. */
    if (/corrig|errado|mudar|trocar/.test(v)) return askCorrection();
    if (/^(sim|certo|esta certo|ta certo|seguir|pode|ok|isso|enviar)/.test(v)) return finish();
    ask();
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var value = input.value; input.value = ""; answer(value);
  });

  var lastFocus = null, inertEls = [];
  function setInert(on) {
    if (on) {
      inertEls = Array.prototype.filter.call(document.querySelectorAll("body > header, body > main, body > footer"), function (el) { return "inert" in el; });
      inertEls.forEach(function (el) { el.inert = true; });
    } else { inertEls.forEach(function (el) { el.inert = false; }); inertEls = []; }
  }
  function closeChat() {
    chat.classList.remove("is-open"); chat.hidden = true;
    actions.classList.remove("is-hidden"); setInert(false);
    if (!getConsent() && banner.parentNode) banner.classList.add("is-open");
    (lastFocus && lastFocus !== document.body ? lastFocus : launcher).focus();
  }
  /* Uma porta so. Icone do WhatsApp, botoes de WhatsApp da pagina e o
     formulario entram no fluxo de contato com o que ja se sabe; o botao da
     assistente abre a conversa interativa. Quem ja esta no meio nao repete
     nada: o icone so encurta o caminho para os dados que faltam. */
  function openChat(wanted, prefill) {
    lastFocus = document.activeElement;
    banner.classList.remove("is-open");
    actions.classList.add("is-hidden");
    chat.hidden = false; chat.classList.add("is-open"); setInert(true); track("lobo_chat_open");
    if (prefill && !finished) {
      ["nome", "negocio", "numero", "objetivo", "contexto"].forEach(function (k) {
        if (prefill[k] && !data[k]) data[k] = prefill[k];
      });
    }
    if (!started) { started = true; mode = wanted || "assistente"; step = missing(); return ask(); }
    if (!finished && wanted === "contato" && mode !== "contato") {
      mode = "contato"; correcting = ""; clearChoices();
      return ask("Vamos direto ao contato, sem repetir o que você já disse.");
    }
    if (!input.disabled) input.focus();
    else chat.querySelector(".lobo-chat__close").focus();
  }
  launcher.addEventListener("click", function () { openChat("assistente"); });
  Array.prototype.forEach.call(document.querySelectorAll('a[href*="wa.me/"]'), function (a) {
    if (a === waLink) return;
    a.addEventListener("click", function (e) {
      if (a.hasAttribute("data-wa-direto") || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      var text = "";
      try { text = new URL(a.href).searchParams.get("text") || ""; } catch (err) {}
      text = text.replace(/^Olá[!,.]?\s*/i, "").trim();
      track("whatsapp_contato_open", a.getAttribute("data-cta") || "whatsapp-pagina");
      openChat("contato", text ? { objetivo: text } : null);
    });
  });
  /* Paginas de campanha (anuncio pago): o botao abre o WhatsApp DIRETO,
     sem perguntas antes. Cada pergunta a mais derruba conversao de quem
     veio do anuncio. A origem do anuncio entra no fim da mensagem. */
  var ehCampanha = true; /* Todo o site: WhatsApp direto, sem perguntas antes. */
  Array.prototype.forEach.call(document.querySelectorAll('a[href*="wa.me/"]'), function (a) {
    if (ehCampanha && a !== waLink) a.setAttribute("data-wa-direto", "");
    if (!a.hasAttribute("data-wa-direto")) return;
    a.addEventListener("click", function () {
      try {
        var u = new URL(a.href), txt = u.searchParams.get("text") || "", ori = origemTexto();
        if (ori && txt.indexOf("Origem:") < 0) { u.searchParams.set("text", (txt ? txt + "\n\n" : "") + ori); a.href = u.toString(); }
      } catch (e) {}
      track("generate_lead", a.getAttribute("data-cta") || "whatsapp-direto");
      track("whatsapp_click", a.getAttribute("data-cta") || "whatsapp-direto");
    });
  });
  window.LOBO_CONTATO = function (prefill) { openChat("contato", prefill); };
  chat.querySelector(".lobo-chat__close").addEventListener("click", closeChat);
  chat.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { e.preventDefault(); closeChat(); return; }
    if (e.key !== "Tab") return;
    var f = Array.prototype.filter.call(chat.querySelectorAll("button, input, a[href]"), function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
})();
