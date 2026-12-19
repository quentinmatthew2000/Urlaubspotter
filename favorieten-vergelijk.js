/* Shared compare surface; saved favorites keep their existing storage key. */
(() => {
    'use strict';
    const catalog=window.USCatalog;
    const favList=document.getElementById('fv-list'), compare=document.getElementById('fv-comparison');
    if(!catalog||(!favList&&!compare))return;
    const $=id=>document.getElementById(id);
    const decoded=s=>String(s??'').replace(/&(amp|quot|#39|lt|gt);/g,(_,n)=>({amp:'&',quot:'"','#39':"'",lt:'<',gt:'>'})[n]);
    const e=s=>catalog.esc(decoded(s));
    const labelData={
        'families-babies':'Met baby’s of peuters','families-kids':'Gezinnen met kinderen','families-teens':'Gezinnen met tieners',
        couples:'Stellen',friends:'Vriendengroepen',seniors:'Senioren',solo:'Soloreizigers',pets:'Met hond'
    };
    const types={hotel:'Hotel',camping:'Camping','holiday-park':'Vakantiepark',glamping:'Glamping',wellness:'Wellnessverblijf'};
    const roomTypes={'hotel-kamer':'Hotelkamer',bungalow:'Bungalow',appartement:'Appartement',chalet:'Chalet','safari-tent':'Safaritent',tent:'Tent',caravan:'Caravan',villa:'Villa',stacaravan:'Stacaravan',lodge:'Lodge','tiny-house':'Tiny house',suite:'Suite'};
    const factualFocus={
      'hotel-new-york':{title:'Stad & haven', note:'Historisch hotel aan de Maas. Een uitvalsbasis voor Rotterdam, met de watertaxi naast de deur.', amenities:['Café-restaurant','Fietsverhuur','Watertaxisteiger naast het hotel']},
      'thermae-2000':{title:'Thermen & sauna', note:'Wellnesshotel op de Cauberg, met een binnenroute naar de thermale baden. Kijk per arrangement of toegang inbegrepen is.', amenities:['Thermale binnen- en buitenbaden','Panoramasauna','Binnenroute naar de wellness']}
    };
    const selectionKey='urlaubspotter_compare_selection_v1';
    const media=window.matchMedia('(min-width:820px)');
    const limit=()=>media.matches?3:2;
    const known=new Map(catalog.parks.map(a=>[a.id,a]));
    const uniqIds=(values)=>[...new Set(values.map(value=>String(value)).filter(s=>/^\d{1,12}$/.test(s)).map(Number).filter(n=>known.has(n)))].slice(0,3);
    const comparableUrl=ids=>'vergelijken.html?'+new URLSearchParams({ids:ids.join(',')});
    function readSelection(){
      try {const v=JSON.parse(sessionStorage.getItem(selectionKey)||'[]');return Array.isArray(v)?uniqIds(v):[];} catch{return [];}
    }
    function remember(ids){try{sessionStorage.setItem(selectionKey,JSON.stringify(ids));}catch{}}
    function safeHttp(s){
      try{const u=new URL(decoded(s));return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
    }
    function photo(a,{lazy=true}={}){
        const src=/^[a-z0-9][a-z0-9_.-]*\.(?:webp|jpg|jpeg|png)$/i.test(decoded(a.photo))?decoded(a.photo):safeHttp(a.photo);
        return '<div class="fv-image">'+(src?'<img src="'+e(src)+'" alt="" '+(lazy?'loading="lazy" ':'')+'decoding="async" width="360" height="220">':'')+
          '<span class="fv-no-photo"'+(src?' hidden':'')+'>Geen foto beschikbaar</span></div>';
    }
    function bindPhotos(mount){
      const onBroken=image=>{image.hidden=true;image.nextElementSibling.hidden=false;};
      for(const img of mount.querySelectorAll('.fv-image img')){
        if(img.complete&&!img.naturalWidth)onBroken(img);
        else img.addEventListener('error',()=>onBroken(img),{once:true});
      }
    }
    function creditList(rows){
      const licensed=rows.filter(a=>a.photo&&a.credit&&safeHttp(a.photoLicenseUrl));
      if(!licensed.length)return '';
      return '<details class="fv-image-credits"><summary>Beeldcredits</summary><ul>'+licensed.map(a=>{
        const src=safeHttp(a.photoSource), license=safeHttp(a.photoLicenseUrl);
        return '<li>'+e(a.name)+': '+(src?'<a href="'+e(src)+'">'+e(a.credit)+'</a>':e(a.credit))+' · <a href="'+e(license)+'">'+e(a.photoLicense||'Licentie')+'</a> · bijgesneden voor dit overzicht</li>';
      }).join('')+'</ul></details>';
    }
    function detailHref(a){return e(catalog.detail(a));}
    function typeLabel(a){return types[a.type]||types[a.what?.find(t=>types[t])]||'';}
    function locationLabel(a){return decoded(a.town||a.location||'');}
    function sentence(s, size=142){
      const clean=decoded(s).replace(/\s+/g,' ').trim();
      if(clean.length<=size)return clean;
      const clipped=clean.slice(0,size+1);const stop=clipped.lastIndexOf('. ');
      return stop>50?clipped.slice(0,stop+1):clipped.replace(/\s+\S*$/,'')+'…';
    }
    function focus(a){
        if(factualFocus[a.route])return factualFocus[a.route];
        const flags=new Set(a.rawFacilities||[]);
        let title='';
        if(flags.has('spa')||a.what?.includes('wellness'))title='Wellness';
        else if(flags.has('waterglijbanen')||flags.has('waterpark'))title='Waterpret';
        else if(flags.has('ski-nabij'))title='Bij de piste';
        else if(flags.has('aan-zee'))title='Aan zee';
        else if(a.what?.includes('city-trip'))title='Stedentrip';
        else if(a.settings?.includes('natuur'))title='In de natuur';
        else if(a.what?.includes('glamping'))title='Kamperen met comfort';
        return {title:title||typeLabel(a)||locationLabel(a),note:sentence(a.fitReason||a.intro),amenities:[]};
    }
    const cleanList=(items,max)=>[...new Set(items.map(x=>decoded(x).trim()).filter(Boolean))].slice(0,max);
    const lower=s=>decoded(s).toLocaleLowerCase('nl-NL').replace(/[.!]$/,'').trim();
    function profile(a){
      const d=Object.hasOwn(window.USDetailInfoData||{},a.route)?window.USDetailInfoData[a.route]:{};
      const f=focus(a);
      const full=window.USDetailStays?.[a.cmsId];
      const rooms=Array.isArray(full)&&full.length?cleanList(full.map(r=>r.name),3):cleanList((a.accommodationTypes||[]).map(x=>roomTypes[x]||''),3);
      const amenities=cleanList([...f.amenities,...(d.featuredFacilities||[]),...(d.facilities||[]),...(a.tags||[])],4);
      const audience=cleanList((a.who||[]).filter(k=>!(k==='families-kids'&&a.who.includes('families-babies'))).map(k=>labelData[k]||''),5);
      const position=cleanList([a.location||locationLabel(a),d.country],2);
      return {a,focus:f,rooms,amenities,audience,position,type:typeLabel(a)};
    }
    function initFavorites(){
      const box=$('fv-selection'), empty=$('fv-empty'), button=$('fv-compare'), status=$('fv-notice');
      let selected=readSelection(); let undo=null;
      function rows(){return [...new Set(getFavorites())].map(id=>known.get(id)).filter(Boolean);}
      function notify(html){status.hidden=!html;status.innerHTML=html;}
      function sync(){
        const saved=new Set(rows().map(a=>a.id));
        selected=selected.filter(id=>saved.has(id));
        if(selected.length>limit())selected=selected.slice(0,limit());
        remember(selected);
        $('fv-count').textContent=selected.length?selected.length+' geselecteerd':'Niets geselecteerd';
        $('fv-hint').textContent='Kies 2'+(limit()===3?' of 3':'')+' accommodaties.';
        button.disabled=selected.length<2;
        button.textContent=selected.length>=2?'Vergelijk '+selected.length:'Vergelijk';
        for(const input of favList.querySelectorAll('input[data-pick]')){
          input.checked=selected.includes(Number(input.dataset.pick));
          input.disabled=selected.length>=limit()&&!input.checked;
          input.closest('.fv-card')?.classList.toggle('is-chosen',input.checked);
        }
      }
      function paint(){
        const saved=rows();box.hidden=saved.length===0;empty.hidden=saved.length>0;
        favList.innerHTML=saved.map(a=>'<article class="fv-card">'+photo(a)+
          '<div class="fv-card-body"><div><h2><a href="'+detailHref(a)+'">'+e(a.name)+'</a></h2><p>'+e(locationLabel(a))+'</p>'+catalog.badge(a)+'</div>'+
          '<button class="fv-remove" type="button" data-remove="'+a.id+'" aria-label="Verwijder '+e(a.name)+' uit favorieten" title="Verwijder uit favorieten">×</button></div>'+
          '<label class="fv-pick"><input type="checkbox" data-pick="'+a.id+'"><span>Vergelijk <span class="fv-sr">'+e(a.name)+'</span></span></label></article>').join('')+creditList(saved);
        bindPhotos(favList); sync();
      }
      favList.addEventListener('change',ev=>{
        const input=ev.target.closest('input[data-pick]');if(!input)return;
        const id=Number(input.dataset.pick); if(!known.has(id))return;
        if(input.checked&&selected.length<limit()&&!selected.includes(id))selected.push(id);
        else if(!input.checked)selected=selected.filter(x=>x!==id);
        sync();
      });
      favList.addEventListener('click',ev=>{
        const b=ev.target.closest('button[data-remove]');if(!b)return;
        const id=Number(b.dataset.remove), old=getFavorites(), index=old.indexOf(id);
        if(index<0||!known.has(id))return;
        undo={id,index,chosen:selected.includes(id)};
        const next=old.filter(x=>x!==id);setFavorites(next);
        notify(e(known.get(id).name)+' verwijderd uit je favorieten. <button class="fv-text-btn" type="button" data-undo>Ongedaan maken</button>');
        paint(); status.querySelector('button')?.focus();
      });
      status.addEventListener('click',ev=>{
        if(!ev.target.closest('[data-undo]')||!undo)return;
        const ids=getFavorites(); if(!ids.includes(undo.id)){ids.splice(undo.index,0,undo.id);setFavorites(ids);}
        if(undo.chosen&&selected.length<limit())selected.push(undo.id);
        const savedId=undo.id;undo=null;notify('Favoriet teruggezet.');paint();
        favList.querySelector('input[data-pick="'+savedId+'"]')?.focus();
      });
      button.addEventListener('click',()=>{if(selected.length>=2)location.href=comparableUrl(selected);});
      media.addEventListener?.('change',sync);
      window.addEventListener('storage',ev=>{if(ev.key==='urlaubspotter_favorites'||ev.key===null)paint();});
      window.addEventListener('pageshow',ev=>{if(ev.persisted){selected=readSelection();paint();}});
      paint();
    }
    function initCompare(){
      const ids=uniqIds((new URLSearchParams(location.search).get('ids')||'').split(','));
      const all=ids.map(id=>profile(known.get(id)));
      const pairBox=$('fv-pairs');
      if(all.length<2) {
        compare.innerHTML='<div class="fv-empty"><h2>Kies eerst twee verblijven</h2><p>Ga naar je favorieten en vink de accommodaties aan die je naast elkaar wilt zien.</p><a class="fv-primary" href="favorieten.html">Naar mijn favorieten</a></div>';
        return;
      }
      let pair=0, only=false;
      const possibilities=[[0,1],[0,2],[1,2]];
      const show=(items)=>items?.length?items.length===1?e(items[0]):'<ul class="fv-values">'+items.map(x=>'<li>'+e(x)+'</li>').join('')+'</ul>':'<span class="fv-unknown">Niet bekend</span>';
      const tableRows=[
        ['ligging','Ligging',p=>p.position],
        ['type','Soort verblijf',p=>p.type?[p.type]:[]],
        ['kamers','Kamers of verblijfstypes',p=>p.rooms],
        ['faciliteiten','Uitgelichte voorzieningen',p=>p.amenities],
        ['doelgroep','Voor wie geschikt volgens de gids',p=>p.audience],
        ['prijs','Actuele prijs',()=>[]]
      ];
      function paintComparison(){
        const mobileTriple=!media.matches&&all.length===3;
        const displayed=mobileTriple?possibilities[pair].map(i=>all[i]):all;
        pairBox.hidden=!mobileTriple;
        if(mobileTriple){
          if(!pairBox.children.length)pairBox.innerHTML='<label for="fv-pair">Toon twee verblijven</label><select id="fv-pair">'+possibilities.map(([a,b],i)=>'<option value="'+i+'">'+e(all[a].a.name)+' + '+e(all[b].a.name)+'</option>').join('')+'</select>';
          pairBox.querySelector('select').value=String(pair);
        }
        const col=p=>'fv-col-'+p.a.id;
        const normalize=arr=>[...arr].map(lower).sort().join('|');
        const diff=tableRows.map(([key,title,read])=>{
          const values=displayed.map(read);
          return {key,title,values,same:new Set(values.map(normalize)).size===1};
        });
        compare.innerHTML='<div class="fv-compare-bar"><h2 class="fv-sr">Vergelijking</h2><label><input id="fv-diffs" type="checkbox" '+(only?'checked':'')+'> Alleen verschillen</label></div>'+
          '<table class="fv-table"><caption class="fv-sr">Vergelijking van '+displayed.map(p=>e(p.a.name)).join(' en ')+'</caption>'+
          '<thead><tr>'+displayed.map(p=>'<th scope="col" id="'+col(p)+'"><div class="fv-column">'+photo(p.a,{lazy:false})+
          '<a href="'+detailHref(p.a)+'" class="fv-column-name">'+e(p.a.name)+'</a><small>'+e(locationLabel(p.a))+'</small></div></th>').join('')+'</tr></thead>'+
          '<tbody><tr class="fv-row-title"><th colspan="'+displayed.length+'" id="fv-difference">Dit is het verschil</th></tr>'+
          '<tr class="fv-difference">'+displayed.map(p=>'<td headers="'+col(p)+' fv-difference"><strong>'+e(p.focus.title||'Uitgelicht')+'</strong><p>'+e(p.focus.note||'Nog geen toelichting beschikbaar.')+'</p></td>').join('')+'</tr></tbody>'+
          diff.map(x=>'<tbody data-fv-same="'+x.same+'"'+(only&&x.same?' hidden':'')+'><tr class="fv-row-title"><th id="fv-row-'+x.key+'" colspan="'+displayed.length+'">'+e(x.title)+'</th></tr><tr>'+
          displayed.map((p,i)=>'<td headers="'+col(p)+' fv-row-'+x.key+'">'+show(x.values[i])+'</td>').join('')+'</tr></tbody>').join('')+
          '<tbody><tr class="fv-action-row">'+displayed.map(p=>'<td headers="'+col(p)+'"><a href="'+detailHref(p.a)+'" class="fv-primary"><span class="fv-sr">Bekijk '+e(p.a.name)+'</span><span aria-hidden="true">Bekijk verblijf</span></a></td>').join('')+'</tr></tbody></table>'+
          '<p class="fv-table-note">Niet bekend betekent dat we het niet hebben bevestigd. Het betekent niet dat de voorziening ontbreekt. Actuele prijzen vind je bij de aanbieder, voor jouw data en gezelschap.</p>'+creditList(displayed);
        bindPhotos(compare);
      }
      pairBox.addEventListener('change',ev=>{
        if(ev.target.id==='fv-pair'){pair=Number(ev.target.value)||0;paintComparison();}
      });
      compare.addEventListener('change',ev=>{
        if(ev.target.id!=='fv-diffs')return;
        only=ev.target.checked;
        for(const group of compare.querySelectorAll('tbody[data-fv-same="true"]'))group.hidden=only;
      });
      media.addEventListener?.('change',paintComparison);
      paintComparison();
    }
    renderHeader('favorites');
    renderFooter();
    const siteHeader=document.querySelector('.site-header');
    if(siteHeader){
      const measure=()=>document.body.style.setProperty('--fv-sticky',Math.ceil(siteHeader.getBoundingClientRect().height)+'px');
      measure();
      if(typeof ResizeObserver==='function')new ResizeObserver(measure).observe(siteHeader);
    }
    if(favList)initFavorites();
    if(compare)initCompare();
})();
