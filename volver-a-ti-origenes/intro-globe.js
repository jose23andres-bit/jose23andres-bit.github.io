
/* Intro del globo · Volver a Ti · Orígenes (sin música)
   Guion: amanecer visto desde el espacio → bajada a Lechería → salto a Caracas →
   cruce del Atlántico de la noche hacia el amanecer → amanece en Madrid → los dos países unidos por la ruta. */
(function(){
var D=Math.PI/180,CA={lat:10.49,lon:-66.91},LE={lat:10.1856,lon:-64.6897},MA={lat:40.42,lon:-3.70};
var SEG=[{a:LE,b:CA,t0:3.9,t1:5.1,lift:.0016},{a:CA,b:MA,t0:5.8,t1:9.6,lift:.055}],T_SHOW=11,T_END=13.8;
/* sol: latitud fija y longitud del punto subsolar; de noche en Venezuela al amanecer en Madrid */
var SUN_LAT=7,SUN=[[0,104],[8.6,100],[10.6,88],[13.8,86]];
var OP0={lat:21,lon:-33},OP1={lat:20,lon:-37},FIN={lat:25,lon:-39.5},LEO={lat:-.05,lon:.1},SM=90;
function cl(v,a,b){return v<a?a:v>b?b:v}
function ease(t){t=cl(t,0,1);return t*t*(3-2*t)}
function ease2(t){t=cl(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function ss(a,b,v){return ease((v-a)/(b-a))}
function mix(a,b,u){return a+(b-a)*u}
function lmix(a,b,u){return Math.exp(Math.log(a)*(1-u)+Math.log(b)*u)}
function key(K,t,lg){var i=0;while(i<K.length-2&&t>K[i+1][0])i++;var a=K[i],b=K[i+1],u=ease((t-a[0])/(b[0]-a[0]));return lg?lmix(a[1],b[1],u):mix(a[1],b[1],u)}
function V(p){var a=p.lat*D,o=p.lon*D;return[Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)]}
function slerp(a,b,t){var d=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),w=Math.acos(d);if(w<1e-6)return a;var s=Math.sin(w),k=Math.sin((1-t)*w)/s,m=Math.sin(t*w)/s;return[a[0]*k+b[0]*m,a[1]*k+b[1]*m,a[2]*k+b[2]*m]}
function ll(v){return{lat:Math.asin(Math.max(-1,Math.min(1,v[2])))/D,lon:Math.atan2(v[1],v[0])/D}}
window.VT_startGlobe=function(I,done,opt){opt=opt||{};var RM=!!opt.still,lite=false,fc=0,fa0=0;
 var L=window.VT_LAND,LT=window.VT_LIGHTS,cv=document.getElementById('gl');if(!L||!LT||!cv||!cv.getContext)return false;var ctx=cv.getContext('2d');if(!ctx)return false;
 var W,H,S,dpr=Math.min(window.devicePixelRatio||1,1.75),stars=document.createElement('canvas'),tw=[];
 /* luz del sol: se calcula a baja resolución (1/Q) y se amplía; es luz suave, no hace falta más detalle */
 var LB=document.createElement('canvas'),lbx=LB.getContext('2d'),LB2=document.createElement('canvas'),lbx2=LB2.getContext('2d'),LBD=null,LBD2=null,Q=4,BW=0,BH=0,R_OPEN,R_LE,R_CA,R_MID,R_MA,R_FIN,FCY,ZK;
 function size(){W=window.innerWidth;H=window.innerHeight;tw=[];for(var q0=0;q0<46;q0++)tw.push({x:Math.random()*W,y:Math.random()*H,s:Math.random()<.2?2:1.3,ph:Math.random()*6.283,sp:.6+Math.random()*1.6});cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';S=Math.max(.55,Math.min(1.4,Math.min(W,H*1.35)/720));
  stars.width=(W+SM*2)*dpr;stars.height=(H+SM*2)*dpr;var g=stars.getContext('2d'),i,sw=stars.width,sh=stars.height,dg=Math.hypot(sw,sh);g.fillStyle='#02050d';g.fillRect(0,0,sw,sh);
  // vía láctea muy tenue en diagonal
  g.save();g.translate(sw/2,sh/2);g.rotate(-.55);var bh=sh*.2,mg=g.createLinearGradient(0,-bh,0,bh);mg.addColorStop(0,'rgba(110,130,230,0)');mg.addColorStop(.5,'rgba(150,160,230,.075)');mg.addColorStop(1,'rgba(110,130,230,0)');g.fillStyle=mg;g.fillRect(-dg/2,-bh,dg,bh*2);
  for(i=0;i<650;i++){var gy=(Math.random()+Math.random()+Math.random()-1.5)/1.5;g.fillStyle='rgba(225,228,255,'+(.08+.26*Math.random())+')';g.fillRect((Math.random()-.5)*dg,gy*bh,dpr*.75,dpr*.75)}g.restore();
  for(i=0;i<520;i++){var r=Math.random();g.fillStyle='rgba(255,255,255,'+(.25+.6*r*r)+')';g.fillRect(Math.random()*sw,Math.random()*sh,(r>.93?2:1)*dpr*.8,(r>.93?2:1)*dpr*.8)}
  var por=H>W*1.15;R_OPEN=Math.min(W*.42,H*.36);R_LE=4700*S;R_CA=4300*S;R_MID=470*S;R_MA=2600*S;R_FIN=por?W*.66:Math.min(W*.5,H*.62);FCY=por?.37:.34;
  ZK=[[3.4,R_LE],[3.9,R_LE*1.03],[5.1,R_CA],[5.7,R_CA*1.02],[7.3,R_MID],[7.8,R_MID*1.12],[9.6,R_MA],[10.4,R_MA*1.07]];
  Q=lite?7:4;BW=Math.ceil(W/Q)+1;BH=Math.ceil(H/Q)+1;LB.width=LB2.width=BW;LB.height=LB2.height=BH;LBD=lbx.createImageData(BW,BH);LBD2=lbx2.createImageData(BW,BH)}
 size();window.addEventListener('resize',size);
 /* datos */
 var rings=L.map(function(r){var n=(r.length-1)/2,cl2=new Float64Array(n),sl=new Float64Array(n),lo=new Float64Array(n),x=0,y=0,i;for(i=0;i<n;i++){x+=r[1+2*i];y+=r[2+2*i];var la=y/20*D;cl2[i]=Math.cos(la);sl[i]=Math.sin(la);lo[i]=x/20*D}return{tag:r[0],n:n,cl:cl2,sl:sl,lo:lo}});
 var NX=0,TAU=Math.PI*2;rings.forEach(function(r){if(r.n>NX)NX=r.n});var PX=new Float64Array(NX),PY=new Float64Array(NX),PZ=new Float64Array(NX);
 var nl=LT.length/3,lcl=new Float64Array(nl),lsl=new Float64Array(nl),llo=new Float64Array(nl),lw=new Uint8Array(nl),lx=new Float32Array(nl),ly=new Float32Array(nl),lz=new Float32Array(nl),lof=new Float32Array(nl*8),i;
 var seed=20251219,rnd=function(){seed=seed+0x6D2B79F5|0;var q=Math.imul(seed^seed>>>15,1|seed);q=q+Math.imul(q^q>>>7,61|q)^q;return((q^q>>>14)>>>0)/4294967296};
 for(i=0;i<nl;i++){var la=LT[3*i+1]/10*D;lcl[i]=Math.cos(la);lsl[i]=Math.sin(la);llo[i]=LT[3*i]/10*D;lw[i]=LT[3*i+2];lx[i]=lcl[i]*Math.cos(llo[i]);ly[i]=lcl[i]*Math.sin(llo[i]);lz[i]=lsl[i];
  // de cerca, cada ciudad son varias luces pequeñas (posiciones fijas) en lugar de una mancha
  var rad=(.035+.05*lw[i])*D;for(var k0=0;k0<4;k0++){var an=rnd()*6.283,rr=Math.sqrt(rnd())*rad;lof[i*8+k0*2]=Math.cos(an)*rr;lof[i*8+k0*2+1]=Math.sin(an)*rr}}
 /* sprites */
 function spr(c0,c1,sz){var c=document.createElement('canvas');c.width=c.height=sz;var g=c.getContext('2d'),gr=g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);gr.addColorStop(0,c0);gr.addColorStop(.35,c1);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,sz,sz);return c}
 var sGold=spr('rgba(255,236,170,1)','rgba(255,190,80,.45)',64),sWhite=spr('rgba(255,255,255,1)','rgba(255,225,150,.6)',128),sCore=spr('rgba(255,255,255,1)','rgba(255,246,222,.95)',64),sAmber=spr('rgba(255,238,200,1)','rgba(255,178,88,.55)',32),sHalo=spr('rgba(255,196,110,.5)','rgba(255,160,70,.16)',64);
 var lb=[document.getElementById('lb1'),document.getElementById('lb2'),document.getElementById('lb3')];
 var st=performance.now(),paused=0,raf=0,finished=false,shown=false,cam={lat:0,lon:0,R:5000},cs=0,cc=0;
 function finish(){if(finished)return;finished=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);done()}
 I.addEventListener('click',finish);
 document.addEventListener('visibilitychange',function(){if(document.hidden){paused=performance.now()}else if(paused){st+=performance.now()-paused;paused=0}});
 function proj(la,lo,k){var dl=lo-cam.lon*D,cla=Math.cos(la),x=cla*Math.sin(dl),y=cc*Math.sin(la)-cs*cla*Math.cos(dl),z=cs*Math.sin(la)+cc*cla*Math.cos(dl);return{x:x*k,y:y*k,z:z*k}}
 function vp(v,k){var la=Math.asin(v[2]),lo=Math.atan2(v[1],v[0]);return proj(la,lo,k||1)}
 function plane(t){var i,s;for(i=0;i<SEG.length;i++){s=SEG[i];if(t<s.t0)return{v:V(s.a),p:0,i:Math.max(0,i-1),hold:1};if(t<s.t1){var u=ease2((t-s.t0)/(s.t1-s.t0));return{v:slerp(V(s.a),V(s.b),u),p:u,i:i,hold:0}}}return{v:V(MA),p:1,i:SEG.length-1,hold:1,end:1}}
 /* cámara: órbita → bajada a Lechería → sigue al avión → Madrid → plano final con los dos países */
 function camera(t,P){var c={cy:.5},u;
  if(t<1.2){u=t/1.2;c.lat=mix(OP0.lat,OP1.lat,u);c.lon=mix(OP0.lon,OP1.lon,u);c.R=R_OPEN*mix(1,1.04,u)}
  else if(t<3.4){u=(t-1.2)/2.2;var uc=ease2(u),uz=ease2(Math.pow(u,1.15));c.lat=mix(OP1.lat,LE.lat+LEO.lat,uc);c.lon=mix(OP1.lon,LE.lon+LEO.lon,uc);c.R=lmix(R_OPEN*1.04,R_LE,uz)}
  else{var g=ll(P.v),of=1-ss(SEG[0].t0-.3,SEG[0].t1,t);c.R=key(ZK,t,1);var fo=cl((2600-c.R/S)/2100,0,1)*(t>SEG[1].t0-.6?1:0);c.lat=g.lat+LEO.lat*of-15*fo;c.lon=g.lon+LEO.lon*of;
   if(t>10.4){u=ease2((t-10.4)/2.1);var dr=(t-10.4)*.35;c.lat=mix(c.lat,FIN.lat,u);c.lon=mix(c.lon,FIN.lon+dr,u);c.R=lmix(R_MA*1.07,R_FIN*(1-.012*Math.max(0,t-12.5)),u);c.cy=mix(.5,FCY,u)}}
  return c}
 /* luz del sol en dos capas: mar (azul, brillo del sol) y tierra (cálida); la franja dorada del amanecer va del lado iluminado */
 function sunlight(cx,cy,R,Sv){var d=LBD.data,e=LBD2.data;d.fill(0);e.fill(0);
  var A=.14,Ro=R*(1+A),x0=Math.max(0,Math.floor((cx-Ro)/Q)),x1=Math.min(BW-1,Math.ceil((cx+Ro)/Q)),y0=Math.max(0,Math.floor((cy-Ro)/Q)),y1=Math.min(BH-1,Math.ceil((cy+Ro)/Q));
  var sx=Sv.x,sy=Sv.y,sz=Sv.z,hx=sx,hy=sy,hz=sz+1,hl=Math.sqrt(hx*hx+hy*hy+hz*hz)||1;hx/=hl;hy/=hl;hz/=hl;
  var sp=Math.sqrt(sx*sx+sy*sy)||1,ux=sx/sp,uy=sy/sp,fw=Math.max(0,-sz),iR=1/R;
  /* en el borde del disco se mezclan las dos fórmulas según la parte de la celda que cae dentro: sin esto el halo sale «a puntos» al ampliarlo */
  var ew=Q*iR,Ro2=(1+A)*(1+A);
  for(var by=y0;by<=y1;by++){var y=(cy-(by+.5)*Q)*iR,o=(by*BW+x0)*4;
   for(var bx=x0;bx<=x1;bx++,o+=4){var x=((bx+.5)*Q-cx)*iR,r2=x*x+y*y;if(r2>=Ro2)continue;
    var rr=Math.sqrt(r2),ed=(rr-1)/ew,cov=ed<=-.5?1:ed>=.5?0:.5-ed,ir=0,ig=0,ib=0,qr=0,qg=0,qb=0;
    if(ed<1){var z=r2<1?Math.sqrt(1-r2):0,dd=x*sx+y*sy+z*sz;
     if(dd>=-.06){var day=dd>=.6?1:ss(-.05,.6,dd),gh=dd<.5?Math.exp(-(dd-.1)*(dd-.1)*60)*(dd>.04?1:ss(-.06,.04,dd)):0,hs=x*hx+y*hy+z*hz,spc=hs>.6?Math.pow(hs,40)*day:0;
      var kd=.55*day,kg=.24*gh,ks=.5*spc;ir=30*kd+255*kg+255*ks;ig=95*kd+175*kg+238*ks;ib=185*kd+80*kg+205*ks;
      kd=.44*day;kg=.34*gh;ks=.1*spc;e[o]=190*kd+255*kg+255*ks;e[o+1]=138*kd+168*kg+238*ks;e[o+2]=66*kd+70*kg+205*ks;e[o+3]=255}}
    if(cov<1){var h=rr>1?(rr-1)/A:0;if(h<1){var dn=(1-h)*(1-h)*Math.exp(-h*2.2),nx=x/rr,ny=y/rr,dl=nx*sx+ny*sy,lit=ss(-.5,.35,dl),al=nx*ux+ny*uy,f=al>0?Math.pow(al,12)*fw*2.4:0,kb=dn*(.14+.7*lit),kw=dn*f,kt=dn*.45*Math.exp(-dl*dl*30);
     qr=80*kb+255*kw+255*kt;qg=140*kb+205*kw+150*kt;qb=255*kb+130*kw+60*kt}}
    var c0=cov*ir+(1-cov)*qr,c1=cov*ig+(1-cov)*qg,c2=cov*ib+(1-cov)*qb;if(c0+c1+c2>0){d[o]=c0;d[o+1]=c1;d[o+2]=c2;d[o+3]=255}}}
  lbx.putImageData(LBD,0,0);lbx2.putImageData(LBD2,0,0)}
 /* destello del sol asomando por el borde de la Tierra */
 function flare(px,py,a,t){var s=Math.min(W,H),k,g;
  ctx.globalAlpha=.5*a;ctx.drawImage(sWhite,px-s*.5,py-s*.5,s,s);ctx.globalAlpha=a;ctx.drawImage(sCore,px-15,py-15,30,30);ctx.globalAlpha=1;
  g=ctx.createLinearGradient(px-W,0,px+W,0);g.addColorStop(0,'rgba(255,190,110,0)');g.addColorStop(.5,'rgba(255,238,205,'+(.75*a)+')');g.addColorStop(1,'rgba(255,190,110,0)');ctx.fillStyle=g;ctx.fillRect(px-W,py-1.3,W*2,2.6);
  ctx.save();ctx.translate(px,py);ctx.rotate(.3+t*.07);for(k=0;k<6;k++){ctx.rotate(Math.PI/3);g=ctx.createLinearGradient(0,0,s*.3,0);g.addColorStop(0,'rgba(255,236,200,'+(.45*a)+')');g.addColorStop(1,'rgba(255,236,200,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,-1.3);ctx.lineTo(s*.3,0);ctx.lineTo(0,1.3);ctx.fill()}ctx.restore();
  var gx=W/2-px,gy=H/2-py,GH=[[.55,.05,'255,214,140'],[1.15,.07,'120,200,255'],[1.45,.022,'255,255,255'],[1.9,.13,'255,170,120']];
  for(k=0;k<GH.length;k++){var q=GH[k],x=px+gx*q[0],y=py+gy*q[0],r=s*q[1];g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+q[2]+','+(.15*a)+')');g.addColorStop(.7,'rgba('+q[2]+','+(.06*a)+')');g.addColorStop(1,'rgba('+q[2]+',0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill()}}

 /* tarjetas de foto real (Wikimedia Commons) */
 var PK=['lecheria','caracas','madrid'],pcs=PK.map(function(k,ix){return document.getElementById('pc'+(ix+1))});
 function attach(ix){var el=pcs[ix],x=window.VTPhotos&&window.VTPhotos.sel&&window.VTPhotos.sel[PK[ix]];if(!el||!x||el.dataset.set)return;el.dataset.set='1';var im=el.querySelector('img');im.onload=function(){el.dataset.ok='1'};im.alt=x.place;im.src=x.u;el.querySelector('b').textContent=x.place;el.querySelector('span').textContent=window.VTPhotos.credit(x)}
 function card(ix,a,b){attach(ix);var el=pcs[ix];if(!el||!el.dataset.ok)return;var u=(window.__t-a)/(b-a),op=(u<0||u>1)?0:Math.min(1,u/.14,(1-u)/.14);el.style.opacity=op;if(op>0){el.style.transform='translateY('+((1-op)*16).toFixed(1)+'px)';el.firstElementChild.style.transform='scale('+(1.03+.09*u).toFixed(3)+') translateX('+(-1.8*u).toFixed(2)+'%)'}}
 /* #vt=segundos congela la intro en ese instante (para revisarla); window.__vtT la mueve fotograma a fotograma */
 var FT=(location.hash.match(/vt=([\d.]+)/)||[])[1],CAP=FT!=null;
 var RMT=[1.0,3.6,10.2,12.4],RMD=2.4,RM_END=RMD*3+3.4;
 function frame(now){try{draw(now)}catch(e){if(!finished){finished=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);I.style.removeProperty('--fade');(opt.fail||done)()}}}
 function draw(now){
  var real=CAP&&window.__vtT!=null?+window.__vtT:CAP?+FT:(now-st)/1000,t,fin;
  if(RM){var k=Math.min(3,Math.floor(real/RMD)),loc=real-k*RMD;t=RMT[k];fin=Math.max(0,1-loc/.45);if(k<3&&loc>RMD-.45)fin=Math.max(fin,(loc-(RMD-.45))/.45);
   if(!shown&&k==3){shown=true;I.classList.add('show')}if(real>RM_END){finish();return}}
  else{t=real;fin=t<.7?1-t/.7:0;if(t>T_END+.2){finish();return}
   /* móviles lentos: si los primeros fotogramas van por encima de ~34 ms, bajar resolución, sombras y detalle */
   fc++;if(fc==3)fa0=now;if(!lite&&!CAP&&fc==15&&(now-fa0)/12>34){lite=true;dpr=1;size()}}
  window.__t=t;
  var P=plane(t),C=camera(t,P),R=C.R;cam.lat=C.lat;cam.lon=C.lon;cam.R=R;
  var sh=Math.sin(t*1.7)*.9+Math.sin(t*3.1)*.5;cs=Math.sin(cam.lat*D);cc=Math.cos(cam.lat*D);
  var cx=W/2+sh,cy=H*C.cy+Math.cos(t*1.3)*.8;
  var sLon=key(SUN,t),SW=V({lat:SUN_LAT,lon:sLon}),SC=proj(SUN_LAT*D,sLon*D,1);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.imageSmoothingEnabled=true;
  var big=R>Math.hypot(W,H)*.78,i,j,k2;
  if(!big){// estrellas con un poco de paralaje
   var ox=cl(-(cam.lon+36)*1.3,-SM,SM),oy=cl((cam.lat-20)*1.3,-SM,SM);ctx.drawImage(stars,ox-SM,oy-SM,W+SM*2,H+SM*2);
   ctx.fillStyle='#fff';for(var ti=0;ti<tw.length;ti++){var s0=tw[ti];ctx.globalAlpha=.15+.85*Math.pow(Math.abs(Math.sin(t*s0.sp+s0.ph)),4);ctx.fillRect(s0.x,s0.y,s0.s,s0.s)}ctx.globalAlpha=1}
  // océano
  if(big){var bg=ctx.createRadialGradient(W/2,H*.4,10,W/2,H/2,Math.hypot(W,H)*.7);bg.addColorStop(0,'#103f74');bg.addColorStop(.55,'#08264c');bg.addColorStop(1,'#030f24');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
  else{var og=ctx.createRadialGradient(cx-R*.25,cy-R*.3,R*.05,cx,cy,R);og.addColorStop(0,'#13427a');og.addColorStop(.6,'#0a2850');og.addColorStop(1,'#031026');ctx.fillStyle=og;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill()}
  // océano iluminado (antes de la tierra)
  sunlight(cx,cy,R,SC);ctx.globalCompositeOperation='lighter';ctx.drawImage(LB,0,0,BW*Q,BH*Q);ctx.globalCompositeOperation='source-over';
  // tierra
  var smooth=R>1500,br=t>10.4?.5+.5*Math.sin((t-10.4)*2.4-1.57):0,land=new Path2D();
  function trace(g,pts){if(smooth&&pts.length>8){var m0x=(pts[0].x+pts[1].x)/2,m0y=(pts[0].y+pts[1].y)/2;g.moveTo(cx+m0x*R,cy-m0y*R);for(var j2=1;j2<pts.length;j2++){var a=pts[j2],b=pts[(j2+1)%pts.length];g.quadraticCurveTo(cx+a.x*R,cy-a.y*R,cx+(a.x+b.x)/2*R,cy-(a.y+b.y)/2*R)}}
   else{g.moveTo(cx+pts[0].x*R,cy-pts[0].y*R);for(var j3=1;j3<pts.length;j3++)g.lineTo(cx+pts[j3].x*R,cy-pts[j3].y*R)}g.closePath()}
  /* países que siguen por detrás del horizonte: el relleno se cierra por el borde del disco (no con una recta) y la costa se dibuja solo por la parte visible */
  function traceH(g,pts,fill){var sm=smooth&&pts.length>8;g.moveTo(cx+pts[0].x*R,cy-pts[0].y*R);
   for(var j3=1;j3<pts.length;j3++){var p=pts[j3],nx=pts[j3+1],X=cx+p.x*R,Y=cy-p.y*R;
    if(p.e==2){if(fill)g.arc(cx,cy,R,pts[j3-1].a,p.a,p.sw<0);else g.moveTo(X,Y)}
    else if(sm&&!p.e&&nx)g.quadraticCurveTo(X,Y,cx+(p.x+nx.x)/2*R,cy-(p.y+nx.y)/2*R);else g.lineTo(X,Y)}
   if(fill)g.closePath()}
  for(k2=0;k2<rings.length;k2++){var r=rings[k2],n=r.n,s0=-1,dl0=cam.lon*D;
   for(j=0;j<n;j++){var dl=r.lo[j]-dl0,kc=r.cl[j],cd=Math.cos(dl);PX[j]=kc*Math.sin(dl);PY[j]=cc*r.sl[j]-cs*kc*cd;PZ[j]=cs*r.sl[j]+cc*kc*cd;if(s0<0&&PZ[j]>0)s0=j}
   if(s0<0)continue;
   // se recorre desde un punto visible; en cada tramo oculto se acumula el giro para saber hacia qué lado seguir el borde
   var pts=[{x:PX[s0],y:PY[s0]}],hz=0,pv=s0,acc=0,la=0;
   for(j=1;j<=n;j++){var q=(s0+j)%n,zq=PZ[q]>0;
    if((PZ[pv]>0)!==zq){var f=PZ[pv]/(PZ[pv]-PZ[q]),hx=PX[pv]+(PX[q]-PX[pv])*f,hy=PY[pv]+(PY[q]-PY[pv])*f,hl=Math.hypot(hx,hy)||1,an;hx/=hl;hy/=hl;an=Math.atan2(-hy,hx);
     if(zq){var da=an-la;acc+=da-Math.round(da/TAU)*TAU;pts.push({x:hx,y:hy,e:2,a:an,sw:acc})}else{pts.push({x:hx,y:hy,e:1,a:an});acc=0;la=an;hz=1}}
    if(zq)pts.push({x:PX[q],y:PY[q]});else{var a2=Math.atan2(-PY[q],PX[q]),db=a2-la;acc+=db-Math.round(db/TAU)*TAU;la=a2}
    pv=q}
   if(pts.length<3)continue;
   var minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;for(j=0;j<pts.length;j++){var p=pts[j];if(p.x<minx)minx=p.x;if(p.x>maxx)maxx=p.x;if(p.y<miny)miny=p.y;if(p.y>maxy)maxy=p.y;
    if(p.e==2){var a0=pts[j-1].a,m=Math.ceil(Math.abs(p.sw)/.4);for(var k4=1;k4<m;k4++){var aa=a0+p.sw*k4/m,ax=Math.cos(aa),ay=-Math.sin(aa);if(ax<minx)minx=ax;if(ax>maxx)maxx=ax;if(ay<miny)miny=ay;if(ay>maxy)maxy=ay}}}
   if(cx+maxx*R<-50||cx+minx*R>W+50||cy-miny*R<-50||cy-maxy*R>H+50)continue;
   var pth=new Path2D(),pst=pth;if(hz){traceH(pth,pts,1);traceH(land,pts,1);pst=new Path2D();traceH(pst,pts,0)}else{trace(pth,pts);trace(land,pts)}
   var tg=r.tag;ctx.fillStyle=tg?'#2a3e4c':'#0d2540';ctx.fill(pth);if(tg&&br>0){ctx.fillStyle='rgba(212,175,55,'+(.07*br)+')';ctx.fill(pth)}
   ctx.lineJoin='round';ctx.strokeStyle=tg?'rgba(255,214,110,.9)':'rgba(140,200,255,.55)';ctx.lineWidth=tg?1.6+.7*br:1;ctx.shadowColor=tg?'rgba(255,200,80,.9)':'rgba(80,150,255,.5)';ctx.shadowBlur=tg?(lite?5:10+8*br):(lite?0:5);ctx.stroke(pst);ctx.shadowBlur=0}
  // tierra iluminada (recortada a la tierra)
  ctx.save();ctx.clip(land);ctx.globalCompositeOperation='lighter';ctx.drawImage(LB2,0,0,BW*Q,BH*Q);ctx.restore();
  // oscurecimiento del limbo
  if(!big){var lg=ctx.createRadialGradient(cx,cy,R*.55,cx,cy,R);lg.addColorStop(0,'rgba(0,4,14,0)');lg.addColorStop(.8,'rgba(0,4,14,.3)');lg.addColorStop(1,'rgba(0,4,14,.7)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill()}
  // borde de la atmósfera por dentro del disco
  if(!big){var rim=ctx.createRadialGradient(cx,cy,R*.9,cx,cy,R);rim.addColorStop(0,'rgba(70,130,255,0)');rim.addColorStop(1,'rgba(90,150,255,.32)');ctx.globalCompositeOperation='lighter';ctx.fillStyle=rim;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill()}
  ctx.globalCompositeOperation='lighter';
  // luces de ciudades: solo en el lado de noche; se apagan cuando amanece
  var grow=cl(Math.pow(R/700,.45),1,3.2),clu=R>1500&&!lite,bright=.5+.5*Math.min(1,R/800);
  for(i=0;i<nl;i++){var dl2=llo[i]-cam.lon*D,cd=Math.cos(dl2),zz=cs*lsl[i]+cc*lcl[i]*cd;if(zz<.03)continue;var sx=cx+lcl[i]*Math.sin(dl2)*R,sy=cy-(cc*lsl[i]-cs*lcl[i]*cd)*R;if(sx<-40||sx>W+40||sy<-40||sy>H+40)continue;
   var ds=lx[i]*SW[0]+ly[i]*SW[1]+lz[i]*SW[2],nf=1-ss(-.07,.09,ds);if(nf<.01)continue;
   var w=lw[i],core=(1.8+1.1*w)*grow,al=Math.min(1,Math.min(1,zz*3)*(.5+.17*w)*bright*nf);
   if(w>1){var hs2=core*3.4;ctx.globalAlpha=al*.22;ctx.drawImage(sHalo,sx-hs2/2,sy-hs2/2,hs2,hs2)}
   if(clu){var o8=i*8,c2=core*.62;ctx.globalAlpha=al*.9;for(var k3=0;k3<4;k3++){var px2=sx+lof[o8+k3*2]*R,py2=sy-lof[o8+k3*2+1]*R;ctx.drawImage(sAmber,px2-c2/2,py2-c2/2,c2,c2)}ctx.globalAlpha=al;ctx.drawImage(sAmber,sx-core*.4,sy-core*.4,core*.8,core*.8)}
   else{ctx.globalAlpha=al;ctx.drawImage(sAmber,sx-core/2,sy-core/2,core,core)}}
  ctx.globalAlpha=1;
  // ruta
  function arc(a,b,p,lift,w,col,al){var N=70,m=Math.max(2,Math.round(N*p)),pl=false;ctx.beginPath();for(var s=0;s<=m;s++){var u=s/N*(p>0?1:0);if(s==m)u=p;var v=slerp(a,b,u),kk=1+lift*Math.sin(Math.PI*u),q=vp(v,kk);if(q.z<=0){pl=false;continue}var X=cx+q.x*R,Y=cy-q.y*R;if(!pl){ctx.moveTo(X,Y);pl=true}else ctx.lineTo(X,Y)}ctx.strokeStyle=col;ctx.lineWidth=w;ctx.globalAlpha=al;ctx.lineCap='round';ctx.stroke();ctx.globalAlpha=1}
  ctx.shadowColor='rgba(255,200,90,1)';
  for(var si=0;si<SEG.length;si++){var sg=SEG[si];if(t>sg.t0-.2){var pr=t>=sg.t1?1:t<sg.t0?0:P.i==si?P.p:1;ctx.shadowBlur=lite?0:(si==1?18:14);arc(V(sg.a),V(sg.b),1,sg.lift,1,'rgba(255,214,120,.24)',1);if(pr>0){arc(V(sg.a),V(sg.b),pr,sg.lift,si==1?2.6:2.2,'rgba(255,226,150,.95)',1);if(si==1)arc(V(sg.a),V(sg.b),pr,sg.lift,5,'rgba(255,190,80,.25)',1)}}}
  ctx.shadowBlur=0;
  // estela: posiciones pasadas del avión (calculadas, así sale igual en cualquier fotograma)
  for(var kt=1;kt<=26;kt++){var tk=t-kt*.05;if(tk<.9||RM)break;var Pk=plane(tk);if(Pk.hold||Pk.end)continue;var sk=SEG[Pk.i],tq=vp(Pk.v,1+sk.lift*Math.sin(Math.PI*Pk.p));if(tq.z<=0)continue;
   var ag=(t-tk)/1.3,fd=1-ag,jt=Math.sin(kt*12.9898+Pk.i*7.1)*.5,tz=(4+13*fd)*cl(S,.7,1.3);ctx.globalAlpha=fd*fd*.8;ctx.drawImage(sGold,cx+tq.x*R+jt*26*ag-tz/2,cy-tq.y*R+jt*18*ag-tz/2,tz,tz)}ctx.globalAlpha=1;
  // avión (luz)
  var cs0=SEG[P.i],lf=cs0.lift*Math.sin(Math.PI*P.p),pq=vp(P.v,1+lf);
  if(pq.z>0&&t>3.2){var px=cx+pq.x*R,py=cy-pq.y*R,sc=P.end?0:ss(3.2,3.6,t);ctx.globalAlpha=.9*sc;ctx.drawImage(sWhite,px-26,py-26,52,52);ctx.globalAlpha=.55*sc;ctx.fillStyle='rgba(255,236,190,1)';ctx.fillRect(px-70,py-.6,140,1.2);ctx.fillRect(px-.6,py-26,1.2,52);ctx.globalAlpha=1;
   var t2=Math.min(1,P.p+.012),nv=slerp(V(cs0.a),V(cs0.b),t2),nq=vp(nv,1+cs0.lift*Math.sin(Math.PI*t2)),ang=Math.atan2(-(nq.y-pq.y),nq.x-pq.x);
   if(sc&&!P.hold&&(nq.x!==pq.x||nq.y!==pq.y)){ctx.save();ctx.translate(px,py);ctx.rotate(ang);ctx.globalAlpha=.95;ctx.fillStyle='#fff';var u=Math.max(5,Math.min(12,R/160+5));ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(-u*.7,-u*.15);ctx.lineTo(-u*.95,-u*.7);ctx.lineTo(-u*.55,-u*.1);ctx.lineTo(-u*.55,u*.1);ctx.lineTo(-u*.95,u*.7);ctx.lineTo(-u*.7,u*.15);ctx.closePath();ctx.fill();ctx.restore()}}
  // pulsos en ciudades
  function pulse(pt,t0,col){var u=(t-t0);if(u<0||u>2.4)return;var q=vp(V(pt),1);if(q.z<=0)return;var X=cx+q.x*R,Y=cy-q.y*R;for(var r2=0;r2<2;r2++){var uu=(u-r2*.5)/1.9;if(uu<0||uu>1)continue;ctx.globalAlpha=(1-uu)*.8;ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X,Y,(8+uu*70)*Math.max(.6,Math.min(1.6,S)),0,6.283);ctx.stroke()}ctx.globalAlpha=1}
  pulse(LE,3.1,'rgba(255,214,110,1)');pulse(CA,SEG[0].t1-.1,'rgba(255,214,110,1)');pulse(MA,SEG[1].t1-.1,'rgba(255,214,110,1)');
  var ta=SEG[1].t1-.05,ua=(t-ta)/1.6;if(ua>0&&ua<1){var aq=vp(V(MA),1);if(aq.z>0){var bs=(60+260*ease(ua))*Math.max(.6,Math.min(1.4,S));ctx.globalAlpha=(1-ua)*(1-ua)*.6;ctx.drawImage(sWhite,cx+aq.x*R-bs/2,cy-aq.y*R-bs/2,bs,bs);ctx.globalAlpha=1}}
  // la ruta late en los dos sentidos cuando ya ha llegado
  if(!RM&&t>SEG[1].t1+.3){for(var dn=0;dn<2;dn++){var uu0=(((t-SEG[1].t1-.3)/1.9)+dn*.5)%1,u1=dn?1-uu0:uu0;for(var tl=0;tl<5;tl++){var u2=Math.max(0,Math.min(1,u1-(dn?-1:1)*tl*.012)),evv=slerp(V(CA),V(MA),u2),eqq=vp(evv,1+SEG[1].lift*Math.sin(Math.PI*u2));if(eqq.z<=0)continue;var es=(10-tl*1.6)*Math.max(.7,Math.min(1.3,S));ctx.globalAlpha=(1-tl/5)*.85*Math.sin(Math.PI*uu0);ctx.drawImage(sWhite,cx+eqq.x*R-es/2,cy-eqq.y*R-es/2,es,es)}}ctx.globalAlpha=1}
  // el sol asoma por el borde al empezar
  var fl=ss(.2,1.0,t)*(1-ss(1.4,2.2,t));if(fl>.01){var sa=Math.atan2(SC.y,SC.x);flare(cx+Math.cos(sa)*R*1.01,cy-Math.sin(sa)*R*1.01,fl,t)}
  // calor del amanecer sobre Madrid
  var dawn=ease((t-8.6)/2.2);if(dawn>0){var mq=vp(V(MA),1);if(mq.z>0){var mx=cx+mq.x*R,my=cy-mq.y*R,rg=ctx.createRadialGradient(mx,my,0,mx,my,Math.max(W,H)*.75);rg.addColorStop(0,'rgba(255,206,130,'+(.14*dawn)+')');rg.addColorStop(.4,'rgba(255,160,80,'+(.05*dawn)+')');rg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=rg;ctx.fillRect(0,0,W,H)}}
  ctx.globalCompositeOperation='source-over';
  // etiquetas HTML
  function lab(el,pt,a,b,dx,dy){if(!el)return;var q=vp(V(pt),1),op=0;if(q.z>0){var u=t<a?0:t<a+.6?(t-a)/.6:t<b?1:t<b+.6?1-(t-b)/.6:0;op=Math.max(0,Math.min(1,u))}el.style.opacity=op;if(op>0){var X=cx+q.x*R+dx,w=el.offsetWidth;if(X+w>W-10)X=Math.max(10,W-10-w);el.style.transform='translate('+X+'px,'+(cy-q.y*R+dy)+'px)'}}
  lab(lb[0],LE,3.0,4.5,26,24);lab(lb[1],CA,5.0,6.1,26,22);lab(lb[2],MA,9.3,10.8,30,-92);
  card(0,3.1,5.0);card(1,5.2,6.7);card(2,9.6,10.9);
  if(!RM&&!shown&&t>T_SHOW){shown=true;I.classList.add('show')}
  I.style.setProperty('--fade',fin);
  raf=requestAnimationFrame(frame)}
 I.classList.add('globe');raf=requestAnimationFrame(function(n){st=n;frame(n)});return true};
})();
