// Agência Lobo & Co — interações leves (sem dependências externas)
(function () {
  "use strict";

  // Ano dinâmico no rodapé
  var anoEl = document.getElementById("ano");
  if (anoEl) anoEl.textContent = String(new Date().getFullYear());

  // Menu mobile acessível
  var toggle = document.querySelector(".nav__toggle");
  var menu = document.getElementById("menu");

  if (toggle && menu) {
    function closeMenu() {
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
    }

    toggle.addEventListener("click", function () {
      var isOpen = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(isOpen));
      toggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
    });

    // Fecha o menu ao clicar num link
    menu.addEventListener("click", function (e) {
      if (e.target.tagName === "A") closeMenu();
    });

    // Fecha com Esc
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
  }

  // ------- Instagram no iPhone: ajusta a tela à altura real do feed -------
  // O embed do Instagram envia mensagens MEASURE com a altura do conteúdo;
  // usamos isso pra tela do iPhone terminar exatamente onde o feed termina.
  var igFrame = document.querySelector("iframe.iphone__screen");
  if (igFrame) {
    // Altura calculada pela geometria do embed de perfil:
    // cabeçalho (~132px) + 2 fileiras de posts quadrados (largura/3 cada).
    function ajustarTelaIg() {
      var w = igFrame.clientWidth || 340;
      igFrame.style.height = Math.round(132 + 2 * (w / 3)) + "px";
    }
    ajustarTelaIg();
    window.addEventListener("resize", ajustarTelaIg);

    // Se o embed informar a altura exata (MEASURE), ela prevalece.
    window.addEventListener("message", function (e) {
      if (typeof e.origin !== "string" || e.origin.indexOf("instagram.com") === -1) return;
      var dados = e.data;
      try { if (typeof dados === "string") dados = JSON.parse(dados); } catch (_) { return; }
      if (dados && dados.type === "MEASURE" && dados.details && dados.details.height) {
        igFrame.style.height = Math.min(dados.details.height, 760) + "px";
        window.removeEventListener("resize", ajustarTelaIg);
      }
    });
  }

  // ------- Formulários → WhatsApp da agência (sem backend) -------
  var WHATS = "5521979716810";

  function abrirWhatsApp(linhas) {
    var texto = linhas.filter(Boolean).join("\n");
    window.open("https://wa.me/" + WHATS + "?text=" + encodeURIComponent(texto), "_blank", "noopener");
  }

  function validar(form) {
    var ok = true;
    form.querySelectorAll("[required]").forEach(function (campo) {
      var vazio = campo.type === "checkbox" ? !campo.checked : !campo.value.trim();
      campo.classList.toggle("is-invalid", vazio);
      if (vazio) ok = false;
    });
    if (!ok) {
      var primeiro = form.querySelector(".is-invalid");
      if (primeiro) primeiro.focus();
    }
    return ok;
  }

  // Form 1: Deixe sua mensagem (+ botão de desconto por divulgação)
  var formMsg = document.getElementById("form-mensagem");
  var btnDivulgacao = document.getElementById("btn-divulgacao");
  var promoNote = document.getElementById("promo-note");
  var veioDeDivulgacao = false;

  if (btnDivulgacao && formMsg) {
    btnDivulgacao.addEventListener("click", function () {
      veioDeDivulgacao = !veioDeDivulgacao;
      btnDivulgacao.setAttribute("aria-pressed", String(veioDeDivulgacao));
      if (promoNote) promoNote.hidden = !veioDeDivulgacao;
      var radioDivulgacao = formMsg.querySelector('input[name="origem"][value="Divulgação"]');
      if (radioDivulgacao) radioDivulgacao.checked = veioDeDivulgacao;
    });
  }

  if (formMsg) {
    formMsg.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validar(formMsg)) return;
      var origem = formMsg.querySelector('input[name="origem"]:checked');
      abrirWhatsApp([
        "*Mensagem pelo site da Lobo & Co* 🐺",
        "",
        "*Nome:* " + formMsg.nome.value.trim(),
        "*WhatsApp:* " + formMsg.whatsapp.value.trim(),
        formMsg.email.value.trim() ? "*E-mail:* " + formMsg.email.value.trim() : "",
        "*O que deseja:* " + formMsg.desejo.value.trim(),
        origem ? "*Veio por:* " + origem.value : "",
        veioDeDivulgacao ? "🎁 *Acessou via DIVULGAÇÃO — desconto!*" : ""
      ]);
    });
  }

  // Form 2: Solicite uma proposta
  var formProp = document.getElementById("form-proposta");
  if (formProp) {
    formProp.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validar(formProp)) return;
      abrirWhatsApp([
        "*Solicitação de proposta — site Lobo & Co* 🐺",
        "",
        "*Nome:* " + formProp.nome.value.trim(),
        "*Telefone:* " + formProp.telefone.value.trim(),
        "*E-mail:* " + formProp.email.value.trim(),
        formProp.empresa.value.trim() ? "*Empresa:* " + formProp.empresa.value.trim() : "",
        "*Preferência de contato:* " + formProp.preferencia.value,
        "*Buscando:* " + formProp.busca.value,
        "*Nos encontrou por:* " + formProp.como.value,
        formProp.mensagem.value.trim() ? "*Mensagem:* " + formProp.mensagem.value.trim() : "",
        "✅ Aceitou os termos de uso e política de dados"
      ]);
    });
  }

  // Hook de tracking: dispara evento no dataLayer se houver GTM/GA no futuro.
  // Não coleta nada por conta própria; só padroniza os cliques de conversão.
  document.querySelectorAll("[data-cta]").forEach(function (el) {
    el.addEventListener("click", function () {
      if (window.dataLayer && typeof window.dataLayer.push === "function") {
        window.dataLayer.push({ event: "cta_click", cta_id: el.getAttribute("data-cta") });
      }
    });
  });
})();

// Agência Lobo & Co — camada V2: interações (revelar na rolagem, brilho que
// segue o mouse, números que contam, cabeçalho com sombra ao rolar)
(function () {
  "use strict";

  var reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Cabeçalho com sombra ao rolar
  var header = document.querySelector(".site-header");
  if (header) {
    var aoRolar = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", aoRolar, { passive: true });
    aoRolar();
  }

  // Surgimento suave das seções e cards na rolagem
  var alvos = document.querySelectorAll(".section__head, .card, .step, .plan, .pillar, .material, .stat, .form, .contact__card, .manifesto__inner, .ig");
  if ("IntersectionObserver" in window && !reduzMovimento) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    alvos.forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  // Brilho holográfico que segue o mouse nos cards
  if (window.matchMedia("(pointer: fine)").matches && !reduzMovimento) {
    document.querySelectorAll(".card, .material").forEach(function (el) {
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100) + "%");
        el.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100) + "%");
      });
    });
  }

  // Números das métricas contando ao entrar na tela
  var numeros = document.querySelectorAll(".stat__num");
  function contar(el) {
    var texto = el.textContent.trim();
    var m = texto.match(/^(\D*)([\d]+(?:[.,]\d+)?)(\D*)$/);
    if (!m) return;
    var alvo = parseFloat(m[2].replace(",", "."));
    if (reduzMovimento || !("requestAnimationFrame" in window)) { el.textContent = texto; return; }
    var inicio = null, duracao = 1300;
    function passo(ts) {
      if (!inicio) inicio = ts;
      var p = Math.min((ts - inicio) / duracao, 1);
      var atual = alvo * (1 - Math.pow(1 - p, 3));
      el.textContent = m[1] + Math.round(atual) + m[3];
      if (p < 1) requestAnimationFrame(passo); else el.textContent = texto;
    }
    requestAnimationFrame(passo);
  }
  if ("IntersectionObserver" in window) {
    var ioNum = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { contar(e.target); ioNum.unobserve(e.target); }
      });
    }, { threshold: 0.4 });
    numeros.forEach(function (el) { ioNum.observe(el); });
  }
})();

/* V8: nós de rede no hero + reveal ao rolar */
(function () {
  var reduz = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var alvos = document.querySelectorAll("main section:not(.hero)");
  if ("IntersectionObserver" in window && !reduz) {
    alvos.forEach(function (el) { el.classList.add("reveal"); });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.1 });
    alvos.forEach(function (el) { io.observe(el); });
  }
  var cv = document.querySelector(".hero__nodes");
  if (!cv || !cv.getContext) return;
  var ctx = cv.getContext("2d");
  var hero = cv.parentElement;
  var W = 0, H = 0, pontos = [];
  function resize() { W = cv.width = hero.clientWidth; H = cv.height = hero.clientHeight; }
  resize();
  window.addEventListener("resize", resize);
  var N = window.innerWidth < 640 ? 24 : 42;
  for (var i = 0; i < N; i++) {
    pontos.push({ x: Math.random(), y: Math.random(), vx: (Math.random() - 0.5) * 0.0007, vy: (Math.random() - 0.5) * 0.0007 });
  }
  function desenhar() {
    ctx.clearRect(0, 0, W, H);
    var i, j, p, q, dx, dy, d;
    for (i = 0; i < pontos.length; i++) {
      p = pontos[i]; p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > 1) p.vx *= -1;
      if (p.y < 0 || p.y > 1) p.vy *= -1;
    }
    for (i = 0; i < pontos.length; i++) {
      for (j = i + 1; j < pontos.length; j++) {
        p = pontos[i]; q = pontos[j];
        dx = (p.x - q.x) * W; dy = (p.y - q.y) * H;
        d = Math.sqrt(dx * dx + dy * dy);
        if (d < 150) {
          ctx.strokeStyle = "rgba(255,255,255," + (0.13 * (1 - d / 150)).toFixed(3) + ")";
          ctx.beginPath(); ctx.moveTo(p.x * W, p.y * H); ctx.lineTo(q.x * W, q.y * H); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    for (i = 0; i < pontos.length; i++) {
      p = pontos[i];
      ctx.beginPath(); ctx.arc(p.x * W, p.y * H, 1.6, 0, 6.2832); ctx.fill();
    }
    if (!reduz) requestAnimationFrame(desenhar);
  }
  desenhar();
})();
