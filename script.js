/* Agência Lobo & Co: menu, formulário curto e interações leves. */
(function () {
  "use strict";
  /* Eventos só depois do consentimento: o GTM (lobo-chat.js) é quem cria
     o dataLayer e marca __loboGtmLoaded. Sem aceite, nada é empurrado. */
  function track(event, ctaId) {
    if (window.__loboGtmLoaded && window.dataLayer && typeof window.dataLayer.push === "function") {
      window.dataLayer.push({ event: event, cta_id: ctaId || "", page_path: location.pathname });
    }
  }
  var ano = document.getElementById("ano");
  if (ano) ano.textContent = String(new Date().getFullYear());

  var toggle = document.querySelector(".nav__toggle");
  var menu = document.getElementById("menu");
  if (toggle && menu) {
    function closeMenu(returnFocus) {
      if (!menu.classList.contains("is-open")) return;
      menu.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
      if (returnFocus) toggle.focus();
    }
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
      if (open) { var first = menu.querySelector("a"); if (first) first.focus(); }
    });
    menu.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a")) closeMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeMenu(true); });
  }


  /* Submenus "Ferramentas gratis" e "Aprenda": clique abre e fecha, Esc e clique fora fecham.
     No computador tambem abrem ao passar o mouse; no celular ficam dentro do menu. */
  var grupos = Array.prototype.slice.call(document.querySelectorAll(".nav__grupo"));
  function fecharGrupos(exceto) {
    grupos.forEach(function (g) {
      if (g === exceto) return;
      g.classList.remove("is-open");
      var b = g.querySelector(".nav__grupo-btn"); if (b) b.setAttribute("aria-expanded", "false");
    });
  }
  grupos.forEach(function (g) {
    var b = g.querySelector(".nav__grupo-btn");
    if (!b) return;
    b.addEventListener("click", function (e) {
      e.stopPropagation();
      var aberto = !g.classList.contains("is-open");
      fecharGrupos(g);
      g.classList.toggle("is-open", aberto);
      b.setAttribute("aria-expanded", String(aberto));
    });
    if (window.matchMedia("(hover: hover) and (min-width: 821px)").matches) {
      var timer;
      g.addEventListener("mouseenter", function () { clearTimeout(timer); fecharGrupos(g); g.classList.add("is-open"); b.setAttribute("aria-expanded", "true"); });
      g.addEventListener("mouseleave", function () { timer = setTimeout(function () { g.classList.remove("is-open"); b.setAttribute("aria-expanded", "false"); }, 180); });
    }
  });
  document.addEventListener("click", function (e) { if (!e.target.closest || !e.target.closest(".nav__grupo")) fecharGrupos(null); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var aberto = grupos.filter(function (g) { return g.classList.contains("is-open"); })[0];
    if (aberto) { fecharGrupos(null); var b = aberto.querySelector(".nav__grupo-btn"); if (b) b.focus(); }
  });
  /* Marca no menu a pagina atual. */
  Array.prototype.forEach.call(document.querySelectorAll(".nav__list a[href]"), function (a) {
    var h = a.getAttribute("href");
    if (h.charAt(0) === "/" && h.indexOf("#") < 0 && h.length > 1 && location.pathname.replace(/\.html$/, "") === h) {
      a.setAttribute("aria-current", "page");
      var g = a.closest(".nav__grupo"); if (g) g.classList.add("is-atual");
    }
  });

  var form = document.getElementById("form-contato");
  if (form) {
    function setError(field, message) {
      var box = document.getElementById("erro-" + field.id);
      field.classList.toggle("is-invalid", Boolean(message));
      if (message) field.setAttribute("aria-invalid", "true"); else field.removeAttribute("aria-invalid");
      if (box) { box.textContent = message || ""; box.hidden = !message; }
      return !message;
    }
    function validate(field) {
      var value = field.type === "checkbox" ? "" : field.value.trim();
      if (field.id === "ct-nome") return setError(field, (value.match(/[A-Za-zÀ-ÿ]/g) || []).length >= 2 ? "" : "Escreva o seu nome.");
      if (field.id === "ct-busca") return setError(field, value ? "" : "Escolha um objetivo para a mensagem sair certa.");
      return true;
    }
    var fields = Array.prototype.slice.call(form.querySelectorAll("[required]"));
    fields.forEach(function (field) {
      field.addEventListener("input", function () { if (field.classList.contains("is-invalid")) validate(field); });
      field.addEventListener("change", function () { if (field.classList.contains("is-invalid")) validate(field); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = fields.filter(function (field) { return !validate(field); });
      if (bad.length) { bad[0].focus(); return; }
      track("form_submit_valid", "form-contato");
      /* Mesmo fluxo do icone do WhatsApp, sem repetir o que o formulario
         ja recolheu: faltam so empresa e numero, depois resumo editavel
         e a mensagem completa para a pessoa confirmar no WhatsApp. */
      if (window.LOBO_CONTATO) {
        window.LOBO_CONTATO({ nome: document.getElementById("ct-nome").value.trim(), objetivo: document.getElementById("ct-busca").value, contexto: document.getElementById("ct-msg").value.trim() });
        return;
      }
      var linhas = ["Olá, Gabriel! Vim pelo site da Lobo e quero um diagnóstico gratuito.",
        "Nome: " + document.getElementById("ct-nome").value.trim(), "Objetivo: " + document.getElementById("ct-busca").value];
      if (document.getElementById("ct-msg").value.trim()) linhas.push("O que está travando: " + document.getElementById("ct-msg").value.trim());
      window.open("https://wa.me/5521979716810?text=" + encodeURIComponent(linhas.join("\n")), "_blank", "noopener");
    });
  }

  /* A barra fixa de contato (WhatsApp e assistente) vive em lobo-chat.js,
     uma camada so em todas as paginas. */

  document.querySelectorAll("[data-cta]").forEach(function (el) {
    el.addEventListener("click", function () {
      /* whatsapp_click so quando o clique abre o WhatsApp de verdade.
         Botao interceptado pela assistente e cta_click; ela registra a
         abertura e o clique final ou direto. */
      var isWa = el.tagName === "A" && (el.getAttribute("href") || "").indexOf("wa.me/") > -1 && el.hasAttribute("data-wa-direto");
      track(isWa ? "whatsapp_click" : "cta_click", el.getAttribute("data-cta"));
    });
  });

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () { header.classList.toggle("scrolled", window.scrollY > 8); };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
  /* Sem reveal: conteudo nunca nasce invisivel, com ou sem JS. */
  if (window.matchMedia("(pointer: fine)").matches && !reduced) {
    document.querySelectorAll(".card").forEach(function (el) {
      el.addEventListener("pointermove", function (ev) {
        var r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((ev.clientX - r.left) / r.width * 100) + "%");
        el.style.setProperty("--my", ((ev.clientY - r.top) / r.height * 100) + "%");
      });
    });
  }
})();
