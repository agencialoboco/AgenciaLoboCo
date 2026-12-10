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
  function loadAnalytics() {
    var id = String(cfg.googleAnalyticsId || "").trim();
    if (getCookie("lobo_consent") !== "analytics" || !/^G-[A-Z0-9]{6,}$/i.test(id) || window.__loboGaLoaded) return;
    window.__loboGaLoaded = true;
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", id, { anonymize_ip: true });
  }
  function track(name) {
    if (window.gtag && getCookie("lobo_consent") === "analytics") window.gtag("event", name);
  }

  var banner = document.createElement("section");
  banner.className = "lobo-cookies";
  banner.setAttribute("aria-label", "Escolha de cookies");
  banner.innerHTML = "<p><strong>Cookies, sem letra miúda.</strong> Usamos cookies necessários para o site e para lembrar esta escolha. Com a sua permissão, também usamos o Google Analytics para entender visitas e melhorar o atendimento. Você pode recusar os de análise e continuar navegando.</p><div class=\"lobo-cookies__buttons\"><button type=\"button\" class=\"lobo-cookies__yes\">Aceitar análise</button><button type=\"button\" class=\"lobo-cookies__no\">Só necessários</button></div>";
  document.body.appendChild(banner);
  if (!getCookie("lobo_consent")) banner.classList.add("is-open");
  banner.querySelector(".lobo-cookies__yes").addEventListener("click", function () {
    setCookie("lobo_consent", "analytics", 180); banner.classList.remove("is-open"); loadAnalytics();
  });
  banner.querySelector(".lobo-cookies__no").addEventListener("click", function () {
    setCookie("lobo_consent", "necessary", 180); banner.classList.remove("is-open");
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
  chat.innerHTML = "<header class=\"lobo-chat__head\"><small>Agência Lobo &amp; Co</small><strong>Atendimento da Lobo</strong><p>Assistente virtual da equipe, para entender o seu momento e te conectar com o Gabriel.</p><button type=\"button\" class=\"lobo-chat__close\" aria-label=\"Fechar atendimento\">×</button></header><div class=\"lobo-chat__messages\" aria-live=\"polite\"></div><form class=\"lobo-chat__form\"><input name=\"mensagem\" autocomplete=\"off\" maxlength=\"800\" placeholder=\"Escreva aqui\" aria-label=\"Sua mensagem\"><button class=\"lobo-chat__send\" type=\"submit\">Enviar</button></form>";
  document.body.appendChild(chat);
  var messages = chat.querySelector(".lobo-chat__messages");
  var form = chat.querySelector("form");
  var input = form.querySelector("input");
  var sendButton = form.querySelector("button");
  var data = { nome: "", negocio: "", objetivo: "", contexto: "", contato: "", proximoPasso: "", pagina: location.href, consentimento: false };
  var transcript = [];
  var step = 0;
  var started = false;
  var finished = false;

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
  }
  function ask() {
    if (step === 0) add(greeting() + "! Que bom te ver por aqui. Eu sou o atendimento virtual da Lobo e vou entender seu momento para te conectar com o Gabriel. Como você se chama?");
    if (step === 1) add("Prazer, " + data.nome.split(" ")[0] + ". Qual é o seu negócio e o que vocês vendem?");
    if (step === 2) { add("Entendi. O que você mais quer resolver agora?"); choices(["Quero um site", "Instagram e conteúdo", "Tráfego pago", "Automação, CRM ou sistema", "Outra coisa"]); }
    if (step === 3) add("Me conta um pouco do que aconteceu ou do que está travando hoje. Pode falar do seu jeito, eu estou aqui para entender.");
    if (step === 4) {
      if (/site/i.test(data.objetivo)) add("Para site, a gente pode montar primeiro uma demonstração gratuita, sem compromisso, para você ver como ficaria. Se seguir, o site fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo que você escolher.");
      else add("Perfeito, já irei lhe passar. Nesse caso o Gabriel avalia o escopo e te passa o valor exato, sem chute.");
      add("Qual é o melhor contato para ele te responder, e-mail ou WhatsApp?");
    }
    if (step === 5) { add("Como você prefere seguir?"); choices(/site/i.test(data.objetivo) ? ["Quero a demonstração gratuita", "Quero marcar uma reunião", "Quero falar com o Gabriel"] : ["Quero marcar uma reunião", "Quero falar com o Gabriel", "Quero um diagnóstico"]); }
    if (step === 6) { add("Posso salvar esta conversa e enviar o registro para o Gabriel te atender com o contexto certo?"); choices(["Pode salvar e enviar", "Prefiro não salvar"]); }
    input.focus();
  }
  function summary() {
    return ["Olá, Gabriel! Vim pelo atendimento do site da Lobo.", "Nome: " + data.nome, "Negócio: " + data.negocio, "O que quero: " + data.objetivo, "Meu momento: " + data.contexto, "Contato: " + data.contato, "Próximo passo: " + data.proximoPasso].join("\n");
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
    finished = true;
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
      body: JSON.stringify({ sessao: session, dados: data, conversa: transcript, cookiesAnalytics: getCookie("lobo_consent") === "analytics", website: "" })
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) { finish(Boolean(r.ok && r.j.salvo), Boolean(r.ok && r.j.emailEnviado)); })
      .catch(function () { finish(false, false); });
  }

  function knowledge(value) {
    var v = value.toLowerCase();
    var pergunta = /\?|quanto|preço|preco|valor|custa|como funciona|serviço|servico|vocês fazem|voces fazem|demonstra|grátis|gratis|reunião|reuniao|prazo|instagram|tráfego|trafego|anúncio|anuncio|automa|crm|sistema|seo|google|quem são|quem sao|lobo/.test(v);
    if (!pergunta) return "";
    if (/prazo|quando fica|demora/.test(v)) return "O prazo depende do escopo, então eu não vou chutar uma data aqui. O Gabriel confirma com você depois de entender o que precisa entrar.";
    if (/demonstra|grátis|gratis|site/.test(v) && /quanto|preço|preco|valor|custa|demonstra|grátis|gratis|como funciona|site/.test(v)) return "Funciona assim: a gente monta uma demonstração gratuita do seu site, sem compromisso, para você ver como ficaria com a cara do negócio. Se gostar, marca uma reunião e personaliza tudo. Seguindo com o site, fica entre R$700 e R$1.600, parcelado em 10x, conforme o escopo. Você só paga o domínio depois, se ficar com ele.";
    if (/quanto|preço|preco|valor|custa/.test(v)) return "Perfeito, já irei lhe passar. Para o que passa de site, o Gabriel avalia o escopo e passa o valor exato, sem faixa chutada.";
    if (/reunião|reuniao/.test(v)) return "Pode marcar sim. Eu recolho seu contexto aqui, você chama o Gabriel no WhatsApp no final e vocês combinam a reunião direto, sem você precisar explicar tudo de novo.";
    if (/automa|crm|sistema/.test(v)) return "Automação é a especialidade da casa. A Lobo organiza atendimento, CRM, sistemas e rotinas para nenhuma conversa importante ficar perdida, sempre com humano no comando onde a decisão pede gente.";
    if (/tráfego|trafego|anúncio|anuncio|google|meta/.test(v)) return "A Lobo faz tráfego pago no Google, no Instagram e no Facebook, ligado à oferta, à página e ao atendimento. Anúncio sozinho não resolve; o caminho inteiro precisa converter.";
    if (/instagram|conteúdo|conteudo/.test(v)) return "A Lobo cuida de Instagram com conteúdo e gestão, com identidade, pauta e chamada para conversa. A ideia não é postar por postar, é fazer a pessoa certa entender, confiar e chamar.";
    if (/seo/.test(v)) return "Também trabalhamos presença no Google e SEO, para o negócio ser encontrado por quem já está procurando, com site e conteúdo falando a mesma língua.";
    return "A Agência Lobo & Co é do Gabriel, no Rio de Janeiro. A gente faz sites, automação de marketing, CRM, sistemas, Instagram com conteúdo e gestão, tráfego pago no Google, no Instagram e no Facebook, e presença no Google. Eu te ajudo a escolher o próximo passo sem empurrar pacote que não faz sentido.";
  }
  function answer(value) {
    value = String(value || "").trim();
    if (!value || finished) return;
    add(value, "user");
    var resposta = step < 6 ? knowledge(value) : "";
    var opcaoConhecida = /^(quero um site|instagram e conteúdo|tráfego pago|automação, crm ou sistema|outra coisa|quero a demonstração gratuita|quero marcar uma reunião|quero falar com o gabriel|quero um diagnóstico)$/i.test(value);
    if (resposta && !opcaoConhecida && (/\?|quanto|preço|preco|valor|custa|como funciona|vocês fazem|voces fazem|prazo|quem são|quem sao/.test(value.toLowerCase()) || step < 2)) {
      window.setTimeout(function () { add(resposta); window.setTimeout(ask, 350); }, 260);
      return;
    }
    if (step === 0) data.nome = value;
    else if (step === 1) data.negocio = value;
    else if (step === 2) data.objetivo = value;
    else if (step === 3) data.contexto = value;
    else if (step === 4) data.contato = value;
    else if (step === 5) data.proximoPasso = value;
    else if (step === 6) {
      data.consentimento = /^pode/i.test(value);
      if (data.consentimento) { submitLead(); return; }
      finished = true; input.disabled = true; sendButton.disabled = true;
      add("Sem problema, eu não salvo nem envio a conversa. Se quiser, chama o Gabriel no WhatsApp com o resumo já preenchido e ele continua com você por lá.");
      actions(); return;
    }
    step += 1;
    window.setTimeout(ask, 260);
  }
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var value = input.value; input.value = ""; answer(value);
  });
  launcher.addEventListener("click", function () {
    chat.classList.add("is-open"); launcher.style.display = "none"; track("lobo_chat_open");
    if (!started) { started = true; ask(); } else input.focus();
  });
  chat.querySelector(".lobo-chat__close").addEventListener("click", function () {
    chat.classList.remove("is-open"); launcher.style.display = "flex";
  });
})();
