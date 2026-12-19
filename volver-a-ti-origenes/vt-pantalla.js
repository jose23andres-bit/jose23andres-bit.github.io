/* VOLVER A TI · ORÍGENES — pantalla encendida en el móvil.
   Durante la intro y mientras se usa la web, pide al navegador que la pantalla no se oscurezca
   ni se apague (Screen Wake Lock). Tras 2 minutos sin tocar nada se libera y el móvil vuelve a su
   comportamiento normal, para no gastar batería.
   Safari (iPhone) solo lo concede después de un toque; por eso se vuelve a pedir al tocar.
   No cambia nada más de la página. */
(function(){
  'use strict';
  var wl=navigator.wakeLock;
  if(!wl||typeof wl.request!=='function')return;
  if(!(window.matchMedia&&(matchMedia('(pointer:coarse)').matches||matchMedia('(hover:none)').matches)))return;
  var IDLE=120000,lock=null,asking=0,askingTap=0,failAt=0,last=Date.now(),timer=0;
  function idle(){return Date.now()-last>=IDLE}
  function free(l){try{l.release().catch(function(){})}catch(e){}}
  function drop(){var l=lock;lock=null;if(l)free(l)}
  function take(tap){
    if(lock||document.visibilityState!=='visible'||idle())return;
    if(tap?askingTap:(asking||(failAt&&Date.now()-failAt<4000)))return;
    var p;try{p=wl.request('screen')}catch(e){failAt=Date.now();return}
    if(tap)askingTap++;else asking++;
    p.then(function(l){
      if(tap)askingTap--;else asking--;failAt=0;
      if(lock||idle()||document.visibilityState!=='visible'){free(l);return}
      lock=l;l.addEventListener('release',function(){if(lock===l)lock=null});
    },function(){if(tap)askingTap--;else asking--;failAt=Date.now()});
  }
  function tick(){timer=0;if(idle())drop();else plan()}
  function plan(){if(!timer)timer=setTimeout(tick,Math.max(1000,IDLE-(Date.now()-last)+50))}
  function act(){last=Date.now();plan()}
  function tap(){act();take(true)}
  function move(){act();take(false)}
  ['click','touchend','pointerup','keydown'].forEach(function(t){document.addEventListener(t,tap,{capture:true,passive:true})});
  ['touchstart','pointerdown','scroll','wheel'].forEach(function(t){window.addEventListener(t,move,{capture:true,passive:true})});
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')move()});
  plan();take(false);
})();
