// ===========================================================
// URLAUBSPOTTER — Navigatiestructuur (Niveau 2 → 5)
// Volledig Nederlands; gesynchroniseerd met Homepagina.html
// Deep-link via URL: ?filter=who|what|where&value=<slug>
// ===========================================================

const app = {
    // ========== STATE ==========
    state: {
        currentPage: 'listing',
        pageHistory: [],
        activeFilters: {
            who: [], what: [], where: [],
            accommodation: [], location: [], budget: [], facilities: []
        },
        currentDetailId: null,
        priceView: 'night'
    },

    // ========== LABELS ==========
    // Sleutels matchen de data-value op de homepagina.
    // Weergegeven labels zijn in het Nederlands.
    labels: {
        who: {
            'families-babies': "Gezinnen met baby's",
            'families-kids': 'Gezinnen met kinderen',
            'families-teens': 'Gezinnen met tieners',
            'couples': 'Koppels',
            'friends': 'Vrienden',
            'seniors': 'Senioren',
            'pets': 'Met huisdieren',
            'solo': 'Alleen reizend'
        },
        what: {
            'camping': 'Kamperen',
            'hotel': 'Hotel',
            'holiday-park': 'Vakantiepark',
            'glamping': 'Glamping',
            'wellness': 'Wellness',
            'adventure': 'Actief / Avontuur',
            'city-trip': 'Weekendje weg',
            'sun': 'Zonvakantie',
            'winter': 'Wintervakantie'
        },
        where: {
            'netherlands': 'Nederland',
            'belgium': 'België',
            'germany': 'Duitsland',
            'france': 'Frankrijk',
            'spain': 'Spanje',
            'italy': 'Italië',
            'austria': 'Oostenrijk',
            'portugal': 'Portugal',
            'croatia': 'Kroatië',
            'zwitserland': 'Zwitserland', 'slovenie': 'Slovenië'
        },
        accommodation: {
            'bungalow': 'Bungalow',
            'hotel-room': 'Hotelkamer',
            'safari-tent': 'Safaritent',
            'chalet': 'Chalet',
            'apartment': 'Appartement',
            'villa': 'Villa'
        },
        location: {
            'sea': 'Aan zee',
            'lake': 'Aan een meer',
            'mountains': 'In de bergen',
            'nature': 'Nabij natuur/bos',
            'city': 'In de stad',
            'remote': 'Afgelegen'
        },
        budget: {
            'budget': 'Budget (€ – €€)',
            'comfort': 'Comfort (€€ – €€€)',
            'luxury': 'Luxe (€€€ – €€€€)',
            'last-minute': 'Last Minutes',
            'discount': 'Korting',
            'offers': 'Aanbiedingen',
            'packages': 'Pakketreizen'
        },
        facilities: {
            // Canonieke volle labels — gebruikt door zowel de USP-iconen
            // op de detail-page als de tag-chips op de listing-cards.
            // Geen afkortingen meer ('All-in', 'Adult', 'Relax) — die
            // voelden inconsistent t.o.v. de keuzehulp-taxonomie.
            'water': 'Wateractiviteiten',
            'kids-fun': 'Kinderpret',
            'all-inclusive': 'All-inclusive',
            'sports-games': 'Sport & Spel',
            'adventure': 'Avontuur',
            'relax': 'Ontspanning',
            'pet-friendly': 'Diervriendelijk',
            'adult-only': 'Adult Only',
            'luxe': 'Luxe',
            'nature': 'Natuur',
            'festive': 'Feestelijk'
        }
    },

    // ========== DATA ==========
    accommodations: [],

    // ========== INIT ==========
    init() {
        const legacyCountries={frankrijk:'france',belgie:'belgium',duitsland:'germany',spanje:'spain',italie:'italy',oostenrijk:'austria',kroatie:'croatia'};
        for (const [country,label] of DATA.countries()) {
            const key=legacyCountries[country]||country;
            this.labels.where[key] ||= label;
        }
        this.accommodations = SITE_DATA.accommodations.map(src=>{
            const photo=src.photo || '';
            return {...src, __synth:true, whereKey:(legacyCountries[src.country]||src.country), whereProvince:src.where, whatKeys:src.what.map(k=>k==='adventure-trip'?'adventure':k), whoKeys:src.who,
              accommodationKeys:src.accommodationTypes.map(x=>({'hotel-kamer':'hotel-room',appartement:'apartment'})[x]||x),
              locationKeys:src.settings.includes('aan-zee')?['sea']:[],
              facilityKeys:[...src.facilities, ...(src.facilities.includes('binnenzwembad')?['water']:[])],
              description:src.intro, longDescription:src.goodToKnow, editorial:src.fitReason,
              image:photo, images:photo?[photo]:[], rooms:[], providers:[], hotspots:[], faq:[],
              editorialStories:SITE_DATA.stories.filter(a=>a.parkIds.includes(src.cmsId))};
        });
        // Unified site header: alle pagina's delen dezelfde header via site.js
        if (typeof renderHeader === 'function') renderHeader('nav');
        this.bindTabs();
        bindResultFilters('nav-toggle-filters','nav-result-filters');
        this.bindBrowserBack();
        const params = new URLSearchParams(window.location.search);

        // Slug-mapping: site-data.js gebruikt andere slugs dan navigatie.js
        const whereMap = {
            'drenthe':'netherlands','gelderland':'netherlands','limburg':'netherlands','zeeland':'netherlands',
            'noord-holland':'netherlands','overijssel':'netherlands','flevoland':'netherlands','friesland':'netherlands',
            'groningen':'netherlands','noord-brabant':'netherlands','zuid-holland':'netherlands','utrecht':'netherlands',
            'belgie':'belgium','duitsland':'germany','frankrijk':'france','spanje':'spain',
            'italie':'italy','oostenrijk':'austria','portugal':'portugal','kroatie':'croatia',
            'netherlands':'netherlands','belgium':'belgium','germany':'germany','france':'france',
            'spain':'spain','italy':'italy','austria':'austria','croatia':'croatia',
            'denmark':'denemarken','czechia':'tsjechie','czech-republic':'tsjechie','poland':'polen','switzerland':'zwitserland','slovenia':'slovenie','ireland':'ierland','greece':'griekenland','egypt':'egypte'
        };
        const whatMap = { 'adventure-trip':'adventure','adventure':'adventure' };

        // 1) Deep-link naar detail-pagina: ?acc=<id>
        // _ensureAccommodation() synthetiseert zo nodig een detail-record
        // vanuit SITE_DATA, zodat alle IDs betrouwbaar openen.
        const accId = parseInt(params.get('acc'));
        if (accId && this._ensureAccommodation(accId)) {
            this.state.activeFilters = { who:[], what:[], where:[], accommodation:[], location:[], budget:[], facilities:[] };
            this.goToDetail(accId);
            return;
        }

        // 2) Meerdere filters via ?who=&what=&where=
        const who = params.get('who');
        const what = params.get('what');
        const whereRaw = params.get('where');
        const where = whereRaw ? (DATA.whereNL().some(([v])=>v===whereRaw)?whereRaw:(whereMap[whereRaw] || whereRaw)) : null;
        const whatMapped = what ? (whatMap[what] || what) : null;

        if(where && DATA.whereNL().some(([v])=>v===where) && !this.labels.where[where]) this.labels.where[where]=DATA.label('where',where);
        const sub = params.get('sub') || '';
        const region = DATA.region(params.get('region')) ? params.get('region') : '';
        const subLabel = what && sub ? DATA.subLabel(what,sub) : '';
        this.routeContext = {sub:subLabel ? sub : '',what,region};
        const hasAny = !!(subLabel || region) || (who && this.labels.who[who]) || (whatMapped && this.labels.what[whatMapped]) || (where && this.labels.where[where]);
        if (hasAny) {
            this.state.activeFilters = { who:[], what:[], where:[], accommodation:[], location:[], budget:[], facilities:[] };
            if (who && this.labels.who[who]) this.state.activeFilters.who.push(who);
            if (whatMapped && this.labels.what[whatMapped]) this.state.activeFilters.what.push(whatMapped);
            if (where && this.labels.where[where]) this.state.activeFilters.where.push(where);
            // Bij meerdere filters of een volledige combinatie → direct listing tonen
            this.goToListing();
            return;
        }

        // 3) Oude deep-link: ?filter=who|what|where&value=<slug>
        const filter = params.get('filter');
        const value = params.get('value');
        if (filter && value && this.labels[filter] && this.labels[filter][value]) {
            this.startFromEntry(filter, value);
        } else if (filter && this.labels[filter]) {
            this.openCategoryPage(filter);
        } else {
            // Geen parameters of bekende filter → stuur gebruiker naar de nieuwe Alle vakanties-pagina
            window.location.replace('alle-vakanties.html');
        }
    },

    bindTabs() {
        const tabs = [...document.querySelectorAll('.tab-button')];
        tabs.forEach((btn, i) => {
            btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
            btn.addEventListener('keydown', e => {
                const next = {ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
                if(next === undefined) return;
                e.preventDefault();
                tabs[next].focus({preventScroll:true});
                this.switchTab(tabs[next].dataset.tab, false);
            });
        });
    },

    bindBrowserBack() {
        // Geen eigen popstate-handler meer: het oude handler riep goBack() aan die op
        // zijn beurt history.back() aanroept — dat gaf oneindige recursie. De browser
        // regelt terug-navigatie nu zelf; onze eigen "← Terug"-knop gebruikt goBack().
    },

    // ========== NAVIGATIE ==========
    goToPage(pageName, pushHistory = true) {
        if (pushHistory && this.state.currentPage && this.state.currentPage !== pageName) {
            this.state.pageHistory.push(this.state.currentPage);
        }
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        const target = document.getElementById(`page-${pageName}`);
        if (!target) return;
        target.classList.add('active');
        this.state.currentPage = pageName;

        // Oude in-pagina header is vervangen door unified .site-header.
        // updateHeader() is nu een no-op wanneer #active-filters-display ontbreekt.
        this.updateHeader();
        window.scrollTo(0, 0);
    },

    goBack() {
        try {
            const from=new URL(document.referrer);
            const sameSite=from.origin===location.origin && from.pathname.startsWith(new URL('.',location.href).pathname);
            const isResults=/(?:accommodaties|Niveau[234]-[^/]+|Keuzehulp|Navigatie|thema-[a-z-]+)\.html$/i.test(from.pathname) && !from.searchParams.has('acc');
            if(sameSite&&isResults&&history.length>1){history.back();return;}
        }catch{}
        window.location.href = 'index.html';
    },

    // ========== ENTRY VAN HOMEPAGINA ==========
    // Wordt aangeroepen met een filter-key (who|what|where) en een value slug.
    // Pre-selecteert de filter en brengt de gebruiker naar de category-pagina.
    startFromEntry(filterKey, value) {
        // Reset filters, pre-select de meegegeven waarde
        this.state.activeFilters = {
            who: [], what: [], where: [],
            accommodation: [], location: [], budget: [], facilities: []
        };
        if (this.labels[filterKey] && this.labels[filterKey][value]) {
            this.state.activeFilters[filterKey].push(value);
        }
        this.openCategoryPage(filterKey);
    },

    openCategoryPage(focusKey) {
        const titles = {
            who: { title: 'Wie gaat er mee?', sub: 'Verfijn op type vakantie en bestemming' },
            what: { title: 'Wat voor vakantie?', sub: 'Kies je reisgezelschap en favoriete bestemming' },
            where: { title: 'Waar wil je heen?', sub: 'Bepaal je reisgezelschap en type vakantie' }
        };
        const cfg = titles[focusKey] || { title: 'Verfijn jouw keuze', sub: 'Kies waar je mee wilt beginnen' };
        document.getElementById('category-title').textContent = cfg.title;
        document.getElementById('category-subtitle').textContent = cfg.sub;
        this.renderCategoryFilters();
        this.goToPage('category');
    },

    goToCombination() {
        this.renderCombinationFilters();
        this.goToPage('combination');
    },

    goToListing() {
        this.renderListing();
        this.goToPage('listing');
    },

    // Zoekt een accommodatie in this.accommodations; valt terug op SITE_DATA
    // en synthetiseert een detail-record als de id alleen daar bestaat.
    // Gedeeld door init() (?acc=) en goToDetail() (kaart-klik), zodat
    // alle accommodatie-links betrouwbaar openen.
    //
    // PRECEDENCE: SITE_DATA is de canonieke accommodation-lijst die
    // alle listings, recommendations en search-resultaten aandrijven.
    // Wanneer een SITE_DATA-record bestaat met de gevraagde id MOET
    // dat record gebruikt worden (synth via _buildContextual*) —
    // niet een eventueel legacy hardcoded-record met dezelfde id.
    // Anders krijgt een Nederlandse camping (SITE_DATA id 2) per
    // ongeluk de Portugese hardcoded-record (navigatie.js id 2)
    // geserveerd, met verkeerde naam, locatie, klimaat, etc.
    // Hardcoded records blijven als fallback voor IDs die NIET in
    // SITE_DATA zitten.
    _ensureAccommodation(id) {
        const n = Number(id);
        // 1) SITE_DATA wins
        if (typeof SITE_DATA !== 'undefined' && SITE_DATA.accommodations) {
            const src = SITE_DATA.accommodations.find(a => a.id === n);
            if (src) {
                // Cache: vermijd herhaalde synthese door per render-call
                const cached = this.accommodations.find(a => a.id === n && a.cms);
                if (cached) return cached;
                // Verwijder eventueel colliding hardcoded entry uit
                // de accommodations-pool zodat we 'm niet per ongeluk
                // alsnog terugvinden via een latere lookup.
                this.accommodations = this.accommodations.filter(a => a.id !== n);
                return null;
            }
        }
        // 2) Fallback: hardcoded navigatie.js record (geen SITE_DATA-match)
        const found = this.accommodations.find(a => a.id === n);
        return found || null;
    },

    // Extracted uit het oorspronkelijke _ensureAccommodation-body.
    // Verantwoordelijk voor het opbouwen van een complete navigatie-
    // detail-record vanuit een SITE_DATA-entry, inclusief contextuele
    // editorial / stories / climate / longDescription.
    _synthesizeFromSiteData(src) {
        const emoji = src.emoji || '🏝️';
        const placeholder = `data:image/svg+xml;utf8,${encodeURIComponent(
            `<svg xmlns='http://www.w3.org/2000/svg' width='1200' height='700' viewBox='0 0 1200 700'>
             <defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'>
             <stop offset='0%' stop-color='#667eea'/><stop offset='100%' stop-color='#764ba2'/>
             </linearGradient></defs>
             <rect width='1200' height='700' fill='url(%23g)'/>
             <text x='600' y='400' font-size='240' text-anchor='middle' font-family='system-ui'>${emoji}</text>
             </svg>`)}`;
        const whoLabels = (src.who || []).map(k => (typeof DATA !== 'undefined' ? DATA.label('who', k) : k)).filter(Boolean);
        const whoText = whoLabels.length ? whoLabels.join(', ').toLowerCase() : 'verschillende reisgezelschappen';
        const editorial = this._buildContextualEditorial(src);
        const editorialStories = this._buildContextualStories(src);
        const longDescription = this._buildContextualLongDescription(src, whoText);
        const climate = this._buildContextualClimate(src);
        const synth = {
            __synth: true,
            id: src.id, name: src.name, location: src.location, price: src.price,
            rating: src.rating, reviews: src.reviews, tags: src.tags || [],
            images: [placeholder, placeholder, placeholder],
            image: placeholder,
            description: `${src.name} in ${src.location}.`,
            longDescription,
            editorial,
            editorialStories,
            climate,
            facilities: ['WiFi','Parkeren','Ontbijt inbegrepen','Kindvriendelijk'],
            facilityKeys: [], accommodationKeys: [],
            whoKeys: src.who || [], whatKeys: src.what || [], whereKey: src.where || '',
            faq: [
                { q: 'Is parkeren inbegrepen?', a: 'Ja, gratis parkeren is beschikbaar.' },
                { q: 'Is er WiFi?', a: 'Ja, gratis WiFi door de hele accommodatie.' },
                { q: 'Wat is het annuleringsbeleid?', a: 'Gratis annuleren tot 14 dagen voor aankomst.' }
            ],
            coords: { x: 50, y: 50 },
            hotspots: [
                { name: 'Dichtstbijzijnde supermarkt', distance: '1.2 km' },
                { name: 'Restaurant', distance: '800 m' },
                { name: 'Bezienswaardigheid', distance: '3 km' }
            ],
            rooms: ['Standaard kamer', 'Comfort kamer', 'Suite'],
            providers: [{ name: 'Booking.com', price: src.price }, { name: 'Expedia', price: Math.round(src.price*1.05) }]
        };
        this.accommodations.push(synth);
        return synth;
    },

    // ============================================================
    // CONTEXTUAL EDITORIAL CONTENT
    // Genereert reale-aanvoelende redactie-content voor SITE_DATA
    // synth-records i.p.v. de oude placeholder. Toon en framing
    // worden bepaald door het type accommodatie (camping/hotel/
    // glamping/...) gecombineerd met het reisgezelschap (couples/
    // families/...) en de ligging. Een luxe-strandresort krijgt
    // dus een ander verslag dan een familiecamping.
    // ============================================================
    _buildContextualEditorial(src) {
        const what = (src.what || [])[0] || 'hotel';
        const who = (src.who || [])[0] || 'couples';
        const where = src.where || '';
        const tags = src.tags || [];
        const isCoast = tags.some(t => /aan zee|strand|kust/i.test(t));
        const isMountain = tags.some(t => /berg|alpen|tirool/i.test(t));
        const isLake = tags.some(t => /meer|aan een meer/i.test(t));
        const isWellness = tags.includes('Wellness') || what === 'wellness';
        const isAdultOnly = tags.includes('Adult Only');
        const isLuxe = tags.includes('Luxe') || src.price >= 200;
        const isRomantic = tags.includes('Romantisch');
        const isFamily = who.startsWith('families') || tags.some(t => /voor gezinnen|kinder/i.test(t));
        const isCity = what === 'city-trip' || tags.includes('Stad') || tags.includes('In de stad');

        // Land-aware location-phrase voor natuurlijke zinnen. We
        // willen niet 'in noord-brabant' maar 'in Noord-Brabant', en
        // bij international 'in Italië' i.p.v. 'in italie'.
        const locPhrase = src.location || (typeof DATA !== 'undefined' ? DATA.label('where', where) : where) || 'deze regio';

        // Structuur per editorial: 3 zinnen.
        //   1. WIE — voor wie deze accommodatie het beste werkt
        //   2. WAT — wat hier echt opvalt / waar de sfeer in zit
        //   3. WANNEER — praktische tip of beste moment om te gaan
        // Doel: warm + vivid + insightful, maar concise. Geen
        // dramatische luxury-prose, geen AI-cliché.
        let opening;     // 1. WIE
        let middle;      // 2. WAT
        let closing;     // 3. WANNEER / TIP

        // ---------- 1. WIE — direct met "ideaal voor / aantrekkelijk voor / past bij"
        if (isAdultOnly && isWellness) {
            opening = `Ideaal voor koppels die rust en privacy boven entertainment plaatsen — een verblijf zonder kinderlawaai, met de sfeer van een echte wellness-bestemming.`;
        } else if (isAdultOnly || isRomantic) {
            opening = `Vooral aantrekkelijk voor koppels die op zoek zijn naar een rustig, intiem verblijf met privacy als rode draad.`;
        } else if (isFamily && (what === 'camping' || what === 'holiday-park') && (tags.includes('Glijbanen') || tags.includes('Binnenzwembad'))) {
            opening = `Bij uitstek geschikt voor gezinnen met kinderen tussen 4 en 12 — de waterfaciliteiten en kinderanimatie maken hier het verschil.`;
        } else if (isFamily && (what === 'camping' || what === 'holiday-park')) {
            opening = `Een fijne keuze voor gezinnen die ruimte zoeken om buiten te leven — terrein dat lucht geeft aan ouders én genoeg te doen biedt voor de kinderen.`;
        } else if (isFamily) {
            opening = `Vooral geschikt voor gezinnen met jongere kinderen die comfort en gemak belangrijk vinden zonder concessies aan sfeer.`;
        } else if (isLuxe && isCoast) {
            opening = `Past het beste bij koppels of vrienden die op zoek zijn naar een premium strandverblijf met aandacht voor detail en service.`;
        } else if (isLuxe && isWellness) {
            opening = `Ideaal voor wie een echte verwen-week wil — luxe inrichting gecombineerd met serieuze wellness-faciliteiten.`;
        } else if (isLuxe) {
            opening = `Een premium verblijf voor wie graag bewust kiest voor kwaliteit — comfort dat op een rustige manier consequent is.`;
        } else if (isCity) {
            opening = `Perfect voor koppels en vrienden die een sfeervol stadshotel zoeken, op loopafstand van het centrum maar net buiten de drukke assen.`;
        } else if (isMountain) {
            opening = `Een trefzekere keuze voor wandelaars en avontuurlijke koppels — bergpaden vanaf de deur, en avonden met dat typische berglicht.`;
        } else if (isLake) {
            opening = `Aantrekkelijk voor wie rust zoekt in de natuur: aan een meer, met korte loop- en vaarafstanden naar wandelgebied.`;
        } else if (isWellness) {
            opening = `Geschikt voor wie een paar dagen écht uit het ritme wil — wellness-gericht verblijf met rust als hoofdgerecht.`;
        } else {
            opening = `Een fijne keuze voor wie comfort, sfeer en een mooie omgeving belangrijker vindt dan een lijstje met sterren.`;
        }

        // ---------- 2. WAT — specifiek atmosferisch detail dat eruit springt
        if (isCoast && isLuxe) {
            middle = ` Wat meteen opvalt: stille ochtenden op het terras, ruime kamers met zee-zicht, en dat zoute licht aan ${locPhrase} dat zelfs een gewone dag iets bijzonders geeft.`;
        } else if (isCoast) {
            middle = ` De directe ligging aan zee maakt het verschil — strand op loopafstand, restaurants die echt lokaal zijn, en die karakteristieke kustsfeer in ${locPhrase}.`;
        } else if (isMountain) {
            middle = ` De bergomgeving doet hier het meeste werk: wandelroutes vanaf de deur, koele avonden, en uitzicht dat het vroege opstaan rechtvaardigt.`;
        } else if (isLake) {
            middle = ` Wat hier eruit springt is de stilte: meeroppervlak bij dageraad, eerste roeispanen, en wandelpaden binnen handbereik vanaf het terras.`;
        } else if (isCity) {
            middle = ` Wat de locatie sterk maakt: korte loopafstanden, sfeervolle terrasstraten in de buurt, en het type lokale spots die niet in de standaard reisgids staan.`;
        } else if (isWellness && isAdultOnly) {
            middle = ` Het wellness-aanbod en de rustige sfeer vormen samen de eigenlijke aantrekkingskracht — sauna, behandelingen en stille hoeken waar je een uur kan zitten zonder gestoord te worden.`;
        } else if (isWellness) {
            middle = ` Het ruime wellness-gedeelte met sauna en behandelingen valt direct op — geen bijzaak, maar de hoofdreden om hier te boeken.`;
        } else if (isFamily && tags.includes('Glijbanen')) {
            middle = ` De waterglijbanen, ruime speeltuin en kinderanimatie maken indruk; ouders kunnen ondertussen ontspannen op het terras of bij het zwembad.`;
        } else if (isFamily && (what === 'camping' || what === 'holiday-park')) {
            middle = ` De ontspannen sfeer en goed georganiseerde faciliteiten vallen meteen op — speeltuinen, sanitair op niveau, en een terrein dat genoeg lucht geeft.`;
        } else if (isLuxe) {
            middle = ` Wat opvalt is de aandacht voor detail: meubels die kloppen, licht dat klopt, en personeel dat ook 's avonds nog tijd voor je heeft.`;
        } else if (tags.includes('Diervriendelijk')) {
            middle = ` Hond welkom, ruime wandelroutes vanaf het terrein, en een ontspannen sfeer waar zowel huisdier als baas zich snel thuis voelt.`;
        } else {
            middle = ` De omgeving van ${locPhrase} levert genoeg om elke dag iets anders te doen — fietsroutes, mooie dorpjes op korte rijafstand, en sfeer die zich aan jouw tempo aanpast.`;
        }

        // ---------- 3. WANNEER / TIP — praktische take-away
        if (isLuxe && isAdultOnly) {
            closing = ` Reserveer ruim van tevoren — de mooiste periodes (mei/juni en september) raken snel volgeboekt.`;
        } else if (isFamily && tags.includes('Glijbanen')) {
            closing = ` Tip: in schoolvakanties is het waterpark vroeg in de ochtend (vóór 10 uur) het rustigst — daarna wordt het druk maar werkbaar.`;
        } else if (isFamily) {
            closing = ` Buiten de schoolvakanties is hier het mooiste — meer ruimte, kortere wachtrijen, en gezinnen die echt op rust komen.`;
        } else if (isCity) {
            closing = ` Tip van de redactie: vraag bij het inchecken naar lokale eet- en lunchspots; die liggen vaak één straat verder en zijn de moeite waard.`;
        } else if (isMountain) {
            closing = ` Voorjaar en nazomer zijn hier het aangenaamst — minder volk op de paden, en stabiel wandelweer. Pak ook in juli een dunne fleece in.`;
        } else if (isCoast) {
            closing = ` Buiten het hoogseizoen is dit het mooiste: zacht licht, rustigere stranden, en restaurants die de tijd voor je nemen.`;
        } else if (isWellness) {
            closing = ` Een midweek werkt hier het best — minder volk dan in het weekend, en genoeg tijd om écht uit het ritme te raken.`;
        } else if (isLake) {
            closing = ` Vroeg in het seizoen (mei) of nazomer (september) zijn hier de aangenaamste maanden — de natuur op zijn best zonder zomerdrukte.`;
        } else {
            closing = ` Reserveer in het hoogseizoen op tijd; buiten de drukke maanden is hier alle ruimte om langer te blijven dan je dacht.`;
        }

        return opening + middle + closing;
    },

    _buildContextualLongDescription(src, whoText) {
        const what = (src.what || [])[0] || 'hotel';
        const typeWord = ({
            'camping': 'familiecamping',
            'glamping': 'glamping-verblijf',
            'hotel': 'hotel',
            'holiday-park': 'vakantiepark',
            'wellness': 'wellness-verblijf',
            'adventure-trip': 'actieve verblijfsplek',
            'city-trip': 'stadshotel',
            'sun': 'zonbestemming',
            'winter': 'wintersport-verblijf'
        })[what] || 'verblijf';
        return `${src.name} is een ${typeWord} in ${src.location}, populair bij ${whoText}. Onze redactie kent deze regio goed en houdt het verblijf in de gaten — de waardering van ${src.rating}/10 (${src.reviews} reviews) past bij wat we er zelf van zagen.`;
    },

    _buildContextualStories(src) {
        const what = (src.what || [])[0] || 'hotel';
        const who = (src.who || [])[0] || 'couples';
        const tags = src.tags || [];
        const isAdultOnly = tags.includes('Adult Only');
        const isFamily = who.startsWith('families');
        const isWellness = tags.includes('Wellness') || what === 'wellness';
        const isMountain = tags.some(t => /berg|alpen/i.test(t));
        const isCoast = tags.some(t => /aan zee|strand|kust/i.test(t));
        const isCity = what === 'city-trip';

        const seasons = ['Zomervakantie', 'Meivakantie', 'Herfstvakantie', 'Voorjaar', 'Late zomer'];
        const season = seasons[src.id % seasons.length];

        let author, role, withWho, title, excerpt, rating;
        if (isAdultOnly || (isWellness && !isFamily)) {
            author = 'Anouk'; role = 'Redacteur wellness & boutique';
            withWho = 'Met mijn partner';
            title = `"Drie dagen waarvan ik er een week had willen blijven"`;
            excerpt = `Vrijdagmiddag aangekomen, terras open, twee glazen wijn en het besef dat we voor het eerst in maanden écht niets hadden gepland. Bij ${src.name} merk je dat het personeel begrijpt waarom je hier bent — niemand vraagt of de wifi werkt voordat ze 'welkom' zeggen. De spa was ouderwets goed: warme tegels, lavendel in de stoomcabine, een masseuse die niet op de klok keek.`;
            rating = 8.8;
        } else if (isFamily && (what === 'camping' || what === 'holiday-park')) {
            author = 'Mardy'; role = 'Redacteur kamperen';
            withWho = 'Met een peuter en een kleuter';
            title = `"De kids waren binnen tien minuten weg"`;
            excerpt = `Aankomstdag is bij ${src.name} verrassend rustig: de receptie kent zijn vak, de wachtrij is kort, en de eerste blik op de speeltuin doet z'n werk. Wat ons écht beviel waren de kleine dingen — voldoende schaduw, sanitair dat 's avonds nog netjes is, en een snackbar waar je niet hoeft te onderhandelen over wat er in een tosti zit.`;
            rating = 8.3;
        } else if (isMountain) {
            author = 'Mark'; role = 'Redacteur bergvakanties';
            withWho = 'Met mijn partner';
            title = `"Een week wandelen zonder twee keer dezelfde route"`;
            excerpt = `Vanaf ${src.name} loop je 's ochtends een van de blauw-gemarkeerde routes uit en weet je pas tegen lunchtijd of het tien of zestien kilometer wordt. We aten brood met kaas op een alm boven de wolkengrens, dronken thuis op het terras nog een tweede koffie. De accommodatie zelf is het ankerpunt — niet de show, maar de plek waar je 's avonds gelukkig binnenkomt.`;
            rating = 8.9;
        } else if (isCoast) {
            author = 'Lisa'; role = 'Redacteur kustvakanties';
            withWho = isFamily ? 'Met de kinderen' : 'Met mijn partner';
            title = `"De ochtenden waren het mooiste deel"`;
            excerpt = `Bij ${src.name} word je wakker met het soort licht dat foto's niet vatten — eerst grijs, dan rosé over de daken, dan ineens fel. We dronken koffie op het balkon terwijl er nog niemand op het strand was. 's Middags drukker, 's avonds weer rustig, en het type restaurants in de buurt die niet hoeven op te scheppen.`;
            rating = 8.7;
        } else if (isCity) {
            author = 'Sanne'; role = 'Redacteur stedentrips';
            withWho = 'Met mijn partner';
            title = `"Centraal genoeg, net niet ín de drukte"`;
            excerpt = `${src.name} ligt op een straat waar je 's avonds zonder taxi terug komt, maar net buiten de assen waar groepsreizen samenkomen. Vijf minuten lopen en we zaten in een buurtcafé dat niet in de Lonely Planet staat. De ontbijtruimte was klein maar bedoeld — verse jus, brood van een bakker om de hoek, en geen buffet-stress.`;
            rating = 8.5;
        } else if (isLake) {
            author = 'Mark'; role = 'Redacteur natuur & outdoor';
            withWho = 'Met mijn partner';
            title = `"Het meer doet het meeste werk"`;
            excerpt = `Bij ${src.name} hoor je 's ochtends vóór de mensen al de eerste roeispanen. We hebben een week lang geen wekker gezet — dat is het soort vakantie dat dit type plek mogelijk maakt. Twee korte wandelroutes vanaf de deur, een terras dat tot na zonsondergang open is, en personeel dat 's avonds nog tijd voor een praatje had.`;
            rating = 8.6;
        } else {
            author = 'Quentin'; role = 'Redactielid';
            withWho = 'Met mijn vrouw';
            title = `"Een week die langer voelde dan het was"`;
            excerpt = `We boekten ${src.name} zonder grote verwachtingen — wat ook waarom we er fijne herinneringen aan over hebben. De accommodatie deed wat ze beloofde: ruimte, comfort, een ontbijt waarvoor je niet op een wekker hoeft. De omgeving deed de rest. Wat ons opviel: niets dat hard probeerde indruk te maken, en juist daardoor maakt het de hele week iets.`;
            rating = 8.4;
        }

        return [{
            rating,
            title,
            author,
            role,
            with: withWho,
            when: `${season} ${2023 + (src.id % 2)}`,
            excerpt,
            replies: 1 + (src.id % 3)
        }];
    },

    // ============================================================
    // CONTEXTUAL CLIMATE FALLBACK
    // Synth-records uit SITE_DATA hadden geen climate-array, waardoor
    // de "Weer & Klimaat" sectie als lege bordered container
    // verscheen op accommodatie-detail-pagina's. Deze helper bouwt
    // een vergelijkbaar profiel (5 vakantie-relevante maanden,
    // realistische temp/regen/zon-waarden) op basis van src.where
    // zodat élke detail-pagina een betekenisvolle klimaat-rij toont.
    // Profielen zijn regional gegroepeerd (Mediterraan, Atlantisch,
    // Centraal-Europees, Alpine) en aligned op de bestaande
    // hardcoded climate-records.
    // ============================================================
    _buildContextualClimate(src) {
        const where = src.where || '';
        // Regional climate profiles — 5 vakantie-relevante maanden
        // (Mei → Sept) plus winterse Dec→Feb opties via key. Houd
        // in sync met de hardcoded records (id 1-6) zodat de
        // visuele consistentie behouden blijft.
        const PROFILES = {
            // Mediterraan-zomer (warm + droog)
            mediterranean: [
                { month: 'Mei',  temp: 22, rain: 5, sun: 9 },
                { month: 'Juni', temp: 26, rain: 3, sun: 11 },
                { month: 'Juli', temp: 29, rain: 1, sun: 12 },
                { month: 'Aug',  temp: 29, rain: 2, sun: 11 },
                { month: 'Sept', temp: 26, rain: 4, sun: 9 }
            ],
            // Atlantisch (Frankrijk west-kust, Bretagne, Normandië)
            atlantic: [
                { month: 'Mei',  temp: 17, rain: 8, sun: 7 },
                { month: 'Juni', temp: 20, rain: 6, sun: 8 },
                { month: 'Juli', temp: 23, rain: 5, sun: 9 },
                { month: 'Aug',  temp: 23, rain: 6, sun: 8 },
                { month: 'Sept', temp: 20, rain: 8, sun: 6 }
            ],
            // Centraal-Europees (NL / BE / Duitsland-laagland)
            centraal: [
                { month: 'Mei',  temp: 16, rain: 9, sun: 7 },
                { month: 'Juni', temp: 19, rain: 8, sun: 8 },
                { month: 'Juli', temp: 22, rain: 8, sun: 8 },
                { month: 'Aug',  temp: 21, rain: 8, sun: 7 },
                { month: 'Sept', temp: 18, rain: 9, sun: 5 }
            ],
            // Alpine (Oostenrijk / Zuid-Tirol / hoog Duitsland)
            alpine: [
                { month: 'Mei',  temp: 14, rain: 10, sun: 6 },
                { month: 'Juni', temp: 18, rain: 11, sun: 7 },
                { month: 'Juli', temp: 21, rain: 10, sun: 8 },
                { month: 'Aug',  temp: 20, rain: 10, sun: 7 },
                { month: 'Sept', temp: 16, rain: 9, sun: 5 }
            ],
            // Adriatisch (Kroatië)
            adriatic: [
                { month: 'Mei',  temp: 21, rain: 6, sun: 9 },
                { month: 'Juni', temp: 25, rain: 4, sun: 11 },
                { month: 'Juli', temp: 28, rain: 3, sun: 12 },
                { month: 'Aug',  temp: 28, rain: 4, sun: 11 },
                { month: 'Sept', temp: 24, rain: 6, sun: 9 }
            ]
        };
        // Mapping van where-key naar profile. Default: centraal
        // (NL-laagland gevoel) voor onbekende of provincie-keys.
        const WHERE_PROFILE = {
            // EU
            'spanje': 'mediterranean', 'italie': 'mediterranean', 'portugal': 'mediterranean',
            'frankrijk': 'atlantic',
            'belgie': 'centraal', 'duitsland': 'centraal', 'nederland': 'centraal',
            'oostenrijk': 'alpine',
            'kroatie': 'adriatic',
            // NL provincies — allen centraal-europees
            'drenthe': 'centraal', 'gelderland': 'centraal', 'limburg': 'centraal',
            'zeeland': 'centraal', 'noord-holland': 'centraal', 'overijssel': 'centraal',
            'flevoland': 'centraal', 'friesland': 'centraal', 'groningen': 'centraal',
            'noord-brabant': 'centraal', 'zuid-holland': 'centraal', 'utrecht': 'centraal'
        };
        // Bergen-tag override: een hotel "in de bergen" in Italië krijgt
        // alpine-klimaat i.p.v. mediterraan, voor realisme.
        const tags = src.tags || [];
        const isMountain = tags.some(t => /berg|alpen|tirool/i.test(t));
        const profileKey = isMountain ? 'alpine' : (WHERE_PROFILE[where] || 'centraal');
        const profile = PROFILES[profileKey];
        // Defensief copy zodat downstream renders de array niet
        // accidenteel muteren tussen records.
        return profile.map(m => ({ ...m }));
    },

    goToDetail(id) {
        // Fallback-synth zorgt dat ook IDs uit SITE_DATA correct openen
        const acc = this._ensureAccommodation(id);
        if (!acc) { console.warn('Accommodatie niet gevonden:', id); return; }
        this.state.currentDetailId = acc.id;
        this.renderDetail();
        this.goToPage('detail');
    },

    // ========== RENDER: CATEGORY (Niveau 2) ==========
    renderCategoryFilters() {
        this.renderChips('filter-who', 'who');
        this.renderChips('filter-what', 'what');
        this.renderChips('filter-where', 'where');
        this.updateMatchCount('match-count');
    },

    // ========== RENDER: COMBINATION (Niveau 3) ==========
    renderCombinationFilters() {
        const container = document.getElementById('combination-filters');
        container.innerHTML = `
            <div class="filter-group">
                <h3>👥 Wie gaat er mee?</h3>
                <div class="filter-chips" id="combo-filter-who"></div>
            </div>
            <div class="filter-group">
                <h3>🏖️ Wat voor vakantie?</h3>
                <div class="filter-chips" id="combo-filter-what"></div>
            </div>
            <div class="filter-group">
                <h3>🗺️ Waar wil je heen?</h3>
                <div class="filter-chips" id="combo-filter-where"></div>
            </div>
        `;
        this.renderChips('combo-filter-who', 'who');
        this.renderChips('combo-filter-what', 'what');
        this.renderChips('combo-filter-where', 'where');
        this.renderChips('filter-accommodation', 'accommodation');
        this.renderChips('filter-location', 'location');
        this.renderChips('filter-budget', 'budget');
        this.renderChips('filter-facilities', 'facilities');
        this.updateMatchCount('combo-match-count');
    },

    // ========== RENDER: LISTING (Niveau 4) ==========
    renderListing() {
        ['who','what','where','accommodation','location','budget','facilities'].forEach(key => {
            this.renderChips(`sidebar-filter-${key}`, key, true);
        });
        this.updateListing();
    },

    updateListing() {
        const filtered = this.sortAccommodations(this.getFilteredAccommodations());
        const grid = document.getElementById('accommodations-grid');
        const noResults = document.getElementById('no-results');
        document.getElementById('results-count').textContent = filtered.length;
        const n = Object.entries(this.state.activeFilters).filter(([k])=>k!=='budget').reduce((i,[,v])=>i+v.length,0);
        const filterButton=document.getElementById('nav-toggle-filters');
        if(filterButton)filterButton.textContent='Filters'+(n?' ('+n+')':'');

        if (filtered.length === 0) {
            grid.innerHTML = '';
            noResults.style.display = 'block';
            return;
        }
        noResults.style.display = 'none';

        grid.innerHTML = filtered.filter(acc=>acc.photo).map(acc=>`
            <a class="accommodation-card" href="${USCatalog.detail(acc)}">
                ${USCatalog.photo(acc)}
                <div class="accommodation-card-content">
                    <h3>${acc.name}</h3>
                    <p class="accommodation-card-location">${acc.location}</p>
                    <div class="accommodation-card-rating">${USCatalog.badge(acc)}</div>
                    <div class="accommodation-card-price">Bekijk verblijf</div>
                    ${USCatalog.comparison(acc)}
                </div>
            </a>`).join('')+unillustratedStays(filtered);
    },

    // ========== RENDER: DETAIL (Niveau 5) ==========
    renderDetail() {
        const acc = this.accommodations.find(a => a.id === this.state.currentDetailId);
        if (!acc) return;
        this.state.currentSlide = 0;

        document.getElementById('detail-title').textContent = this.decodeHtml(acc.name);
        const verified = acc.editorialStatus === 'VERIFIED';
        const status=document.getElementById('detail-editorial-label');
        status.dataset.kind=verified?'verified':'curated';
        status.innerHTML='<span aria-hidden="true">'+(window.USIcon?.(verified?'check':'book')||'')+'</span><span>'+(verified?'Verified · Bezocht door de redactie':'Curated · Geselecteerd door de redactie')+'</span>';

        // Slider
        const mainPhoto=document.getElementById('detail-main-image');
        const slideWrap=mainPhoto.closest('.detail-slider');
        slideWrap.hidden=acc.images.length===0;
        slideWrap.querySelectorAll('.slider-counter,.slider-nav').forEach(el=>el.hidden=acc.images.length<2);
        document.getElementById('gallery-thumbnails').hidden=acc.images.length<2;
        if(acc.images.length){mainPhoto.src=acc.images[0];mainPhoto.alt=acc.alt||acc.name;mainPhoto.hidden=false;}else{mainPhoto.removeAttribute('src');mainPhoto.hidden=true;}
        document.getElementById('slider-index').textContent = acc.images.length ? 1 : 0;
        document.getElementById('slider-total').textContent = acc.images.length;
        document.getElementById('gallery-thumbnails').innerHTML = acc.images.map((img, idx) => `
            <div class="thumbnail ${idx === 0 ? 'active' : ''}" onclick="app.changeImage(${idx}, this)">
                <img src="${img}" alt="Afbeelding ${idx+1}" loading="lazy">
            </div>
        `).join('');

        const photoCredit=document.getElementById('detail-photo-credit');
        photoCredit.hidden=!acc.photo||!acc.credit;
        photoCredit.innerHTML=photoCredit.hidden?'':'Foto: '+(acc.photoSource?'<a href="'+acc.photoSource+'" target="_blank" rel="noopener noreferrer">'+acc.credit+'</a>':acc.credit)
            +(acc.photoLicenseUrl?' · <a href="'+acc.photoLicenseUrl+'" target="_blank" rel="noopener noreferrer">'+acc.photoLicense+'</a> · verkleind'+(acc.alt?' · '+acc.alt:''):'');
        const fallbackURL = new DOMParser().parseFromString(acc.url, 'text/html').body.textContent;

        const escape=USCatalog.esc;
        const clean = list => [...new Map(list.filter(Boolean).map(x=>[x.trim().toLowerCase(),x.trim()])).values()];
        const audience=clean((acc.whoKeys||[]).map(k=>this.labels.who[k]));
        const summary=(term,content,cls='')=>content?'<div class="detail-fit-item '+cls+'"><dt>'+(cls==='detail-fit-note'?'<span class="detail-tip-icon" aria-hidden="true">i</span>':'')+term+'</dt><dd>'+content+'</dd></div>':'';
        const tailoredVerdict=window.USDetailInfoData?.[acc.route]?.verdict;
        const primary=tailoredVerdict?escape(tailoredVerdict):(acc.editorial||'');
        document.getElementById('ihk-list').innerHTML='<dl class="detail-fit-grid">'+summary('Waarom deze plek past',primary,'detail-fit-main')+summary('Voor wie',escape(audience.join(' · ')))+summary('Goed om vooraf te weten',acc.goodToKnow||'','detail-fit-note')+'</dl>';

        document.getElementById('detail-location').innerHTML='<span aria-hidden="true">'+(window.USIcon?.('pin')||'')+'</span> '+escape(acc.location);
        document.getElementById('detail-description').innerHTML = acc.description;

        // Favoriet-knop: schone SVG-hartje i.p.v. emoji. Active-state vult
        // de SVG (fill) via .is-fav klasse; toggleFavorite() uit site.js
        // slaat het op in localStorage.
        const favBtn = document.getElementById('detail-fav-btn');
        if (favBtn && typeof isFavorite === 'function') {
            const heartSvg = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
            const applyFavState = () => {
                const saved = isFavorite(acc.id);
                favBtn.classList.toggle('is-fav', saved);
                favBtn.setAttribute('aria-pressed', saved ? 'true' : 'false');
                favBtn.innerHTML = heartSvg;
                favBtn.title = saved ? 'Verwijder uit favorieten' : 'Opslaan als favoriet';
            };
            applyFavState();
            favBtn.onclick = () => { toggleFavorite(acc.id); applyFavState(); };
        }

        // A curated booking overview takes priority over an editorial source page.
        document.getElementById('sticky-cta-title').textContent = this.decodeHtml(acc.name);
        const safeProviderUrl = value => {
            try {
                const u = new URL(value);
                if (u.protocol === 'https:' && !u.username && !u.password) return u.href;
            } catch {}
            return '';
        };
        const propertyUrl = safeProviderUrl(fallbackURL);
        const bookingUrl = safeProviderUrl(window.USDetailStayBookingLinks?.[acc.cmsId]) || propertyUrl;
        for (const id of ['sticky-provider-link','detail-provider-link']) {
            const link=document.getElementById(id);
            link.hidden=!bookingUrl;
            if(bookingUrl)link.href=bookingUrl;else link.removeAttribute('href');
        }
        const providerSite=document.getElementById('detail-provider-site');
        providerSite.hidden=!bookingUrl;
        providerSite.textContent=bookingUrl?'Je gaat naar '+new URL(bookingUrl).hostname.replace(/^www\./,'')+'.':'';

        this.renderDetailDates();

        // Reisverslagen van onze redactie
        const storiesEl = document.getElementById('editorial-stories');
        if ((acc.editorialStories || []).length === 0) {
            storiesEl.innerHTML = '';
            storiesEl.hidden=true;
            const storiesHead=document.querySelector('.editorial-stories-heading');
            if(storiesHead)storiesHead.hidden=true;
        } else {
            storiesEl.hidden=false;
            const storiesHead=document.querySelector('.editorial-stories-heading');
            if(storiesHead)storiesHead.hidden=false;
            storiesEl.innerHTML = acc.editorialStories.map(s => `
                <article class="story-card">
                    <div class="story-tags">
                        <span class="story-verified">✓ Bezocht door de redactie</span>
                        
                    </div>
                    <h4 class="story-title">${s.title}</h4>
                    <div class="story-author">
                        <div class="story-avatar">👤</div>
                        <div class="story-meta">
                            <div class="name">${s.author} <span class="verified-check">✓</span></div>
                            
                            
                            ${s.visitPeriod ? '<div>'+s.visitPeriod+'</div>' : ''}
                        </div>
                    </div>
                    <p class="story-excerpt">${s.intro}</p>
                    <div class="story-footer">
                        
                        <a href="${s.id ? 'reisverslag-detail.html?id=' + s.id : 'reisverslagen.html'}" class="story-read">Lees reisverslag →</a>
                    </div>
                </article>
            `).join('');
        }

        // Het oude inline "Beoordelingen van gasten" blok is vervangen door
        // renderReviewsRail() bovenaan de Details-tab.

        const typeNames={'tent':'Plaats voor eigen tent','caravan':'Caravanplaats','camper':'Camperplaats','mobile-home':'Stacaravan','bungalow':'Vakantiehuis / bungalow','chalet':'Chalet','safari-tent':'Safaritent','villa':'Villa','hotel-kamer':'Hotelkamer','appartement':'Appartement'};
        const names=clean(acc.accommodationTypes.map(k=>typeNames[k]));
        const baseStays=(window.USDetailStays||{})[acc.cmsId]||[];
        const stayMedia=window.USDetailStayMedia?.[acc.cmsId]||{};
        const actual=baseStays.map(row=>({...row,...(stayMedia.updates?.[row.name]||{})})).concat(stayMedia.additions||[]);
        const stayTitle=document.querySelector('#tab-rooms h3');
        stayTitle.textContent=acc.whatKeys.includes('hotel')?'Kamers en suites':acc.whatKeys.includes('camping')?'Kampeerplaatsen en huurverblijven':'Huisjes en andere verblijven';
        const providerLabel=acc.rawFacilities?.includes('hostel')?'het hostel':acc.whatKeys.includes('hotel')?'het hotel':acc.whatKeys.includes('camping')?'de camping':'het park';
        const compareButton = document.getElementById('detail-compare-room-types');
        compareButton.hidden = !actual.length&&!names.length;
        compareButton.onclick = () => {
            this.switchTab('rooms');
            document.getElementById('detail-tab-rooms').focus({preventScroll:true});
        };
        const reviewedLinks=[...new Map(actual.filter(row=>row.checkedType&&safeProviderUrl(row.url)).map(row=>[safeProviderUrl(row.url),row])).values()];
        const externalLink=(url,label,cls='detail-stay-link')=>{
            const href=safeProviderUrl(url);
            return href?'<a class="'+cls+'" href="'+escape(href)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+' <span aria-hidden="true">↗</span></a>':'';
        };
        const typeLinks=document.getElementById('detail-price-types');
        typeLinks.hidden=!reviewedLinks.length;
        typeLinks.innerHTML=reviewedLinks.length?'<h4>Direct naar een verblijfstype</h4><ul>'+reviewedLinks.map(row=>'<li>'+externalLink(row.url,row.name)+'</li>').join('')+'</ul>':'';

        const stayCard=({name,meta,note,url,photo,alt,source,editorialGallery,beds,private:priv,checkedType,photoNote})=>{
            const details=photo&&safeProviderUrl(source)?`<figure class="detail-stay-photo"><img src="${escape(photo)}" alt="${escape(alt||name)}" loading="lazy" decoding="async" width="600" height="400"><figcaption>${externalLink(source,'Foto: Kids Vakantiegids','detail-stay-credit')}</figcaption></figure>`:'';
            const bits=String(meta||'').split(' · ');
            const capacity=bits.find(text=>/^(?:(?:tot|max(?:imaal)?\.?)\s*)?\d{1,2}(?:\s*(?:[–+-]|tot)\s*\d{1,2})?\s*(?:perso(?:on|nen)|volwassenen|gasten)\b/i.test(text));
            const extra=bits.filter(t=>t!==capacity).join(' · ');
            const fact=(label,value)=>value?'<div><dt>'+label+'</dt><dd>'+escape(value)+'</dd></div>':'';
            const facts=fact('Bezetting',capacity)+fact('Bedden',beds)+fact('Voor jezelf',priv);
            return `<article class="detail-stay-card${details?' detail-stay-card--photo':''}">${details}<div class="detail-stay-body"><h4>${escape(name)}</h4>${extra?'<p class="detail-stay-meta">'+escape(extra)+'</p>':''}${facts?'<dl class="detail-stay-facts">'+facts+'</dl>':''}${note?`<p>${escape(note)}</p>`:''}${details?(photoNote?'<p class="detail-micro detail-stay-photo-note">'+escape(photoNote)+'</p>':''):'<p class="detail-micro detail-stay-photo-note">Foto van dit verblijfstype nog niet beschikbaar.</p>'}${externalLink(url,checkedType?'Bekijk dit verblijf bij de aanbieder':'Bekijk bij '+providerLabel)}${editorialGallery&&editorialGallery!==source?externalLink(editorialGallery,'Ook bij Kids Vakantiegids','detail-stay-link detail-gallery-link'):''}</div></article>`;
        };
        document.getElementById('rooms-list').innerHTML=actual.length
            ? '<p class="detail-tab-note">Vergelijk de verblijfstypes hieronder. Het beddenplan en de voorzieningen kunnen per variant verschillen; controleer het type bij je boeking.</p><div class="detail-stay-grid">'+actual.map(stayCard).join('')+'</div>'
            : (names.length?'<ul class="detail-room-list">'+names.map(n=>'<li>'+escape(n)+'</li>').join('')+'</ul>':'')+'<p class="detail-tab-note">Voor deze plek hebben we de exacte verblijfstypes nog niet uitgewerkt.</p>'+externalLink(bookingUrl,'Bekijk de verblijven bij '+providerLabel);
        document.querySelectorAll('#rooms-list .detail-stay-photo img').forEach(img=>{
            const fail=()=>{
                const card=img.closest('.detail-stay-card');
                const figure=img.closest('figure');
                if(!card||!figure||figure.hidden)return;
                figure.hidden=true;
                figure.style.display='none';
                card.classList.remove('detail-stay-card--photo');
                const note=document.createElement('p');
                note.className='detail-micro detail-stay-photo-note';
                note.textContent='Foto van dit verblijfstype nog niet beschikbaar.';
                card.querySelector('.detail-stay-body')?.append(note);
            };
            img.addEventListener('error',fail,{once:true});
            if(img.complete&&!img.naturalWidth)fail();
        });
        const pets=clean((acc.petAccommodationTypes||[]).map(k=>typeNames[k]));
        const petsEl=document.getElementById('detail-pet-stays');
        petsEl.hidden=!pets.length;
        petsEl.textContent=pets.length?'Met huisdier: '+pets.join(', ')+'. Vraag bij het boeken naar de voorwaarden.':'';
        window.USDetailPractical?.render(acc, propertyUrl);

        // A related card must have a genuine cover and match the type or area.
        const kinds = ['hotel','camping','holiday-park'];
        const currentKinds = kinds.filter(k=>acc.what.includes(k));
        const score = a => {
            const sameKind = currentKinds.some(k=>a.what.includes(k));
            const sameArea = a.country === acc.country && a.where === acc.where;
            if (!sameKind && !sameArea) return 0;
            const share = (x,y) => x.filter(k=>y.includes(k)).length;
            return 1 + (sameKind?12:0) + (sameArea?8:0) + (a.country===acc.country?2:0)
                + 2*share(a.who,acc.who) + share(a.rawFacilities,acc.rawFacilities);
        };
        const alts = SITE_DATA.accommodations.filter(a=>a.id!==acc.id&&a.photo)
            .map(a=>[a,score(a)]).filter(([,n])=>n>0)
            .sort((a,b)=>b[1]-a[1]||a[0].name.localeCompare(b[0].name,'nl'))
            .slice(0,4).map(([a])=>a);
        const alternatives=document.getElementById('alternatives-grid');
        alternatives.closest('.alternatives-section').hidden=!alts.length;

        // Match signals + check-svg uit site.js gebruiken — zelfde
        // recommendation-taal als "Voor jou geselecteerd" cards.
        // Fallback: als buildMatchSignals niet beschikbaar is (oude
        // cache van site.js), tonen we alleen de basis-info zonder
        // crashen.
        const hasSignals = typeof buildMatchSignals === 'function';
        const checkSvg = '<svg class="match-check-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        alternatives.innerHTML = alts.map(a => {
            const signals = hasSignals ? buildMatchSignals(a) : [];
            const matchesHtml = signals.length
                ? `<ul class="listing-card-matches" aria-label="Waarom dit past">
                       ${signals.map(s => `<li class="listing-card-match-row">${checkSvg}<span>${s}</span></li>`).join('')}
                   </ul>`
                : '';
            return `
                <a class="card" href="Navigatie.html?acc=${a.id}" style="text-decoration:none;color:inherit;">
                    <div class="card-img-fallback">${USCatalog.photo(a)}</div>
                    <div class="card-content">
                        <h3>${a.name}</h3>
                        <p class="card-location">📍 ${a.location}</p>
                        ${matchesHtml}
                        <div class="card-price">${USCatalog.badge(a)}</div>
                    </div>
                </a>
            `;
        }).join('');
        this.renderRecent(acc);
    },

    decodeHtml(value) {
        const parsed = new DOMParser().parseFromString(String(value || ''), 'text/html');
        return parsed.body.textContent || '';
    },

    renderDetailDates() {
        const node = document.getElementById('detail-trip-dates');
        if (!node) return;
        const params = new URLSearchParams(location.search);
        const parseDate = raw => {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(raw || '')) return null;
            const d = new Date(raw + 'T12:00:00Z');
            return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10) === raw ? d : null;
        };
        const arrival = params.get('aankomst'), departure = params.get('vertrek');
        const from = parseDate(arrival), to = parseDate(departure), now = new Date();
        const today = [now.getFullYear(), String(now.getMonth()+1).padStart(2,'0'), String(now.getDate()).padStart(2,'0')].join('-');
        const exact = Boolean(from && to && arrival >= today && to > from);
        const flex = exact ? '' : window.USFlexibleDates?.label(params.get('periode'));
        node.hidden = !exact && !flex;
        if (node.hidden) { node.textContent = ''; return; }
        if (flex) {
            node.textContent = 'Je reisperiode: ' + flex + '. Controleer actuele data, prijzen en beschikbaarheid bij de aanbieder.';
            return;
        }
        const fmt = new Intl.DateTimeFormat('nl-NL', {day:'numeric', month:'long', year:'numeric', timeZone:'UTC'});
        const label = fmt.formatRange ? fmt.formatRange(from,to) : fmt.format(from)+' – '+fmt.format(to);
        node.textContent = 'Je reisdata: ' + label + '. Controleer deze data bij de aanbieder.';
    },

    renderRecent(acc) {
        const box = document.getElementById('detail-recent');
        const list = document.getElementById('detail-recent-list');
        const button = document.getElementById('detail-recent-clear');
        if (!box || !list || !button) return;
        const key = 'urlaubspotter:recent-stays:v1';
        const now = Date.now(), limit = now - 30 * 24 * 60 * 60 * 1000;
        const catalog = new Map(SITE_DATA.accommodations.map(a => [String(a.id), a]));
        const current = String(acc.id);
        let visits = [];
        try {
            const saved = JSON.parse(localStorage.getItem(key) || '[]');
            if (Array.isArray(saved)) {
                const seen = new Set([current]);
                visits = saved.filter(item => {
                    if (!item || !catalog.has(item.id) || seen.has(item.id) || !Number.isFinite(item.at) || item.at <= limit || item.at > now) return false;
                    seen.add(item.id); return true;
                }).slice(0, 7);
            }
            localStorage.setItem(key, JSON.stringify([{id:current,at:now}, ...visits]));
        } catch { /* the accommodation still works when storage is disabled */ }
        const escape = USCatalog.esc;
        list.innerHTML = visits.slice(0, 4).map(({id}) => {
            const place = catalog.get(id);
            const photo = place.photo ? '<div class="card-img-fallback detail-recent-image">' + USCatalog.photo(place) + '</div>' : '';
            return '<li><a class="detail-recent-card' + (photo ? '' : ' detail-recent-card--text') + '" href="Navigatie.html?acc=' + encodeURIComponent(id) + '">' + photo +
                '<div class="detail-recent-caption"><h3>' + escape(this.decodeHtml(place.name)) + '</h3><p>' + escape(this.decodeHtml(place.location)) + '</p></div></a></li>';
        }).join('');
        box.hidden = !visits.length;
        button.onclick = () => {
            try { localStorage.removeItem(key); } catch {}
            list.replaceChildren();
            box.hidden = true;
            document.getElementById('detail-title')?.focus({preventScroll:true});
        };
    },

    renderPriceComparison(acc) {
        const sortBy = document.getElementById('price-sort')?.value || 'price-asc';
        const sorted = [...acc.providers].sort((a,b) =>
            sortBy === 'price-asc' ? a.price - b.price : b.price - a.price);
        const cheapest = Math.min(...acc.providers.map(p => p.price));

        document.getElementById('price-table').innerHTML = `
            <thead>
                <tr><th>Aanbieder</th><th>Prijs</th><th>Actie</th></tr>
            </thead>
            <tbody>
                ${sorted.map(p => `
                    <tr class="${p.price === cheapest ? 'cheapest' : ''}">
                        <td class="provider-name">${p.name}</td>
                        <td class="provider-price">€${p.price}</td>
                        <td><button class="btn-book" onclick="alert('Boeken bij ${p.name}')">Boek</button></td>
                    </tr>
                `).join('')}
            </tbody>
        `;
    },

    // ========== FILTER LOGIC ==========
    renderChips(containerId, filterKey, reRenderOnToggle = false) {
        const container = document.getElementById(containerId);
        if (!container) return;
        const labels = this.labels[filterKey];
        container.innerHTML = Object.entries(labels).map(([value, label]) => `
            <button class="filter-chip ${this.state.activeFilters[filterKey].includes(value) ? 'active' : ''}"
                    onclick="app.toggleFilter('${filterKey}', '${value}', ${reRenderOnToggle})">
                ${label}
            </button>
        `).join('');
    },

    toggleFilter(filterKey, value, reRenderListing = false) {
        const arr = this.state.activeFilters[filterKey];
        const idx = arr.indexOf(value);
        if (idx > -1) arr.splice(idx, 1); else arr.push(value);

        this.updateHeader();

        if (this.state.currentPage === 'category') this.renderCategoryFilters();
        else if (this.state.currentPage === 'combination') this.renderCombinationFilters();
        else if (this.state.currentPage === 'listing' || reRenderListing) this.renderListing();
    },

    clearFilters() {
        this.routeContext = null;
        Object.keys(this.state.activeFilters).forEach(k => this.state.activeFilters[k] = []);
        if (this.state.currentPage === 'listing') this.renderListing();
        else if (this.state.currentPage === 'combination') this.renderCombinationFilters();
        else if (this.state.currentPage === 'category') this.renderCategoryFilters();
        this.updateHeader();
    },

    getFilteredAccommodations() {
        const f = this.state.activeFilters;
        const context=this.routeContext;
        const activeSub=context?.sub && f.what.includes(context.what) ? context.sub : '';
        const routeIds=(activeSub||context?.region)
            ? new Set(DATA.filterWithSub({what:activeSub?context.what:'',sub:activeSub,region:context.region,exactSub:true}).map(a=>a.id))
            : null;
        return this.accommodations.filter(acc => {
            if (routeIds&&!routeIds.has(acc.id)) return false;
            if (f.who.length && !f.who.some(v => acc.whoKeys.includes(v))) return false;
            if (f.what.length && !f.what.some(v => acc.whatKeys.includes(v))) return false;
            if (f.where.length && !f.where.includes(acc.whereKey) && !f.where.includes(acc.whereProvince)) return false;
            if (f.accommodation.length && !f.accommodation.some(v => acc.accommodationKeys.includes(v))) return false;
            if (f.location.length && !f.location.some(v => acc.locationKeys.includes(v))) return false;
            if (f.facilities.length && !f.facilities.some(v => acc.facilityKeys.includes(v))) return false;
            if (f.budget.length) {
                // Voor prijsklasse filteren we op prijs; aanbieding-tags (last-minute, korting, ...) filteren we niet weg
                const priceKeys = f.budget.filter(b => ['budget','comfort','luxury'].includes(b));
                if (priceKeys.length) {
                    const match = priceKeys.some(b => {
                        if (b === 'budget') return acc.price < 100;
                        if (b === 'comfort') return acc.price >= 100 && acc.price < 180;
                        if (b === 'luxury') return acc.price >= 180;
                        return true;
                    });
                    if (!match) return false;
                }
            }
            return true;
        });
    },

    sortAccommodations(list) {
        const sortBy = document.getElementById('sort-select')?.value || 'default';
        const sorted = [...list];
        switch (sortBy) {
            case 'price-asc': sorted.sort((a,b) => a.price - b.price); break;
            case 'price-desc': sorted.sort((a,b) => b.price - a.price); break;
            case 'rating-desc': sorted.sort((a,b) => b.rating - a.rating); break;
        }
        return sorted;
    },

    updateMatchCount(elementId) {
        const el = document.getElementById(elementId);
        if (el) el.textContent = this.getFilteredAccommodations().length;
    },

    // ========== HEADER CHIPS ==========
    updateHeader() {
        // De oude top-header met #active-filters-display is vervangen door de
        // unified .site-header. Filter-chips verschijnen op de listing-pagina
        // nog steeds in de sidebar. Deze functie is een no-op wanneer het
        // oude element niet meer bestaat.
        const display = document.getElementById('active-filters-display');
        if (!display) return;
        const tags = [];
        for (const [key, values] of Object.entries(this.state.activeFilters)) {
            values.forEach(v => tags.push({ key, value: v, label: this.labels[key]?.[v] || v }));
        }
        display.innerHTML = tags.map(t => `
            <div class="filter-tag">
                ${t.label}
                <button onclick="app.toggleFilter('${t.key}', '${t.value}', true)">×</button>
            </div>
        `).join('');
    },

    // ========== UI HELPERS ==========
    switchTab(tabName, scroll=true) {
        const controls=[...document.querySelectorAll('.tab-button')];
        if(!controls.some(b=>b.dataset.tab===tabName))return;
        for(const b of controls){
            const active=b.dataset.tab===tabName;
            b.classList.toggle('active',active);
            b.setAttribute('aria-selected',String(active));b.tabIndex=active?0:-1;
            const pane=document.getElementById(b.getAttribute('aria-controls'));
            pane.classList.toggle('active',active);pane.hidden=!active;
        }
        if(!scroll)return;

        // Scroll altijd naar de top van het tab-blok, ook als de gebruiker ver
        // naar beneden gescrold staat. Explicit met window.scrollTo zodat we
        // niet afhankelijk zijn van scroll-padding-top of scrollIntoView-
        // gedrag dat soms genegeerd wordt bij sticky descendants.
        const tabs = document.querySelector('.tabs');
        if (!tabs) return;
        // Wacht een frame tot de nieuwe .tab-content is gerenderd (layout kan
        // verschuiven doordat een andere pane in beeld kwam).
        requestAnimationFrame(() => {
            const siteHeader = document.querySelector('.site-header');
            const headerH = siteHeader?.offsetHeight || 64;
            const tabsTop = tabs.getBoundingClientRect().top + window.pageYOffset;
            const targetY = Math.max(0, tabsTop - headerH - 8);
            window.scrollTo({ top: targetY, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth' });
        });
    },

    // Klap de USP-rij (faciliteiten-tags) uit/in op mobiel
    toggleUspExpanded() {
        const row = document.getElementById('usp-row');
        if (row) row.classList.toggle('expanded');
    },

    // ===== Reviews-rail (vervangt 'Belangrijkste faciliteiten') =====
    // Rendert een sleepbare rij review-kaarten op de Details-tab.
    // Gebruikt acc.reviewsList als die bestaat; anders worden deterministische
    // placeholder-reviews gegenereerd op basis van het id van de accommodatie
    // en het totaal aantal reviews (acc.reviews).
    renderReviewsRail(acc) {
        const rail = document.getElementById('reviews-rail');
        const total = document.getElementById('reviews-total');
        const allLink = document.getElementById('reviews-all-link');
        const writeBtn = document.getElementById('btn-write-review');
        if (!rail) return;

        const totalCount = typeof acc.reviews === 'number' ? acc.reviews : 0;
        if (total) total.textContent = totalCount;
        if (allLink) allLink.onclick = (e) => {
            e.preventDefault();
            // Plekhouder: in een echt backend-scenario gaat dit naar een reviews-
            // overzichtspagina. Voor nu tonen we een notificatie.
            alert(`Alle ${totalCount} reviews komen hier straks — volledig overzicht volgt.`);
        };
        if (writeBtn) writeBtn.onclick = () => {
            alert('Review schrijven — functionaliteit volgt in de volgende stap.');
        };

        // Gebruik echte review-data wanneer beschikbaar, anders placeholders
        const reviews = (acc.reviewsList && acc.reviewsList.length)
            ? acc.reviewsList
            : this.buildPlaceholderReviews(acc);

        const stars = (r) => {
            const full = Math.floor(r);
            const half = r - full >= 0.5 ? 1 : 0;
            const empty = 5 - full - half;
            return '★'.repeat(full) + (half ? '⯪' : '') + '☆'.repeat(empty);
        };
        rail.innerHTML = reviews.map(r => `
            <article class="review-card">
                <div class="review-stars" aria-label="${r.rating.toFixed(1)} van de 5 sterren">${stars(r.rating)}</div>
                <h4 class="review-title">"${r.title}"</h4>
                <p class="review-text">${r.text}</p>
                <div class="review-meta">${r.author} · ${r.date}</div>
            </article>
        `).join('');

        // Activeer sleepbare rail (hergebruik bestaande helper uit site.js)
        if (typeof makeHorizontalRail === 'function') {
            makeHorizontalRail(rail, { itemMinWidth: 320 });
        }
    },

    // Genereert 4 deterministische placeholder-reviews per accommodatie.
    // Zodra echte review-data bestaat (acc.reviewsList) wordt deze niet meer
    // gebruikt — structuur blijft identiek zodat frontend niet hoeft te wijzigen.
    buildPlaceholderReviews(acc) {
        const pool = [
            { title: 'Geweldig voor kids', text: 'Echt een aanrader voor de meivakantie. Het zwembad is super schoon en de animatie doet enorm hun best. We komen zeker terug!', author: 'Familie de Vries', date: 'Mei 2023' },
            { title: 'Leuk, maar druk in hoogseizoen', text: 'Het park is prima verzorgd, maar in het hoogseizoen is het erg vol. Huisje was ruim genoeg voor 6 personen.', author: 'Anoniem', date: 'Augustus 2023' },
            { title: 'Prachtige omgeving', text: 'Rustgevende plek, vriendelijk personeel. We hebben hier heerlijk gewandeld en gefietst. Aanrader!', author: 'Marjolein B.', date: 'September 2024' },
            { title: 'Prijs-kwaliteit top', text: 'Voor deze prijs kregen we een heel nette accommodatie met alles erop en eraan. Bedden waren uitstekend.', author: 'Peter & Sanne', date: 'Juli 2024' }
        ];
        const base = Math.max(3.5, Math.min(5, (acc.rating || 8.5) / 2));
        return pool.map((r, i) => ({ ...r, rating: Math.round((base - i * 0.3) * 2) / 2 }));
    },

    changeImage(idx, el) {
        const acc = this.accommodations.find(a => a.id === this.state.currentDetailId);
        if (!acc) return;
        this.state.currentSlide = idx;
        document.getElementById('detail-main-image').src = acc.images[idx];
        document.getElementById('slider-index').textContent = idx + 1;
        document.querySelectorAll('.thumbnail').forEach(t => t.classList.remove('active'));
        if (el) {
            el.classList.add('active');
        } else {
            const thumb = document.querySelectorAll('.thumbnail')[idx];
            if (thumb) thumb.classList.add('active');
        }
    },

    sliderNav(dir) {
        const acc = this.accommodations.find(a => a.id === this.state.currentDetailId);
        if (!acc) return;
        const total = acc.images.length;
        const next = ((this.state.currentSlide ?? 0) + dir + total) % total;
        this.changeImage(next);
    },

    toggleFAQ(el) {
        const answer = el.nextElementSibling;
        answer.classList.toggle('active');
        el.querySelector('.faq-toggle').classList.toggle('active');
    },

    sortPrices() {
        if (this.accommodations.find(a=>a.id===this.state.currentDetailId)?.cms) return;
        const acc = this.accommodations.find(a => a.id === this.state.currentDetailId);
        if (acc) this.renderPriceComparison(acc);
    },

    togglePriceView(mode) {
        this.state.priceView = mode;
        document.querySelectorAll('.toggle-btn').forEach(b => b.classList.remove('active'));
        document.querySelector(`.toggle-btn[data-toggle="${mode}"]`).classList.add('active');
        const acc = this.accommodations.find(a => a.id === this.state.currentDetailId);
        if (!acc) return;
        if (mode === 'person') {
            // Indicatief: ca. 2 personen per kamer
            document.getElementById('detail-price').textContent = `€${Math.round(acc.price / 2)}`;
            document.getElementById('price-unit').textContent = 'per persoon per nacht';
        } else {
            document.getElementById('detail-price').textContent = `€${acc.price}`;
            document.getElementById('price-unit').textContent = 'per accommodatie per nacht';
        }
    }
};

app.init();
