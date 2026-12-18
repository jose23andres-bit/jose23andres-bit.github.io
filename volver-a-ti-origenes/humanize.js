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
      var key=keys[card.dataset.line]||'cesta';
      var box=$('.im',card);
      if(!box||box.dataset.visualReady)return;
      box.dataset.visualReady='1';
      getPhoto(key).then(function(photo){
        if(!photo||!photo.u)return;
        var img=new Image();
        img.className='pack-photo';
        img.alt='Imagen ilustrativa de '+(card.dataset.name||'la colección');
        img.loading='lazy';img.decoding='async';
        img.onload=function(){
          box.insertBefore(img,box.firstChild);
          box.classList.add('has-photo');
          var note=document.createElement('span');note.className='photo-note';note.textContent='Imagen de referencia';box.appendChild(note);\n          var credit=creditLink(photo);if(credit)box.appendChild(credit);
        };
        img.src=photo.u;
      });
      var code=card.dataset.code,comp=D.comp&&D.comp[code],items=comp&&comp.items;
      var cb=$('.cb',card);
      if(cb&&items&&items.length&&!$('.card-preview',cb)){
        var preview=document.createElement('div');
        preview.className='card-preview';
        var label=document.createElement('span');
        label.className='preview-label';label.textContent='Dentro de esta cesta';
        preview.appendChild(label);
        items.slice(0,3).forEach(function(item){
          var tag=document.createElement('span');
          tag.className='preview-item';
          tag.textContent=(item.q>1?item.q+' × ':'')+item.n;
          preview.appendChild(tag);
        });
        if(items.length>3){
          var more=document.createElement('span');
          more.className='preview-more';more.textContent='+'+(items.length-3)+' productos';
          preview.appendChild(more);
        }
        var ship=$('.ship',cb);
        if(ship)ship.insertAdjacentElement('afterend',preview);
        else cb.insertBefore(preview,cb.firstChild);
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