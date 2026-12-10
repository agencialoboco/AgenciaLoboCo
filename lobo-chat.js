(function () {
  "use strict";
  var cfg = window.LOBO_CONFIG || {};
  var WA = cfg.whatsapp || "5521979716810";
  var endpoint = cfg.leadEndpoint || "/api/lead";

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
  /* Consentimento em cookie e localStorage: se um for limpo pelo
     navegador, o outro lembra a escolha e o banner nao volta. */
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
  function track(name) {
    if (window.__loboGtmLoaded && getConsent() === "analytics") {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name });
    }
  }

  var analyticsId = String(cfg.googleTagManagerId || "").trim();
  var banner = document.createElement("section");
  banner.className = "lobo-cookies";
  banner.setAttribute("aria-label", "Escolha de cookies");
  banner.innerHTML = "<p><strong>Cookies, sem letra miúda.</strong> Usamos cookies necessários para o site e para lembrar esta escolha. Só com a sua permissão carregamos o Google Tag Manager, com a análise de visitas do Google Analytics dentro dele. Detalhes na <a href=\"/privacidade\">política de privacidade</a>. Você pode recusar os de análise e continuar navegando.</p><div class=\"lobo-cookies__buttons\"><button type=\"button\" class=\"lobo-cookies__yes\">Aceitar análise</button><button type=\"button\" class=\"lobo-cookies__no\">Só necessários</button></div>";
  /* Banner so existe com GTM real configurado, e o GTM so carrega apos o aceite. */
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

  var launcher = document.createElement("button");
  launcher.type = "button";
  launcher.className = "lobo-chat-launcher";
  launcher.innerHTML = "<span class=\"lobo-chat-launcher__gem\" aria-hidden=\"true\"></span> Conversar com a Lobo";
  launcher.setAttribute("aria-haspopup", "dialog");
  document.body.appendChild(launcher);

  var chat = document.createElement("section");
  chat.className = "lobo-chat";
  chat.setAttribute("role", "dialog");
  chat.setAttribute("aria-label", "Atendimento da Agência Lobo");
  chat.setAttribute("aria-modal", "true");
  chat.hidden = true;
  chat.innerHTML = "<header class=\"lobo-chat__head\"><small>Agência Lobo &amp; Co</small><strong>Atendimento da Lobo</strong><p>Atendimento virtual da Lobo, para entender o seu momento e te conectar com o Gabriel.</p><button type=\"button\" class=\"lobo-chat__close\" aria-label=\"Fechar atendimento\">×</button></header><div class=\"lobo-chat__messages\" aria-live=\"polite\"></div><form class=\"lobo-chat__form\"><input name=\"mensagem\" autocomplete=\"off\" maxlength=\"800\" placeholder=\"Escreva aqui\" aria-label=\"Sua mensagem\"><button class=\"lobo-chat__send\" type=\"submit\">Enviar</button></form>";
  document.body.appendChild(chat);
  var messages = chat.querySelector(".lobo-chat__messages");
  var form = chat.querySelector("form");
  var input = form.querySelector("input");
  var sendButton = form.querySelector("button");
  var data = { nome: "", negocio: "", objetivo: "", contexto: "", contato: "", proximoPasso: "", pagina: location.href, consentimento: null };
  var transcript = [];
  var awaiting = "";
  var greeted = false;
  var asked = {};
  var pitchShown = false;
  var started = false;
  var finished = false;
  var busy = false;

  function greeting() {
    var h = new Date().getHours();
    return h >= 5 && h < 12 ? "Bom dia" : h >= 12 && h < 18 ? "Boa tarde" : "Boa noite";
  }
  function add(text, who) {
    var el = document.createElement("div");
    el.className = "lobo-chat__msg" + (who === "user" ? " lobo-chat__msg--user" : "");
    el.textContent = text;
    messages.appendChild(el);
    transcript.push({ quem: who === "user" ? "visitante" : "lobo", texto: text, em: new Date().toISOString() });
    messages.scrollTop = messages.scrollHeight;
    return el;
  }
  function choices(options) {
    var box = document.createElement("div");
    box.className = "lobo-chat__choices";
    options.forEach(function (label) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "lobo-chat__choice"; b.textContent = label;
      b.addEventListener("click", function () { box.remove(); answer(label); });
      box.appendChild(b);
    });
    messages.appendChild(box);
    messages.scrollTop = messages.scrollHeight;
    var first = box.querySelector("button");
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
    return true;
  }
  function pendingField() {
    if (!data.nome) return "nome";
    if (!data.negocio) return "negocio";
    if (!data.objetivo) return "objetivo";
    if (!data.contato) return "contato";
    if (data.consentimento === null) return "consentimento";
    return "";
  }
  function clearChoices() {
    Array.prototype.forEach.call(messages.querySelectorAll(".lobo-chat__choices"), function (box) { box.remove(); });
  }
  function ask(prefix) {
    busy = false;
    function say(t) { add(prefix ? prefix + " " + t : t); prefix = ""; }
    var field = pendingField();
    awaiting = field;
    if (!field) return;
    var again = Boolean(asked[field]);
    var hasChoices = false;
    if (field === "nome") {
      if (greeted) say("Como você se chama?");
      else { greeted = true; say(greeting() + "! Que bom te ver por aqui. Eu sou o atendimento virtual da Lobo e vou entender seu momento para te conectar com o Gabriel. Como você se chama?"); }
    } else if (field === "negocio") {
      say(again ? "Qual é o seu negócio e o que vocês vendem?" : "Prazer, " + data.nome.split(" ")[0] + ". Qual é o seu negócio e o que vocês vendem?");
    } else if (field === "objetivo") {
      say(again ? "O que você mais quer resolver agora?" : "Entendi. O que você mais quer resolver agora?");
      hasChoices = choices(["Quero um site", "Instagram e conteúdo", "Tráfego pago", "Automação, CRM ou sistema", "Outra coisa"]);
    } else if (field === "contato") {
      if (!pitchShown) {
        pitchShown = true;
        if (/^site$/i.test(data.objetivo) || /site/i.test(data.objetivo)) say("Para site, a gente pode montar primeiro uma demonstração gratuita, sem compromisso, para você ver como ficaria. Se seguir, o site fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo que você escolher.");
        else say("Perfeito, já irei lhe passar. Nesse caso o Gabriel avalia o escopo e te passa o valor exato, sem chute.");
      }
      say("Qual é o melhor contato para ele te responder, e-mail ou WhatsApp?");
    } else if (field === "consentimento") {
      say("Último passo: posso salvar esta conversa e enviar o registro ao Gabriel? Se não, nada é salvo e o botão do WhatsApp continua aqui.");
      hasChoices = choices(["Pode salvar e enviar", "Prefiro não salvar"]);
    }
    asked[field] = true;
    if (!hasChoices) { try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }
  }
  function summary() {
    var linhas = ["Olá, Gabriel! Vim pelo atendimento do site da Lobo.", "Nome: " + data.nome, "Negócio: " + data.negocio, "O que quero: " + data.objetivo];
    if (data.contexto) linhas.push("Meu momento: " + data.contexto);
    linhas.push("Contato: " + data.contato);
    return linhas.join("\n");
  }
  function actions() {
    var box = document.createElement("div");
    box.className = "lobo-chat__choices";
    var contact = document.createElement("button");
    contact.type = "button"; contact.className = "lobo-chat__action";
    contact.textContent = "Entre em contato";
    contact.addEventListener("click", function () {
      contact.remove();
      add("O WhatsApp do Gabriel é 21 97971-6810. Aperta no botão abaixo que eu te levo direto para ele, com o resumo da nossa conversa já preenchido.");
      var next = document.createElement("div"); next.className = "lobo-chat__choices";
      var wa = document.createElement("a");
      wa.className = "lobo-chat__action";
      wa.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(summary());
      wa.target = "_blank"; wa.rel = "noopener";
      wa.textContent = "21 97971-6810 · Ir para o WhatsApp";
      wa.addEventListener("click", function () { track("lobo_chat_whatsapp"); });
      next.appendChild(wa); messages.appendChild(next); messages.scrollTop = messages.scrollHeight;
    });
    box.appendChild(contact);
    messages.appendChild(box);
    messages.scrollTop = messages.scrollHeight;
  }
  function finish(saved, emailed) {
    busy = false; finished = true;
    input.disabled = true; sendButton.disabled = true;
    if (saved && emailed) add("Pronto. Salvei a conversa e enviei o registro por e-mail para o Gabriel. Agora é só chamar ele no WhatsApp com tudo já preenchido, que ele termina o atendimento com você.");
    else if (saved) add("Pronto. Salvei a conversa para o Gabriel. Agora é só chamar ele no WhatsApp com tudo já preenchido, que ele termina o atendimento com você.");
    else if (emailed) add("Pronto. Enviei o registro por e-mail para o Gabriel. Agora é só chamar ele no WhatsApp com tudo já preenchido, que ele termina o atendimento com você.");
    else add("Não consegui confirmar o salvamento automático agora, então não vou fingir que foi salvo. Deixei tudo preenchido no botão abaixo: chama o Gabriel no WhatsApp que ele recebe seu contexto e termina o atendimento com você.");
    actions();
  }
  function submitLead() {
    sendButton.disabled = true;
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
      .then(function (r) { finish(Boolean(r.ok && r.j.salvo), Boolean(r.ok && r.j.emailEnviado)); })
      .catch(function () { finish(false, false); });
  }

  function normalize(value) {
    var v = String(value || "").toLowerCase();
    return v.normalize ? v.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : v;
  }
  function detectService(v) {
    if (/trafego|anuncio|\bads\b|impulsion|patrocinad/.test(v)) return "Tráfego pago";
    if (/automa|\bcrm\b|sistema|chatbot|atendimento automatico/.test(v)) return "Automação, CRM ou sistema";
    if (/\bsite\b|landing|loja virtual|e-?commerce|pagina de vendas/.test(v)) return "Site";
    if (/instagram|conteudo|redes sociais|social media/.test(v)) return "Instagram e conteúdo";
    if (/\bseo\b|aparecer no google|presenca no google|busca do google/.test(v)) return "SEO e presença no Google";
    return "";
  }
  function serviceReply(service) {
    if (service === "Tráfego pago") return "Perfeito, anotei tráfego pago. A Lobo faz Google, Instagram e Facebook ligados à oferta, à página e ao atendimento, para o caminho inteiro converter.";
    if (service === "Site") return "Perfeito, anotei site. A gente pode começar por uma demonstração gratuita, sem compromisso, para você ver como ficaria com a cara do negócio.";
    if (service === "Automação, CRM ou sistema") return "Perfeito, anotei automação. É a especialidade da casa, com atendimento, CRM e rotinas organizadas para nenhuma conversa importante ficar perdida.";
    if (service === "Instagram e conteúdo") return "Perfeito, anotei Instagram e conteúdo. A ideia não é postar por postar, é fazer a pessoa certa entender, confiar e chamar.";
    if (service === "SEO e presença no Google") return "Perfeito, anotei presença no Google. Site e conteúdo falando a mesma língua para quem já está procurando te encontrar.";
    return "";
  }
  function knowledge(value, service) {
    var v = normalize(value);
    if (/prazo|quando fica|demora/.test(v)) return "O prazo depende do escopo, então eu não vou chutar uma data aqui. O Gabriel confirma com você depois de entender o que precisa entrar.";
    if (/quanto|preco|valor|custa|investimento|demonstra|gratis|gratuita/.test(v)) {
      var site = service === "Site" || (!service && (/site|demonstra/.test(v) || /site/i.test(data.objetivo)));
      pitchShown = true;
      if (site) return "A demonstração do site é gratuita e sem compromisso. Se gostar e seguir, o site fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo que você escolher. Você só paga o domínio depois, se ficar com ele.";
      return "Perfeito, já irei lhe passar. Para o que passa de site, o Gabriel avalia o escopo e passa o valor exato, sem faixa chutada.";
    }
    if (/reuniao/.test(v)) return "Pode marcar sim. Eu recolho seu contexto aqui e no final você chama o Gabriel no WhatsApp, sem precisar explicar tudo de novo.";
    if (service) return serviceReply(service);
    return "A Agência Lobo & Co é do Gabriel, no Rio de Janeiro. A gente faz sites, automação de marketing, CRM, sistemas, Instagram com conteúdo e gestão, tráfego pago e presença no Google.";
  }
  function cleanName(value) {
    return value.replace(/^(meu nome (é|e)|me chamo|eu sou|sou o|sou a|sou)\s+/i, "").replace(/[.!]+$/, "").trim();
  }
  function answer(value) {
    value = String(value || "").trim();
    if (!value || finished || busy) return;
    busy = true;
    add(value, "user");
    clearChoices();
    var v = normalize(value);
    var service = detectService(v);
    if (/^quero um site$/.test(v)) service = "Site";
    if (service && !data.objetivo) data.objetivo = service;

    if (awaiting === "consentimento") {
      data.consentimento = /^(pode|sim)\b/.test(v) && !/nao/.test(v);
      if (data.consentimento) { submitLead(); return; }
      busy = false; finished = true; input.disabled = true; sendButton.disabled = true;
      add("Sem problema, eu não salvo nem envio a conversa. Se quiser, chama o Gabriel no WhatsApp com o resumo já preenchido e ele continua com você por lá.");
      actions(); return;
    }

    var knownNext = /^(quero a demonstracao gratuita|quero marcar uma reuniao|quero falar com o gabriel|quero um diagnostico)$/.test(v);
    var isQuestion = !knownNext && awaiting !== "proximoPasso" && (/quanto|preco|valor|custa|como funciona|voces fazem|prazo|quem sao|quais servicos|o que voces/.test(v) || (/\?/.test(value) && Boolean(service)));
    if (isQuestion) {
      var resposta = knowledge(value, service);
      window.setTimeout(function () { ask(resposta); }, 240);
      return;
    }
    var intentOnly = Boolean(service) && (/^(eu\s+)?(quero|preciso|busco|procuro|gostaria|tenho interesse|me ajuda)\b/.test(v) || /^(site|trafego|instagram|automa|crm|sistema|seo)\b/.test(v)) && v.split(/\s+/).length <= 8;
    if (intentOnly && (awaiting === "nome" || awaiting === "negocio")) {
      window.setTimeout(function () { ask(serviceReply(service)); }, 240);
      return;
    }

    if (awaiting === "contato") {
      var digits = value.replace(/\D/g, "");
      var okContato = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(value) || (digits.length >= 10 && digits.length <= 13);
      if (!okContato) {
        window.setTimeout(function () { busy = false; add("Esse contato não parece completo. Escreve um e-mail ou um WhatsApp com DDD, por favor."); try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); } }, 240);
        return;
      }
    }
    if (awaiting === "nome") data.nome = cleanName(value);
    else if (awaiting === "negocio") data.negocio = value;
    else if (awaiting === "objetivo") data.objetivo = service || value;
    else if (awaiting === "contexto") data.contexto = value;
    else if (awaiting === "contato") data.contato = value;
    else if (awaiting === "proximoPasso") data.proximoPasso = value;
    else if (!data.nome) data.nome = cleanName(value);
    window.setTimeout(ask, 240);
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return;
    var value = input.value; input.value = ""; answer(value);
  });
  var lastFocus = null;
  var inertEls = [];
  function setInert(on) {
    if (on) {
      inertEls = Array.prototype.filter.call(document.querySelectorAll("body > header, body > main, body > footer"), function (el) { return "inert" in el; });
      inertEls.forEach(function (el) { el.inert = true; });
    } else {
      inertEls.forEach(function (el) { el.inert = false; });
      inertEls = [];
    }
  }
  function closeChat() {
    chat.classList.remove("is-open"); chat.hidden = true; launcher.style.display = "flex"; setInert(false);
    if (!getConsent() && banner.parentNode) banner.classList.add("is-open");
    (lastFocus || launcher).focus();
  }
  launcher.addEventListener("click", function () {
    lastFocus = document.activeElement;
    banner.classList.remove("is-open");
    chat.hidden = false; chat.classList.add("is-open"); launcher.style.display = "none"; setInert(true); track("lobo_chat_open");
    if (!started) { started = true; ask(); } else if (!input.disabled) input.focus(); else chat.querySelector(".lobo-chat__close").focus();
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
