(function(){
var f=document.getElementById("insta-form");if(!f)return;
var out=document.getElementById("insta-resultado");
function esc(s){return String(s||"").replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
var dicas={bio:"Reescrever a bio com o que vende, para quem e próximo passo",foto:"Trocar a foto por logo ou rosto legível no celular",destaques:"Organizar destaques de serviços, prova e contato",frequencia:"Criar ritmo semanal possível, sem depender de inspiração",reels:"Entrar com reels curtos de dor, bastidor e prova",carrosseis:"Fazer carrosséis que ensinam e terminam em conversa",stories:"Usar stories com pergunta forte e caminho para o WhatsApp",link:"Ligar a bio a um site ou caminho claro de contato",whatsapp:"Arrumar resposta rápida e retorno no WhatsApp",identidade:"Fechar uma identidade consistente nas peças",prova:"Mostrar prova real, sempre com autorização",atendimento:"Organizar próximo passo e retorno, fora da memória"};
f.addEventListener("submit",function(e){
 e.preventDefault();
 var arroba=document.getElementById("insta-arroba").value.trim(),seg=document.getElementById("insta-segmento").value.trim(),obj=document.getElementById("insta-objetivo").value.trim();
 var dados={},fracos=[],fortes=0,total=0;
 Object.keys(dicas).forEach(function(k){var i=f.querySelector('input[name="'+k+'"]:checked');if(!i)return;total++;dados[k]=i.value;
  var ops=Array.prototype.slice.call(f.querySelectorAll('input[name="'+k+'"]'));var idx=ops.indexOf(i);
  if(idx===0)fortes++;else fracos.push(dicas[k]);});
 if(total<4){out.hidden=false;out.innerHTML="<h2>Responde um pouco mais</h2><p>Com menos de 4 respostas a avaliação viraria chute.</p>";return;}
 var nota=Math.round(fortes/total*100);
 function mostra(ia){
  var msg="Olá, Gabriel! Fiz a avaliação guiada do Instagram no site da Lobo.\n\nInstagram: "+(arroba||"não informado")+"\nSegmento: "+(seg||"não informado")+"\nObjetivo: "+(obj||"não informado")+"\nRespostas fortes: "+fortes+" de "+total+"\nPrioridades: "+fracos.slice(0,5).join("; ")+"\n\nPode me passar o próximo passo?";
  out.hidden=false;
  out.innerHTML="<h2>Sua avaliação guiada</h2><p class='ferr-nota-grande'>"+nota+"/100</p><p class='ferr-nota'>Nota só das suas respostas, não é leitura automática da conta nem dado do Instagram.</p>"
  +(ia?"<h3>Leitura da IA</h3><p>"+esc(ia)+"</p>":"")
  +(fracos.length?"<h3>Prioridades</h3><ul class='ferr-lista'>"+fracos.map(function(x){return "<li>"+esc(x)+"</li>";}).join("")+"</ul>":"<p>Pelas respostas, a base está de pé. O próximo ganho é consistência e medição.</p>")
  +"<a class='btn btn--primary ferr-cta' target='_blank' rel='noopener' href='https://wa.me/5521979716810?text="+encodeURIComponent(msg)+"'>Mandar esta avaliação no WhatsApp</a>";
 }
 out.hidden=false;out.innerHTML="<p>Montando a avaliação pelas suas respostas.</p>";
 fetch("/api/ferramenta",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({tipo:"instagram",dados:{arroba:arroba,segmento:seg,objetivo:obj,respostas:dados,prioridades:fracos}})})
 .then(function(r){return r.ok?r.json():null;}).then(function(r){mostra(r&&r.resposta);}).catch(function(){mostra("");});
});
})();
