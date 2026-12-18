/* VOLVER A TI · ORÍGENES — mejora visual de catálogo y constructor.
   Utiliza fotografías con licencia libre servidas por vt-photos.js.
   No cambia precios, composiciones, pesos, pedidos ni disponibilidad. */
(function(){
  'use strict';
  var D=window.VT_DATA||{},P=window.VTPhotos;
  if(!P||typeof P.pick!=='function')return;
  var $=function(s,r){return(r||document).querySelector(s)};
  var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var keys={
    Navidad:'p_navidad',
    Sabores:'p_sabores',
    Desayunos:'p_desayunos',
    Dulces:'p_dulces',
    Cuidado:'p_cuidado',
    Familia:'p_familia',
    Hogar:'p_hogar',
    Momentos:'p_regalos',
    Express:'p_especiales'
  };
  var photos={};
  function getPhoto(key){
    if(!key)return Promise.resolve(null);
    if(!photos[key])photos[key]=P.pick(key).catch(function(){return null});
    return photos[key];
  }
  function creditLink(photo){
    if(!photo||!photo.p)return null;
    var a=document.createElement('a');
    a.className='phc';
    a.href=photo.p;
    a.target='_blank';
    a.rel='noopener noreferrer';
    a.textContent=P.credit?P.credit(photo):'Ver fotografía y licencia';
    a.addEventListener('click',function(e){e.stopPropagation()});
    return a;
  }
  function fillPackCards(){
    $$('#grid .card').forEach(function(card){
      var box=$('.im',card);
      if(!box||box.dataset.visualReady)return;
      box.dataset.visualReady='1';
      var code=card.dataset.code,comp=D.comp&&D.comp[code],items=comp&&comp.items;
      if(items&&items.length&&!$('.pack-stilllife',box)){
        var scene=document.createElement('div');
        scene.className='pack-stilllife';
        scene.setAttribute('aria-label','Vista ilustrativa de parte del contenido de '+(card.dataset.name||'la cesta'));
        var intro=document.createElement('div');
        intro.className='stilllife-heading';
        var kicker=document.createElement('span');
        kicker.textContent='PREPARADO PARA COMPARTIR';
        var weight=document.createElement('b');
        weight.textContent=card.dataset.kg+' kg netos';
        intro.appendChild(kicker);intro.appendChild(weight);scene.appendChild(intro);
        var display=document.createElement('div');
        display.className='stilllife-products';
        var palette=['cream','olive','berry','honey','navy','rose'];
        items.slice(0,5).forEach(function(item,index){
          var pack=document.createElement('div');
          pack.className='still-pack '+palette[index%palette.length]+' shape-'+(index%5);
          var face=document.createElement('span');face.className='pack-face';
          var brand=document.createElement('span');brand.className='pack-brand';brand.textContent='ORÍGENES';
          var label=document.createElement('span');label.className='pack-label';label.textContent=item.n;
          var weightLabel=document.createElement('small');weightLabel.textContent=(item.q>1?item.q+' × ':'')+item.g+' g';
          face.appendChild(brand);face.appendChild(label);face.appendChild(weightLabel);
          pack.appendChild(face);display.appendChild(pack);
        });
        scene.appendChild(display);
        var foot=document.createElement('div');
        foot.className='stilllife-foot';
        foot.textContent=items.length+' productos en la composición · Imagen conceptual, no fotografía de producto';
        scene.appendChild(foot);
        var oldSvg=$('svg',box);
        if(oldSvg)oldSvg.setAttribute('aria-hidden','true');
        box.insertBefore(scene,box.firstChild);
        box.classList.add('has-stilllife');
      }
    });
  }
  function fillBuilderPhotos(){
    var groups={Despensa:'p_sabores',Conservas:'p_sabores',Dulces:'p_dulces',Higiene:'p_cuidado',Limpieza:'p_hogar',Infantil:'p_familia'};
    $$('.pi').forEach(function(row){
      var product=D.products&&D.products[row.dataset.k],box=$('.pa',row);
      if(!product||!box||box.dataset.visualReady)return;
      box.dataset.visualReady='1';
      getPhoto(groups[product.grp]||'cesta').then(function(photo){
        if(!photo||!photo.u)return;
        var img=new Image();img.className='product-photo';img.alt='';
        img.setAttribute('aria-hidden','true');img.loading='lazy';img.decoding='async';
        img.onload=function(){box.insertBefore(img,box.firstChild);box.classList.add('photo-ready')};
        img.src=photo.u;
      });
    });
  }
  function initGiftCardPreview(){
    var field=$('#f-co textarea[name="message"]');
    if(!field||$('.gift-preview'))return;
    var preview=document.createElement('div');
    preview.className='gift-preview';
    preview.setAttribute('aria-live','polite');
    var kicker=document.createElement('span');kicker.className='gift-kicker';kicker.textContent='VOLVER A TI · ORÍGENES';
    var title=document.createElement('strong');title.textContent='Un pedacito de aquí para los tuyos';
    var message=document.createElement('p');
    var sign=document.createElement('small');sign.textContent='Con cariño, desde España ♥';
    preview.appendChild(kicker);preview.appendChild(title);preview.appendChild(message);preview.appendChild(sign);
    field.insertAdjacentElement('afterend',preview);
    function render(){var value=field.value.trim();message.textContent=value||'Aquí aparecerá tu dedicatoria.';preview.classList.toggle('has-message',!!value)}
    field.addEventListener('input',render);render();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){fillPackCards();fillBuilderPhotos();initGiftCardPreview()});
  else{fillPackCards();fillBuilderPhotos();initGiftCardPreview()}
})();