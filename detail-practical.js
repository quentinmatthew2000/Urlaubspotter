/* Location notes are sourced. Weather is requested only after a visitor clicks. */
window.USDetailPractical=(()=>{
    "use strict";
    const esc=window.USCatalog.esc;
    const cfg=window.USDetailInfoData||{};
    const timeZones={
        nederland:'Europe/Amsterdam',belgie:'Europe/Brussels',duitsland:'Europe/Berlin',
        frankrijk:'Europe/Paris',luxemburg:'Europe/Luxembourg',oostenrijk:'Europe/Vienna',
        zwitserland:'Europe/Zurich',italie:'Europe/Rome',kroatie:'Europe/Zagreb',slovenie:'Europe/Ljubljana',
        griekenland:'Europe/Athens',ierland:'Europe/Dublin',denemarken:'Europe/Copenhagen',
        tsjechie:'Europe/Prague',polen:'Europe/Warsaw',egypte:'Africa/Cairo',netherlands:'Europe/Amsterdam'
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
    function render(acc,provider) {
        const mount=document.getElementById('detail-practical');
        if(!mount)return;
        mount.className='detail-practical';
        const info=cfg[acc.route]||{};
        const geo=info.geo;
        const locale=textOf(acc.town)||textOf(acc.location);
            const mapSearch=[textOf(acc.name),info.address||textOf(acc.location),info.country].filter(Boolean).join(', ');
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
        const spots=(info.nearby||[]).map(([name,place,category,summary,url])=>'<article class="detail-spot"><span class="detail-spot-type">'+esc(category)+' · '+esc(place)+'</span><h4>'+esc(name)+'</h4><p>'+esc(summary)+'</p>'+link(url,category==='Omgevingstip van Landal'?'Bekijk de tip bij Landal':'Bezoekinformatie')+'</article>').join('');
        const nearbyLinks=['Bezienswaardigheden','Restaurants','Supermarkten'].map(what=>link(maps(what+' in de buurt van '+mapSearch),what+' op de kaart')).join('');
        mount.innerHTML=`
          <section class="detail-practical__panel" aria-labelledby="detail-location-title">
            <h3 id="detail-location-title">Locatie &amp; aankomst</h3>
            <dl class="detail-info-grid">${fields.filter(([,v])=>Boolean(v)).map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd></div>').join('')}</dl>
            <div class="detail-links">${link(maps(mapSearch),'Bekijk op de kaart')}${sources}</div>
          </section>
          <section class="detail-practical__panel" aria-labelledby="detail-fac-title">
            <h3 id="detail-fac-title">Faciliteiten</h3>
            ${leads.length?list(leads,'detail-facs-lead'):'<p class="detail-micro">Bekijk het actuele overzicht bij de aanbieder.</p>'}
            ${remaining.length?`<details><summary>Bekijk nog ${remaining.length} voorzieningen</summary>${list(remaining,'detail-facs-all')}</details>`:''}
            ${leads.length?'<p class="detail-micro">Check bij je boeking wat open is, wat erbij zit en waarvoor je moet reserveren.</p>':''}
            ${facilityLink?'<div class="detail-links">'+facilityLink+'</div>':''}
          </section>
          <section class="detail-practical__panel detail-weather" aria-labelledby="detail-weather-title">
            <h3 id="detail-weather-title">Weekverwachting bij ${esc(locale)}</h3>
            ${geo?'<button class="btn btn-ghost detail-weather-action" type="button" aria-controls="detail-weather-result">Toon de komende 7 dagen</button>':''}
            <div id="detail-weather-result" class="detail-weather-results" role="status" aria-live="polite"></div>
            <p class="detail-micro">${geo?'Verwachting voor de omgeving. Na je klik ontvangt MET Norway je IP-adres en de coördinaten van de accommodatie. ':'Voor dit verblijf is hier geen lokale weekverwachting beschikbaar. Zoek de plaats op bij Yr. '}${geo?`Weerdata, samengevat uit <a href="https://www.met.no/en" target="_blank" rel="noopener noreferrer">MET Norway</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>). Plaatsdata: ${geo[3]==='PDOK'?'<a href="https://www.pdok.nl/pdok-locatieserver" target="_blank" rel="noopener noreferrer">PDOK</a>':geo[3]==='Aanbieder'?'de aanbieder':'<a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">GeoNames</a>'}.`:''}</p>
            <div class="detail-links">${link(weatherHref,'Bekijk de weersverwachting bij Yr')}</div>
          </section>
          <section class="detail-practical__panel" aria-labelledby="detail-near-title">
            <h3 id="detail-near-title">Wat is er in de buurt?</h3>
            ${spots?`<div class="detail-spot-grid">${spots}</div>`:'<p class="detail-micro">Voor dit adres hebben we nog geen specifieke uitstapjes gecontroleerd. Open de kaart als je de omgeving alvast wilt bekijken.</p>'}
            <div class="detail-links">${nearbyLinks}</div>
          </section>`;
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
    return {render};
})();
