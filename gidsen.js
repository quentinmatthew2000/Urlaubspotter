/* Redactionele collecties: ieder park blijft één CMS-document. */
(() => {
    'use strict';
    const catalog = window.USCatalog;
    const esc = catalog.esc;
    const guides = [
        {key:'peuters-en-binnenzwembad',title:'Met peuters naar een park met binnenzwembad',hint:'Snel naar een ondiep bad op een regenachtige dag.',
         intro:'Een binnenbad is handig, maar met een peuter zegt dat op zichzelf niet zoveel. Deze Nederlandse parken hebben ook een apart kinder- of peuterbad. Zo kun je vergelijken op wat je kleintje straks echt gebruikt.',
         tip:'Kijk niet alleen naar het aantal glijbanen. Controleer het peutergedeelte, de zwemregels en de loopafstand vanaf het huisje of je kampeerplek.',
         test:p=>p.rawSubAudiences.includes('peuters') && p.rawStayTypes.includes('vakantiepark') && p.rawFacilities.includes('binnenzwembad') && p.rawFacilities.includes('peuterbad')},
        {key:'met-hond-aan-zee',title:'Met je gezin én hond naar zee',hint:'Een strandvakantie waarvoor je de hond niet thuis hoeft te laten.',
         intro:'Vanaf je verblijf naar het strand lopen is wel zo makkelijk met kinderen én een hond. Hier vind je onze eerste tip voor een gezinspark aan zee met verblijven waar honden zijn toegestaan.',
         tip:'Selecteer een hondvriendelijk verblijf, niet alleen een hondvriendelijk park. Kijk voor jouw reisdata ook waar en wanneer honden op het strand welkom zijn.',
         test:p=>p.rawAudiences.includes('met-hond') && p.rawFacilities.includes('aan-zee') && p.rawFacilities.includes('hond-toegestaan')},
        {key:'kamperen-met-binnenzwembad',title:'Kamperen met kinderen én een binnenzwembad',hint:'Buiten slapen, ook bij minder weer kunnen zwemmen.',
         intro:'Een camping met een binnenbad is handig als je niet iedere regendag op pad wilt. Deze parken bieden kampeerplekken én een overdekt zwembad. Vergelijk een kleiner bad voor een korte plons met een groter zwempark voor een hele middag.',
         tip:'Boek je een kampeerplek? Controleer of zwemmen bij die plek en jouw verblijfsperiode inbegrepen is. Bij sommige parken gelden voor kampeerders andere voorwaarden dan voor huisjesgasten.',
         test:p=>p.rawStayTypes.includes('camping') && p.rawFacilities.includes('binnenzwembad')}
    ];
    const parksFor = (guide, parks=catalog.parks) => parks.filter(p=>p.country==='netherlands' && p.rawAudiences.includes('gezinnen') && guide.test(p));
    const guideUrl = guide => 'gidsen.html?gids='+encodeURIComponent(guide.key);
    const count = n=> n===1?'1 park':n+' parken';
    function guideCards(parks) {
        return guides.flatMap(g=>{
            const matches=parksFor(g,parks);
            if(!matches.length)return [];
            const cover=matches.find(p=>p.photo);
            return ['<article class="guide-card">'+(cover?catalog.photo(cover):'')+
                '<div class="guide-card-copy"><p class="guide-count">'+count(matches.length)+'</p><h3><a href="'+guideUrl(g)+'">'+esc(g.title)+'</a></h3><p>'+esc(g.hint)+'</p></div></article>'];
        }).join('');
    }
    const label=(park)=>park.editorialStatus==='VERIFIED'?'Persoonlijk bezocht':'Door de redactie geselecteerd';
    function parkCards(matches) {
        return matches.map(p=>'<article class="guide-card">'+catalog.photo(p)+
          '<div class="guide-card-copy"><p class="guide-count">'+label(p)+'</p><h3><a href="'+catalog.detail(p)+'">'+p.name+'</a></h3>'+
          '<p class="guide-place">'+p.location+'</p><p>'+p.fitReason+'</p></div></article>').join('');
    }
    function render(id, key='', home=false) {
        const node=document.getElementById(id);
        if(!node)return;
        const matching=guideCards(catalog.parks);
        const g=guides.find(x=>x.key===key);
        if(home){
            node.hidden=!matching;
            node.innerHTML=matching?'<h2 id="home-guide-title">Kies een vakantiegids</h2><p>Begin bij wat voor jouw gezin het verschil maakt.</p><div class="guide-grid">'+matching+'</div><p><a class="guide-more" href="gidsen.html#labels">Wat betekenen onze labels?</a></p>':'';
            return;
        }
        const matches=g?parksFor(g):[];
        if(g && matches.length){
            document.title=g.title+' · Urlaubspotter';
            node.innerHTML='<a class="guide-back" href="gidsen.html">← Alle vakantiegidsen</a><h1>'+esc(g.title)+'</h1><p class="guide-intro">'+esc(g.intro)+'</p>'+
               '<aside class="guide-tip"><strong>Goed om op te letten</strong><p>'+esc(g.tip)+'</p></aside><h2>'+count(matches.length)+' in deze gids</h2><div class="guide-grid">'+parkCards(matches)+'</div><p><a href="gidsen.html#labels">Hoe kiezen we deze parken?</a></p>';
            return;
        }
        const status=key?'<p role="status">Deze gids is nog niet beschikbaar. Hieronder staan de gidsen die je nu kunt bekijken.</p>':'';
        const empty=catalog.error?'De parkgegevens zijn tijdelijk niet beschikbaar. Probeer het later opnieuw.':'Er staan nog geen parken in de gidsen.';
        node.innerHTML='<h1>Vakantiegidsen voor gezinnen</h1><p class="guide-intro">Vergelijk Nederlandse vakantieparken op wat voor jouw gezin telt.</p>'+status+
          (matching?'<h2>Onze gidsen</h2><div class="guide-grid">'+matching+'</div>':'<p role="status">'+empty+'</p>')+
          '<section class="guide-tip" id="labels"><h2>Wat betekenen onze labels?</h2>'+
          '<p><strong>Persoonlijk bezocht (VERIFIED):</strong> de redactie van Kids Vakantiegids en/of Urlaubspotter heeft het park bezocht. In het parkprofiel staat wie er is geweest. Het label geldt voor het park, niet voor alle huisjes of arrangementen.</p>'+
          '<p><strong>Door de redactie geselecteerd (CURATED):</strong> het park past op basis van gecontroleerde informatie bij de doelgroep, maar de redactie heeft het nog niet zelf bezocht.</p>'+
          '<p>Een betaalde samenwerking bepaalt het label niet.</p></section>';
    }
    window.USGuides={guides,parksFor,render};
})();
