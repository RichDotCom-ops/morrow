try{var t=localStorage.getItem("aq_theme");if(t==="dark"||t==="light")document.documentElement.setAttribute("data-theme",t)}catch(e){}
// Highlights the current section in the guide sidebar as you scroll.
(function(){
  var links=[].slice.call(document.querySelectorAll('.side a[href^="#"]')),map={};
  links.forEach(function(a){var s=document.getElementById(a.getAttribute('href').slice(1));if(s)map[s.id]=a});
  if(!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){links.forEach(function(a){a.classList.remove('on')});map[e.target.id]&&map[e.target.id].classList.add('on')}})},{rootMargin:'-80px 0px -65% 0px'});
  Object.keys(map).forEach(function(k){io.observe(document.getElementById(k))});
})();
