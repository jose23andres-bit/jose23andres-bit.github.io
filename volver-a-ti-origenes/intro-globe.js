
(function(){
var D=Math.PI/180,CA={lat:10.49,lon:-66.91},LE={lat:10.1856,lon:-64.6897},MA={lat:40.42,lon:-3.70};
var KEY=[[0,8000],[1.2,7600],[3.2,5200],[3.8,5000],[5.8,470],[6.4,560],[8.4,2400],[11.5,3800]];
var SEG=[{a:LE,b:CA,t0:1.2,t1:3.2,lift:.0016},{a:CA,b:MA,t0:4.4,t1:8.4,lift:.055}],T_SHOW=10.3,T_END=13.6;
function ease(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}function ease2(t){t=Math.max(0,Math.min(1,t));return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2}
function V(p){var a=p.lat*D,o=p.lon*D;return[Math.cos(a)*Math.cos(o),Math.cos(a)*Math.sin(o),Math.sin(a)]}
function slerp(a,b,t){var d=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),w=Math.acos(d);if(w<1e-6)return a;var s=Math.sin(w),k=Math.sin((1-t)*w)/s,m=Math.sin(t*w)/s;return[a[0]*k+b[0]*m,a[1]*k+b[1]*m,a[2]*k+b[2]*m]}
function ll(v){return{lat:Math.asin(Math.max(-1,Math.min(1,v[2])))/D,lon:Math.atan2(v[1],v[0])/D}}
function Rat(t){var i=0;while(i<KEY.length-2&&t>KEY[i+1][0])i++;var a=KEY[i],b=KEY[i+1],u=ease((t-a[0])/(b[0]-a[0]));return Math.exp(Math.log(a[1])*(1-u)+Math.log(b[1])*u)}
window.VT_startGlobe=function(I,done,opt){opt=opt||{};var RM=!!opt.still,lite=false,fc=0,fa0=0;
 var L=window.VT_LAND,LT=window.VT_LIGHTS,cv=document.getElementById('gl');if(!L||!LT||!cv||!cv.getContext)return false;var ctx=cv.getContext('2d');if(!ctx)return false;
 var W,H,S,dpr=Math.min(window.devicePixelRatio||1,1.75),stars=document.createElement('canvas'),tw=[],trail=[];
 function size(){W=window.innerWidth;H=window.innerHeight;tw=[];for(var q0=0;q0<46;q0++)tw.push({x:Math.random()*W,y:Math.random()*H,s:Math.random()<.2?2:1.3,ph:Math.random()*6.283,sp:.6+Math.random()*1.6});cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';S=Math.max(.55,Math.min(1.4,Math.min(W,H*1.35)/720));
  stars.width=W*dpr;stars.height=H*dpr;var g=stars.getContext('2d'),i;g.fillStyle='#02050d';g.fillRect(0,0,stars.width,stars.height);for(i=0;i<420;i++){var r=Math.random();g.fillStyle='rgba(255,255,255,'+(.25+.6*r*r)+')';g.fillRect(Math.random()*stars.width,Math.random()*stars.height,(r>.93?2:1)*dpr*.8,(r>.93?2:1)*dpr*.8)}}
 size();window.addEventListener('resize',size);
 /* datos */
 var rings=L.map(function(r){var n=(r.length-1)/2,cl=new Float64Array(n),sl=new Float64Array(n),lo=new Float64Array(n),x=0,y=0,i;for(i=0;i<n;i++){x+=r[1+2*i];y+=r[2+2*i];var la=y/20*D;cl[i]=Math.cos(la);sl[i]=Math.sin(la);lo[i]=x/20*D}return{tag:r[0],n:n,cl:cl,sl:sl,lo:lo}});
 var nl=LT.length/3,lcl=new Float64Array(nl),lsl=new Float64Array(nl),llo=new Float64Array(nl),lw=new Uint8Array(nl),i;for(i=0;i<nl;i++){var la=LT[3*i+1]/10*D;lcl[i]=Math.cos(la);lsl[i]=Math.sin(la);llo[i]=LT[3*i]/10*D;lw[i]=LT[3*i+2]}
 /* sprites */
 function spr(c0,c1,sz){var c=document.createElement('canvas');c.width=c.height=sz;var g=c.getContext('2d'),gr=g.createRadialGradient(sz/2,sz/2,0,sz/2,sz/2,sz/2);gr.addColorStop(0,c0);gr.addColorStop(.35,c1);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(0,0,sz,sz);return c}
 var sGold=spr('rgba(255,236,170,1)','rgba(255,190,80,.45)',64),sWarm=spr('rgba(255,244,214,1)','rgba(255,205,120,.5)',32),sTur=spr('rgba(150,255,235,.9)','rgba(40,200,190,.35)',64),sWhite=spr('rgba(255,255,255,1)','rgba(255,225,150,.6)',128);
 var lb=[document.getElementById('lb1'),document.getElementById('lb2'),document.getElementById('lb3')],sk=document.getElementById('skip');
 var st=performance.now(),paused=0,raf=0,finished=false,shown=false,cam={lat:0,lon:0,R:5000},cs=0,cc=0;
 function finish(){if(finished)return;finished=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);done()}
 I.addEventListener('click',finish);
 document.addEventListener('visibilitychange',function(){if(document.hidden){paused=performance.now()}else if(paused){st+=performance.now()-paused;paused=0}});
 function proj(la,lo,k){var dl=lo-cam.lon*D,cla=Math.cos(la),x=cla*Math.sin(dl),y=cc*Math.sin(la)-cs*cla*Math.cos(dl),z=cs*Math.sin(la)+cc*cla*Math.cos(dl);return{x:x*k,y:y*k,z:z*k}}
 function vp(v,k){var la=Math.asin(v[2]),lo=Math.atan2(v[1],v[0]);return proj(la,lo,k||1)}
 function plane(t){var i,s;for(i=0;i<SEG.length;i++){s=SEG[i];if(t<s.t0)return{v:V(s.a),p:0,i:Math.max(0,i-1),hold:1};if(t<s.t1){var u=ease2((t-s.t0)/(s.t1-s.t0));return{v:slerp(V(s.a),V(s.b),u),p:u,i:i,hold:0}}}return{v:V(MA),p:1,i:SEG.length-1,hold:1,end:1}}

 /* tarjetas de foto real (Wikimedia Commons) */
 var PK=['lecheria','caracas','madrid'],pcs=PK.map(function(k,ix){return document.getElementById('pc'+(ix+1))});
 function attach(ix){var el=pcs[ix],x=window.VTPhotos&&window.VTPhotos.sel&&window.VTPhotos.sel[PK[ix]];if(!el||!x||el.dataset.set)return;el.dataset.set='1';var im=el.querySelector('img');im.onload=function(){el.dataset.ok='1'};im.alt=x.place;im.src=x.u;el.querySelector('b').textContent=x.place;el.querySelector('span').textContent=window.VTPhotos.credit(x)}
 function card(ix,a,b){attach(ix);var el=pcs[ix];if(!el||!el.dataset.ok)return;var u=(window.__t-a)/(b-a),op=(u<0||u>1)?0:Math.min(1,u/.14,(1-u)/.14);el.style.opacity=op;if(op>0){el.style.transform='translateY('+((1-op)*16).toFixed(1)+'px)';el.firstElementChild.style.transform='scale('+(1.03+.09*u).toFixed(3)+') translateX('+(-1.8*u).toFixed(2)+'%)'}}
 var FT=(location.hash.match(/vt=([\d.]+)/)||[])[1];
 var RMT=[1.0,3.7,9.5,11.0],RMD=2.4,RM_END=RMD*3+3.4;
 function frame(now){try{draw(now)}catch(e){if(!finished){finished=true;cancelAnimationFrame(raf);window.removeEventListener('resize',size);I.style.removeProperty('--fade');(opt.fail||done)()}}}
 function draw(now){
  var real=FT?+FT:(now-st)/1000,t,fin;
  if(RM){var k=Math.min(3,Math.floor(real/RMD)),loc=real-k*RMD;t=RMT[k];fin=Math.max(0,1-loc/.45);if(k<3&&loc>RMD-.45)fin=Math.max(fin,(loc-(RMD-.45))/.45);
   if(!shown&&k==3){shown=true;I.classList.add('show')}if(real>RM_END){finish();return}}
  else{t=real;fin=t<.7?1-t/.7:0;if(t>T_END+.2){finish();return}
   /* móviles lentos: si los primeros fotogramas van por encima de ~34 ms, bajar resolución y sombras */
   fc++;if(fc==3)fa0=now;if(!lite&&!FT&&fc==15&&(now-fa0)/12>34){lite=true;dpr=1;size()}}
  window.__t=t;
  var P=plane(t),c=ll(P.v),R=Rat(t)*S;
  // cámara: sigue al avión con ligera ventaja de suavizado
  var look=P.v,tgt=(t<SEG[0].t0)?V({lat:LE.lat-.05,lon:LE.lon+.1}):look;var tl=ll(tgt),fo=Math.max(0,Math.min(1,(2600-R/S)/2100))*(t>SEG[1].t0-.6?1:0);cam.lat=tl.lat-15*fo;cam.lon=tl.lon;cam.R=R;
  var sh=Math.sin(t*1.7)*.9+Math.sin(t*3.1)*.5;cs=Math.sin(cam.lat*D);cc=Math.cos(cam.lat*D);
  var cx=W/2+sh,cy=H/2+Math.cos(t*1.3)*.8-(t>6?0:0);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalCompositeOperation='source-over';ctx.drawImage(stars,0,0,W,H);ctx.fillStyle='#fff';for(var ti=0;ti<tw.length;ti++){var s0=tw[ti];ctx.globalAlpha=.15+.85*Math.pow(Math.abs(Math.sin(t*s0.sp+s0.ph)),4);ctx.fillRect(s0.x,s0.y,s0.s,s0.s)}ctx.globalAlpha=1;
  var big=R>Math.hypot(W,H)*.78;
  // atmósfera exterior
  if(!big){var ag=ctx.createRadialGradient(cx,cy,R*.97,cx,cy,R*1.16);ag.addColorStop(0,'rgba(90,160,255,.55)');ag.addColorStop(.35,'rgba(60,110,230,.18)');ag.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=ag;ctx.beginPath();ctx.arc(cx,cy,R*1.16,0,6.283);ctx.fill()}
  // océano
  var og=ctx.createRadialGradient(cx-R*.25,cy-R*.3,R*.05,cx,cy,R);og.addColorStop(0,'#13427a');og.addColorStop(.6,'#0a2850');og.addColorStop(1,'#031026');
  ctx.fillStyle=big?'#071d3a':og;if(big){var bg=ctx.createRadialGradient(W/2,H*.4,10,W/2,H/2,Math.hypot(W,H)*.7);bg.addColorStop(0,'#134a85');bg.addColorStop(.55,'#0a2d58');bg.addColorStop(1,'#041229');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}else{ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill()}
  // tierra
  var smooth=R>1500,k,j;
  for(k=0;k<rings.length;k++){var r=rings[k],pts=[],n=r.n,prev=null,first=null;
   for(j=0;j<=n;j++){var q=j%n,dl=r.lo[q]-cam.lon*D,x=r.cl[q]*Math.sin(dl),y=cc*r.sl[q]-cs*r.cl[q]*Math.cos(dl),z=cs*r.sl[q]+cc*r.cl[q]*Math.cos(dl),cur={x:x,y:y,z:z};
    if(prev){if((prev.z>0)!==(cur.z>0)){var f=prev.z/(prev.z-cur.z),hx=prev.x+(cur.x-prev.x)*f,hy=prev.y+(cur.y-prev.y)*f,hl=Math.hypot(hx,hy)||1;pts.push({x:hx/hl,y:hy/hl,e:1})}}
    if(cur.z>0)pts.push(cur);prev=cur}
   if(pts.length<3)continue;
   // descartar anillos totalmente fuera de pantalla
   var minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;for(j=0;j<pts.length;j++){var p=pts[j];if(p.x<minx)minx=p.x;if(p.x>maxx)maxx=p.x;if(p.y<miny)miny=p.y;if(p.y>maxy)maxy=p.y}
   if(cx+maxx*R<-50||cx+minx*R>W+50||cy-miny*R<-50||cy-maxy*R>H+50)continue;
   ctx.beginPath();
   if(smooth&&pts.length>8){var m0={x:(pts[0].x+pts[1].x)/2,y:(pts[0].y+pts[1].y)/2};ctx.moveTo(cx+m0.x*R,cy-m0.y*R);for(j=1;j<pts.length;j++){var a=pts[j],b=pts[(j+1)%pts.length];ctx.quadraticCurveTo(cx+a.x*R,cy-a.y*R,cx+(a.x+b.x)/2*R,cy-(a.y+b.y)/2*R)}}
   else{ctx.moveTo(cx+pts[0].x*R,cy-pts[0].y*R);for(j=1;j<pts.length;j++)ctx.lineTo(cx+pts[j].x*R,cy-pts[j].y*R)}
   ctx.closePath();
   var tg=r.tag;ctx.fillStyle=tg?'rgba(212,175,55,.16)':'#0d2540';ctx.fill();
   ctx.lineJoin='round';ctx.strokeStyle=tg?'rgba(255,214,110,.9)':'rgba(140,200,255,.6)';ctx.lineWidth=tg?1.6:1;ctx.shadowColor=tg?'rgba(255,200,80,.9)':'rgba(80,150,255,.5)';ctx.shadowBlur=tg?(lite?5:10):(lite?0:5);ctx.stroke();ctx.shadowBlur=0}
  // oscurecimiento del limbo
  if(!big){var lg=ctx.createRadialGradient(cx,cy,R*.55,cx,cy,R);lg.addColorStop(0,'rgba(0,4,14,0)');lg.addColorStop(.8,'rgba(0,4,14,.35)');lg.addColorStop(1,'rgba(0,4,14,.85)');ctx.fillStyle=lg;ctx.beginPath();ctx.arc(cx,cy,R,0,6.283);ctx.fill()}
  // luces de ciudades
  ctx.globalCompositeOperation='lighter';
  var ls=Math.max(.7,Math.min(5.5,Math.pow(R/700,.55))),bright=.5+.5*Math.min(1,R/800);
  for(i=0;i<nl;i++){var dl2=llo[i]-cam.lon*D,zz=cs*lsl[i]+cc*lcl[i]*Math.cos(dl2);if(zz<.04)continue;var xx=lcl[i]*Math.sin(dl2),yy=cc*lsl[i]-cs*lcl[i]*Math.cos(dl2),sx=cx+xx*R,sy=cy-yy*R;if(sx<-20||sx>W+20||sy<-20||sy>H+20)continue;
   var sz=(3+lw[i]*2.4)*ls,fa=Math.min(1,zz*3)*(.55+.2*lw[i])*bright;ctx.globalAlpha=Math.min(1,fa);ctx.drawImage(sWarm,sx-sz/2,sy-sz/2,sz,sz)}
  ctx.globalAlpha=1;
  // ruta
  function arc(a,b,p,lift,w,col,al){var N=70,m=Math.max(2,Math.round(N*p)),pl=false;ctx.beginPath();for(var s=0;s<=m;s++){var u=s/N*(p>0?1:0);if(s==m)u=p;var v=slerp(a,b,u),kk=1+lift*Math.sin(Math.PI*u),q=vp(v,kk);if(q.z<=0){pl=false;continue}var X=cx+q.x*R,Y=cy-q.y*R;if(!pl){ctx.moveTo(X,Y);pl=true}else ctx.lineTo(X,Y)}ctx.strokeStyle=col;ctx.lineWidth=w;ctx.globalAlpha=al;ctx.lineCap='round';ctx.stroke();ctx.globalAlpha=1}
  ctx.shadowColor='rgba(255,200,90,1)';
  for(var si=0;si<SEG.length;si++){var sg=SEG[si];if(t>sg.t0-.2){var pr=t>=sg.t1?1:t<sg.t0?0:P.i==si?P.p:1;ctx.shadowBlur=lite?0:(si==1?18:14);arc(V(sg.a),V(sg.b),1,sg.lift,1,'rgba(255,214,120,.24)',1);if(pr>0){arc(V(sg.a),V(sg.b),pr,sg.lift,si==1?2.6:2.2,'rgba(255,226,150,.95)',1);if(si==1)arc(V(sg.a),V(sg.b),pr,sg.lift,5,'rgba(255,190,80,.25)',1)}}}
  ctx.shadowBlur=0;
  // avión (luz) + destello
  var cs0=SEG[P.i],lf=cs0.lift*Math.sin(Math.PI*P.p),pq=vp(P.v,1+lf);
  if(!RM&&!FT&&t>.9&&!P.hold&&!P.end)trail.push({v:P.v,k:1+lf,t:t,j:Math.random()-.5});while(trail.length&&t-trail[0].t>1.3)trail.shift();
  for(var tr=0;tr<trail.length;tr++){var pt=trail[tr],ag=(t-pt.t)/1.3,tq=vp(pt.v,pt.k);if(tq.z<=0)continue;var fd=1-ag,tz=(4+13*fd)*Math.max(.7,Math.min(1.3,S));ctx.globalAlpha=fd*fd*.8;ctx.drawImage(sGold,cx+tq.x*R+pt.j*26*ag-tz/2,cy-tq.y*R+pt.j*18*ag-tz/2,tz,tz)}ctx.globalAlpha=1;
  if(pq.z>0&&t>.9){var px=cx+pq.x*R,py=cy-pq.y*R,sc=P.end?0:1;ctx.globalAlpha=.9*sc;ctx.drawImage(sWhite,px-26,py-26,52,52);ctx.globalAlpha=.55*sc;ctx.fillStyle='rgba(255,236,190,1)';ctx.fillRect(px-70,py-.6,140,1.2);ctx.fillRect(px-.6,py-26,1.2,52);ctx.globalAlpha=1;
   var t2=Math.min(1,P.p+.012),nv=slerp(V(cs0.a),V(cs0.b),t2),nq=vp(nv,1+cs0.lift*Math.sin(Math.PI*t2)),ang=Math.atan2(-(nq.y-pq.y),nq.x-pq.x);
   if(sc&&!P.hold&&(nq.x!==pq.x||nq.y!==pq.y)){ctx.save();ctx.translate(px,py);ctx.rotate(ang);ctx.globalAlpha=.95;ctx.fillStyle='#fff';var u=Math.max(5,Math.min(12,R/160+5));ctx.beginPath();ctx.moveTo(u,0);ctx.lineTo(-u*.7,-u*.15);ctx.lineTo(-u*.95,-u*.7);ctx.lineTo(-u*.55,-u*.1);ctx.lineTo(-u*.55,u*.1);ctx.lineTo(-u*.95,u*.7);ctx.lineTo(-u*.7,u*.15);ctx.closePath();ctx.fill();ctx.restore()}}
  // pulsos en ciudades
  function pulse(pt,t0,col){var u=(t-t0);if(u<0||u>2.4)return;var q=vp(V(pt),1);if(q.z<=0)return;var X=cx+q.x*R,Y=cy-q.y*R;for(var r2=0;r2<2;r2++){var uu=(u-r2*.5)/1.9;if(uu<0||uu>1)continue;ctx.globalAlpha=(1-uu)*.8;ctx.strokeStyle=col;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(X,Y,(8+uu*70)*Math.max(.6,Math.min(1.6,S)),0,6.283);ctx.stroke()}ctx.globalAlpha=1}
  pulse(LE,.3,'rgba(255,214,110,1)');pulse(CA,SEG[0].t1-.1,'rgba(255,214,110,1)');pulse(MA,SEG[1].t1-.1,'rgba(255,214,110,1)');
  var ta=SEG[1].t1-.05,ua=(t-ta)/1.6;if(ua>0&&ua<1){var aq=vp(V(MA),1);if(aq.z>0){var bs=(70+420*ease(ua))*Math.max(.6,Math.min(1.4,S));ctx.globalAlpha=(1-ua)*(1-ua)*.75;ctx.drawImage(sWhite,cx+aq.x*R-bs/2,cy-aq.y*R-bs/2,bs,bs);ctx.globalAlpha=1}}
  if(!RM&&t>SEG[1].t1+.3){for(var dn=0;dn<2;dn++){var uu0=(((t-SEG[1].t1-.3)/1.9)+dn*.5)%1,u1=dn?1-uu0:uu0;for(var tl=0;tl<5;tl++){var u2=Math.max(0,Math.min(1,u1-(dn?-1:1)*tl*.012)),evv=slerp(V(CA),V(MA),u2),eqq=vp(evv,1+SEG[1].lift*Math.sin(Math.PI*u2));if(eqq.z<=0)continue;var es=(10-tl*1.6)*Math.max(.7,Math.min(1.3,S));ctx.globalAlpha=(1-tl/5)*.85*Math.sin(Math.PI*uu0);ctx.drawImage(sWhite,cx+eqq.x*R-es/2,cy-eqq.y*R-es/2,es,es)}}ctx.globalAlpha=1}
  // amanecer sobre Madrid
  var dawn=ease((t-6.6)/2.4);if(dawn>0){var mq=vp(V(MA),1);if(mq.z>0){var mx=cx+mq.x*R,my=cy-mq.y*R,rg=ctx.createRadialGradient(mx,my,0,mx,my,Math.max(W,H)*.75);rg.addColorStop(0,'rgba(255,196,110,'+(.34*dawn)+')');rg.addColorStop(.4,'rgba(255,130,70,'+(.12*dawn)+')');rg.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=rg;ctx.fillRect(0,0,W,H)}}
  ctx.globalCompositeOperation='source-over';
  // etiquetas HTML
  function lab(el,pt,a,b,dx,dy){if(!el)return;var q=vp(V(pt),1),op=0;if(q.z>0){var u=t<a?0:t<a+.6?(t-a)/.6:t<b?1:t<b+.6?1-(t-b)/.6:0;op=Math.max(0,Math.min(1,u))}el.style.opacity=op;if(op>0){var X=cx+q.x*R+dx,w=el.offsetWidth;if(X+w>W-10)X=Math.max(10,W-10-w);el.style.transform='translate('+X+'px,'+(cy-q.y*R+dy)+'px)'}}
  lab(lb[0],LE,.4,2.9,26,24);lab(lb[1],CA,3.1,4.9,26,22);lab(lb[2],MA,8.0,T_SHOW-.1,30,-92);
  card(0,.5,2.9);card(1,3.3,5.0);card(2,8.8,10.2);
  if(!RM&&!shown&&t>T_SHOW){shown=true;I.classList.add('show')}
  I.style.setProperty('--fade',fin);
  raf=requestAnimationFrame(frame)}
 I.classList.add('globe');raf=requestAnimationFrame(function(n){st=n;frame(n)});return true};
})();
