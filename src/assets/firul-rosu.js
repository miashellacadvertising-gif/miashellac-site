(function(){
  var io='IntersectionObserver' in window?new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('fr-in');io.unobserve(e.target);}});},{threshold:.15}):null;
  document.querySelectorAll('.fr-reveal').forEach(function(el){io?io.observe(el):el.classList.add('fr-in');});
  var c=document.getElementById('fr-count');
  if(c){var end=new Date('2026-12-25T00:00:00+02:00').getTime();
    var tick=function(){var d=Math.max(0,end-Date.now());var v=[Math.floor(d/864e5),Math.floor(d/36e5)%24,Math.floor(d/6e4)%60,Math.floor(d/1e3)%60];
      ['d','h','m','s'].forEach(function(k,i){var n=c.querySelector('[data-k="'+k+'"]');if(n)n.textContent=String(v[i]).padStart(2,'0');});};
    tick();setInterval(tick,1000);}
  var r=document.getElementById('fr-result');
  document.querySelectorAll('.fr-chest').forEach(function(b){b.addEventListener('click',function(){
    var big=b.classList.contains('big');
    r.innerHTML=big?'<b>Balaurii!</b> Ca fata babei, ai ales ambalajul: lada mare, plină de sclipici. În marketing, asta e reclama zgomotoasă care promite totul și nu livrează nimic. Mai încearcă o dată: alege povestea.'
      :'<b>Ai ales ca fata moșneagului.</b> Lada mică nu striga, dar avea în ea o poveste și o răsplată adevărată. Exact așa construim brandurile la MIA: nu ambalaj, ci poveste. Cadoul tău: <a href="/comunitate/">un loc la întâlnirea Ușa Roșie</a> și ușa 12 a calendarului, pe 21 decembrie.';
    r.classList.remove('on');void r.offsetWidth;r.classList.add('on');
  });});
})();
