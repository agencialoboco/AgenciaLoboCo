/* Curso de Claude Code: copiar codigo e progresso guardado so neste navegador. */
(function () {
  "use strict";
  var CHAVE = "lobo_curso_claude_code";
  function ler() { try { return JSON.parse(localStorage.getItem(CHAVE) || "{}") || {}; } catch (e) { return {}; } }
  function gravar(v) { try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) {} }
  var feitas = ler();
  var total = 12;

  function atualizar() {
    var n = Object.keys(feitas).filter(function (k) { return feitas[k]; }).length;
    var pct = Math.round(n / total * 100) + "%";
    Array.prototype.forEach.call(document.querySelectorAll(".curso__barra"), function (b) { b.style.setProperty("--progresso", pct); });
    Array.prototype.forEach.call(document.querySelectorAll(".curso__progresso-txt"), function (p) {
      p.textContent = n ? n + " de " + total + " aulas concluídas" : "Seu progresso fica salvo neste navegador.";
    });
    Array.prototype.forEach.call(document.querySelectorAll("[data-slug]"), function (el) {
      el.classList.toggle("is-feita", !!feitas[el.getAttribute("data-slug")]);
    });
    var continuar = document.getElementById("curso-continuar");
    if (continuar && n) {
      var proxima = Array.prototype.filter.call(document.querySelectorAll(".curso__card[data-slug]"), function (c) { return !feitas[c.getAttribute("data-slug")]; })[0];
      if (proxima) { continuar.href = proxima.getAttribute("href"); continuar.textContent = "Continuar de onde parei"; }
      else { continuar.href = "/mentoria-claude-code"; continuar.textContent = "Curso concluído! Próximo passo"; }
    }
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-concluir]"), function (cb) {
    var slug = cb.getAttribute("data-concluir");
    cb.checked = !!feitas[slug];
    cb.addEventListener("change", function () { feitas[slug] = cb.checked; gravar(feitas); atualizar(); });
  });

  Array.prototype.forEach.call(document.querySelectorAll(".curso__copiar"), function (btn) {
    btn.addEventListener("click", function () {
      var code = btn.closest(".curso__codigo").querySelector("code").textContent;
      var ok = function () { btn.textContent = "Copiado ✓"; setTimeout(function () { btn.textContent = "Copiar"; }, 1600); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(ok, ok);
      else {
        var t = document.createElement("textarea"); t.value = code; t.style.position = "absolute"; t.style.left = "-9999px";
        document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(t); ok();
      }
    });
  });

  /* No celular, o indice lateral abre e fecha no titulo. */
  var indice = document.querySelector(".curso__indice");
  if (indice) {
    var topo = indice.querySelector(".curso__indice-topo");
    var abrir = document.createElement("button");
    abrir.type = "button"; abrir.className = "curso__copiar"; abrir.textContent = "Ver todas as aulas";
    abrir.style.marginTop = "10px";
    abrir.setAttribute("aria-expanded", "false");
    abrir.addEventListener("click", function () {
      var aberto = indice.classList.toggle("is-aberto");
      abrir.setAttribute("aria-expanded", String(aberto));
      abrir.textContent = aberto ? "Esconder aulas" : "Ver todas as aulas";
    });
    if (window.matchMedia("(max-width: 900px)").matches) topo.insertAdjacentElement("afterend", abrir);
  }
  atualizar();
})();
