(function(){
"use strict";
var f=document.getElementById("analise-form"); if(!f) return;
var out=document.getElementById("analise-resultado"),btn=document.getElementById("analise-botao");
var WA="5521979716810";
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function lista(t,items,cls){return items&&items.length?"<h3>"+t+"</h3><ul class='ferr-lista "+(cls||"")+"'>"+items.map(function(i){return "<li>"+esc(i)+"</li>";}).join("")+"</ul>":"";}
function faixa(n){return n>=80?["boa","Base forte"]:n>=55?["media","Dá para melhorar"]:["fraca","Precisa de atenção"];}
function medidor(n){
  var fx=faixa(n),r=52,c=2*Math.PI*r,off=c*(1-n/100);
  return "<div class='ferr-medidor ferr-medidor--"+fx[0]+"' role='img' aria-label='Nota "+n+" de 100, "+fx[1]+"'>"+
    "<svg viewBox='0 0 120 120' aria-hidden='true'><circle cx='60' cy='60' r='"+r+"' class='ferr-medidor__trilho'/>"+
    "<circle cx='60' cy='60' r='"+r+"' class='ferr-medidor__arco' style='stroke-dasharray:"+c.toFixed(1)+";stroke-dashoffset:"+c.toFixed(1)+"' data-alvo='"+off.toFixed(1)+"'/></svg>"+
    "<div class='ferr-medidor__num'><strong>"+n+"</strong><span>/100</span></div><p class='ferr-medidor__rotulo'>"+fx[1]+"</p></div>";
}
var ETAPAS=["Abrindo a página pública...","Lendo título, descrição e títulos...","Conferindo robots.txt e sitemap...","Procurando dados estruturados e sinais GEO...","Pedindo o resumo para a IA..."];
var etapaTimer=null;
function progresso(){
  var i=0;
  out.hidden=false;
  out.innerHTML="<div class='ferr-progresso' role='status'><span class='ferr-progresso__barra'><i></i></span><p>"+ETAPAS[0]+"</p></div>";
  var p=out.querySelector(".ferr-progresso p");
  etapaTimer=setInterval(function(){i=Math.min(i+1,ETAPAS.length-1);p.textContent=ETAPAS[i];},2600);
}
function para(){if(etapaTimer){clearInterval(etapaTimer);etapaTimer=null;}btn.disabled=false;btn.textContent="Analisar agora";}
function waLink(texto){return "https://wa.me/"+WA+"?text="+encodeURIComponent(texto);}
f.addEventListener("submit",function(e){
  e.preventDefault();
  var url=document.getElementById("analise-url").value.trim();
  if(!url){document.getElementById("analise-url").focus();return;}
  btn.disabled=true;btn.textContent="Analisando...";progresso();
  var ctrl=window.AbortController?new AbortController():null;
  var timer=setTimeout(function(){if(ctrl)ctrl.abort();},35000);
  fetch("/api/analise",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:url}),signal:ctrl?ctrl.signal:undefined})
  .then(function(r){return r.json().catch(function(){return {erro:"Resposta inesperada do servidor."};}).then(function(j){return {ok:r.ok,j:j};});})
  .then(function(x){clearTimeout(timer);para();
    if(!x.ok){out.innerHTML="<h2>Não consegui analisar</h2><p>"+esc(x.j.erro||"A página não respondeu.")+"</p><p>Confira se o endereço é público e tente de novo, ou chame o Gabriel no WhatsApp.</p><a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='"+waLink("Olá, Gabriel! Quero uma análise SEO e GEO do meu site: "+url)+"'>Pedir no WhatsApp</a>";return;}
    var a=x.j;
    var relatorio="Análise SEO e GEO da Lobo\nSite: "+a.url_final+"\nNota heurística: "+a.nota+"/100\n\nCorrigir primeiro:\n"+(a.falhas.map(function(s){return "- "+s;}).join("\n")||"- nenhuma falha grande lida")+"\n\nSinais GEO:\n"+a.geo.map(function(s){return "- "+s;}).join("\n")+(a.resumo_ia?"\n\nResumo: "+a.resumo_ia:"");
    var msg="Olá, Gabriel! Fiz a análise SEO e GEO no site da Lobo.\n\nSite: "+a.url_final+"\nNota heurística: "+a.nota+"/100\nPrincipais falhas: "+(a.falhas.slice(0,5).join("; ")||"nenhuma falha grande lida")+"\n\nPode me passar o próximo passo?";
    out.innerHTML="<h2>Resultado da página lida</h2>"+medidor(a.nota)+
      "<p class='ferr-nota'>Nota heurística da Lobo sobre o que foi lido agora, não é nota do Google. Endereço final: "+esc(a.url_final)+" · status "+esc(a.status)+"</p>"+
      (a.resumo_ia?"<div class='ferr-resumo-ia'><h3>Resumo da IA</h3><p>"+esc(a.resumo_ia)+"</p></div>":"")+
      lista("Corrigir primeiro",a.falhas,"ferr-lista--falha")+lista("O que já está de pé",a.acertos,"ferr-lista--ok")+lista("Sinais GEO lidos",a.geo)+
      "<details class='ferr-detalhes'><summary>Dados lidos da página</summary><ul class='ferr-lista'>"+Object.keys(a.dados).map(function(k){return "<li><strong>"+esc(k)+":</strong> "+esc(a.dados[k])+"</li>";}).join("")+"</ul></details>"+
      "<div class='ferr-acoes'><a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='"+waLink(msg)+"'>Mandar esta análise no WhatsApp</a>"+
      "<button type='button' class='btn ferr-cta' id='analise-copiar'>Copiar relatório</button></div>"+
      "<p class='ferr-nota'>Quer a nota de velocidade do Google também? Use a <a href='/central-do-empresario'>Central do empresário</a>. Depois, <a href='/plano-de-marketing'>monte o seu plano</a>.</p>";
    var arco=out.querySelector(".ferr-medidor__arco");
    if(arco)requestAnimationFrame(function(){requestAnimationFrame(function(){arco.style.strokeDashoffset=arco.getAttribute("data-alvo");});});
    var copiar=document.getElementById("analise-copiar");
    copiar.addEventListener("click",function(){
      var ok=function(){copiar.textContent="Copiado";setTimeout(function(){copiar.textContent="Copiar relatório";},1800);};
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(relatorio).then(ok,ok);else ok();
    });
    out.scrollIntoView({behavior:"smooth",block:"start"});
  })
  .catch(function(){clearTimeout(timer);para();out.innerHTML="<h2>A análise demorou demais</h2><p>A página pode estar lenta ou bloqueando leitura. Tente de novo ou chame o Gabriel no WhatsApp.</p><a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='"+waLink("Olá, Gabriel! Quero uma análise SEO e GEO do meu site: "+url)+"'>Pedir no WhatsApp</a>";});
});
})();
