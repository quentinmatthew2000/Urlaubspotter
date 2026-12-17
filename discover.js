/* Redactionele thema's. Alleen resultaten die aan het thema én de actieve filters voldoen. */
window.USDiscover = (() => {
    const all = SITE_DATA.accommodations;
    const themes = [
        {key:'hond', href:'thema-met-je-hond-naar-zee.html', title:'Met je hond naar zee', category:'Samen naar buiten',
         intro:'Een strandwandeling voor het ontbijt? Deze plekken liggen aan zee en hebben verblijven waar een hond welkom is.',
         fit:a=>a.petAccommodationTypes.length>0&&a.rawFacilities.includes('aan-zee'), cover:'park-beach-resort-nieuwvliet-bad',
         guide:'hond-aan-zee-kiezen', tips:['Check waar en wanneer je hond het strand op mag. Dat kan per strand en seizoen verschillen.','Kies een specifiek verblijf waar honden welkom zijn. Dat geldt niet altijd voor het hele park.']},
        {key:'regen', href:'thema-kamperen-met-een-regenplan.html', title:'Kamperen met een goed regenplan', category:'Ook leuk als het regent',
         intro:'Buiten als het kan, naar het binnenbad als het tegenzit. Op deze campings hoeft een bui je dag niet te bepalen.',
         fit:a=>a.rawStayTypes.includes('camping')&&a.rawFacilities.includes('binnenzwembad'), cover:'park-de-luttenberg',
         guide:'kamperen-met-kinderen-regenplan', tips:['Kijk of het binnenbad open is tijdens jouw reis en of toegang bij je boeking zit.','Een overdekte speelplek of een verblijf met genoeg binnenruimte maakt ook buiten het zwembad verschil.']},
        {key:'waterpret', href:'thema-vakantieparken-met-waterpret.html', title:'Vakantieparken met waterpret', category:'Voor echte waterratten',
         intro:'Een vakantiepark met een binnenzwembad én waterglijbanen. Handig als de kinderen het liefst hun zwemspullen al in de auto aantrekken.',
         fit:a=>a.what.includes('holiday-park')&&a.rawFacilities.includes('waterglijbanen')&&a.rawFacilities.includes('binnenzwembad'), cover:'park-de-huttenheugte',
         guide:'tieners-zwempark', story:'hof-van-saksen-baby-tot-glijbaan', tips:['Vergelijk de minimumlengte voor glijbanen en kijk of er ook een peuterbad is.','Controleer welke baden en glijbanen binnen liggen en welke in jouw periode open zijn.']},
        {key:'glamping', href:'thema-glamping-zonder-eigen-tent.html', title:'Kamperen zonder eigen tent', category:'Buiten zijn, goed slapen',
         intro:'Wel dat buitengevoel, geen tent die je zelf moet opzetten. Deze plekken hebben glampingverblijven die bij aankomst al klaarstaan.',
         fit:a=>a.rawStayTypes.includes('glamping'), cover:'park-de-zeeuwse-kust',
         story:'de-zeeuwse-kust-in-drie-seizoenen', tips:['Vergelijk de indeling: slapen de kinderen in een aparte ruimte en kan die donker worden?','Check of je eigen sanitair hebt en wat er beschikbaar is om binnen te koken als het regent.']}
    ];
    const dims=['who','what','where','region','sub','campingtype'];
    const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
    function viewContext(ctx={}){return Object.fromEntries(dims.filter(k=>ctx[k]).map(k=>[k,ctx[k]]));}
    const matches=(ctx={})=>DATA.filterWithSub({...viewContext(ctx),exactSub:true});
    function desc(t, row, ctx) {
        const cover=row.find(a=>a.cmsId===t.cover&&a.photo)||row.find(a=>a.photo);
        const query=new URLSearchParams(viewContext(ctx)).toString();
        return `<a class="discover-theme" id="thema-${t.key}" href="${t.href}${query?'?'+esc(query):''}">
            ${cover?`<img src="${cover.photo}" alt="" loading="lazy" decoding="async" width="640" height="360">`:`<div class="discover-theme-placeholder" aria-hidden="true"></div>`}
            <div class="discover-theme-copy"><span>${t.category}</span><h3>${t.title}</h3>
            <p>${row.length} ${row.length===1?'plek':'plekken'} <b aria-hidden="true">→</b></p></div></a>`;
    }
    function cards(root,ctx={},contextual=false) {
        const list=matches(ctx);
        const hits=themes.map(t=>[t,list.filter(t.fit)]).filter(([,m])=>m.length&&(!contextual||m.some(a=>a.photo)));
        root.innerHTML=hits.map(([t,rows])=>desc(t,rows,ctx)).join('');
        return hits.length;
    }
    function contextThemes(ctx) {
        const anchor=document.getElementById('inspiration-tabs')||document.querySelector('.ph-hero');
        if(!anchor||document.querySelector('.level-themes'))return;
        const el=document.createElement('section'),grid=document.createElement('div');
        el.className='section level-themes discover-level';
        grid.className='discover-theme-grid';
        if(!cards(grid,ctx,true))return;
        el.innerHTML='<div class="section-head"><div><h2>Thema’s die bij je zoekopdracht passen</h2><p class="lead">Kies een thema voor tips en de bijbehorende accommodaties.</p></div></div>';
        el.append(grid);
        anchor.insertAdjacentElement('afterend',el);
    }
    function feature() {
        const el=document.getElementById('home-story-feature');
        const story=SITE_DATA.stories.find(a=>a.slug==='de-leistert-met-kleine-en-grote-kinderbenen');
        if(!el||!story?.photo)return;
        el.innerHTML=`<article class="discover-feature"><a class="discover-feature-photo" href="reisverslag-detail.html?id=${story.id}" aria-label="Lees het reisverslag over De Leistert"><img src="${story.photo}" alt="" loading="lazy" width="720" height="480"></a>
            <div class="discover-feature-copy"><span class="discover-kicker">Van de redactie · Reisverslag</span><h2>De Leistert, met kleine én grote kinderen</h2>
            <p>Met peuters zocht Esley het peuterbad op. Een paar jaar later trokken juist de sportplekken de aandacht. Zelfde park, een heel ander weekend.</p>
            <div class="discover-links"><a class="btn btn-primary" href="reisverslag-detail.html?id=${story.id}">Lees het reisverslag</a><a class="link" href="reisverslagen.html">Alle reisverslagen →</a></div>
            <p class="discover-sign">Esley was er zelf. <a href="over-ons.html">Zo selecteert de redactie →</a></p></div></article>`;
    }
    function page(key) {
        const t=themes.find(a=>a.key===key);
        if(!t)return;
        const q=new URLSearchParams(location.search);
        const ctx=viewContext(Object.fromEntries(q));
        const total=matches(ctx).filter(t.fit);
        const lead=total.find(a=>a.cmsId===t.cover&&a.photo)||total.find(a=>a.photo);
        const labels=[ctx.who&&DATA.label('who',ctx.who), ctx.what&&DATA.label('what',ctx.what),
            ctx.sub&&ctx.what&&DATA.subLabel(ctx.what,ctx.sub),ctx.where&&DATA.label('where',ctx.where),
            ctx.region&&DATA.regionDisplayName(ctx.region)].filter(Boolean);
        if(lead)document.getElementById('theme-cover').innerHTML=`<figure class="discover-theme-cover"><img src="${lead.photo}" alt="" width="720" height="460" fetchpriority="high"><figcaption>${lead.name}</figcaption></figure>`;
        if(labels.length)document.getElementById('theme-context').innerHTML=`<p><strong>Jouw selectie:</strong> ${labels.map(esc).join(' · ')} <a class="link" href="${t.href}">Bekijk het hele thema</a></p>`;
        document.getElementById('theme-result-count').textContent=total.length?`${total.length} passende ${total.length===1?'plek':'plekken'}`:'Geen plekken binnen deze selectie';
        renderListingPreview('theme-results',total,{limit:total.length});
        const guide=SITE_DATA.blogs.find(a=>a.slug===t.guide), story=SITE_DATA.stories.find(a=>a.slug===t.story);
        document.getElementById('theme-advice').innerHTML=`<h2>Hier zou ik op letten</h2><ul>${t.tips.map(x=>'<li>'+x+'</li>').join('')}</ul><div class="discover-links">
          ${guide?`<a class="link" href="blog-detail.html?id=${guide.id}">Lees de bijbehorende tips →</a>`:''}
          ${story?`<a class="link" href="reisverslag-detail.html?id=${story.id}">Lees het reisverslag →</a>`:''}</div>`;
    }
    function heroPhoto(ctx) {
        const results=matches(ctx).filter(a=>a.photo);
        const priorities={'camping':'zandstuve','holiday-park':'hof-van-saksen','hotel':'juliana','glamping':'beekse-bergen'};
        const pref=priorities[ctx.what];
        return (pref&&results.find(a=>a.cmsId.includes(pref)))||results[0]||null;
    }
    return {themes,cards,contextThemes,feature,page,heroPhoto};
})();
