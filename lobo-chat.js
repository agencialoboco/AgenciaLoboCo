(function () {
  "use strict";
  var cfg = window.LOBO_CONFIG || {};
  var WA = cfg.whatsapp || "5521979716810";
  var endpoint = cfg.leadEndpoint || "/api/lead";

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
  function getConsent() {
    var v = getCookie("lobo_consent");
    if (v) return v;
    try { return localStorage.getItem("lobo_consent") || ""; } catch (e) { return ""; }
  }
  function setConsent(v) {
    setCookie("lobo_consent", v, 180);
    try { localStorage.setItem("lobo_consent", v); } catch (e) {}
  }
  function loadAnalytics() {
    var id = String(cfg.googleTagManagerId || "").trim();
    if (getConsent() !== "analytics" || !/^GTM-[A-Z0-9]{6,}$/i.test(id) || window.__loboGtmLoaded) return;
    window.__loboGtmLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }
  function track(name, ctaId) {
    if (window.__loboGtmLoaded && getConsent() === "analytics") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name, cta_id: ctaId || "", page_path: location.pathname });
    }
  }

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
    setConsent("analytics"); banner.classList.remove("is-open"); loadAnalytics();
  });
  banner.querySelector(".lobo-cookies__no").addEventListener("click", function () {
    setConsent("necessary"); banner.classList.remove("is-open");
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
  waLink.setAttribute("aria-label", "Chamar o Gabriel no WhatsApp, 21 97971 6810");
  waLink.innerHTML = '<span class="lobo-whatsapp__icon">' + WA_ICON + "</span><span>WhatsApp</span>";
  waLink.addEventListener("click", function () { track("whatsapp_click", "whatsapp-fixo"); });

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
    "<p>Assistente virtual, não uma pessoa. Poucas perguntas, sem repetir nada.</p>" +
    '<div class="lobo-chat__progress"><span class="lobo-chat__step"></span><span class="lobo-chat__bar" aria-hidden="true"><i></i></span>' +
    '<button type="button" class="lobo-chat__restart">Recomeçar</button></div>' +
    '<button type="button" class="lobo-chat__close" aria-label="Fechar a assistente">×</button></header>' +
    '<div class="lobo-chat__messages" aria-live="polite" aria-label="Conversa"></div>' +
    '<form class="lobo-chat__form"><input name="mensagem" autocomplete="off" maxlength="800" placeholder="Escreva do seu jeito" aria-label="Sua mensagem">' +
    '<button class="lobo-chat__send" type="submit">Enviar</button></form>';
  document.body.appendChild(chat);
  var messages = chat.querySelector(".lobo-chat__messages");
  var form = chat.querySelector("form");
  var input = form.querySelector("input");
  var sendButton = form.querySelector("button");
  var stepLabel = chat.querySelector(".lobo-chat__step");
  var barFill = chat.querySelector(".lobo-chat__bar i");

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
  var STEPS = ["intencao", "contexto", "negocio", "nome", "proximoPasso", "contato", "resumo"];

  var data, transcript, step, busy, finished, started = false, correcting = "", consentAsked = false, greeted = false, keyboard = false;
  function reset() {
    data = { intencao: "", nome: "", negocio: "", objetivo: "", contexto: "", contato: "", contatoPulou: false, proximoPasso: "", pagina: location.href, consentimento: null };
    transcript = []; step = "intencao"; busy = false; finished = false; correcting = ""; consentAsked = false; greeted = false;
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
    scroll();
    return el;
  }
  /* Progresso pelo que ja se sabe, com nome de fase: quando o texto livre
     entrega negocio e nome de uma vez, a barra anda sem o salto estranho
     de um numero de passo para outro. */
  var STEP_LABELS = { intencao: "Seu objetivo", contexto: "Seu momento", negocio: "Seu negócio", nome: "Quase lá", proximoPasso: "Próximo passo", contato: "Próximo passo", resumo: "Conferir o resumo" };
  function setProgress() {
    var known = [data.intencao, data.contexto, data.negocio, data.nome, data.proximoPasso, data.contato || data.contatoPulou]
      .filter(function (v) { return Boolean(v); }).length;
    stepLabel.textContent = finished ? "Conversa pronta" : (STEP_LABELS[step] || "Conversa");
    barFill.style.width = (finished ? 100 : Math.max(8, Math.round(known / 7 * 100))) + "%";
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
  function missing() {
    if (!data.intencao) return "intencao";
    if (!data.contexto) return "contexto";
    if (!data.negocio) return "negocio";
    if (!data.nome) return "nome";
    if (!data.proximoPasso) return "proximoPasso";
    if (!data.contato && !data.contatoPulou) return "contato";
    return "resumo";
  }
  function summaryText() {
    var l = ["O que eu entendi até aqui:", "• Você quer: " + data.objetivo, "• Seu momento: " + data.contexto,
      "• Negócio: " + data.negocio, "• Nome: " + data.nome, "• Próximo passo: " + data.proximoPasso];
    l.push("• Contato: " + (data.contato || "você chama direto no WhatsApp"));
    return l.join("\n");
  }

  function ask(prefix) {
    step = correcting ? step : missing();
    setProgress();
    var p = prefix ? prefix + " " : "";
    if (step === "intencao") {
      var abertura = greeted ? "Me conta o que você procura, tocando numa opção ou escrevendo do seu jeito."
        : greeting() + "! Eu sou a assistente virtual da Lobo. Toque no que você procura ou escreva do seu jeito, que eu entendo e não te faço repetir nada.";
      greeted = true;
      say(p + abertura, function () {
        focusChoicesOrInput(choices(Object.keys(INTENTS).map(function (k) { return INTENTS[k].label; }), function (label) {
          var key = Object.keys(INTENTS).filter(function (k) { return INTENTS[k].label === label; })[0];
          setIntent(key, "");
        }));
      });
    } else if (step === "contexto") {
      var q = data.intencao === "outra" && data.objetivo && data.objetivo !== "Conversar sobre o meu negócio" ? "E o que está travando isso hoje?" : intent().question;
      say(p + q, function () {
        focusChoicesOrInput(choices(intent().choices, function (label) { data.contexto = label; ask("Entendi, isso muda a ordem do trabalho."); }));
      });
    } else if (step === "negocio") {
      say(p + "Qual é o seu negócio e o que vocês vendem? Pode escrever curto, do seu jeito.", function () { focusChoicesOrInput(null); });
    } else if (step === "nome") {
      say(p + "E como você se chama? É só para o Gabriel já te responder pelo nome.", function () { focusChoicesOrInput(null); });
    } else if (step === "proximoPasso") {
      say(p + (p ? "" : "Prazer, " + data.nome.split(" ")[0] + ". ") + "Qual próximo passo faz mais sentido para você?", function () {
        focusChoicesOrInput(choices(intent().next, function (label) { data.proximoPasso = label; ask("Fechado."); }));
      });
    } else if (step === "contato") {
      say(p + "Se quiser deixar um e-mail ou WhatsApp com DDD, o Gabriel também consegue te responder por lá. Se preferir, você chama direto e nada fica guardado.", function () {
        focusChoicesOrInput(choices(["Prefiro só chamar no WhatsApp"], function () { data.contatoPulou = true; ask("Perfeito, direto ao ponto."); }));
      });
    } else {
      say((prefix ? prefix + "\n\n" : "") + summaryText() + "\n\nEstá certo assim?", function () {
        focusChoicesOrInput(choices(["Está certo, seguir", "Corrigir algo", "Recomeçar"], function (label) {
          if (label === "Recomeçar") return restart();
          if (label === "Corrigir algo") return askCorrection();
          if (data.contato) return askConsent();
          finish("sem-contato");
        }));
      });
    }
  }
  function askCorrection() {
    step = "resumo"; setProgress();
    say("Claro. O que você quer corrigir?", function () {
      focusChoicesOrInput(choices(["Nome", "Negócio", "Meu momento", "Contato", "Próximo passo"], function (label) {
        correcting = { "Nome": "nome", "Negócio": "negocio", "Meu momento": "contexto", "Contato": "contato", "Próximo passo": "proximoPasso" }[label];
        if (correcting === "proximoPasso") {
          say("Qual próximo passo você prefere?", function () {
            focusChoicesOrInput(choices(intent().next, function (l) { data.proximoPasso = l; correcting = ""; step = "resumo"; ask("Corrigido."); }));
          });
        } else promptCorrection("");

      }));
    });
  }
  function promptCorrection(prefix) {
    say((prefix ? prefix + " " : "") + "Escreve o certo aqui embaixo que eu troco na hora" + (correcting === "contato" ? ", ou escreva \"sem contato\" para tirar" : "") + ".", function () { focusChoicesOrInput(null); });
  }
  function askConsent(prefix) {
    consentAsked = true;
    step = "resumo"; setProgress();
    say((prefix ? prefix + " " : "") + "Posso salvar esta conversa e enviar o registro ao Gabriel? Se não, nada é salvo e o botão do WhatsApp continua aqui, com o resumo pronto.", function () {
      focusChoicesOrInput(choices(["Pode salvar e enviar", "Prefiro não salvar"], function (label) {
        data.consentimento = label === "Pode salvar e enviar";
        if (data.consentimento) submitLead(); else finish("recusou");
      }));
    });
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
    var l = ["Olá, Gabriel! Vim pela assistente do site da Lobo.", "Nome: " + data.nome, "Negócio: " + data.negocio,
      "O que quero: " + data.objetivo, "Meu momento: " + data.contexto, "Próximo passo: " + data.proximoPasso];
    if (data.contato) l.push("Contato: " + data.contato);
    return l.join("\n");
  }
  function finish(kind, saved, emailed) {
    finished = true; busy = false; setProgress();
    input.disabled = true; sendButton.disabled = true; form.hidden = true;
    var msg;
    if (kind === "sem-contato") msg = "Pronto, e nada ficou guardado aqui. O botão abaixo abre o WhatsApp do Gabriel, 21 97971-6810, com esse resumo já preenchido: é só enviar que ele continua com você, sem você explicar tudo de novo.";
    else if (kind === "recusou") msg = "Sem problema, eu não salvo nem envio a conversa. O botão abaixo abre o WhatsApp do Gabriel, 21 97971-6810, com o resumo já preenchido.";
    else if (saved && emailed) msg = "Pronto. Salvei a conversa e enviei o registro por e-mail para o Gabriel. Agora chama ele no WhatsApp com tudo já preenchido.";
    else if (saved) msg = "Pronto. Salvei a conversa para o Gabriel. Agora chama ele no WhatsApp com tudo já preenchido.";
    else if (emailed) msg = "Pronto. Enviei o registro por e-mail para o Gabriel. Agora chama ele no WhatsApp com tudo já preenchido.";
    else msg = "Não consegui confirmar o salvamento automático agora, então não vou fingir que foi salvo. O resumo está pronto no botão abaixo: chama o Gabriel no WhatsApp que ele recebe o seu contexto por lá.";
    say(msg, function () {
      var box = document.createElement("div");
      box.className = "lobo-chat__choices";
      var wa = document.createElement("a");
      wa.className = "lobo-chat__action";
      wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(waSummary());
      wa.target = "_blank"; wa.rel = "noopener";
      wa.setAttribute("data-cta", "assistente-whatsapp");
      wa.innerHTML = '<span class="lobo-whatsapp__icon">' + WA_ICON + "</span><span>Chamar o Gabriel no WhatsApp</span>";
      wa.addEventListener("click", function () { track("whatsapp_click", "assistente-whatsapp"); });
      var again = document.createElement("button");
      again.type = "button"; again.className = "lobo-chat__choice"; again.textContent = "Começar outra conversa";
      again.addEventListener("click", restart);
      box.appendChild(wa); box.appendChild(again);
      messages.appendChild(box); scroll();
      try { wa.focus({ preventScroll: true }); } catch (e) { wa.focus(); }
    });
  }
  function submitLead() {
    busy = true;
    var session = getCookie("lobo_session");
    if (!session) {
      session = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
      setCookie("lobo_session", session, 30);
    }
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessao: session, dados: data, conversa: transcript, cookiesAnalytics: getConsent() === "analytics", website: "" })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) { finish("enviou", Boolean(r.ok && r.j.salvo), Boolean(r.ok && r.j.emailEnviado)); })
      .catch(function () { finish("enviou", false, false); });
  }

  function detectIntent(v) {
    if (/plano|diagnostico|pacote|mensalidade/.test(v)) return "planos";
    if (/automa|\bcrm\b|sistema|chatbot|atendimento automatico|funil/.test(v)) return "automacao";
    if (/trafego|anuncio|\bads\b|impulsion|patrocinad/.test(v)) return "trafego";
    if (/branding|identidade visual|\blogo\b|logotipo|posicionamento|\bmarca\b|tom de voz/.test(v)) return "branding";
    if (/\bseo\b|google|busca organica|indexa|nao apareco|aparecer na busca/.test(v)) return "google";
    if (/\bsite\b|landing|loja virtual|e-?commerce|pagina de vendas|demonstra/.test(v)) return "site";
    if (/instagram|conteudo|redes sociais|social media|perfil|post/.test(v)) return "instagram";
    return "";
  }
  /* Lembra o que a pessoa ja disse no texto livre, para nao perguntar de novo. */
  function harvest(value) {
    if (!data.nome) {
      var n = value.match(/(?:me chamo|meu nome (?:é|e)|aqui (?:é|e) (?:o|a)|aqui quem fala (?:é|e) (?:o|a)?|eu sou (?:o|a)|sou (?:o|a))\s+([A-Za-zÀ-ÿ]+(?:\s+[A-Za-zÀ-ÿ]+){0,2})/i)
        || value.match(/\bsou\s+([A-ZÀ-Ý][a-zà-ÿ]+(?:\s+[A-ZÀ-Ý][a-zà-ÿ]+){0,2})/);
      if (n && !/^(dono|dona|de|do|da|socio|sócia|sócio|proprietario|proprietário|proprietaria|proprietária)$/i.test(n[1].split(" ")[0]))
        data.nome = n[1].replace(/\s+(e|da|do|de|dono|dona)$/i, "").trim();
    }
    if (data.negocio) return;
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
      if (/plano|mensal|pacote/.test(v) || data.intencao === "planos") return "Os planos publicados são Básico R$ 1.500/mês, Plus R$ 3.600/mês e Premium R$ 7.500/mês, com a verba de mídia separada.";
      return "Perfeito, já irei lhe passar. Fora do site e dos planos publicados, o Gabriel avalia o escopo e passa o valor exato, sem faixa chutada por mim.";
    }
    if (/parcel|desconto|forma de pagamento|como (eu )?pago/.test(v)) return "O site, de R$700 a R$1.600, é parcelado em 10x. Outras condições o Gabriel confirma no escopo, sem eu prometer por ele.";
    if (/dominio/.test(v)) return "Você só paga o domínio depois, se ficar com o site. A demonstração antes disso é gratuita e sem vínculo comercial.";
    if (/registro|inpi|registrar/.test(v)) return "Criar a identidade não garante registro nem substitui busca e acompanhamento jurídico. Se o registro no INPI for necessário, isso é dito antes e tratado por quem responde por essa parte, sem promessa nossa de aprovação.";
    if (/branding|identidade visual|\blogo\b|logotipo|posicionamento/.test(v)) return "Branding aqui é a decisão de quem a empresa atende, qual problema resolve melhor e como isso aparece igual no site, no Instagram e na conversa de venda, com mensagem central, tom de voz e direção de identidade aplicada às peças reais.";
    if ((/\bseo\b|google|busca organica|indexa/.test(v)) && !/\bads\b|anuncio|trafego/.test(v)) return "Presença no Google começa pela base: site que o Google consegue ler, título e descrição próprios por página, páginas de serviço claras, informações locais consistentes entre site e perfil da empresa, e caminho curto até o contato. Publicar hoje não garante aparecer hoje, e ninguém sério promete posição nem data.";
    if (/demonstra/.test(v)) return "A demonstração do site é gratuita, sem pagamento e sem vínculo comercial: você vê como ficaria e só decide depois. Se não seguir com o trabalho, ela sai do ar.";
    if (/reuniao|ligacao|chamada|falar com (o )?gabriel|humano|pessoa de verdade/.test(v)) return "Pode sim, e é para isso que eu existo: recolho o seu contexto em poucas perguntas e no final você chama o Gabriel no WhatsApp, 21 97971-6810, sem explicar tudo de novo. Se preferir pular, o botão verde do site leva direto para ele.";
    if (/whatsapp de voces|numero de voces|telefone/.test(v)) return "O WhatsApp do Gabriel é 21 97971-6810, e o botão verde do site leva direto para ele.";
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
    return /\b(quanto custa|qual o preco|qual o valor|qual o prazo|preco do|preco da|valor do|valor da|como funciona|voces fazem|voces tem|tem case|parcelam|orcamento)\b/.test(v);
  }
  function validContact(value) {
    var digits = value.replace(/\D/g, "");
    return /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value) || (digits.length >= 10 && digits.length <= 13);
  }
  function answer(value) {
    value = String(value || "").trim();
    if (!value || finished || busy) return;
    clearChoices(); add(value, "user");
    var v = normalize(value);
    if (/^(recomecar|comecar de novo|reiniciar)$/.test(v)) return restart();
    var known = knowledge(v);
    var isQuestion = looksLikeQuestion(value, v);
    var reply = known || "Essa eu não tenho confirmada aqui, e não vou chutar. O Gabriel te responde com certeza na conversa; eu recolho o seu contexto para você não explicar tudo de novo.";
    if (correcting) {
      if (isQuestion) return promptCorrection(reply);
      var field = correcting; correcting = "";
      if (field === "contato") {
        if (/sem contato|nenhum|tira/.test(v)) { data.contato = ""; data.contatoPulou = true; }
        else if (!validContact(value)) { correcting = "contato"; return say("Esse contato não parece completo. Escreve um e-mail ou um WhatsApp com DDD, ou \"sem contato\".", function () { focusChoicesOrInput(null); }); }
        else { data.contato = value; data.contatoPulou = false; }
      } else data[field] = field === "nome" ? value.replace(/^(meu nome (é|e)|me chamo|sou o|sou a|sou)\s+/i, "").trim() : value;
      step = "resumo"; return ask("Corrigido.");
    }
    /* Pergunta em qualquer passo, negocio e nome incluidos: responde o que
       e verdade, ou admite o que nao sabe, e volta para a mesma pergunta
       sem gravar a duvida como campo e sem repetir a saudacao. */
    if (isQuestion && step !== "intencao") {
      if (consentAsked) return askConsent(reply);
      return ask(reply);
    }
    harvest(value);
    if (step === "intencao") {
      var key = detectIntent(v);
      if (key) return setIntent(key, "", isQuestion ? reply : "");
      if (isQuestion) return ask(reply);
      data.intencao = "outra"; data.objetivo = value; data.contexto = "";
      return ask("Anotei com as suas palavras.");
    }
    if (step === "contexto") { data.contexto = value; return ask("Entendi."); }
    if (step === "negocio") { if (!data.negocio) data.negocio = value; return ask("Boa, já imagino o caminho."); }
    if (step === "nome") {
      data.nome = value.replace(/^(meu nome (é|e)|me chamo|eu sou|sou o|sou a|sou)\s+/i, "").replace(/[.!]+$/, "").trim();
      return ask();
    }
    if (step === "proximoPasso") { data.proximoPasso = value; return ask("Fechado."); }
    if (step === "contato") {
      if (/^(nao|prefiro nao|sem contato|so o whatsapp|pular)$/.test(v)) { data.contatoPulou = true; return ask("Perfeito."); }
      if (!validContact(value)) return say("Esse contato não parece completo. Escreve um e-mail ou um WhatsApp com DDD, ou toque em preferir só o WhatsApp.", function () {
        focusChoicesOrInput(choices(["Prefiro só chamar no WhatsApp"], function () { data.contatoPulou = true; ask("Perfeito."); }));
      });
      data.contato = value; return ask("Anotado.");
    }
    /* Resumo em texto livre: sim segue, corrigir abre a correcao. */
    if (consentAsked) {
      data.consentimento = /pode|sim|salva/.test(v) && !/nao/.test(v);
      if (data.consentimento) return submitLead();
      return finish("recusou");
    }
    if (/corrig|errado|mudar|trocar/.test(v)) return askCorrection();
    if (/^(sim|certo|esta certo|tá certo|ta certo|seguir|pode|ok|isso)/.test(v)) {
      if (data.contato && data.consentimento === null) return askConsent();
      return finish(data.contato ? "recusou" : "sem-contato");
    }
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
  launcher.addEventListener("click", function () {
    lastFocus = document.activeElement;
    banner.classList.remove("is-open");
    actions.classList.add("is-hidden");
    chat.hidden = false; chat.classList.add("is-open"); setInert(true); track("lobo_chat_open");
    if (!started) { started = true; ask(); }
    else if (!input.disabled) input.focus();
    else chat.querySelector(".lobo-chat__close").focus();
  });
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
