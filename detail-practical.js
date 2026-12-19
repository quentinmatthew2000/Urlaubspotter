/* Location notes are sourced. Weather is requested only after a visitor clicks. */
window.USDetailPractical=(()=>{
    "use strict";
    const esc=window.USCatalog.esc;
    const cfg=window.USDetailInfoData||{};
    const editorial=window.USHotspotsEditorial||{};
    const mapTips=window.USHotspotsMap||{};
    const normName=name=>String(name||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('nl-NL').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    function localInfo(route){
        const src=Object.hasOwn(cfg,route)?cfg[route]:{};
        const edit=Object.hasOwn(editorial,route)?editorial[route]:{};
        const mapped=Object.hasOwn(mapTips,route)?mapTips[route]:[];
        const distinct=new Map();
        for(const tip of [...(edit.nearby||[]), ...(src.nearby||[]), ...mapped]){
            const k=normName(tip?.[0]);
            if(k&&!distinct.has(k))distinct.set(k,tip);
        }
        return {...src,...edit,nearby:[...distinct.values()]};
    }
    const timeZones={
        nederland:'Europe/Amsterdam',belgie:'Europe/Brussels',duitsland:'Europe/Berlin',
        frankrijk:'Europe/Paris',luxemburg:'Europe/Luxembourg',oostenrijk:'Europe/Vienna',
        zwitserland:'Europe/Zurich',italie:'Europe/Rome',kroatie:'Europe/Zagreb',slovenie:'Europe/Ljubljana',
        griekenland:'Europe/Athens',ierland:'Europe/Dublin',denemarken:'Europe/Copenhagen',
        tsjechie:'Europe/Prague',polen:'Europe/Warsaw',egypte:'Africa/Cairo',netherlands:'Europe/Amsterdam',
        singapore:'Asia/Singapore',japan:'Asia/Tokyo',taiwan:'Asia/Taipei'
    };
    function localZone(country,geo){
        const k=String(country||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
        if(k==='spanje')return geo[1]<-12?'Atlantic/Canary':'Europe/Madrid';
        if(k==='portugal')return geo[1]<-25?'Atlantic/Azores':geo[1]<-12?'Atlantic/Madeira':'Europe/Lisbon';
        return Object.hasOwn(timeZones,k)?timeZones[k]:'UTC';
    }
    const mem=new Map();
    const cacheFor=3*60*60*1000; // Locationforecast global minimum repeat interval.
    const cachePrefix='urlaubspotter-met-v1:';
    function getCached(key){
        if(mem.has(key))return mem.get(key);
        try { const x=JSON.parse(localStorage.getItem(cachePrefix+key)||'null'); if(x?.until>Date.now())return x; } catch {}
        return null;
    }
    function putCached(key,data){
        mem.set(key,data);
        try{
            const keys=Object.keys(localStorage).filter(k=>k.startsWith(cachePrefix));
            for(const k of keys){
                const x=JSON.parse(localStorage.getItem(k)||'null');
                if(!x||x.until<=Date.now())localStorage.removeItem(k);
            }
            if(keys.length<36)localStorage.setItem(cachePrefix+key,JSON.stringify(data));
        }catch{}
    }
    const textOf=s=>String(s||'').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/&quot;/g,'"');
    function safeLink(input){
        try { const u=new URL(input); return u.protocol==='https:'&&!u.username&&!u.password?u.href:''; }
        catch {return '';}
    }
    const link=(url,caption)=>safeLink(url)?'<a class="detail-stay-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(caption)+' <span aria-hidden="true">↗</span></a>':'';
    const maps=(query,coord)=>'https://www.google.com/maps/search/?'+new URLSearchParams({api:1,query:query||coord.join(',')});
    const routeLink=(url,name)=>'<a class="detail-stay-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="Route naar '+esc(name)+'">Route <span aria-hidden="true">↗</span></a>';
    const directions=(origin,destination,mode)=>'https://www.google.com/maps/dir/?'+new URLSearchParams({api:1,origin,destination,...(['walking','transit','driving','bicycling'].includes(mode)?{travelmode:mode}:{})});
    const areaData=window.USNeighborhoodLocationData||{};
    const mapIcons={
        pin:'<path d="M20 10c0 5-8 10-8 10S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
        route:'<path d="m3 18 5-5 4 2 6-7m0 0h-4m4 0v4"/><circle cx="3" cy="18" r="1.5"/><path d="M12 4h8"/>',
        walk:'<circle cx="12" cy="5" r="2"/><path d="m7 21 3-5 2-3m3 8-2-5-3-3 2-4 3 3 3 1M9 10l-2 2"/>',
        eats:'<path d="M5 3v6a2 2 0 0 0 4 0V3m-2 8v10m9-18c-2 2-3 4-3 7h3m0-7v18"/>',
        basket:'<path d="m3 10 2 10h14l2-10H3zm5 0 4-7 4 7m-6 3v4m4-4v4"/>',
        train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 10h14m-9 4h.01m4 0h.01M7 21l3-4m7 4-3-4"/>',
        parking:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M10 17V7h3a2.5 2.5 0 0 1 0 5h-3"/>',
        spark:'<path d="M12 3v3m0 12v3M3 12h3m12 0h3m-7-2 2-2m-6 6-2 2m0-8 2 2m4 4 2 2"/>',
    };
    const icon=(name,size=21)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+mapIcons[name]+'</svg>';
    const mapMark='<svg class="nbh-map-art" viewBox="0 0 340 190" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="340" height="190" fill="#eaf3ed"/><path d="M-35 152Q30 60 112 115T230 93Q283 38 346 26" fill="none" stroke="#D3E5F0" stroke-width="30"/><path d="M-25 43Q48 88 125 76T365 112M34 185 72 9m72 180 53-189m39 204L293-7M-10 146l360-74" stroke="#fff" stroke-width="10" fill="none"/><path d="M-12 30 334 150m-175 42 39-191m-211 173 350-65" stroke="#d7e5df" stroke-width="2" fill="none"/></svg>';
    const validGeo=geo=>Array.isArray(geo)&&Number.isFinite(geo[0])&&Number.isFinite(geo[1])&&Math.abs(geo[0])<=85&&Math.abs(geo[1])<=180;
    function areaSource(geo){
        if(!validGeo(geo))return '';
        if(geo[3]==='PDOK')return link(safeLink(geo[4])||'https://www.pdok.nl/pdok-locatieserver','PDOK');
        if(geo[3]==='GeoNames')return link(/^\d+$/.test(geo[4]||'')?'https://www.geonames.org/'+geo[4]+'/':'https://www.geonames.org/','GeoNames');
        if(safeLink(geo[4]))return link(geo[4],geo[3]||'Locatiebron');
        return geo[3]==='Aanbieder'?'de aanbieder':'';
    }
    function mapEmbed(geo,exact){
        const [lat,lon]=geo;
        const dLon=Math.min(.13,.036/Math.max(.3,Math.cos(lat*Math.PI/180)));
        const box=[Math.max(-180,lon-dLon),Math.max(-85,lat-.024),Math.min(180,lon+dLon),Math.min(85,lat+.024)].map(x=>x.toFixed(5)).join(',');
        const params=new URLSearchParams({bbox:box,layer:'mapnik'});
        if(exact)params.set('marker',lat+','+lon);
        return 'https://www.openstreetmap.org/export/embed.html?'+params;
    }
    const nearbyGroups={
        nature:['Strand & natuur','walk'], culture:['Cultuur & bezienswaardigheden','spark'],
        activities:['Uitjes & activiteiten','route'], other:['Ook leuk in de omgeving','pin'],
        food:['Eten, drinken & uitgaan','eats'], groceries:['Boodschappen & winkels','basket'],
        transport:['Openbaar vervoer','train'], parking:['Parkeren','parking'],
    };
    const nearbyOrder={outings:['nature','culture','activities','other'],practical:['food','groceries','transport','parking']};
    const groupOf=cat=>{
        const c=String(cat||'').toLocaleLowerCase('nl-NL');
        if(/parkeren|parkeerplaats|parkeerterrein/.test(c))return 'parking';
        if(/vervoer|bushalte|trein|tram/.test(c))return 'transport';
        if(/supermarkt|boodschappen|winkelen|markt/.test(c))return 'groceries';
        if(/eten|drinken|uitgaan|restaurant|strandpaviljoen/.test(c))return 'food';
        if(/museum|musea|cultuur|erfgoed|kasteel|histor|kunst|architectuur|stadsplein|wetenschap|stadswandeling|rondleiding|film|bezienswaardigheid/.test(c))return 'culture';
        if(/natuur|wandel|strand|water|bos|berg|kust|kloof|grot|tuin|haven|meer|uitzicht|vogels|buiten/.test(c)&&!/(attractie|waterpark|speel)/.test(c))return 'nature';
        if(/park|speel|dieren|aquarium|sport|actief|boot|vaart|fiet|recreatie|duik|zwem|wellness|pretpark|uitje/.test(c))return 'activities';
        return 'other';
    };
    function nearbyOverview(info,mapSearch,country){
        const grouped=new Map();
        for(const [name,place,category,summary,url,extra={}] of info.nearby||[]){
            const fromProvider=category==='Omgevingstip van Landal';
            const group=groupOf(category);
            const practical=nearbyOrder.practical.includes(group);
            const dest=[textOf(name),!fromProvider&&textOf(place),country].filter(Boolean).join(', ');
            // Provider regional roundups may not identify a destination; never route to guesswork.
            const route=fromProvider||extra.off?'':routeLink(directions(mapSearch,extra.to||dest,extra.mode),textOf(name));
            const meta=(fromProvider?'Tip van de aanbieder':[category,place].filter(Boolean).join(' · '));
            const body='<li class="nbh-tip"><span class="nbh-tip__meta">'+esc(meta)+'</span><h5>'+esc(name)+'</h5>'+ (summary?'<p>'+esc(summary)+'</p>':'')+'<div class="nbh-tip__links">'+link(url,extra.source==='osm'?'© OpenStreetMap':fromProvider?'Bekijk de tip':practical?'Meer informatie':'Bezoekinfo')+route+(extra.routeSource?link(extra.routeSource,'Route-inschatting'):'')+'</div></li>';
            if(!grouped.has(group))grouped.set(group,[]);
            grouped.get(group).push(body);
        }
        const groups=order=>order.filter(key=>grouped.has(key)).map(key=>{
            const [label,glyph]=nearbyGroups[key];
            return '<section class="nbh-group"><h4><span class="nbh-group-icon">'+icon(glyph,18)+'</span>'+esc(label)+'</h4><ul class="nbh-group-list">'+grouped.get(key).join('')+'</ul></section>';
        }).join('');
        const outings=groups(nearbyOrder.outings), practical=groups(nearbyOrder.practical);
        return (outings?'<section class="detail-practical__panel nbh-panel" aria-labelledby="detail-near-title"><div class="nbh-heading"><h3 id="detail-near-title">Wat is er in de buurt?</h3><p>Uitjes en bezienswaardigheden rond je verblijf.</p></div><div class="nbh-groups">'+outings+'</div></section>':'')+
          (practical?'<section class="detail-practical__panel nbh-panel nbh-panel--practical" aria-labelledby="detail-local-title"><div class="nbh-heading"><h3 id="detail-local-title">'+(outings?'Handig in de buurt':'Wat is er in de buurt?')+'</h3><p>Concrete adressen en praktische stops in de omgeving.</p></div><div class="nbh-groups">'+practical+'</div></section>':'');
    }
    function neighborhoodMap(acc,info,locale,mapSearch,mapGeo){
        const exact=Boolean(info.propertyPin)&&mapGeo===info.propertyPin;
        const country=info.country||textOf(acc.country);
        const area=validGeo(mapGeo)?textOf(mapGeo[2])||locale:locale;
        const locationLabel=[area,country].filter(Boolean).join(', ');
        const source=areaSource(mapGeo);
        const categories=[['eats','Restaurants','restaurants'],['basket','Supermarkten','supermarkten'],['train','OV-haltes','openbaar vervoer haltes en stations'],['parking','Parkeren','openbare parkeerplaatsen'],['spark','Bezienswaardigheden','bezienswaardigheden'],['walk','Wandelen','wandelroutes']];
        const searchLinks=categories.map(([glyph,label,term])=>'<a class="nbh-search" href="'+esc(maps(term+' nabij '+mapSearch))+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label)+' zoeken in Google Maps">'+icon(glyph,17)+'<span>'+label+'</span><span class="nbh-arrow" aria-hidden="true">↗</span></a>').join('');
        return '<section class="detail-practical__panel nbh-panel nbh-panel--map" aria-labelledby="detail-map-title"><div class="nbh-heading"><h3 id="detail-map-title">Ligging op de kaart</h3><p>Handig voor routes en om zelf meer adressen te zoeken.</p></div>'+
          '<div class="nbh-map-layout"><div class="nbh-map"><div class="nbh-map__scene">'+mapMark+'<div class="nbh-map__cover"><span class="nbh-map__icon">'+icon('pin',22)+'</span><strong>'+esc(locationLabel||textOf(acc.name))+'</strong>'+
          (validGeo(mapGeo)?'<button class="nbh-map__load" type="button" aria-controls="nbh-map-frame">Toon de kaart</button>':'<a class="nbh-map__load" href="'+esc(maps(mapSearch))+'" target="_blank" rel="noopener noreferrer">Open de kaart <span aria-hidden="true">↗</span></a>')+
          '</div><div id="nbh-map-frame" class="nbh-map__frame" hidden></div></div><div class="nbh-map__footer">'+
          (validGeo(mapGeo)?'<p>'+(exact?'De markering is het adres van het verblijf.':'De kaart toont de omgeving, niet het exacte adres.')+' OpenStreetMap laadt pas na je klik.</p><div class="nbh-map__meta">'+link('https://www.openstreetmap.org/copyright','© OpenStreetMap-bijdragers')+(source?'<span>Locatiegegevens: '+source+'</span>':'')+'</div>':'<p>Voor dit verblijf tonen we een kaartlink in plaats van een ongecontroleerde kaartpin.</p>')+
          '<div class="nbh-map__meta">'+link(maps(mapSearch),'Exacte ligging zoeken in Google Maps')+'</div></div></div>'+
          '<div class="nbh-map-tools"><h4>Meer zoeken op de kaart</h4><p>Deze links openen Google Maps.</p><div class="nbh-searches">'+searchLinks+'</div></div></div></section>';
    }
    function bindNeighborhood(mount,mapGeo,exact){
        const button=mount.querySelector('button.nbh-map__load');
        if(!button||!validGeo(mapGeo))return;
        button.addEventListener('click',()=>{
            const frame=mount.querySelector('#nbh-map-frame');
            if(!frame||frame.children.length)return;
            const iframe=document.createElement('iframe');
            iframe.title='OpenStreetMap: omgeving van '+textOf(mapGeo[2]);
            iframe.src=mapEmbed(mapGeo,exact);
            iframe.referrerPolicy='no-referrer';
            frame.append(iframe);
            frame.hidden=false;
            button.closest('.nbh-map__cover').hidden=true;
            mount.querySelector('.nbh-map__scene')?.classList.add('nbh-map__scene--loaded');
            iframe.focus();
        },{once:true});
    }
    function render(acc,provider) {
        const mount=document.getElementById('detail-practical');
        if(!mount)return;
        mount.className='detail-practical';
        const info=localInfo(acc.route);
        const geo=info.geo;
        const mapGeo=info.propertyPin||geo||areaData[acc.route];
        const locale=textOf(acc.town)||textOf(acc.location);
        const mapSearch=[textOf(acc.name),info.address||locale,info.country||textOf(acc.country)].filter(Boolean).join(', ');
        const weatherHref='https://www.yr.no/en/search?'+new URLSearchParams({q:locale});
        const fields=[['Plaats',locale],['Regio',textOf(acc.region)],['Land',info.country],['Adres',info.address],['Inchecken',info.checkIn],['Uitchecken',info.checkOut]];
        const facilitySet=[...(info.featuredFacilities||[]), ...(info.facilities||[])]
            .filter(f=>typeof f==='string' && f.trim()).map(f=>f.trim());
        const unique=[...new Map(facilitySet.map(f=>[f.normalize('NFC').toLocaleLowerCase('nl-NL'),f])).values()];
        const list=(values,cls)=>'<ul class="'+cls+'">'+values.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
        const leads=unique.slice(0,8), remaining=unique.slice(8);
        const isEditorialSource=input=>{
            try { const host=new URL(input).hostname; return host==='kidsvakantiegids.nl'||host.endsWith('.kidsvakantiegids.nl'); }
            catch { return false; }
        };
        const official=[info.facilitySource,provider].find(u=>safeLink(u)&&!isEditorialSource(u));
        const facilityLink=link(official,'Faciliteiten bij de aanbieder');
        const sources=link(info.practical||provider,'Praktische info bij de aanbieder');
        mount.innerHTML=`
          ${nearbyOverview(info,mapSearch,info.country||textOf(acc.country))}
          <section class="detail-practical__panel" aria-labelledby="detail-location-title">
            <h3 id="detail-location-title">Locatie &amp; aankomst</h3>
            <dl class="detail-info-grid">${fields.filter(([,v])=>Boolean(v)).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')}</dl>
            <div class="detail-links">${sources}</div>
          </section>
          <section class="detail-practical__panel" aria-labelledby="detail-fac-title">
            <h3 id="detail-fac-title">Faciliteiten</h3>
            ${leads.length?list(leads,'detail-facs-lead'):'<p class="detail-micro">Bekijk het actuele overzicht bij de aanbieder.</p>'}
            ${remaining.length?`<details><summary>Bekijk nog ${remaining.length} voorzieningen</summary>${list(remaining,'detail-facs-all')}</details>`:''}
            ${leads.length?'<p class="detail-micro">Check bij je boeking wat open is, wat erbij zit en waarvoor je moet reserveren.</p>':''}
            ${facilityLink?'<div class="detail-links">'+facilityLink+'</div>':''}
          </section>
          ${neighborhoodMap(acc,info,locale,mapSearch,mapGeo)}
          <section class="detail-practical__panel detail-weather" aria-labelledby="detail-weather-title">
            <h3 id="detail-weather-title">Weekverwachting bij ${esc(locale)}</h3>
            ${geo?'<button class="btn btn-ghost detail-weather-action" type="button" aria-controls="detail-weather-result">Toon de komende 7 dagen</button>':''}
            <div id="detail-weather-result" class="detail-weather-results" role="status" aria-live="polite"></div>
            <p class="detail-micro">${geo?'Verwachting voor de omgeving. Na je klik ontvangt MET Norway je IP-adres en de coördinaten van de accommodatie. ':'Voor dit verblijf is hier geen lokale weekverwachting beschikbaar. Zoek de plaats op bij Yr. '}${geo?`Weerdata, samengevat uit <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>). Plaatsdata: ${geo[3]==='PDOK'?'<a href="https://www.pdok.nl/pdok-locatieserver" target="_blank" rel="noopener noreferrer">PDOK</a>':geo[3]==='Aanbieder'?'de aanbieder':'<a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>'}.`:''}</p>
            <div class="detail-links">${link(weatherHref,'Bekijk de weersverwachting bij Yr')}</div>
          </section>`;
        bindNeighborhood(mount,mapGeo,mapGeo===info.propertyPin);
        const button=mount.querySelector('.detail-weather-action');
        if(button)button.addEventListener('click',()=>showWeather(mount,button,geo,localZone(info.country||acc.country,geo)));
    }
    const kind={
      clearsky:'Helder',fair:'Vrij helder',partlycloudy:'Halfbewolkt',cloudy:'Bewolkt',fog:'Mist',
      lightrain:'Lichte regen',rain:'Regen',heavyrain:'Zware regen',lightrainshowers:'Lichte buien',
      rainshowers:'Regenbuien',heavyrainshowers:'Zware buien',lightsleet:'Lichte natte sneeuw',
      sleet:'Natte sneeuw',heavysleet:'Veel natte sneeuw',sleetshowers:'Natte-sneeuwbuien',
      lightsnow:'Lichte sneeuw',snow:'Sneeuw',heavysnow:'Zware sneeuw',snowshowers:'Sneeuwbuien'
    };
    function statusAt(entry){
        const d=entry.data||{};
        const raw=d.next_1_hours?.summary?.symbol_code||d.next_6_hours?.summary?.symbol_code||'';
        const bare=raw.split('_')[0];
        return kind[bare]||(bare.includes('thunder')?'Kans op onweer':bare.includes('snow')?'Kans op sneeuw':bare.includes('rain')?'Kans op regen':'');
    }
    function weatherHtml(timeseries,timeZone,now=Date.now()){
        if(!Array.isArray(timeseries)||!timeseries.length)throw new Error('Empty forecast');
        const available=timeseries.map(entry=>({entry,stamp:Date.parse(entry?.time),temp:entry?.data?.instant?.details?.air_temperature}))
            .filter(x=>Number.isFinite(x.stamp)&&Number.isFinite(x.temp)).sort((a,b)=>a.stamp-b.stamp);
        if(!available.some(x=>Math.abs(x.stamp-now)<=9*36e5))throw new Error('Outdated');
        const keyFmt=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone});
        const dateFmt=new Intl.DateTimeFormat('nl-NL',{weekday:'short',day:'numeric',month:'short',timeZone});
        const hourFmt=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone});
        const keyOf=stamp=>keyFmt.formatToParts(stamp).filter(x=>x.type!=='literal').map(x=>x.value).join('-');
        const timeOf=stamp=>{const [hour,minute]=hourFmt.format(stamp).split(':').map(Number);return hour+minute/60;};
        const today=keyOf(now);
        const firstMidnight=Date.parse(today+'T00:00:00Z');
        const targetDates=Array.from({length:7},(_,i)=>new Date(firstMidnight+(i+1)*864e5).toISOString().slice(0,10));
        const grouped=new Map(targetDates.map(key=>[key,[]]));
        for(const x of available)grouped.get(keyOf(x.stamp))?.push(x);
        const days=[];
        for(const [key,xs] of grouped){
            if(xs.length<3||xs.at(-1).stamp-xs[0].stamp<12*36e5)continue;
            const labelled=xs.filter(x=>timeOf(x.stamp)>=6&&timeOf(x.stamp)<=18&&statusAt(x.entry));
            const midday=[...labelled].sort((a,b)=>Math.abs(timeOf(a.stamp)-12)-Math.abs(timeOf(b.stamp)-12))[0];
            const state=midday?statusAt(midday.entry):'';
            const low=Math.round(Math.min(...xs.map(x=>x.temp))),high=Math.round(Math.max(...xs.map(x=>x.temp)));
            days.push('<li><time datetime="'+key+'">'+esc(dateFmt.format(xs[0].stamp).replace(/\./g,''))+'</time>'+
              '<span class="detail-weather-temps" aria-label="Ongeveer '+low+' tot '+high+' graden">'+low+'° / '+high+'°</span>'+
              (state?'<span class="detail-weather-description">'+esc(state)+'</span>':'')+'</li>');
        }
        if(!days.length)throw new Error('No forecast days');
        return '<ul class="detail-weather-days detail-weather-days--week" aria-label="Verwachting vanaf morgen">'+days.join('')+'</ul>'+
          '<p class="detail-micro detail-weather-caption">Vanaf morgen. Temperaturen zijn schattingen uit het weermodel; het weerbeeld is voor overdag.'+
          (days.length<7?' Voor '+days.length+' dagen is genoeg informatie beschikbaar.':'')+
          (timeZone==='UTC'?' Dagen weergegeven in UTC.':'')+'</p>';
    }
    async function showWeather(mount,button,geo,timeZone){
        const result=mount.querySelector('#detail-weather-result');
        const key=geo[0]+','+geo[1];
        const cached=getCached(key);
        button.disabled=true;
        result.textContent='Even de weekverwachting ophalen…';
        try{
            let payload=cached?.until>Date.now()?cached.payload:null;
            let retrieved=cached?.retrieved;
            if(!payload){
                const query = new URLSearchParams({lat:Number(geo[0]).toFixed(3),lon:Number(geo[1]).toFixed(3)});
                const response=await fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?'+query,{credentials:'omit',signal:AbortSignal.timeout(8500)});
                if(response.status===203)console.warn('MET Norway Locationforecast-endpoint verouderd.');
                if(!response.ok){if(response.status===429)button.hidden=true;throw new Error('Weather not available');}
                payload=(await response.json()).properties?.timeseries;
                const expires=Date.parse(response.headers.get('Expires')||'');
                retrieved=Date.now();
                putCached(key,{payload,retrieved,until:Math.max(Number.isFinite(expires)?expires:0,retrieved+cacheFor)});
            }
            result.innerHTML=weatherHtml(payload,timeZone);
            button.hidden=true;
        }catch{
            result.textContent='Het weer kan nu niet worden opgehaald. Gebruik de weerlink hieronder.';
            button.disabled=false;
        }
    }
    return {localInfo,render};
})();
