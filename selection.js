/* A compact set of real options, never a filter or a new kind of booking result. */
window.USSelection=(()=>{
    'use strict';
    const guides=[{"path": "campings-met-peuters-nederland.html", "title": "Kamperen met peuters in Nederland", "ctx": {"who": "families-babies", "what": "camping", "where": "netherlands"}, "picks": [["de-luttenberg", "Voor een kort zwemmoment", "Een compact binnenbad met een afgescheiden peuterbadje. Fijn als even spetteren genoeg is.", "Geen groot overdekt zwemparadijs; de familieglijbaan staat buiten.", "https://www.luttenberg.nl/faciliteiten/zwembaden"], ["de-zandstuve", "Voor een ondiep dreumesbad", "De aanbieder noemt een dreumes- en peuterbad van 15 cm diep in het binnenzwembad.", "Kijk op de plattegrond welk veld het handigst ligt als je vaak teruggaat voor een dutje.", "https://www.zandstuve.nl/faciliteiten/binnenzwembad"], ["de-leistert", "Voor een hele regenmiddag", "Een subtropische zwemhal met speeltoestellen in het peuter- en kleuterbad. Ook oudere kinderen kunnen hier zwemmen.", "Bekijk de zwemregels en neem voor baby’s de vereiste drijfhulp mee.", "https://www.leistert.nl/faciliteiten/waterpret/subtropisch-zwembad"]]}, {"path": "vakantieparken-met-tieners-nederland.html", "title": "Vakantieparken voor gezinnen met tieners", "ctx": {"who": "families-teens", "what": "holiday-park", "where": "netherlands"}, "picks": [["center-parcs-de-kempervennen", "Voor wildwater en snelheid", "Bij De Kempervennen heeft Aqua Mundo een wildwaterbaan. De twee meren en indoor sneeuwhal geven je iets anders dan zwemmen.", "Check voor extra activiteiten welke bij je verblijf horen en wat je apart reserveert.", "https://www.centerparcs.nl/nl-nl/aqua-mundo_sck"], ["center-parcs-het-heijderbos", "Voor afwisseling als het regent", "Je kunt zwemmen in Aqua Mundo én de overdekte Jungle Dome bezoeken. Handig als niet iedereen de hele dag in het water wil liggen.", "Kijk met oudere tieners vooraf of de Jungle Dome ze aanspreekt en of hun voorkeursactiviteit reservering vraagt.", "https://www.centerparcs.nl/nl-nl/nederland/fp_HB_vakantiepark-het-heijderbos"], ["center-parcs-port-zelande", "Voor strand én glijbanen", "Tussen het Grevelingenmeer en het Noordzeestrand. In Aqua Mundo kun je onder meer van de Turbo Tunnel af.", "Voor watersport buiten ben je afhankelijk van het weer; kies dit park niet alleen voor één buitenactiviteit.", "https://www.centerparcs.nl/nl-nl/nederland/fp_PZ_vakantiepark-port-zelande"]]}, {"path": "wellnessweekend-voor-twee-nederland.html", "title": "Wellnessweekend voor twee in Nederland", "ctx": {"who": "couples", "what": "wellness", "where": "netherlands"}, "picks": [["thermae-2000", "Voor een hele dag in badjas", "Een hotel dat aansluit op de spa, met meerdere baden en sauna’s. Handig als wellness de hoofdreden voor jullie nachtje weg is.", "Controleer of jullie data passen bij de regels voor badkleding en kijk wat er bij het gekozen arrangement zit.", "https://www.thermae.nl/hotel-incl-wellness/"], ["fort-resort-beemster", "Voor een bijzondere overnachting", "Je combineert wellness met overnachten in een historische fortomgeving.", "Het resort adviseert spa vooraf te reserveren vanwege de maximale capaciteit. Check of spa-entree inbegrepen is.", "https://fortresortbeemster.nl/wellness/openingstijden-tarieven"], ["landgoed-hotel-tatenhove-texel", "Voor buiten zijn én samen ontspannen", "Op Texel combineer je een wandeling of fietstocht met privéwellness bij het hotel.", "Ga er niet vanuit dat privéwellness automatisch bij iedere kamer zit: controleer het tijdslot en de prijs.", "https://www.hoteltatenhove.nl/"]]}];
    const accents={'hotel':'hotel','wellness':'hotel','camping':'camping','glamping':'camping','holiday-park':'park'};
    const skills={
      'families-babies':['peuterbad','binnenzwembad','kleinschalig','zandbak','boerderijdieren'],
      'families-kids':['waterglijbanen','binnenzwembad','waterpark','boerderijdieren'],
      'families-teens':['waterglijbanen','waterpark','actief-buiten','uitgaan-nabij'],
      'couples':['spa','sauna','boutique','aan-zee','adult-only','cultuur-nabij'],
      'seniors':['toegankelijkheidsinfo','natuur','cultuur-nabij','centrum','aan-zee','kleinschalig'],
      'solo':['centrum','station-nabij','cultuur-nabij','budget'],
      'friends':['uitgaan-nabij','losse-bedden','actief-buiten','budget','cultuur-nabij'],
      'pets':['aan-zee','natuur','kleinschalig']
    };
    const types={
      camping:['binnenzwembad','kleinschalig','aan-zee','natuur','waterglijbanen'],
      hotel:['boutique','centrum','spa','cultuur-nabij','budget','aan-zee'],
      wellness:['spa','sauna','aan-zee','natuur','boutique'],
      'holiday-park':['waterglijbanen','binnenzwembad','aan-zee','natuur','kleinschalig'],
      glamping:['natuur','kleinschalig','aan-zee','binnenzwembad'],
      winter:['ski-nabij','sauna'], 'city-trip':['centrum','cultuur-nabij','station-nabij','budget']
    };
    const labels={
      'peuterbad':'Peuterbad','binnenzwembad':'Binnenzwembad','kleinschalig':'Kleinschalig',
      'zandbak':'Zandbak','boerderijdieren':'Boerderijdieren','waterglijbanen':'Waterglijbanen','waterpark':'Waterpark',
      'actief-buiten':'Buitenactiviteiten','spa':'Spa','sauna':'Sauna','boutique':'Boutiquehotel','aan-zee':'Aan zee',
      'centrum':'Centraal gelegen','volwassenen':'Voor volwassenen','adult-only':'Alleen volwassenen',
      'uitgaan-nabij':'Uitgaan in de buurt','cultuur-nabij':'Cultuur in de buurt','natuur':'Natuur in de buurt',
      'budget':'Budgetformule','toegankelijkheidsinfo':'Toegankelijkheidsinfo','losse-bedden':'Losse bedden',
      'station-nabij':'Bij een station','ski-nabij':'Bij een skigebied','hond-toegestaan':'Honden welkom','all-inclusive':'All-inclusive',
      'strand-nabij':'Strand in de buurt','design':'Designhotel'
    };
    const fallback=['aan-zee','spa','centrum','natuur','binnenzwembad','boutique','kleinschalig','budget','cultuur-nabij','actief-buiten','hond-toegestaan'];
    const keys=['who','what','where','region','sub'];
    const exact=({who,what,where,sub,region})=>DATA.filterWithSub({who,what,where,sub,region,exactSub:true});
    function select(pool,ctx){
        const rows=pool.filter(x=>x.photo&&x.fitReason&&x.goodToKnow);
        const priorities=[...new Set([...(skills[ctx.who]||[]), ...(types[ctx.what]||[]),...fallback,...Object.keys(labels)])];
        const used=new Set();
        const picked=[];
        for(const feature of priorities){
            if(picked.length>=3)break;
            const candidate=rows.filter(x=>!used.has(x.id)&&x.rawFacilities.includes(feature))
                .sort((a,b)=>{const count=p=>picked.reduce((n,r)=>n+Number(r.acc.where===p.where),0);return count(a)-count(b);})[0];
            if(candidate) {used.add(candidate.id);picked.push({acc:candidate,label:labels[feature]});}
        }
        for(const x of rows) {
            if(picked.length>=3)break;
            if(used.has(x.id))continue;
            used.add(x.id);picked.push({acc:x,label:(x.tags||[]).find(t=>t&&!picked.some(p=>p.label===t))||''});
        }
        return picked;
    }
    function render({ctx={},pool=exact(ctx),results,anchor,fullHref}={}){
        if(!results||[ctx.who,ctx.what||ctx.sub,ctx.where||ctx.region].filter(Boolean).length<2||document.getElementById('us-selection-title'))return;
        const matching=guides.filter(g=>keys.every(k=>!ctx[k]||g.ctx[k]===ctx[k]));
        const direct=matching.find(g=>keys.every(k=>(ctx[k]||'')===(g.ctx[k]||'')));
        const fromGuide=direct?.picks.map(([route,label,reason,note])=>({acc:pool.find(a=>a.route===route&&a.photo),label,reason,note})).filter(x=>x.acc);
        const picked=fromGuide?.length===3 ? fromGuide : select(pool,ctx);
        if(picked.length<2) return;
        const esc=USCatalog.esc;
        const el=document.createElement('section');
        el.className='section us-selection us-selection--quick';
        el.id='us-selection';
        el.setAttribute('aria-labelledby','us-selection-title');
        if(!results.id)results.id='alle-passende-verblijven';
        const highlightCount=n=>n+' verblijven uitgelicht';
        const waterFocus=['zwemparadijs','waterpark'].includes(ctx.sub);
        const cards=picked.map(({acc:a,label})=>{
            const url=USCatalog.detail(a);
            const facts=a.rawFacilities;
            const hook=waterFocus&&label!=='Waterpark'&&a.settings.includes('aan-meer')?'Aan een meer':
                waterFocus&&facts.includes('waterpark')?(facts.includes('waterglijbanen')?'Waterpark met glijbanen':'Waterpark'):
                waterFocus&&facts.includes('peuterbad')&&facts.includes('waterglijbanen')?'Peuterbad + glijbanen':
                waterFocus&&facts.includes('binnenzwembad')&&facts.includes('waterglijbanen')?'Binnenbad + glijbanen':label;
            const place=a.town||a.location;
            return '<article class="us-quick-card"><a class="us-quick-link" href="'+url+'"><span class="us-quick-photo">'+USCatalog.photo(a)+'</span><span class="us-quick-copy"><strong>'+a.name+'</strong>'+
                (hook||place?'<span class="us-quick-meta">'+(hook?'<span class="us-quick-hook">'+esc(hook)+'</span>':'')+
                (hook&&place?' <span aria-hidden="true">·</span> ':'')+(place?'<span>'+place+'</span>':'')+'</span>':'')+
                '</span><span class="us-quick-arrow" aria-hidden="true">›</span></a></article>';
        }).join('');
        el.innerHTML='<header class="us-quick-head"><h2 id="us-selection-title">'+highlightCount(picked.length)+'</h2></header>'+
            '<div class="us-selection__grid" style="--selection-cols:'+picked.length+'">'+cards+'</div>'+
            '<div class="us-quick-actions"><a href="'+esc(fullHref||'#'+results.id)+'">Bekijk alle verblijven <span aria-hidden="true">→</span></a>'+
            (direct?'<a class="us-quick-guide" href="'+esc(direct.path)+'">Lees de vergelijking</a>':'')+'</div>';
        el.dataset.stayAccent=accents[ctx.what]||'';
        if(anchor?.isConnected)anchor.after(el); else results.before(el);
        for(const img of el.querySelectorAll('img'))img.addEventListener('error',()=>{
            img.closest('.us-quick-card')?.remove();
            const grid=el.querySelector('.us-selection__grid');
            if(grid.children.length<2)el.remove();
            else {grid.style.setProperty('--selection-cols',grid.children.length);el.querySelector('h2').textContent=highlightCount(grid.children.length);}
        },{once:true});
    }
    return {render,select};
})();
