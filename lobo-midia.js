(function(){
var f=document.getElementById("midia-form"); if(!f) return;
var out=document.getElementById("midia-resumo"), whats=document.getElementById("midia-whats"), leitura="";
function id(s){return document.getElementById(s);}
function txt(s){return id(s).value.trim();}
function num(s){var v=parseFloat(String(id(s).value||"").replace(/\./g,"").replace(",","."));return isFinite(v)&&v>0?v:0;}
function val(n){var e=f.querySelector('input[name="'+n+'"]:checked');return e?e.value:"";}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function brl(v){return v.toLocaleString("pt-BR",{style:"currency",currency:"BRL",maximumFractionDigits:v>=100?0:2});}
function dados(){
 return {negocio:txt("m-negocio"),segmento:val("segmento"),cidade:txt("m-cidade"),produto:txt("m-produto"),
  ticket:num("m-ticket"),orcamento:num("m-orcamento"),objetivo:val("objetivo"),canais:val("canais")||"Os dois",
  destino:val("destino"),anuncia:val("anuncia"),margem:num("m-margem"),capacidade:num("m-capacidade"),
  cpc:num("m-cpc"),conversao:num("m-conversao"),fechamento:num("m-fechamento")};
}
function simular(d){
 var g=50, motivos=[];
 if(["Serviço local","Clínica ou saúde","Advocacia ou consultoria"].indexOf(d.segmento)>-1){g+=15;motivos.push("serviço procurado quando a necessidade já existe pesa para a busca no Google");}
 if(["Loja ou comércio","Educação ou curso"].indexOf(d.segmento)>-1){g-=10;motivos.push("oferta que se mostra bem em imagem e vídeo pesa para a Meta");}
 if(["Ligações","Leads"].indexOf(d.objetivo)>-1){g+=10;motivos.push("objetivo de contato direto combina com intenção de busca");}
 if(d.objetivo==="Reconhecimento"){g-=25;motivos.push("reconhecimento se constrói melhor com descoberta e repetição na Meta");}
 if(d.objetivo==="Vendas"){g-=5;motivos.push("venda pede oferta visível e remarketing, sem abandonar quem já procura");}
 if(d.destino==="Só Instagram"){g-=15;motivos.push("sem página própria, a Meta recebe melhor o clique por enquanto");}
 g=Math.max(20,Math.min(80,Math.round(g/5)*5));
 if(d.canais==="Só Google")g=100; if(d.canais==="Só Meta")g=0;
 if(!motivos.length)motivos.push("ponto de partida equilibrado para o primeiro teste, ajustado pelos dados reais depois");
 return {google:g,meta:100-g,motivo:motivos.join("; ")+"."};
}
function render(){
 var d=dados();
 if(!d.negocio||!d.orcamento||!d.ticket){out.innerHTML="<p>Preencha nome do negócio, valor do produto ou serviço e quanto pode gastar por mês. A simulação aparece aqui.</p>";whats.href="https://wa.me/5521979716810";return null;}
 var s=simular(d), dia=d.orcamento/30.4, secoes=[], alertas=[];
 secoes.push(["Divisão sugerida para começar",(s.google?"Google Ads "+s.google+"% ("+brl(d.orcamento*s.google/100)+" por mês). ":"")+(s.meta?"Meta Ads "+s.meta+"% ("+brl(d.orcamento*s.meta/100)+" por mês). ":"")+"Motivo: "+s.motivo+" É ponto de partida de teste, não promessa de resultado."]);
 secoes.push(["Orçamento diário","Cerca de "+brl(dia)+" por dia no total, calculado do valor mensal que você informou. A verba de mídia é paga às plataformas, separada de qualquer serviço da Lobo."]);
 var est=[];
 if(s.google)est.push("Google: uma campanha de busca por serviço principal, grupos por intenção, região de "+(d.cidade||"atendimento")+", palavras de quem quer contratar, negativas desde o primeiro dia e extensões de ligação e local quando couber.");
 if(s.meta)est.push("Meta: campanha de "+(d.objetivo||"contatos").toLowerCase()+" com um conjunto de público da região e, só quando houver base real, remarketing de quem visitou ou interagiu.");
 secoes.push(["Estrutura de campanha",est.join(" ")]);
 secoes.push(["Criativos necessários",(s.google?"Anúncios de busca com serviço, cidade e próximo passo claros. ":"")+(s.meta?"Imagens e vídeos curtos do serviço real, prova verdadeira quando houver autorização e um CTA só por peça. ":"")+"Nada de promessa que o negócio não cumpre."]);
 secoes.push(["Antes de gastar e rastreamento","Destino que abre rápido no celular, WhatsApp ou formulário funcionando, tags e pixel instalados, conversão de contato marcada e cada lead registrado com origem. Sem isso, anúncio vira gasto sem leitura."]);
 secoes.push(["Métricas para acompanhar","Gasto, impressões, cliques, CTR, CPC, conversões, CPA, qualidade do lead e vendas registradas pelo próprio negócio. Número de plataforma é atribuição dela, não receita provada."]);
 if(d.canais==="Os dois"&&d.orcamento<900)alertas.push("Com este orçamento mensal, dividir em dois canais dilui o teste. Considere começar pelo canal maior da divisão e abrir o segundo com dado real.");
 if(d.destino==="Só Instagram"||d.destino==="Ainda não tenho")alertas.push("Sem página própria, rastreamento e remarketing ficam limitados. A demonstração do site da Lobo é gratuita; se seguir, o site fica entre R$700 e R$1.600 em 10x.");
 if(d.ticket&&d.orcamento/d.ticket<3)alertas.push("O orçamento do mês é pequeno perto do ticket, então o teste precisa de paciência e de um objetivo só.");
 if(d.capacidade)alertas.push("Capacidade informada de "+d.capacidade+" atendimentos por mês: campanha boa também se pausa ou se ajusta quando a agenda enche.");
 if(d.anuncia==="Já anuncio")alertas.push("Como você já anuncia, a leitura de verdade vem dos dados da sua conta, que só você pode autorizar ou exportar. Esta página não acessa conta nenhuma.");
 if(alertas.length)secoes.push(["Alertas",alertas.join(" ")]);
 var hip=[];
 if(d.cpc){var cl=d.orcamento/d.cpc;hip.push(Math.round(cl)+" cliques pela conta do orçamento dividido pelo CPC que você informou");
  if(d.conversao){var cv=cl*d.conversao/100;hip.push(cv.toFixed(1).replace(".",",")+" conversões pela taxa informada");
   if(d.fechamento){var vd=cv*d.fechamento/100;hip.push(vd.toFixed(1).replace(".",",")+" vendas e "+brl(vd*d.ticket)+" de receita pelas taxas informadas");}}}
 if(d.margem&&d.margem<=100)hip.push("CPA máximo de referência de "+brl(d.ticket*d.margem/100)+", só ticket vezes margem, sem custos fixos, imposto, equipe ou serviço da agência");
 if(hip.length)secoes.push(["Cenário hipotético, só matemática",hip.join("; ")+". Matemática com os números que você informou, não previsão da Lobo nem garantia das plataformas."]);
 secoes.push(["Primeiros passos","Fechar objetivo e destino, instalar rastreamento, subir uma campanha por canal escolhido, ler os primeiros dados reais e só então mexer em divisão e verba. Valores de serviço além do site: Perfeito, já irei lhe passar."]);
 out.innerHTML=secoes.map(function(x){return "<h3>"+esc(x[0])+"</h3><p>"+esc(x[1])+"</p>";}).join("");
 var msg="Olá, Gabriel! Fiz a simulação de mídia no site da Lobo.\n\nNegócio: "+d.negocio+(d.segmento?"\nSegmento: "+d.segmento:"")+(d.cidade?"\nCidade: "+d.cidade:"")+(d.produto?"\nProduto ou serviço: "+d.produto:"")+"\nTicket: "+brl(d.ticket)+"\nPosso gastar em mídia: "+brl(d.orcamento)+" por mês"+(d.objetivo?"\nObjetivo: "+d.objetivo:"")+"\nCanais: "+d.canais+"\nDivisão sugerida: Google "+s.google+"%, Meta "+s.meta+"%"+(leitura?"\n\nLeitura da IA:\n"+leitura:"")+"\n\nQuero falar com você sobre anunciar.";
 whats.href="https://wa.me/5521979716810?text="+encodeURIComponent(msg);
 return {d:d,s:s};
}
id("midia-ia").addEventListener("click",function(){
 var r=render(), saida=id("midia-ia-saida");
 if(!r){saida.innerHTML="<p>Preencha primeiro negócio, ticket e orçamento.</p>";return;}
 saida.innerHTML="<p>Lendo a simulação com a IA.</p>";
 var d=r.d;
 fetch("/api/ferramenta",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tipo:"midia",dados:{segmento:d.segmento,cidade:d.cidade,produto:d.produto,objetivo:d.objetivo,canais:d.canais,google_pct:r.s.google,meta_pct:r.s.meta,motivo:r.s.motivo,destino:d.destino,ja_anuncia:d.anuncia,tem_cpc_informado:!!d.cpc,tem_margem_informada:!!d.margem}})})
 .then(function(x){return x.ok?x.json():null;})
 .then(function(x){leitura=(x&&x.resposta)||"";render();saida.innerHTML=leitura?"<h3>Leitura da IA</h3><p style='white-space:pre-line'>"+esc(leitura)+"</p><p><strong>Agora fale com o Gabriel no WhatsApp</strong> pelo botão abaixo. A simulação já vai resumida.</p>":"<p>A IA não respondeu agora. A simulação por regras acima continua valendo, e o botão do WhatsApp leva o resumo ao Gabriel.</p>";})
 .catch(function(){saida.innerHTML="<p>A IA não respondeu agora. A simulação por regras acima continua valendo.</p>";});
});
f.addEventListener("input",render); f.addEventListener("change",render); render();
})();
