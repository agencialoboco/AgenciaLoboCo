(function(){
var f=document.getElementById("plano-form"); if(!f) return;
var out=document.getElementById("plano-resumo"), whats=document.getElementById("plano-whats"), estrategia="";
function vals(n){return Array.prototype.slice.call(f.querySelectorAll('input[name="'+n+'"]:checked')).map(function(i){return i.value;});}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function render(){
 var o=vals("objetivo")[0],s=vals("segmento")[0],h=vals("hoje"),sv=vals("servicos"),c=vals("canais"),ct=vals("conteudo")[0],u=vals("urgencia")[0];
 var nome=document.getElementById("plano-nome").value.trim(),emp=document.getElementById("plano-empresa").value.trim(),obs=document.getElementById("plano-obs").value.trim();
 var linhas=[];
 if(o)linhas.push(["Objetivo",o]); if(s)linhas.push(["Segmento",s]);
 if(h.length)linhas.push(["Já tem hoje",h.join(", ")]);
 if(sv.length)linhas.push(["Entra no plano",sv.join(", ")]);
 if(c.length)linhas.push(["Canais",c.join(", ")]);
 if(ct)linhas.push(["Conteúdo",ct]); if(u)linhas.push(["Urgência",u]);
 if(emp)linhas.push(["Empresa",emp]); if(obs)linhas.push(["O que trava hoje",obs]);
 var passos=[];
 if(sv.indexOf("Site novo ou refeito")>-1)passos.push("Começar pela demonstração gratuita do site. Se gostar e seguir, o site fica entre R$700 e R$1.600 em 10x, conforme o escopo.");
 if(sv.indexOf("CRM")>-1||sv.indexOf("Automação de marketing")>-1)passos.push("Organizar contatos, etapas e retorno para nenhum lead depender de memória.");
 if(sv.indexOf("Tráfego pago")>-1)passos.push("Anunciar só com o caminho até o contato pronto e medido, com a verba de mídia separada.");
 if(sv.indexOf("SEO e GEO")>-1)passos.push("Arrumar a base que Google e IAs conseguem ler, sem promessa de posição ou data.");
 if(sv.length&&!(sv.length===1&&sv[0]==="Site novo ou refeito"))passos.push("Valores além do site: Perfeito, já irei lhe passar. O Gabriel avalia o escopo e passa o valor exato.");
 if(!linhas.length){out.innerHTML="<p>Escolha as opções acima e o plano aparece aqui.</p>";}
 else out.innerHTML="<ul class='ferr-lista'>"+linhas.map(function(l){return "<li><strong>"+esc(l[0])+":</strong> "+esc(l[1])+"</li>";}).join("")+"</ul>"+(passos.length?"<h3>Caminho sugerido</h3><ul class='ferr-lista'>"+passos.map(function(p){return "<li>"+esc(p)+"</li>";}).join("")+"</ul>":"");
 var msg="Olá, Gabriel!"+(nome?" Sou "+nome+".":"")+" Montei meu plano no site da Lobo.\n\n"+linhas.map(function(l){return l[0]+": "+l[1];}).join("\n")+(estrategia?"\n\nEstratégia da IA:\n"+estrategia:"")+"\n\nQuero falar com você para fechar o escopo.";
 whats.href="https://wa.me/5521979716810?text="+encodeURIComponent(msg);
}
document.getElementById("plano-ia").addEventListener("click",function(){
 var saida=document.getElementById("plano-ia-saida");saida.innerHTML="<p>Construindo a estratégia pelas suas escolhas.</p>";
 fetch("/api/ferramenta",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tipo:"plano",dados:{resumo:out.innerText.slice(0,1800)}})})
 .then(function(r){return r.ok?r.json():null;})
 .then(function(r){estrategia=(r&&r.resposta)||"";render();saida.innerHTML=estrategia?"<h3>Estratégia construída pela IA</h3><p style='white-space:pre-line'>"+esc(estrategia)+"</p><p><strong>Agora entre em contato com o Gabriel no WhatsApp</strong> pelo botão abaixo. A estratégia já vai resumida na mensagem.</p>":"<p>A IA não respondeu agora. O plano por regras acima continua valendo, e o botão do WhatsApp leva o resumo ao Gabriel.</p>";})
 .catch(function(){saida.innerHTML="<p>A IA não respondeu agora. O plano por regras acima continua valendo.</p>";});
});
f.addEventListener("input",render); f.addEventListener("change",render); render();
})();
