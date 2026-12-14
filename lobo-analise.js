(function(){
var f=document.getElementById("analise-form"); if(!f) return;
var out=document.getElementById("analise-resultado"),btn=document.getElementById("analise-botao");
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function lista(t,items){return items&&items.length?"<h3>"+t+"</h3><ul class='ferr-lista'>"+items.map(function(i){return "<li>"+esc(i)+"</li>";}).join("")+"</ul>":"";}
f.addEventListener("submit",function(e){
 e.preventDefault(); var url=document.getElementById("analise-url").value.trim();
 out.hidden=false; out.innerHTML="<p>Lendo a página pública agora. Isso pode levar alguns segundos.</p>"; btn.disabled=true;
 var ctrl=window.AbortController?new AbortController():null;
 var timer=setTimeout(function(){if(ctrl)ctrl.abort();},30000);
 fetch("/api/analise",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({url:url}),signal:ctrl?ctrl.signal:undefined})
 .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j};});})
 .then(function(x){clearTimeout(timer);btn.disabled=false;
   if(!x.ok){out.innerHTML="<h2>Não consegui analisar</h2><p>"+esc(x.j.erro||"A página não respondeu.")+"</p><p>Confira se o endereço é público e tente de novo, ou chame o Gabriel no WhatsApp.</p><a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='https://wa.me/5521979716810?text="+encodeURIComponent("Olá, Gabriel! Quero uma análise SEO e GEO do meu site: "+url)+"'>Pedir no WhatsApp</a>";return;}
   var a=x.j;
   var msg="Olá, Gabriel! Fiz a análise SEO e GEO no site da Lobo.\n\nSite: "+a.url_final+"\nNota heurística: "+a.nota+"/100\nPrincipais falhas: "+(a.falhas.slice(0,5).join("; ")||"nenhuma falha grande lida")+"\n\nPode me passar o próximo passo?";
   out.innerHTML="<h2>Resultado da página lida</h2><p class='ferr-nota-grande'>"+a.nota+"/100</p><p class='ferr-nota'>Nota heurística da Lobo sobre o que foi lido agora, não é nota do Google. Endereço final: "+esc(a.url_final)+" · status "+a.status+"</p>"
   +(a.resumo_ia?"<h3>Resumo</h3><p>"+esc(a.resumo_ia)+"</p>":"")
   +lista("Corrigir primeiro",a.falhas)+lista("O que já está de pé",a.acertos)+lista("Sinais GEO lidos",a.geo)
   +"<h3>Dados lidos</h3><ul class='ferr-lista'>"+Object.keys(a.dados).map(function(k){return "<li><strong>"+esc(k)+":</strong> "+esc(a.dados[k])+"</li>";}).join("")+"</ul>"
   +"<a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='https://wa.me/5521979716810?text="+encodeURIComponent(msg)+"'>Mandar esta análise no WhatsApp</a>"
   +"<p class='ferr-nota'>Depois da análise, <a href='/plano-de-marketing'>monte o seu plano</a> com o que precisa entrar.</p>";
 })
 .catch(function(){clearTimeout(timer);btn.disabled=false;out.innerHTML="<h2>A análise demorou demais</h2><p>A página pode estar lenta ou bloqueando leitura. Tente de novo ou chame o Gabriel no WhatsApp.</p>";});
});
})();
