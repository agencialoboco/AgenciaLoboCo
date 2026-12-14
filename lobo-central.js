// Central do empresário. Rotina, calculadoras, UTM e link de WhatsApp rodam
// só neste navegador, por regras. Consulta externa só depois do clique em
// cada botão de conferência, pelo servidor, e nada fica guardado.
(function () {
  "use strict";

  var WHATS_LOBO = "5521979716810";
  var feriadosCarregados = [];
  var rotinaTexto = "";

  function $(id) { return document.getElementById(id); }
  function valor(id) { var el = $(id); return el ? el.value.trim() : ""; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function numero(id) {
    var bruto = valor(id).replace(/\s/g, "").replace(",", ".");
    if (!bruto) return null;
    var n = Number(bruto);
    return isFinite(n) ? n : null;
  }
  function fmt(n, casas) {
    return n.toLocaleString("pt-BR", {
      minimumFractionDigits: casas == null ? 0 : casas,
      maximumFractionDigits: casas == null ? 2 : casas,
    });
  }
  function mostrar(id, html) {
    var el = $(id);
    if (!el) return;
    el.innerHTML = html;
    el.hidden = false;
  }
  function aviso(id, mensagem) { mostrar(id, "<p>" + esc(mensagem) + "</p>"); }

  function copiar(texto, botao) {
    function pronto() {
      if (!botao) return;
      var antes = botao.textContent;
      botao.textContent = "Copiado";
      setTimeout(function () { botao.textContent = antes; }, 1800);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(pronto, function () { copiarNaMao(texto); pronto(); });
    } else {
      copiarNaMao(texto);
      pronto();
    }
  }
  function copiarNaMao(texto) {
    var area = document.createElement("textarea");
    area.value = texto;
    area.setAttribute("readonly", "");
    area.style.position = "absolute";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); } catch (e) { /* o texto segue na tela */ }
    document.body.removeChild(area);
  }

  // Consulta opcional pelo servidor. Só é chamada dentro de clique.
  function consultar(corpo, botao, timeoutMs) {
    if (botao) botao.disabled = true;
    var controle = window.AbortController ? new AbortController() : null;
    var timer = controle ? setTimeout(function () { controle.abort(); }, timeoutMs || 30000) : null;
    return fetch("/api/central", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corpo),
      signal: controle ? controle.signal : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return { ok: false, erro: "Resposta inesperada do servidor." }; });
    }).catch(function () {
      return { ok: false, erro: "Não deu para consultar agora. A parte local da central continua funcionando." };
    }).then(function (dados) {
      if (timer) clearTimeout(timer);
      if (botao) botao.disabled = false;
      return dados;
    });
  }

  // ---------- Construtor de rotina, por regras ----------

  var DIAS = ["segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo"];
  var OBJETIVOS = {
    clientes: "trazer clientes novos",
    pedidos: "aumentar pedidos ou agendamentos",
    atendimento: "responder mais rápido e perder menos conversa",
    presenca: "ser achado no Google e nas buscas com IA",
    recompra: "fazer quem já comprou voltar",
    organizacao: "organizar a operação antes de acelerar",
  };
  var GARGALOS = {
    lead: {
      rotulo: "falta de lead",
      titulo: "Ataque ao gargalo, falta de lead",
      fazer: "Revisar onde a oferta aparece hoje, deixar um caminho único e claro até o WhatsApp ou o formulário e publicar uma prova real do trabalho, sem número inventado.",
      pronto: "uma oferta visível, um caminho de contato testado e a origem de cada conversa nova anotada",
    },
    demora: {
      rotulo: "demora no atendimento",
      titulo: "Ataque ao gargalo, demora no atendimento",
      fazer: "Abrir as conversas paradas, responder primeiro quem esperou mais, deixar respostas prontas para as perguntas que se repetem e combinar quem cobre cada janela.",
      pronto: "nenhuma conversa aberta sem resposta ou sem próximo passo com data",
    },
    conteudo: {
      rotulo: "falta de conteúdo",
      titulo: "Ataque ao gargalo, falta de conteúdo",
      fazer: "Listar as perguntas reais que cliente faz toda semana e transformar a primeira em peça pronta, com gancho direto e chamada para conversar.",
      pronto: "banco de pautas com pelo menos quatro perguntas reais e uma peça pronta",
    },
    followup: {
      rotulo: "follow-up perdido",
      titulo: "Ataque ao gargalo, follow-up perdido",
      fazer: "Varrer propostas e conversas sem retorno, ordenar por vencimento e mandar retorno curto só para quem já falou com você, com saída fácil e limite de tentativas.",
      pronto: "fila zerada ou cada contato com próxima ação e data registradas",
    },
    site: {
      rotulo: "site fraco ou sem site",
      titulo: "Ataque ao gargalo, site",
      fazer: "Conferir no celular se dá para entender a oferta, achar cidade e contato e chamar no WhatsApp em poucos segundos. Anotar as três correções mais graves antes de mexer em visual.",
      pronto: "lista curta de correções por gravidade, com a primeira já resolvida ou encomendada",
    },
    metrica: {
      rotulo: "falta de métrica",
      titulo: "Ataque ao gargalo, falta de métrica",
      fazer: "Escolher poucos números que você consegue digitar toda semana, conversas novas, propostas, vendas e origem, e registrar a semana atual sem chutar o passado.",
      pronto: "planilha ou CRM com a semana registrada e uma métrica principal escolhida",
    },
  };

  function minutosTexto(min) {
    if (min < 60) return min + " min";
    var h = Math.floor(min / 60);
    var m = min % 60;
    return m ? h + "h" + String(m).padStart(2, "0") : h + "h";
  }

  // Reparte as horas digitadas em unidades de 15 minutos, pelo peso de cada
  // bloco, sem sobrar nem faltar tempo na conta.
  function repartir(blocos, horas) {
    var unidades = Math.max(blocos.length, Math.round(horas * 4));
    var pesoTotal = blocos.reduce(function (s, b) { return s + b.peso; }, 0);
    var restos = [];
    var usadas = 0;
    blocos.forEach(function (b, i) {
      var exato = (unidades * b.peso) / pesoTotal;
      b.unidades = Math.max(1, Math.floor(exato));
      usadas += b.unidades;
      restos.push({ i: i, resto: exato - Math.floor(exato) });
    });
    restos.sort(function (a, b) { return b.resto - a.resto; });
    var k = 0;
    while (usadas < unidades && restos.length) {
      blocos[restos[k % restos.length].i].unidades += 1;
      usadas += 1;
      k += 1;
    }
    while (usadas > unidades) {
      var maior = blocos.reduce(function (a, b) { return b.unidades > a.unidades ? b : a; });
      if (maior.unidades <= 1) break;
      maior.unidades -= 1;
      usadas -= 1;
    }
    blocos.forEach(function (b) { b.minutos = b.unidades * 15; });
  }

  function montarRotina(entrada) {
    var dias = entrada.dias;
    var primeiro = dias[0];
    var ultimo = dias[dias.length - 1];
    var meio = dias[Math.floor(dias.length / 2)];
    var segundo = dias.length > 1 ? dias[1] : primeiro;
    var canais = entrada.canais;
    var tem = function (c) { return canais.indexOf(c) >= 0; };
    var canalConteudo = tem("instagram") ? "Instagram" : tem("site") ? "site" : "canal que você já usa";
    var gargalo = GARGALOS[entrada.gargalo] || GARGALOS.lead;

    var blocos = [
      {
        quando: primeiro, area: "Planejamento", peso: 2,
        titulo: "Abrir a semana com uma prioridade só",
        fazer: "Objetivo dos 30 dias, " + entrada.objetivoTexto + ". Conferir agenda, conversas abertas e a oferta da semana, " + entrada.oferta + ", e escolher a métrica principal que você vai digitar no fim da semana.",
        pronto: "três prioridades escritas e uma métrica principal escolhida",
      },
      {
        quando: segundo, area: "Conteúdo", peso: 4,
        titulo: "Produzir conteúdo em lote para " + canalConteudo,
        fazer: "Uma pauta por dúvida real de cliente de " + entrada.negocio + " em " + entrada.cidade + ", gancho direto, prova do trabalho e chamada para conversar. Deixar publicação e stories prontos e reaproveitar o que já funcionou, na quantidade que as suas horas pagam.",
        pronto: "peças da semana prontas ou agendadas, nenhuma promessa sem prova",
      },
      {
        quando: "todos os dias de funcionamento", area: "Atendimento", peso: 4,
        titulo: "Janelas de resposta e triagem",
        fazer: "Responder em janelas combinadas" + (entrada.horario ? ", dentro de " + entrada.horario : "") + ", qualificar com poucas perguntas, o que a pessoa precisa, para quando e onde, e registrar cada conversa. Sem disparo frio e sem robô de WhatsApp.",
        pronto: "toda conversa do dia respondida ou com próximo passo e data",
      },
      {
        quando: meio, area: "CRM e follow-up", peso: 3,
        titulo: tem("crm") ? "Limpar o CRM e a fila de follow-up" : "Organizar os contatos numa lista única",
        fazer: "Cada contato com etapa, origem, próxima ação e data. Follow-up por vencimento, só para quem já falou com você, com saída fácil. Motivo de perda anotado, porque ele vira pauta e correção.",
        pronto: "nenhum contato aberto sem próxima ação",
      },
      {
        quando: meio, area: "SEO e GEO", peso: 2,
        titulo: tem("site") ? "Uma melhoria de página por semana" : "Presença local achável",
        fazer: tem("site")
          ? "Escolher uma página, responder nela uma pergunta real de cliente, deixar claro o que o negócio é, onde atende e como chamar, e ligar essa página às outras. Se quiser, rode a análise SEO e GEO da Lobo antes."
          : "Deixar o perfil do Google completo e coerente, categoria, cidade, horário, fotos reais e link de contato, e pedir avaliação só a cliente real, sem incentivo escondido.",
        pronto: "uma melhoria publicada e conferida no celular",
      },
      {
        quando: meio, area: "Gargalo", peso: 3,
        titulo: gargalo.titulo, fazer: gargalo.fazer, pronto: gargalo.pronto,
      },
      {
        quando: segundo, area: "Operação", peso: 2,
        titulo: "Capacidade, agenda e pendências",
        fazer: "Conferir quantos atendimentos ou pedidos a semana aguenta de verdade, o que falta para entregar " + entrada.oferta + " e cobranças e pendências abertas. Marketing que promete além da capacidade vira problema, não venda.",
        pronto: "capacidade da semana escrita e pendência crítica com dono e data",
      },
      {
        quando: ultimo, area: "Revisão", peso: 2,
        titulo: "Fechar a semana com os seus números",
        fazer: "Digitar conversas novas, propostas, vendas e origem da semana, usar as calculadoras desta página com esses números e decidir o que continua, o que para e um teste só para a próxima semana.",
        pronto: "semana registrada e um teste escolhido, sem número chutado",
      },
    ];

    if (tem("anuncios")) {
      blocos.splice(5, 0, {
        quando: meio, area: "Anúncios", peso: 2,
        titulo: "Conferir anúncio antes de gastar mais",
        fazer: "Orçamento, criativo, página de destino e rastreamento com UTM conferidos na mão. Decisão simples por campanha, manter, pausar ou testar uma variação. Sem promessa de desempenho e sem mexer em tudo ao mesmo tempo.",
        pronto: "cada campanha com decisão registrada e link rastreado",
      });
    }
    if (tem("email")) {
      blocos.splice(blocos.length - 1, 0, {
        quando: meio, area: "E-mail", peso: 1,
        titulo: "E-mail só para quem consentiu",
        fazer: "Um envio útil para a base que pediu contato, com a oferta da semana, um caminho de resposta e descadastro claro. Nada de lista comprada.",
        pronto: "envio revisado, base consentida e origem rastreada",
      });
    }
    if (entrada.horas <= 2) {
      var essenciais = ["Planejamento", "Conteúdo", "Atendimento", "Gargalo", "Revisão"];
      blocos = blocos.filter(function (b) { return essenciais.indexOf(b.area) >= 0; });
    }

    repartir(blocos, entrada.horas);
    blocos.forEach(function (b, i) {
      b.responsavel = entrada.pessoas <= 1 ? "você" : "pessoa " + ((i % entrada.pessoas) + 1) + " da equipe";
    });
    return blocos;
  }

  function feriadosDoPeriodo() {
    var hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    var fim = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000);
    return feriadosCarregados.filter(function (f) {
      var d = new Date(f.data + "T12:00:00");
      return d >= hoje && d <= fim;
    });
  }

  function dataBr(iso) {
    var p = String(iso).split("-");
    return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : iso;
  }

  function gerarRotina(evento) {
    evento.preventDefault();
    var dias = DIAS.filter(function (d) {
      var el = document.querySelector('input[name="rotina-dia"][value="' + d + '"]');
      return el && el.checked;
    });
    var canais = Array.prototype.map.call(
      document.querySelectorAll('input[name="rotina-canal"]:checked'),
      function (el) { return el.value; }
    );
    var entrada = {
      negocio: valor("rotina-negocio"),
      oferta: valor("rotina-oferta"),
      cidade: valor("rotina-cidade"),
      uf: valor("rotina-uf"),
      objetivo: valor("rotina-objetivo"),
      horario: valor("rotina-horario"),
      pessoas: numero("rotina-pessoas"),
      horas: numero("rotina-horas"),
      gargalo: valor("rotina-gargalo"),
      datas: valor("rotina-datas"),
      dias: dias,
      canais: canais,
    };
    entrada.objetivoTexto = OBJETIVOS[entrada.objetivo] || OBJETIVOS.clientes;

    if (!entrada.negocio || !entrada.oferta || !entrada.cidade || !entrada.uf) {
      return aviso("rotina-resultado", "Preencha negócio, oferta, cidade e UF. Cidade pode ser digitada na mão, o IBGE e o CEP são só atalhos.");
    }
    if (!dias.length) return aviso("rotina-resultado", "Marque pelo menos um dia de funcionamento.");
    if (!entrada.pessoas || entrada.pessoas < 1 || entrada.pessoas > 50) {
      return aviso("rotina-resultado", "Pessoas disponíveis precisa ser um número entre 1 e 50.");
    }
    if (!entrada.horas || entrada.horas < 1 || entrada.horas > 80) {
      return aviso("rotina-resultado", "Horas semanais para marketing e operação precisa ser um número entre 1 e 80.");
    }
    entrada.pessoas = Math.round(entrada.pessoas);

    var blocos = montarRotina(entrada);
    var feriados = feriadosDoPeriodo();
    var ordem = dias.concat(["todos os dias de funcionamento"]);
    var grupos = [];
    ordem.forEach(function (quando) {
      var doDia = blocos.filter(function (b) { return b.quando === quando; });
      if (doDia.length) grupos.push({ quando: quando, blocos: doDia });
    });

    var cabecalho = "Rotina semanal de " + entrada.negocio + " em " + entrada.cidade + "/" + entrada.uf +
      ". Oferta principal, " + entrada.oferta + ". Objetivo de 30 dias, " + entrada.objetivoTexto +
      ". " + fmt(entrada.horas) + " horas por semana repartidas entre " + entrada.pessoas +
      (entrada.pessoas === 1 ? " pessoa" : " pessoas") + ", nos dias marcados, " + dias.join(", ") + ".";

    var html = "<h3>Sua semana em blocos</h3><p>" + esc(cabecalho) + "</p>";
    var texto = cabecalho + "\n";
    grupos.forEach(function (grupo) {
      var titulo = grupo.quando.charAt(0).toUpperCase() + grupo.quando.slice(1);
      html += "<h4>" + esc(titulo) + "</h4>";
      texto += "\n" + titulo + "\n";
      grupo.blocos.forEach(function (b) {
        html += '<div class="ferr-bloco"><label><input type="checkbox"> <strong>' + esc(b.titulo) +
          "</strong></label><p class=\"ferr-nota\">" + esc(b.area) + " · " + minutosTexto(b.minutos) +
          " na semana · responsável, " + esc(b.responsavel) + "</p><p>" + esc(b.fazer) +
          "</p><p><strong>Pronto quando:</strong> " + esc(b.pronto) + ".</p></div>";
        texto += "- " + b.titulo + " (" + b.area + ", " + minutosTexto(b.minutos) + ", " + b.responsavel + ")\n" +
          "  " + b.fazer + "\n  Pronto quando: " + b.pronto + ".\n";
      });
    });

    if (feriados.length) {
      var lista = feriados.map(function (f) { return dataBr(f.data) + ", " + f.nome; });
      html += "<h4>Feriados nacionais nos próximos 30 dias</h4><p>" + esc(lista.join("; ")) +
        ". Antecipe conteúdo e follow-up e ajuste o atendimento. A rotina não presume que você fecha, quem decide é você.</p>";
      texto += "\nFeriados nacionais nos próximos 30 dias: " + lista.join("; ") + ".\n";
    }
    if (entrada.datas) {
      html += "<h4>Suas datas importantes</h4><p>" + esc(entrada.datas) + "</p>";
      texto += "\nDatas importantes: " + entrada.datas + "\n";
    }
    html += '<p class="ferr-nota">Rotina montada por regras com o que você digitou, aqui no navegador. ' +
      "Nada foi guardado nem enviado. As caixas de seleção são só para esta tela. Para refazer com menos horas, " +
      "mude as horas semanais e gere de novo.</p>" +
      '<button type="button" class="btn btn--primary ferr-cta" id="rotina-copiar">Copiar a rotina inteira</button>' +
      "<h4>Resumo para a Lobo, se você quiser</h4>" +
      '<label for="rotina-resumo">Confira e edite antes de abrir o WhatsApp</label>' +
      '<textarea class="ferr-input" id="rotina-resumo" rows="6" maxlength="900"></textarea>' +
      '<button type="button" class="btn btn--primary ferr-cta" id="rotina-whats">Abrir no WhatsApp da Lobo</button> ' +
      '<button type="button" class="btn ferr-cta" id="rotina-copiar-resumo">Copiar resumo</button>';

    rotinaTexto = texto;
    mostrar("rotina-resultado", html);

    var gargalo = GARGALOS[entrada.gargalo] || GARGALOS.lead;
    var prioridades = blocos.slice(0, 3).map(function (b) { return b.titulo.toLowerCase(); }).join("; ");
    $("rotina-resumo").value =
      "Oi, Lobo. Montei a rotina na central do empresário. Meu negócio é " + entrada.negocio +
      " em " + entrada.cidade + "/" + entrada.uf + ", oferta principal " + entrada.oferta +
      ". Objetivo de 30 dias, " + entrada.objetivoTexto + ". Gargalo, " + gargalo.rotulo +
      ". Primeiras prioridades da rotina, " + prioridades + ". Quero resolver isso com vocês.";

    $("rotina-copiar").addEventListener("click", function () { copiar(rotinaTexto, this); });
    $("rotina-copiar-resumo").addEventListener("click", function () { copiar($("rotina-resumo").value, this); });
    $("rotina-whats").addEventListener("click", function () {
      var resumo = $("rotina-resumo").value.trim();
      if (!resumo) return;
      window.open("https://wa.me/" + WHATS_LOBO + "?text=" + encodeURIComponent(resumo), "_blank", "noopener");
    });
    $("rotina-resultado").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- Atalhos opcionais da rotina, só no clique ----------

  function carregarMunicipios() {
    var uf = valor("rotina-uf");
    if (!uf) return aviso("rotina-atalho-aviso", "Escolha a UF primeiro, ou digite a cidade na mão.");
    aviso("rotina-atalho-aviso", "Buscando municípios de " + uf + " no IBGE...");
    consultar({ acao: "municipios", uf: uf }, this).then(function (d) {
      if (!d.ok) return aviso("rotina-atalho-aviso", d.erro);
      var lista = $("rotina-cidades");
      lista.innerHTML = "";
      d.municipios.forEach(function (m) {
        var opcao = document.createElement("option");
        opcao.value = m.nome;
        lista.appendChild(opcao);
      });
      aviso("rotina-atalho-aviso", d.municipios.length + " municípios de " + uf + " carregados do IBGE. Comece a digitar a cidade e escolha.");
    });
  }

  function buscarCep() {
    var cep = valor("rotina-cep").replace(/\D/g, "");
    if (cep.length !== 8) return aviso("rotina-atalho-aviso", "CEP precisa ter 8 dígitos, ou digite cidade e UF na mão.");
    aviso("rotina-atalho-aviso", "Conferindo o CEP...");
    consultar({ acao: "cep", cep: cep }, this).then(function (d) {
      if (!d.ok) return aviso("rotina-atalho-aviso", d.erro);
      $("rotina-cidade").value = d.cidade;
      $("rotina-uf").value = d.uf;
      aviso("rotina-atalho-aviso", "Cidade e UF preenchidas, " + d.cidade + "/" + d.uf + ". O CEP não fica guardado nem vai para o resumo.");
    });
  }

  function carregarFeriados() {
    var botao = this;
    var hoje = new Date();
    var anos = [hoje.getFullYear()];
    var fim = new Date(hoje.getTime() + 30 * 24 * 60 * 60 * 1000);
    if (fim.getFullYear() !== anos[0]) anos.push(fim.getFullYear());
    aviso("rotina-atalho-aviso", "Buscando feriados nacionais...");
    Promise.all(anos.map(function (ano) { return consultar({ acao: "feriados", ano: ano }); })).then(function (respostas) {
      botao.disabled = false;
      var bons = respostas.filter(function (d) { return d.ok; });
      if (!bons.length) return aviso("rotina-atalho-aviso", respostas[0].erro || "Feriados indisponíveis agora. Use o campo de datas importantes.");
      feriadosCarregados = bons.reduce(function (s, d) { return s.concat(d.feriados); }, []);
      var doPeriodo = feriadosDoPeriodo();
      aviso("rotina-atalho-aviso", doPeriodo.length
        ? "Feriados nos próximos 30 dias, " + doPeriodo.map(function (f) { return dataBr(f.data) + ", " + f.nome; }).join("; ") + ". Eles entram na rotina quando você gerar."
        : "Nenhum feriado nacional nos próximos 30 dias na lista consultada.");
    });
    botao.disabled = true;
  }

  // ---------- Calculadoras, só número digitado e fórmula na tela ----------

  function resultadoCalc(id, texto) { mostrar(id, "<p>" + esc(texto) + "</p>"); }

  function calcularConversao() {
    var leads = numero("calc-leads"), vendas = numero("calc-vendas");
    if (leads == null || vendas == null || leads <= 0 || vendas < 0) {
      return resultadoCalc("calc-conversao-resultado", "Digite conversas ou leads maior que zero e as vendas do mesmo período.");
    }
    resultadoCalc("calc-conversao-resultado",
      "Fórmula, vendas ÷ leads × 100. Com os seus números, " + fmt(vendas) + " ÷ " + fmt(leads) +
      " × 100 = " + fmt((vendas / leads) * 100, 1) + "% de conversão no período que você digitou.");
  }

  function calcularResposta() {
    var recebidas = numero("calc-recebidas"), respondidas = numero("calc-respondidas");
    if (recebidas == null || respondidas == null || recebidas <= 0 || respondidas < 0) {
      return resultadoCalc("calc-resposta-resultado", "Digite as mensagens recebidas, maior que zero, e quantas foram respondidas.");
    }
    resultadoCalc("calc-resposta-resultado",
      "Fórmula, respondidas ÷ recebidas × 100. Com os seus números, " + fmt(respondidas) + " ÷ " + fmt(recebidas) +
      " × 100 = " + fmt((respondidas / recebidas) * 100, 1) + "% respondidas, e " +
      fmt(Math.max(0, recebidas - respondidas)) + " sem resposta no período.");
  }

  function calcularCapacidade() {
    var pessoas = numero("calc-pessoas"), horas = numero("calc-horas-dia"),
      minutos = numero("calc-minutos"), dias = numero("calc-dias-semana");
    if ([pessoas, horas, minutos, dias].some(function (n) { return n == null || n <= 0; })) {
      return resultadoCalc("calc-capacidade-resultado", "Preencha pessoas, horas de atendimento por dia, minutos por atendimento e dias por semana, todos maiores que zero.");
    }
    var porDia = (pessoas * horas * 60) / minutos;
    resultadoCalc("calc-capacidade-resultado",
      "Fórmula, pessoas × horas por dia × 60 ÷ minutos por atendimento. Com os seus números, " +
      fmt(pessoas) + " × " + fmt(horas) + " × 60 ÷ " + fmt(minutos) + " = " + fmt(porDia, 1) +
      " atendimentos por dia, cerca de " + fmt(porDia * dias, 0) + " na semana de " + fmt(dias) +
      " dias. É teto de conta, sem pausa nem imprevisto, planeje abaixo dele.");
  }

  function calcularCusto() {
    var investimento = numero("calc-investimento"), leads = numero("calc-custo-leads"), vendas = numero("calc-custo-vendas");
    if (investimento == null || investimento < 0 || leads == null || leads <= 0) {
      return resultadoCalc("calc-custo-resultado", "Digite o investimento do período e os leads que ele trouxe, maior que zero. Vendas é opcional.");
    }
    var texto = "Fórmula, investimento ÷ leads. Com os seus números, R$ " + fmt(investimento, 2) + " ÷ " +
      fmt(leads) + " = R$ " + fmt(investimento / leads, 2) + " por lead.";
    if (vendas != null && vendas > 0) {
      texto += " E investimento ÷ vendas, R$ " + fmt(investimento, 2) + " ÷ " + fmt(vendas) +
        " = R$ " + fmt(investimento / vendas, 2) + " por venda.";
    }
    texto += " Conta do período que você digitou, não é previsão nem promessa de custo futuro.";
    resultadoCalc("calc-custo-resultado", texto);
  }

  function calcularTicket() {
    var receita = numero("calc-receita"), vendas = numero("calc-ticket-vendas");
    if (receita == null || receita < 0 || vendas == null || vendas <= 0) {
      return resultadoCalc("calc-ticket-resultado", "Digite a receita do período e o número de vendas, maior que zero.");
    }
    resultadoCalc("calc-ticket-resultado",
      "Fórmula, receita ÷ vendas. Com os seus números, R$ " + fmt(receita, 2) + " ÷ " + fmt(vendas) +
      " = R$ " + fmt(receita / vendas, 2) + " de ticket médio no período.");
  }

  // ---------- UTM e link de WhatsApp, locais ----------

  function mostrarLink(id, link, nota) {
    mostrar(id,
      '<label>Link pronto</label><input class="ferr-input" readonly value="' + esc(link) + '">' +
      (nota ? '<p class="ferr-nota">' + esc(nota) + "</p>" : "") +
      '<button type="button" class="btn btn--primary ferr-cta" data-copiar-link>Copiar link</button>');
    var botao = $(id).querySelector("[data-copiar-link]");
    botao.addEventListener("click", function () { copiar(link, this); });
  }

  function gerarUtm() {
    var destino = valor("utm-destino");
    var origem = valor("utm-origem"), meio = valor("utm-meio"), campanha = valor("utm-campanha");
    if (!destino || !origem || !meio || !campanha) {
      return aviso("utm-resultado", "Preencha destino, origem, meio e campanha. Conteúdo é opcional.");
    }
    var url;
    try { url = new URL(destino); } catch (e) { return aviso("utm-resultado", "Destino inválido. Use o endereço completo, começando com https://"); }
    if (url.protocol !== "https:" && url.protocol !== "http:") return aviso("utm-resultado", "Só destino http ou https.");
    url.searchParams.set("utm_source", origem);
    url.searchParams.set("utm_medium", meio);
    url.searchParams.set("utm_campaign", campanha);
    if (valor("utm-conteudo")) url.searchParams.set("utm_content", valor("utm-conteudo"));
    mostrarLink("utm-resultado", url.toString(),
      "Montado aqui no navegador, sem enviar nada. Use o mesmo padrão de nomes sempre, senão o relatório vira bagunça.");
  }

  function gerarWhats() {
    var digitos = valor("whats-telefone").replace(/\D/g, "");
    if (digitos.length === 10 || digitos.length === 11) digitos = "55" + digitos;
    if (digitos.length < 12 || digitos.length > 15) {
      return aviso("whats-resultado", "Digite o telefone com DDD, como 21 99999 9999. Se faltar o código do país, a gente completa com 55.");
    }
    var mensagem = valor("whats-mensagem");
    var link = "https://wa.me/" + digitos + (mensagem ? "?text=" + encodeURIComponent(mensagem) : "");
    mostrarLink("whats-resultado", link,
      "Montado aqui no navegador. O telefone e a mensagem não saem desta tela, e quem clica ainda confere antes de enviar.");
  }

  // ---------- Conferências públicas opcionais, só no clique ----------

  function conferirPagespeed() {
    var url = valor("tecnico-url");
    if (!url) return aviso("tecnico-resultado", "Cole o endereço público da página primeiro.");
    aviso("tecnico-resultado", "Pedindo a análise de laboratório ao Google. Pode levar alguns segundos...");
    consultar({ acao: "pagespeed", url: url }, this).then(function (d) {
      if (!d.ok) return aviso("tecnico-resultado", d.erro);
      var rotulos = { desempenho: "Desempenho", acessibilidade: "Acessibilidade", seo: "SEO" };
      var itens = Object.keys(d.notas).map(function (k) {
        return "<li><strong>" + esc(rotulos[k] || k) + ":</strong> " + esc(d.notas[k]) + " de 100</li>";
      }).join("");
      mostrar("tecnico-resultado",
        "<h3>Lighthouse no celular</h3><p>" + esc(d.url) + "</p><ul class=\"ferr-lista\">" + itens + "</ul>" +
        (d.analisadoEm ? '<p class="ferr-nota">Análise de ' + esc(d.analisadoEm) + ".</p>" : "") +
        '<p class="ferr-nota">' + esc(d.aviso) + "</p>");
    });
  }

  function conferirDns() {
    var dominio = valor("tecnico-dominio");
    if (!dominio) return aviso("tecnico-resultado", "Digite o domínio primeiro, como suaempresa.com.br");
    aviso("tecnico-resultado", "Consultando os registros públicos...");
    consultar({ acao: "dns", dominio: dominio }, this).then(function (d) {
      if (!d.ok) return aviso("tecnico-resultado", d.erro);
      var itens = d.resultados.map(function (r) {
        var detalhe = r.estado === "encontrado"
          ? r.registros.map(function (x) { return x.valor; }).join("; ")
          : r.estado === "sem_registro" ? "sem registro público nesta consulta" : "indisponível nesta tentativa";
        return "<li><strong>" + esc(r.tipo) + ":</strong> " + esc(detalhe) + "</li>";
      }).join("");
      mostrar("tecnico-resultado",
        "<h3>DNS público de " + esc(d.dominio) + "</h3><ul class=\"ferr-lista\">" + itens + "</ul>" +
        '<p class="ferr-nota">A e AAAA apontam o site, NS diz quem responde pelo domínio, MX é e-mail e TXT guarda verificações e políticas como SPF quando existem. ' +
        esc(d.aviso) + "</p>");
    });
  }

  function conferirRdap() {
    var dominio = valor("tecnico-dominio");
    if (!dominio) return aviso("tecnico-resultado", "Digite o domínio .br primeiro.");
    aviso("tecnico-resultado", "Consultando o registro público...");
    consultar({ acao: "rdap", dominio: dominio }, this).then(function (d) {
      if (!d.ok) return aviso("tecnico-resultado", d.erro);
      var linhas = [];
      if (d.status.length) linhas.push("<li><strong>Status:</strong> " + esc(d.status.join(", ")) + "</li>");
      if (d.servidoresDeNome.length) linhas.push("<li><strong>Servidores de nome:</strong> " + esc(d.servidoresDeNome.join(", ")) + "</li>");
      if (d.datas.registradoEm) linhas.push("<li><strong>Registrado em:</strong> " + esc(dataBr(d.datas.registradoEm.slice(0, 10))) + "</li>");
      if (d.datas.venceEm) linhas.push("<li><strong>Vence em:</strong> " + esc(dataBr(d.datas.venceEm.slice(0, 10))) + "</li>");
      if (d.datas.atualizadoEm) linhas.push("<li><strong>Atualizado em:</strong> " + esc(dataBr(d.datas.atualizadoEm.slice(0, 10))) + "</li>");
      mostrar("tecnico-resultado",
        "<h3>Registro de " + esc(d.dominio) + "</h3>" +
        (linhas.length ? "<ul class=\"ferr-lista\">" + linhas.join("") + "</ul>" : "<p>A resposta não trouxe fato técnico aproveitável.</p>") +
        '<p class="ferr-nota">' + esc(d.aviso) + " Titular e dado pessoal nunca aparecem aqui.</p>");
    });
  }

  // Resumo editável reaproveitado pelas ferramentas novas. O site nunca
  // envia sozinho, a pessoa confere e clica.
  function resumoHtml(prefixo) {
    return "<h4>Resumo para a Lobo, se você quiser</h4>" +
      '<label for="' + prefixo + '-resumo">Confira e edite antes de abrir o WhatsApp</label>' +
      '<textarea class="ferr-input" id="' + prefixo + '-resumo" rows="5" maxlength="900"></textarea>' +
      '<button type="button" class="btn btn--primary ferr-cta" id="' + prefixo + '-whats">Abrir no WhatsApp da Lobo</button> ' +
      '<button type="button" class="btn ferr-cta" id="' + prefixo + '-copiar-resumo">Copiar resumo</button>';
  }
  function ligarResumo(prefixo, texto) {
    var area = $(prefixo + "-resumo");
    if (!area) return;
    area.value = texto;
    $(prefixo + "-copiar-resumo").addEventListener("click", function () { copiar(area.value, this); });
    $(prefixo + "-whats").addEventListener("click", function () {
      var resumo = area.value.trim();
      if (resumo) window.open("https://wa.me/" + WHATS_LOBO + "?text=" + encodeURIComponent(resumo), "_blank", "noopener");
    });
  }
  function listaHtml(titulo, itens, max) {
    if (!itens || !itens.length) return "";
    return "<p><strong>" + esc(titulo) + "</strong></p><ul class=\"ferr-lista\">" +
      itens.slice(0, max || 8).map(function (i) { return "<li>" + esc(i) + "</li>"; }).join("") + "</ul>";
  }

  // ---------- Comparador de até 3 sites informados ----------
  // Reutiliza o analisador próprio existente, uma chamada por vez, só com
  // endereços que o visitante digitou. Diferença lida, sem tráfego,
  // sem posição e sem contagem de concorrente.

  function analisarUm(url) {
    var controle = window.AbortController ? new AbortController() : null;
    var timer = controle ? setTimeout(function () { controle.abort(); }, 30000) : null;
    return fetch("/api/analise", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ url: url }),
      signal: controle ? controle.signal : undefined,
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, dados: j }; });
    }).catch(function () {
      return { ok: false, dados: { erro: "A página demorou demais ou bloqueou a leitura." } };
    }).then(function (x) {
      if (timer) clearTimeout(timer);
      return x;
    });
  }

  function compararSites() {
    var botao = this;
    var pedidos = [
      { rotulo: "Seu site", url: valor("comp-seu") },
      { rotulo: "Concorrente 1", url: valor("comp-um") },
      { rotulo: "Concorrente 2", url: valor("comp-dois") },
    ].filter(function (p) { return p.url; });
    if (pedidos.length < 2) {
      return aviso("comp-resultado", "Informe pelo menos dois endereços públicos, o seu e um concorrente. São até três no total.");
    }
    for (var i = 0; i < pedidos.length; i++) {
      var u;
      try { u = new URL(pedidos[i].url); } catch (e) { u = null; }
      if (!u || (u.protocol !== "https:" && u.protocol !== "http:")) {
        return aviso("comp-resultado", "Confira o endereço de " + pedidos[i].rotulo.toLowerCase() + ". Use o endereço completo, começando com https://");
      }
    }
    botao.disabled = true;
    var resultados = [];
    function proximo(indice) {
      if (indice >= pedidos.length) {
        botao.disabled = false;
        return mostrarComparacao(resultados);
      }
      aviso("comp-resultado", "Lendo " + pedidos[indice].rotulo.toLowerCase() + ", " + (indice + 1) + " de " + pedidos.length + ", um por vez...");
      analisarUm(pedidos[indice].url).then(function (x) {
        resultados.push({ rotulo: pedidos[indice].rotulo, url: pedidos[indice].url, ok: x.ok, dados: x.dados || {} });
        proximo(indice + 1);
      });
    }
    proximo(0);
  }

  function mostrarComparacao(resultados) {
    var lidos = resultados.filter(function (r) { return r.ok; });
    if (!lidos.length) {
      return aviso("comp-resultado", "Nenhuma das páginas respondeu à leitura agora. Confira se os endereços são públicos e tente de novo.");
    }
    var html = "<h3>Lado a lado, só o que foi lido</h3>";
    resultados.forEach(function (r) {
      html += '<div class="ferr-bloco"><h4>' + esc(r.rotulo) + "</h4>";
      if (!r.ok) {
        html += "<p>" + esc(r.url) + "</p><p>Não deu para ler agora. " + esc(r.dados.erro || "A página não respondeu.") + "</p></div>";
        return;
      }
      var a = r.dados;
      html += '<p class="ferr-nota-grande">' + esc(a.nota) + "/100</p>" +
        '<p class="ferr-nota">Nota heurística da Lobo sobre a página lida, não é nota do Google. ' +
        esc(a.url_final || r.url) + (a.status ? " · status " + esc(a.status) : "") + "</p>" +
        listaHtml("Corrigir primeiro", a.falhas) +
        listaHtml("O que já está de pé", a.acertos) +
        listaHtml("Sinais GEO lidos", a.geo);
      if (a.dados && typeof a.dados === "object") {
        html += "<p><strong>Dados lidos</strong></p><ul class=\"ferr-lista\">" +
          Object.keys(a.dados).slice(0, 14).map(function (k) {
            return "<li><strong>" + esc(k) + ":</strong> " + esc(a.dados[k]) + "</li>";
          }).join("") + "</ul>";
      }
      html += "</div>";
    });

    var seu = resultados[0];
    var outros = lidos.filter(function (r) { return r !== seu; });
    var leitura = [];
    if (lidos.length > 1) {
      var melhor = lidos.reduce(function (a, b) { return (b.dados.nota || 0) > (a.dados.nota || 0) ? b : a; });
      leitura.push("Na heurística da Lobo sobre as páginas lidas, a maior nota foi de " + melhor.rotulo.toLowerCase() + ", " + melhor.dados.nota + " de 100.");
    }
    if (seu.ok && outros.length && Array.isArray(seu.dados.falhas)) {
      var falhasDosOutros = {};
      outros.forEach(function (r) {
        (r.dados.falhas || []).forEach(function (f) { falhasDosOutros[f] = true; });
      });
      var soSuas = seu.dados.falhas.filter(function (f) { return !falhasDosOutros[f]; });
      if (soSuas.length) leitura.push("Falhas lidas no seu site que não apareceram nos outros lidos, " + soSuas.slice(0, 5).join("; ") + ".");
      else leitura.push("Nenhuma falha do seu site ficou sozinha nesta leitura, o que não quer dizer que esteja tudo pronto.");
    }
    html += "<h4>Leitura da diferença</h4><p>" + esc(leitura.join(" ")) + "</p>" +
      '<p class="ferr-nota">Comparação só das páginas públicas que você informou, lidas agora. Sem tráfego, posição no Google, ' +
      "gasto, vendas ou contagem de concorrentes, porque isso não sai de uma leitura de página.</p>" + resumoHtml("comp");
    mostrar("comp-resultado", html);
    ligarResumo("comp",
      "Oi, Lobo. Comparei sites na central do empresário. " +
      resultados.map(function (r) {
        return r.rotulo + ", " + (r.ok ? r.dados.nota + " de 100 na heurística" : "não deu para ler");
      }).join("; ") + ". Quero um plano de correção do meu site.");
  }

  // ---------- Checklist GEO, respondido pelo visitante ----------

  function avaliarChecklist() {
    var itens = Array.prototype.slice.call(document.querySelectorAll('input[name="geo-check"]'));
    if (!itens.length) return;
    var feitos = [], faltam = [];
    itens.forEach(function (el) {
      var rotulo = el.getAttribute("data-rotulo") || el.value;
      (el.checked ? feitos : faltam).push(rotulo);
    });
    mostrar("geo-resultado",
      "<h3>" + feitos.length + " de " + itens.length + " itens marcados por você</h3>" +
      '<p class="ferr-nota">Contagem do que você marcou nesta tela, não é auditoria automática nem promessa de citação em IA. ' +
      'Para a leitura real da página, rode a <a href="/analise-seo-geo">análise SEO e GEO</a>.</p>' +
      listaHtml("Atacar primeiro, nesta ordem", faltam, 12) +
      listaHtml("Já marcado como feito", feitos, 12) +
      (faltam.length ? "" : "<p>Tudo marcado. O próximo passo é conferir na leitura real e manter o conteúdo vivo, porque checklist parado envelhece.</p>") +
      resumoHtml("geo"));
    ligarResumo("geo",
      "Oi, Lobo. Fiz o checklist GEO na central do empresário e marquei " + feitos.length + " de " + itens.length +
      " itens. O que falta primeiro, " + (faltam.slice(0, 3).join("; ") || "nada marcado como faltante") +
      ". Quero deixar meu site pronto para busca e IA.");
  }

  // ---------- Roteiros manuais de anúncios, sem scraping ----------

  function roteiroAnuncios() {
    var anunciante = valor("ads-anunciante"), segmento = valor("ads-segmento"),
      cidade = valor("ads-cidade"), dominio = valor("ads-dominio"),
      vistos = valor("ads-vistos"), observacoes = valor("ads-observacoes");
    if (!anunciante && !segmento) {
      return aviso("ads-resultado", "Informe pelo menos o anunciante que você quer olhar ou o segmento da busca.");
    }
    var busca = anunciante || segmento;
    var html = "<h3>Roteiro manual, nas bibliotecas oficiais</h3>" +
      "<p>A Lobo não coleta anúncio de ninguém automaticamente. Você abre a biblioteca oficial, procura na mão e anota o que viu. " +
      "Não existe API oficial gratuita que conte concorrentes anunciando no Brasil, gasto ou impressões, então ninguém aqui vai fingir esse número.</p>" +
      "<h4>Meta, Biblioteca de Anúncios</h4><ul class=\"ferr-lista\">" +
      '<li>Abra a <a href="https://www.facebook.com/ads/library" target="_blank" rel="noopener">Biblioteca de Anúncios da Meta</a>.</li>' +
      "<li>Escolha Brasil e todos os anúncios.</li>" +
      "<li>Procure por " + esc(busca) + (cidade ? " e, se a busca ficar larga, teste também " + esc(busca + " " + cidade) : "") + ".</li>" +
      "<li>Abra a página certa e olhe só o que está ativo, criativo, texto, data de início e para onde o anúncio leva.</li></ul>" +
      "<h4>Google, Central de Transparência de Anúncios</h4><ul class=\"ferr-lista\">" +
      '<li>Abra a <a href="https://adstransparency.google.com" target="_blank" rel="noopener">Central de Transparência do Google</a>.</li>' +
      "<li>Escolha a região Brasil.</li>" +
      "<li>Procure por " + esc(dominio || busca) + (dominio ? ", o domínio costuma achar melhor que o nome" : "") + ".</li>" +
      "<li>Filtre por período e formato e olhe os criativos e a última data de exibição.</li></ul>" +
      "<h4>O que observar, sem copiar criativo de ninguém</h4>" +
      "<p>Oferta, prova usada, formato do criativo, página de destino, frequência visível de versões e datas. " +
      "Anúncio no ar não prova que vende, e biblioteca não mostra gasto, clique, palavra comprada nem resultado de anúncio comercial comum.</p>";
    if (vistos || observacoes) {
      html += "<h4>O que você mesmo viu</h4><p>" +
        esc((vistos ? "Anúncios que você contou na tela, " + vistos + ". " : "") + observacoes) +
        "</p><p class=\"ferr-nota\">Registro seu, da sua olhada, nunca coleta automática da Lobo.</p>";
    } else {
      html += '<p class="ferr-nota">Depois de olhar, volte, preencha quantos anúncios você viu e as observações, e gere de novo para o resumo sair completo.</p>';
    }
    mostrar("ads-resultado", html + resumoHtml("ads"));
    ligarResumo("ads",
      "Oi, Lobo. Fiz o roteiro de anúncios na central do empresário" +
      (anunciante ? " olhando " + anunciante : "") + (segmento ? ", segmento " + segmento : "") +
      (cidade ? " em " + cidade : "") + ". " +
      (vistos ? "Contei " + vistos + " anúncios na tela. " : "") +
      (observacoes ? "O que eu vi, " + observacoes + " " : "") +
      "Quero montar minha campanha sem chutar número.");
  }

  // ---------- Palavras-chave por regras, sem volume ----------

  function gerarPalavras() {
    var servico = valor("kw-servico"), cidade = valor("kw-cidade"), publico = valor("kw-publico");
    if (!servico || !cidade) return aviso("kw-resultado", "Preencha o serviço ou produto e a cidade.");
    var s = servico.toLowerCase(), c = cidade;
    var grupos = [
      { nome: "Intenção de contratar ou comprar", itens: [
        s + " em " + c, s + " " + c, "contratar " + s + " em " + c,
        s + " perto de mim", "melhor " + s + " em " + c,
      ] },
      { nome: "Preço e orçamento, para responder com a sua faixa real", itens: [
        "quanto custa " + s + " em " + c, "preço de " + s, "orçamento de " + s + " em " + c,
        s + " parcelado",
      ] },
      { nome: "Comparação e escolha", itens: [
        "como escolher " + s, s + " vale a pena", "o que olhar antes de contratar " + s,
        "erros ao contratar " + s,
      ] },
      { nome: "Perguntas que viram conteúdo e GEO", itens: [
        "como funciona " + s, "quanto tempo leva " + s, "o que está incluído em " + s,
        "quem precisa de " + s + " em " + c,
      ] },
    ];
    if (publico) {
      grupos.push({ nome: "Para o seu público", itens: [
        s + " para " + publico.toLowerCase(), s + " para " + publico.toLowerCase() + " em " + c,
      ] });
    }
    var paginas = [
      "Página principal de " + s + " em " + c + ", com oferta, prova e contato claro",
      "Página de preço ou orçamento, só com faixa que você confirma de verdade",
      "Perguntas frequentes com as dúvidas reais de cliente",
      "Um conteúdo de comparação honesta, sem falar mal de concorrente sem prova",
    ];
    var texto = "Palavras-chave por regras, sem volume, para " + s + " em " + c + "\n";
    var html = "<h3>Clusters por intenção</h3>" +
      '<p class="ferr-nota">Gerado por regras com o que você digitou. Sem volume, sem concorrência e sem lance, ' +
      "porque esse número só vem do Google Ads aprovado ou de provedor pago, e inventar volume aqui seria mentira.</p>";
    grupos.forEach(function (g) {
      html += listaHtml(g.nome, g.itens, 10);
      texto += "\n" + g.nome + "\n" + g.itens.map(function (i) { return "- " + i; }).join("\n") + "\n";
    });
    html += listaHtml("Páginas sugeridas", paginas, 10) +
      '<button type="button" class="btn btn--primary ferr-cta" id="kw-copiar">Copiar as palavras-chave</button>' + resumoHtml("kw");
    texto += "\nPáginas sugeridas\n" + paginas.map(function (i) { return "- " + i; }).join("\n");
    mostrar("kw-resultado", html);
    $("kw-copiar").addEventListener("click", function () { copiar(texto, this); });
    ligarResumo("kw",
      "Oi, Lobo. Gerei palavras-chave por regras na central do empresário para " + s + " em " + c +
      ", sem volume inventado. Quero transformar isso em páginas e campanha de verdade.");
  }

  // ---------- Amostra controlada de prompts ----------

  function rodarAmostra() {
    var empresa = valor("amostra-empresa"), segmento = valor("amostra-segmento"),
      cidade = valor("amostra-cidade"), uf = valor("amostra-uf");
    if (!empresa || !segmento || !cidade) {
      return aviso("amostra-resultado", "Preencha empresa, segmento e cidade. A UF é opcional.");
    }
    aviso("amostra-resultado", "Rodando os três prompts fixos da amostra. Pode levar alguns segundos...");
    consultar({ acao: "amostra", empresa: empresa, segmento: segmento, cidade: cidade, uf: uf }, this, 75000).then(function (d) {
      if (!d.ok) return aviso("amostra-resultado", d.erro);
      var html = "<h3>Amostra controlada de prompts</h3>" +
        '<p class="ferr-nota">Data, ' + esc(d.data) + ". Modelo, " + esc(d.modelo) +
        ". Conhecimento do modelo, sem busca ao vivo.</p>";
      d.resultados.forEach(function (r, i) {
        html += '<div class="ferr-bloco"><p><strong>Prompt ' + (i + 1) + ":</strong> " + esc(r.prompt) + "</p>" +
          (r.estado === "respondido"
            ? "<p>" + esc(r.resposta) + "</p><p class=\"ferr-nota\">Nome da empresa nesta resposta, " +
              (r.nomeApareceu ? "apareceu" : "não apareceu") + ".</p>"
            : "<p>Este prompt ficou indisponível nesta tentativa.</p>") + "</div>";
      });
      mostrar("amostra-resultado", html + '<p class="ferr-nota">' + esc(d.aviso) + "</p>" + resumoHtml("amostra"));
      var apareceram = d.resultados.filter(function (r) { return r.nomeApareceu; }).length;
      ligarResumo("amostra",
        "Oi, Lobo. Rodei a amostra controlada de prompts na central do empresário para " + empresa +
        ", " + segmento + " em " + cidade + ". O nome apareceu em " + apareceram + " das " + d.resultados.length +
        " respostas desta amostra, sem busca ao vivo. Quero melhorar meu GEO de verdade.");
    });
  }

  // ---------- Ligações ----------

  function ligar(id, evento, funcao) {
    var el = $(id);
    if (el) el.addEventListener(evento, funcao);
  }
  ligar("rotina-form", "submit", gerarRotina);
  ligar("rotina-ibge", "click", carregarMunicipios);
  ligar("rotina-cep-botao", "click", buscarCep);
  ligar("rotina-feriados", "click", carregarFeriados);
  ligar("calc-conversao-botao", "click", calcularConversao);
  ligar("calc-resposta-botao", "click", calcularResposta);
  ligar("calc-capacidade-botao", "click", calcularCapacidade);
  ligar("calc-custo-botao", "click", calcularCusto);
  ligar("calc-ticket-botao", "click", calcularTicket);
  ligar("utm-botao", "click", gerarUtm);
  ligar("whats-botao", "click", gerarWhats);
  ligar("tecnico-pagespeed", "click", conferirPagespeed);
  ligar("tecnico-dns", "click", conferirDns);
  ligar("tecnico-rdap", "click", conferirRdap);
  ligar("comp-botao", "click", compararSites);
  ligar("geo-botao", "click", avaliarChecklist);
  ligar("ads-botao", "click", roteiroAnuncios);
  ligar("kw-botao", "click", gerarPalavras);
  ligar("amostra-botao", "click", rodarAmostra);
})();
