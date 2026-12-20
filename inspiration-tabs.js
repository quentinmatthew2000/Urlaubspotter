/* ============================================================
   inspiration-tabs.js — homepage-component "Inspiratie voor
   toekomstige uitstapjes". Vier tabs (Populair / Reisgezelschap
   / Vakantietype / Bestemmingen) met elk een geordende lijst
   items die direct doorlinken naar bestaande paginas.

   Usage:
       <div id="inspiration-tabs"></div>
       <script src="inspiration-tabs.js"></script>
       <script>renderInspirationTabs('inspiration-tabs');</script>
   ============================================================ */

(function () {
    "use strict";

    // ============================================================
    //  TAG-STYLE LABELS
    // ============================================================
    //  Inspiratie-buttons gebruiken nu een compacte "X + Y + Z"
    //  vorm i.p.v. volzinnen. De maps hieronder mappen elke
    //  dimensie naar een korte, scanbare tag — DATA-labels zijn
    //  vaak te lang voor visueel compacte cards.
    //
    //  Conventie tag-volgorde:
    //    1. WAT of sub (de "wat zoek ik"-tag)
    //    2. WAAR (de "waar"-tag)
    //    3. WIE (de "voor wie"-tag)
    //  Niet alle items hebben alle drie — _tagJoin filtert lege uit.
    // ============================================================
    const TAG_WHO = {
        'couples':         'Koppels',
        'friends':         'Vrienden',
        'seniors':         'Senioren',
        'solo':            'Solo',
        'pets':            'Huisdier',
        'families-kids':   'Familie',
        'families-babies': "Baby's",
        'families-teens':  'Tieners',
    };
    const TAG_WHAT = {
        'hotel':          'Hotel',
        'camping':        'Camping',
        'holiday-park':   'Vakantiepark',
        'glamping':       'Glamping',
        'wellness':       'Wellness',
        'sun':            'Zonvakantie',
        'winter':         'Wintersport',
        'city-trip':      'Citytrip',
        'adventure-trip': 'Avontuur',
    };
    const TAG_SUB = {
        hotel: {
            'boutique':      'Boutique',
            'adult-only':    'Adult Only',
            'wellness':      'Wellness',
            'all-inclusive': 'All-inclusive',
            'design':        'Design',
            'city':          'Centrum',
            'resort':        'Resort',
        },
        camping: {
            'glamping':      'Glamping',
            'waterpark':     'Waterpark',
            'natuur':        'Natuur',
            'kids':          'Kindercamping',
            'honden':        'Hondvriendelijk',
            'zee':           'Aan zee',
        },
        'holiday-park': {
            'zwemparadijs':  'Zwemparadijs',
            'attractiepark': 'Attractiepark',
            'luxe':          'Luxe',
            'kids':          'Kindvriendelijk',
            'natuur':        'Natuur',
            'themaparken':   'Themaparken',
        },
    };
    const TAG_REGION = {
        'europa':      'Europa',
        'azie':        'Azië',
        'afrika':      'Afrika',
        'scandinavie': 'Scandinavië',
        'bergen':      'Bergen',
        'aan-zee':     'Aan zee',
    };
    function tagWho(who)      { return TAG_WHO[who]  || (typeof DATA !== 'undefined' ? DATA.label('who', who) : who) || who; }
    function tagWhat(what)    { return TAG_WHAT[what] || (typeof DATA !== 'undefined' ? DATA.label('what', what) : what) || what; }
    function tagWhere(whereKey, regionKey) {
        if (regionKey) return TAG_REGION[regionKey] || (typeof DATA !== 'undefined' ? DATA.regionDisplayName(regionKey) : regionKey) || regionKey;
        if (whereKey)  return (typeof DATA !== 'undefined' ? DATA.label('where', whereKey) : whereKey) || whereKey;
        return '';
    }
    function tagSub(what, sub) {
        if (!what || !sub) return '';
        if (TAG_SUB[what] && TAG_SUB[what][sub]) return TAG_SUB[what][sub];
        if (typeof window !== 'undefined' && typeof window.safeSubLabel === 'function') return window.safeSubLabel(what, sub) || '';
        if (typeof DATA !== 'undefined' && typeof DATA.subLabel === 'function')          return DATA.subLabel(what, sub) || '';
        return '';
    }
    function _tagJoin(parts) { return parts.filter(Boolean).join(' + '); }

    // Routing-helpers — alle URL's hieronder bestaan al in de site.
    // Wie+Wat combinaties (Tab "Populair") landen op de Niveau 3
    // pagina (Wie+Wat); single-dimensie items op Niveau 2.
    const LVL3_WIEWAT = (who, what) => `Niveau3-WieWat.html?who=${who}&what=${what}`;
    // WAT refinements (boutique / adult-only / kindercampings / etc.)
    // blijven binnen Niveau 2 — het zijn sub-categorieën van het
    // huidige WAT-type, niet WIE-combinaties. De pagina herkent `sub`
    // en past titel/eyebrow aan (zie Niveau2-Wat.html).
    const NIVWAT_SUB  = (what, sub) => `Niveau2-Wat.html?what=${what}&sub=${sub}`;
    const NIVWIE      = (who)       => `Niveau2-Wie.html?who=${who}`;
    const NIVWAT      = (what)      => `Niveau2-Wat.html?what=${what}`;
    const NIVWAAR     = (where)     => `Niveau2-Waar.html?where=${where}`;
    const NIVWAAR_ALL               = `Niveau2-Waar.html`;

    // Niveau 4 helper voor 3-dimensionale combinaties (Wie + Wat + Waar)
    // — gebruikt door de Populair-tab in WAT-context.
    const LVL4 = (who, what, where, extra) =>
        `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${where}` +
        (extra ? `&${extra}` : "");

    // Vakantietype-tab is context-aware: op een Niveau 2 — Wat pagina
    // tonen we hier alleen sub-types van het huidige WAT-type. Iedere
    // refinement linkt naar zijn EIGEN Niveau 2 pagina met ?sub=
    // (Niveau2-Wat.html herkent dat en past titel/eyebrow aan).
    // Wellness en Glamping hebben hun eigen what-key in SITE_DATA en
    // gebruiken daarom de directe `?what=...` route.
    const WHAT_REFINEMENTS = {
        hotel: [
            {icon:"hotel",title:"Budgethotels",href:NIVWAT_SUB("hotel","budget")},
            { icon: "🛎️",  title: "Boutique hotels",              href: NIVWAT_SUB("hotel", "boutique") },
            { icon: "🥂",  title: "Adult Only hotels",            href: NIVWAT_SUB("hotel", "adult-only") },
            // Wellness/Glamping zijn ook eigen what-keys in SITE_DATA.
            // We linken bewust met what=hotel&sub=wellness zodat de Hotel-
            // parent context behouden blijft (i.p.v. ?what=wellness wat
            // de WAT generaliseert naar "Wellness voor koppels").
            { icon: "💆",  title: "Wellness hotels",              href: NIVWAT_SUB("hotel", "wellness") },
            { icon: "🍽️",  title: "All-inclusive hotels",         href: NIVWAT_SUB("hotel", "all-inclusive") },
            { icon: "🎨",  title: "Design hotels",                href: NIVWAT_SUB("hotel", "design") },
            { icon: "🏙️",  title: "Centrumgelegen Hotels",        href: NIVWAT_SUB("hotel", "city") },
            { icon: "🌴",  title: "Resorts",                      href: NIVWAT_SUB("hotel", "resort") },
        ],
        camping: [
            { icon: "✨",  title: "Glamping",                     href: NIVWAT_SUB("camping", "glamping") },
            { icon: "🏊",  title: "Camping met waterpark",        href: NIVWAT_SUB("camping", "waterpark") },
            { icon: "🌲",  title: "Camping in de natuur",         href: NIVWAT_SUB("camping", "natuur") },
            { icon: "🎠",  title: "Kindercampings",               href: NIVWAT_SUB("camping", "kids") },
            { icon: "🐕",  title: "Hondvriendelijke campings",    href: NIVWAT_SUB("camping", "honden") },
            { icon: "🏖️", title: "Campings aan zee",              href: NIVWAT_SUB("camping", "zee") },
        ],
        "holiday-park": [
            { icon: "🏊",      title: "Vakantieparken met zwemparadijs",  href: NIVWAT_SUB("holiday-park", "zwemparadijs") },
            { icon: "🎡",      title: "Vakantieparken met attractiepark", href: NIVWAT_SUB("holiday-park", "attractiepark") },
            { icon: "✨",      title: "Luxe vakantieparken",              href: NIVWAT_SUB("holiday-park", "luxe") },
            { icon: "👨‍👩‍👧", title: "Kindvriendelijke vakantieparken",    href: NIVWAT_SUB("holiday-park", "kids") },
            { icon: "🌲",      title: "Vakantieparken in de natuur",      href: NIVWAT_SUB("holiday-park", "natuur") },
        ],
    };

    // Bestemmingen-tab in WAT-context: iedere item heeft zijn EIGEN
    // landing — geen generieke "Waar wil je heen?" fallback.
    //   • Concrete landen → Niveau3-WaarWat.html?what=&where=
    //   • "bij de bergen" → Niveau3-WaarWat met where=oostenrijk
    //     (de bergachtige bestemming in de dataset)
    //   • Continenten → eigen continent-landing (europa.html / azie.html)
    //     met ?what= zodat de pagina kan filteren op het huidige type.
    function bestemmingenForWat(what /*, articleLabel */) {
        // Tag-style: "<WAT-tag> + <Bestemming>". Concrete landen →
        // Niveau3-WaarWat met ?where=; aggregaten (continenten +
        // bergen + aan-zee) → ?region=.
        const N3  = (where)  => `Niveau3-WaarWat.html?what=${what}&where=${where}`;
        const N3R = (region) => `Niveau3-WaarWat.html?what=${what}&region=${region}`;
        const w = tagWhat(what);
        return [
            { icon: "🌍",  title: _tagJoin([w, "Europa"]),     href: N3R("europa") },
            { icon: "🌏",  title: _tagJoin([w, "Azië"]),       href: N3R("azie") },
            { icon: "🍺",  title: _tagJoin([w, "Duitsland"]),  href: N3("duitsland") },
            { icon: "🇳🇱",  title: _tagJoin([w, "Nederland"]),  href: N3("netherlands") },
            { icon: "⛰️",  title: _tagJoin([w, "Bergen"]),     href: N3R("bergen") },
            { icon: "🗼",  title: _tagJoin([w, "Frankrijk"]),  href: N3("frankrijk") },
            { icon: "⛵",  title: _tagJoin([w, "Kroatië"]),    href: N3("kroatie") },
            { icon: "🍝",  title: _tagJoin([w, "Italië"]),     href: N3("italie") },
        ];
    }

    const BESTEMMINGEN_BY_WAT = {
        hotel:           bestemmingenForWat("hotel",        "een hotel"),
        camping:         bestemmingenForWat("camping",      "de camping"),
        "holiday-park":  bestemmingenForWat("holiday-park", "een vakantiepark"),
    };

    // Reisgezelschap-tab labels in WAT-context: gebruiker leest direct
    // "Naar een hotel met tieners" / "Met vrienden naar een camping"
    // i.p.v. de generieke "Op vakantie met tieners". Iedere item link
    // naar Niveau3-WieWat met who+what.
    function reisgezelschapForWat(what /*, articleLabel */) {
        // Tag-style: "<WIE-fullLabel> + <WAT-tag>".
        // Voorbeeld: "Gezinnen met tieners + Hotel".
        const w = tagWhat(what);
        return [
            { who: "families-teens",  icon: "🧑",      whoLabel: "Gezinnen met tieners" },
            { who: "couples",         icon: "💑",      whoLabel: "Koppels" },
            { who: "friends",         icon: "👫",      whoLabel: "Vrienden" },
            { who: "families-kids",   icon: "👨‍👩‍👧", whoLabel: "Gezinnen met kinderen" },
            { who: "solo",            icon: "🚶",      whoLabel: "Alleen reizend" },
            { who: "pets",            icon: "🐕",      whoLabel: "Met huisdier" },
            { who: "seniors",         icon: "👴",      whoLabel: "Senioren" },
            { who: "families-babies", icon: "👶",      whoLabel: "Gezinnen met baby's" },
            { who: "families-kids",   icon: "👧",      whoLabel: "Gezinnen met jonge kinderen" },
        ].map(it => ({
            icon: it.icon,
            title: _tagJoin([it.whoLabel, w]),
            href: LVL3_WIEWAT(it.who, what),
        }));
    }

    const REISGEZELSCHAP_BY_WAT = {
        hotel:          reisgezelschapForWat("hotel",        "een hotel"),
        camping:        reisgezelschapForWat("camping",      "een camping"),
        "holiday-park": reisgezelschapForWat("holiday-park", "een vakantiepark"),
    };

    // ---- SUB-CONTEXT GENERATORS ----------------------------------------
    // Wanneer de gebruiker op een sub-pagina is (bijv. ?what=hotel&
    // sub=wellness → "Wellness Hotels") moet de Inspiratie-tab het
    // sub-niveau ALTIJD meeslepen. Geen fallback naar de generieke
    // WAT-pagina meer. Hieronder worden Reisgezelschap, Bestemmingen
    // en Populair items dynamisch opgebouwd met de subLabel als
    // titel-prefix en &sub= als URL-parameter, zodat doorklikken
    // bijvoorbeeld "Wellness Hotels voor koppels" wordt i.p.v.
    // "Hotels voor koppels".

    function reisgezelschapForSubContext(what, sub /*, subLabel */) {
        // Tag-style: "<sub-tag> + <WIE-fullLabel>"
        // Voorbeeld: "Wellness + Koppels", "Boutique + Senioren"
        const subTag = tagSub(what, sub);
        const items = [
            { who: "families-teens",  icon: "🧑",      whoLabel: "Gezinnen met tieners" },
            { who: "couples",         icon: "💑",      whoLabel: "Koppels" },
            { who: "friends",         icon: "👫",      whoLabel: "Vrienden" },
            { who: "families-kids",   icon: "👨‍👩‍👧", whoLabel: "Gezinnen met kinderen" },
            { who: "solo",            icon: "🚶",      whoLabel: "Alleen reizend" },
            { who: "pets",            icon: "🐕",      whoLabel: "Met huisdier" },
            { who: "seniors",         icon: "👴",      whoLabel: "Senioren" },
            { who: "families-babies", icon: "👶",      whoLabel: "Gezinnen met baby's" },
            { who: "families-kids",   icon: "👧",      whoLabel: "Gezinnen met jonge kinderen" },
        ];
        return items.map(it => ({
            icon: it.icon,
            title: _tagJoin([subTag, it.whoLabel]),
            href: `Niveau3-WieWat.html?who=${it.who}&what=${what}&sub=${sub}`,
        }));
    }

    function bestemmingenForSubContext(what, sub /*, subLabel */) {
        // Tag-style: "<sub-tag> + <Bestemming>"
        // Voorbeeld: "Wellness + Italië", "Boutique + Bergen"
        const N3  = (where)  => `Niveau3-WaarWat.html?what=${what}&sub=${sub}&where=${where}`;
        const N3R = (region) => `Niveau3-WaarWat.html?what=${what}&sub=${sub}&region=${region}`;
        const s = tagSub(what, sub);
        return [
            { icon: "🌍",  title: _tagJoin([s, "Europa"]),     href: N3R("europa") },
            { icon: "🌏",  title: _tagJoin([s, "Azië"]),       href: N3R("azie") },
            { icon: "🍺",  title: _tagJoin([s, "Duitsland"]),  href: N3("duitsland") },
            { icon: "🇳🇱",  title: _tagJoin([s, "Nederland"]),  href: N3("netherlands") },
            { icon: "⛰️",  title: _tagJoin([s, "Bergen"]),     href: N3R("bergen") },
            { icon: "🗼",  title: _tagJoin([s, "Frankrijk"]),  href: N3("frankrijk") },
            { icon: "⛵",  title: _tagJoin([s, "Kroatië"]),    href: N3("kroatie") },
            { icon: "🍝",  title: _tagJoin([s, "Italië"]),     href: N3("italie") },
        ];
    }

    function populairForSubContext(what, sub /*, subLabel */) {
        // 9 curated combos. 2-dim items: "<sub> + <WIE>" of "<sub> +
        // <WAAR>". 3-dim items (Niveau 4): "<sub> + <WAAR> + <WIE-short>".
        // Voorbeeld: "Wellness + Italië + Koppels".
        const N3WIE  = (who)   => `Niveau3-WieWat.html?who=${who}&what=${what}&sub=${sub}`;
        const N3WAAR = (where) => `Niveau3-WaarWat.html?what=${what}&sub=${sub}&where=${where}`;
        const N4     = (who, where) =>
            `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${where}&sub=${sub}`;
        const s = tagSub(what, sub);
        return [
            { icon: "💑",      title: _tagJoin([s, "Koppels"]),                 href: N3WIE("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([s, "Familie"]),                 href: N3WIE("families-kids") },
            { icon: "👴",      title: _tagJoin([s, "Senioren"]),                href: N3WIE("seniors") },
            { icon: "🍝",      title: _tagJoin([s, "Italië"]),                  href: N3WAAR("italie") },
            { icon: "🗼",      title: _tagJoin([s, "Frankrijk"]),               href: N3WAAR("frankrijk") },
            { icon: "🇳🇱",      title: _tagJoin([s, "Nederland"]),               href: N3WAAR("netherlands") },
            { icon: "💑",      title: _tagJoin([s, "Italië", "Koppels"]),       href: N4("couples",       "italie") },
            { icon: "👨‍👩‍👧", title: _tagJoin([s, "Frankrijk", "Familie"]),    href: N4("families-kids", "frankrijk") },
            { icon: "👴",      title: _tagJoin([s, "Spanje", "Senioren"]),      href: N4("seniors",       "spanje") },
        ];
    }

    // ---- WIE-CONTEXT GENERATORS ----------------------------------------
    // Niveau 2 — Wie › <gezelschap> krijgt zijn eigen contextuele
    // Inspiratie-tabs. De WIE is gegeven, dus we tonen tabs voor de
    // OVERIGE twee dimensies (Vakantietype en Bestemmingen) plus een
    // Populair-tab met combo's. Reisgezelschap-tab wordt verborgen —
    // die keuze is al gemaakt.
    function _whoLowerLabel(whoLabel) {
        // "Senioren" → "senioren", "Gezinnen met kinderen" → "gezinnen met kinderen"
        return (whoLabel || '').toLowerCase();
    }

    function vakantietypeForWieContext(who, whoLabel) {
        // Tag-style: "<WAT-tag> + <WIE-fullLabel>"
        const N3 = (what) => `Niveau3-WieWat.html?who=${who}&what=${what}`;
        const wL = whoLabel || tagWho(who);
        return [
            { icon: "🏨",   title: _tagJoin(["Hotel",        wL]), href: N3("hotel") },
            { icon: "⛺",   title: _tagJoin(["Camping",      wL]), href: N3("camping") },
            { icon: "🎡",   title: _tagJoin(["Vakantiepark", wL]), href: N3("holiday-park") },
            { icon: "✨",   title: _tagJoin(["Glamping",     wL]), href: N3("glamping") },
            { icon: "💆",   title: _tagJoin(["Wellness",     wL]), href: N3("wellness") },
            { icon: "☀️",   title: _tagJoin(["Zonvakantie",  wL]), href: N3("sun") },
            { icon: "⛷️",   title: _tagJoin(["Wintersport",  wL]), href: N3("winter") },
            { icon: "🧗",   title: _tagJoin(["Avontuur",     wL]), href: N3("adventure-trip") },
            { icon: "🏙️",   title: _tagJoin(["Citytrip",     wL]), href: N3("city-trip") },
        ];
    }

    function bestemmingenForWieContext(who, whoLabel) {
        // Tag-style: "<Bestemming> + <WIE-fullLabel>"
        const N3W = (where)  => `Niveau3-WieWaar.html?who=${who}&where=${where}`;
        const N3R = (region) => `Niveau3-WieWaar.html?who=${who}&region=${region}`;
        const wL = whoLabel || tagWho(who);
        return [
            { icon: "🌍",   title: _tagJoin(["Europa",     wL]), href: N3R("europa") },
            { icon: "🇳🇱",   title: _tagJoin(["Nederland",  wL]), href: N3W("netherlands") },
            { icon: "🍝",   title: _tagJoin(["Italië",     wL]), href: N3W("italie") },
            { icon: "🗼",   title: _tagJoin(["Frankrijk",  wL]), href: N3W("frankrijk") },
            { icon: "🥘",   title: _tagJoin(["Spanje",     wL]), href: N3W("spanje") },
            { icon: "🍺",   title: _tagJoin(["Duitsland",  wL]), href: N3W("duitsland") },
            { icon: "⛰️",   title: _tagJoin(["Bergen",     wL]), href: N3R("bergen") },
            { icon: "🏖️",   title: _tagJoin(["Aan zee",    wL]), href: N3R("aan-zee") },
        ];
    }

    function populairForWieContext(who, whoLabel) {
        // 2-dim items gebruiken WIE-fullLabel; 3-dim items gebruiken
        // WIE-short tag voor compactheid. Voorbeeld 3-dim: "Hotel +
        // Italië + Senioren".
        const N3WIE  = (what)  => `Niveau3-WieWat.html?who=${who}&what=${what}`;
        const N3WAAR = (where) => `Niveau3-WieWaar.html?who=${who}&where=${where}`;
        const N3REG  = (region)=> `Niveau3-WieWaar.html?who=${who}&region=${region}`;
        const N4     = (what, where) =>
            `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${where}`;
        const wL = whoLabel || tagWho(who);
        const wS = tagWho(who);
        return [
            { icon: "🏨", title: _tagJoin(["Hotel",        wL]),               href: N3WIE("hotel") },
            { icon: "⛺", title: _tagJoin(["Camping",      wL]),               href: N3WIE("camping") },
            { icon: "💆", title: _tagJoin(["Wellness",     wL]),               href: N3WIE("wellness") },
            { icon: "🍝", title: _tagJoin(["Italië",       wL]),               href: N3WAAR("italie") },
            { icon: "🇳🇱", title: _tagJoin(["Nederland",    wL]),               href: N3WAAR("netherlands") },
            { icon: "🌍", title: _tagJoin(["Europa",       wL]),               href: N3REG("europa") },
            { icon: "🏨", title: _tagJoin(["Hotel",        "Italië", wS]),     href: N4("hotel",        "italie") },
            { icon: "🎡", title: _tagJoin(["Vakantiepark", "Nederland", wS]),  href: N4("holiday-park", "netherlands") },
            { icon: "⛺", title: _tagJoin(["Camping",      "Frankrijk", wS]),  href: N4("camping",      "frankrijk") },
        ];
    }

    // ---- WAAR-CONTEXT GENERATORS ---------------------------------------
    // Niveau 2 — Waar › <bestemming> krijgt contextuele tabs voor de
    // OVERIGE twee dimensies (Vakantietype, Reisgezelschap) plus een
    // Populair-tab. Bestemmingen-tab wordt verborgen — die is al gegeven.
    //
    // destLabel + destPrep komen uit DATA helpers zodat de NL-zin
    // natuurlijk loopt: "Hotels in Italië", "Camping aan zee",
    // "Wellness in de bergen", "Vakantieparken in Europa".
    function _destSuffix(whereKey, regionKey) {
        // Returns string als " in Italië" / " aan zee" / " in de bergen"
        // (met leading space) zodat de titel-template alleen
        // `Hotels${suffix}` doet.
        if (regionKey && typeof DATA.region === 'function') {
            const def = DATA.region(regionKey);
            if (def) return ` ${def.preposition} ${def.label}`;
        }
        if (whereKey) return ` in ${DATA.label('where', whereKey)}`;
        return '';
    }

    function _destinationRoute(base, whereKey, regionKey) {
        // base = "Niveau3-WaarWat.html" of "Niveau3-WieWaar.html"
        // Geeft "?where=italie" of "?region=europa" terug —
        // hoofdcontext kiest uit region of where.
        if (regionKey) return `${base}?region=${regionKey}`;
        return `${base}?where=${whereKey}`;
    }

    function vakantietypeForWaarContext(whereKey, regionKey) {
        // Tag-style: "<WAT-tag> + <Bestemming>"
        const base = 'Niveau3-WaarWat.html';
        const params = regionKey ? `region=${regionKey}` : `where=${whereKey}`;
        const N3 = (what) => `${base}?what=${what}&${params}`;
        const dest = tagWhere(whereKey, regionKey);
        return [
            { icon: "🏨",   title: _tagJoin(["Hotel",        dest]), href: N3("hotel") },
            { icon: "⛺",   title: _tagJoin(["Camping",      dest]), href: N3("camping") },
            { icon: "🎡",   title: _tagJoin(["Vakantiepark", dest]), href: N3("holiday-park") },
            { icon: "✨",   title: _tagJoin(["Glamping",     dest]), href: N3("glamping") },
            { icon: "💆",   title: _tagJoin(["Wellness",     dest]), href: N3("wellness") },
            { icon: "☀️",   title: _tagJoin(["Zonvakantie",  dest]), href: N3("sun") },
            { icon: "⛷️",   title: _tagJoin(["Wintersport",  dest]), href: N3("winter") },
            { icon: "🧗",   title: _tagJoin(["Avontuur",     dest]), href: N3("adventure-trip") },
            { icon: "🏙️",   title: _tagJoin(["Citytrip",     dest]), href: N3("city-trip") },
        ];
    }

    function reisgezelschapForWaarContext(whereKey, regionKey) {
        // Tag-style: "<Bestemming> + <WIE-fullLabel>"
        const base = 'Niveau3-WieWaar.html';
        const params = regionKey ? `region=${regionKey}` : `where=${whereKey}`;
        const N3 = (who) => `${base}?who=${who}&${params}`;
        const dest = tagWhere(whereKey, regionKey);
        return [
            { icon: "💑",      title: _tagJoin([dest, "Koppels"]),                    href: N3("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([dest, "Gezinnen met kinderen"]),     href: N3("families-kids") },
            { icon: "👶",      title: _tagJoin([dest, "Gezinnen met baby's"]),       href: N3("families-babies") },
            { icon: "🧑",      title: _tagJoin([dest, "Gezinnen met tieners"]),      href: N3("families-teens") },
            { icon: "👫",      title: _tagJoin([dest, "Vrienden"]),                   href: N3("friends") },
            { icon: "👴",      title: _tagJoin([dest, "Senioren"]),                   href: N3("seniors") },
            { icon: "🚶",      title: _tagJoin([dest, "Alleen reizend"]),            href: N3("solo") },
            { icon: "🐕",      title: _tagJoin([dest, "Met huisdier"]),              href: N3("pets") },
        ];
    }

    function populairForWaarContext(whereKey, regionKey) {
        // 2-dim items: "<WAT> + <Bestemming>" of "<Bestemming> + <WIE>".
        // 3-dim items: "<WAT> + <Bestemming> + <WIE-short>".
        const baseW = 'Niveau3-WaarWat.html';
        const baseE = 'Niveau3-WieWaar.html';
        const params = regionKey ? `region=${regionKey}` : `where=${whereKey}`;
        const N3WAT = (what) => `${baseW}?what=${what}&${params}`;
        const N3WIE = (who)  => `${baseE}?who=${who}&${params}`;
        const N4    = (who, what) => {
            if (regionKey) return `${baseW}?what=${what}&region=${regionKey}`;
            return `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${whereKey}`;
        };
        const dest = tagWhere(whereKey, regionKey);
        return [
            { icon: "🏨",      title: _tagJoin(["Hotel",        dest]),                  href: N3WAT("hotel") },
            { icon: "⛺",      title: _tagJoin(["Camping",      dest]),                  href: N3WAT("camping") },
            { icon: "🎡",      title: _tagJoin(["Vakantiepark", dest]),                  href: N3WAT("holiday-park") },
            { icon: "💑",      title: _tagJoin([dest, "Koppels"]),                       href: N3WIE("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([dest, "Familie"]),                       href: N3WIE("families-kids") },
            { icon: "👴",      title: _tagJoin([dest, "Senioren"]),                      href: N3WIE("seniors") },
            { icon: "🏨",      title: _tagJoin(["Hotel",        dest, "Koppels"]),       href: N4("couples",       "hotel") },
            { icon: "⛺",      title: _tagJoin(["Camping",      dest, "Familie"]),       href: N4("families-kids", "camping") },
            { icon: "💆",      title: _tagJoin(["Wellness",     dest, "Koppels"]),       href: N4("couples",       "wellness") },
        ];
    }

    // Populair-tab in WAT-context: 2-variabele combinaties bovenop de
    // pagina-context. Iedere item combineert twee van de drie:
    //   • Reisgezelschap (WIE)
    //   • Vakantietype refinement (WAT-sub)
    //   • Bestemming (WAAR)
    // Drie-variabele combinaties zijn bewust uitgesloten — de WAT van
    // de pagina is een gegeven, niet een keuze. Routes:
    //   WAT-ref + WIE          → Niveau3-WieWat.html?who=&what= (of &sub=)
    //   WAT-ref + WAAR         → Niveau3-WaarWat.html?what=&where=&sub=
    //   WIE + WAAR (page WAT)  → Niveau4-WieWatWaar.html?who=&what=&where=
    // ---- GENERIC WAT GENERATORS ---------------------------------------
    // Voor WAT-keys zonder eigen entry in WHAT_REFINEMENTS / POPULAIR_BY_WAT
    // (bijv. sun / winter / glamping / adventure-trip / city-trip /
    // wellness) val je nu niet meer terug op de homepage-default tabs —
    // we genereren de tabs data-gestuurd op basis van de actieve WAT.
    function genericPopulairForWat(what /*, whatLabel */) {
        // 9 curated combo's: 3× WIE-only (WAT+WIE), 3× WAAR-only
        // (WAT+WAAR), 3× 3-dim (WIE+WAAR via Niveau 4).
        const w = tagWhat(what);
        const N3WIE  = (who)   => `Niveau3-WieWat.html?who=${who}&what=${what}`;
        const N3WAAR = (where) => `Niveau3-WaarWat.html?what=${what}&where=${where}`;
        const N3R    = (region)=> `Niveau3-WaarWat.html?what=${what}&region=${region}`;
        const N4     = (who, where) => `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${where}`;
        return [
            { icon: "💑",      title: _tagJoin([w, "Koppels"]),                  href: N3WIE("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([w, "Familie"]),                  href: N3WIE("families-kids") },
            { icon: "👴",      title: _tagJoin([w, "Senioren"]),                 href: N3WIE("seniors") },
            { icon: "🍝",      title: _tagJoin([w, "Italië"]),                   href: N3WAAR("italie") },
            { icon: "🇳🇱",      title: _tagJoin([w, "Nederland"]),                href: N3WAAR("netherlands") },
            { icon: "🗼",      title: _tagJoin([w, "Frankrijk"]),                href: N3WAAR("frankrijk") },
            { icon: "🌍",      title: _tagJoin([w, "Europa"]),                   href: N3R("europa") },
            { icon: "🏨",      title: _tagJoin([w, "Italië",    "Koppels"]),     href: N4("couples",       "italie") },
            { icon: "⛺",      title: _tagJoin([w, "Frankrijk", "Familie"]),     href: N4("families-kids", "frankrijk") },
        ];
    }
    // genericVakantietype: cross-suggesties naar andere WAT-types
    // wanneer de huidige WAT geen sub-refinements heeft.
    function genericVakantietypeForWat(what) {
        const sib = ['hotel','camping','holiday-park','glamping','wellness','sun','winter','adventure-trip','city-trip']
            .filter(k => k !== what);
        return sib.map(k => ({
            icon: _whatIcon(k),
            title: tagWhat(k),
            href: `Niveau2-Wat.html?what=${k}`,
        }));
    }

    // POPULAIR_BY_WAT — curated 9-item lijst per WAT-categorie.
    // Tag-style labels: "<sub-of-WAT-tag> + <Bestemming-of-WIE>".
    // 3-dim combinaties: "<sub> + <Bestemming> + <WIE-short>".
    const POPULAIR_BY_WAT = {
        hotel: [
            { icon: "💆",     title: _tagJoin(["Wellness",  "Koppels"]),                href: "Niveau3-WieWat.html?who=couples&what=hotel&sub=wellness" },
            { icon: "🍝",     title: _tagJoin(["Hotel",     "Italië", "Familie"]),      href: LVL4("families-kids", "hotel", "italie") },
            { icon: "🛎️",     title: _tagJoin(["Boutique",  "Frankrijk"]),              href: "Niveau3-WaarWat.html?what=hotel&where=frankrijk&sub=boutique" },
            { icon: "🍽️",     title: _tagJoin(["All-inclusive", "Spanje"]),             href: "Niveau3-WaarWat.html?what=hotel&where=spanje&sub=all-inclusive" },
            { icon: "🥂",     title: _tagJoin(["Adult Only", "Koppels"]),               href: "Niveau3-WieWat.html?who=couples&what=hotel&sub=adult-only" },
            { icon: "🏙️",     title: _tagJoin(["Centrum",   "Vrienden"]),               href: "Niveau3-WieWat.html?who=friends&what=hotel&sub=city" },
            { icon: "🎨",     title: _tagJoin(["Design",    "Nederland"]),              href: "Niveau3-WaarWat.html?what=hotel&where=netherlands&sub=design" },
            { icon: "👴",     title: _tagJoin(["Hotel",     "Kroatië", "Senioren"]),    href: LVL4("seniors", "hotel", "kroatie") },
            { icon: "🌴",     title: _tagJoin(["Resort",    "Familie"]),                href: "Niveau3-WieWat.html?who=families-kids&what=hotel&sub=resort" },
        ],
        camping: [
            { icon: "✨",     title: _tagJoin(["Glamping",        "Koppels"]),               href: "Niveau3-WieWat.html?who=couples&what=camping&sub=glamping" },
            { icon: "🍝",     title: _tagJoin(["Camping",         "Italië", "Familie"]),     href: LVL4("families-kids", "camping", "italie") },
            { icon: "🐕",     title: _tagJoin(["Hondvriendelijk", "Frankrijk"]),             href: "Niveau3-WaarWat.html?what=camping&where=frankrijk&sub=honden" },
            { icon: "🌲",     title: _tagJoin(["Natuur",          "Vrienden"]),              href: "Niveau3-WieWat.html?who=friends&what=camping&sub=natuur" },
            { icon: "🎠",     title: _tagJoin(["Kindercamping",   "Nederland"]),             href: "Niveau3-WaarWat.html?what=camping&where=netherlands&sub=kids" },
            { icon: "🏖️",     title: _tagJoin(["Aan zee",         "Familie"]),               href: "Niveau3-WieWat.html?who=families-kids&what=camping&sub=zee" },
            { icon: "⛵",     title: _tagJoin(["Glamping",        "Kroatië"]),                href: "Niveau3-WaarWat.html?what=camping&where=kroatie&sub=glamping" },
            { icon: "🏊",     title: _tagJoin(["Waterpark",       "Tieners"]),               href: "Niveau3-WieWat.html?who=families-teens&what=camping&sub=waterpark" },
            { icon: "🍺",     title: _tagJoin(["Camping",         "Duitsland", "Familie"]),  href: LVL4("families-kids", "camping", "duitsland") },
        ],
        "holiday-park": [
            { icon: "🏊",     title: _tagJoin(["Zwemparadijs",    "Familie"]),                  href: "Niveau3-WieWat.html?who=families-kids&what=holiday-park&sub=zwemparadijs" },
            { icon: "🇳🇱",     title: _tagJoin(["Vakantiepark",    "Nederland", "Familie"]),    href: LVL4("families-kids", "holiday-park", "netherlands") },
            { icon: "✨",     title: _tagJoin(["Luxe",            "Koppels"]),                  href: "Niveau3-WieWat.html?who=couples&what=holiday-park&sub=luxe" },
            { icon: "🎡",     title: _tagJoin(["Attractiepark",   "Tieners"]),                  href: "Niveau3-WieWat.html?who=families-teens&what=holiday-park&sub=attractiepark" },
            { icon: "👶",     title: _tagJoin(["Kindvriendelijk", "Duitsland"]),                href: "Niveau3-WaarWat.html?what=holiday-park&where=duitsland&sub=kids" },
            { icon: "🌲",     title: _tagJoin(["Natuur",          "Senioren"]),                 href: "Niveau3-WieWat.html?who=seniors&what=holiday-park&sub=natuur" },
            { icon: "🍫",     title: _tagJoin(["Vakantiepark",    "België", "Familie"]),       href: LVL4("families-kids", "holiday-park", "belgie") },
            { icon: "🎢",     title: _tagJoin(["Themaparken",     "Familie"]),                  href: "Niveau3-WieWat.html?who=families-kids&what=holiday-park&sub=themaparken" },
            { icon: "🗼",     title: _tagJoin(["Vakantiepark",    "Frankrijk", "Familie"]),    href: LVL4("families-kids", "holiday-park", "frankrijk") },
        ],
    };

    // Iedere item krijgt een emoji-icon links zodat de pills visueel
    // aansluiten op het bestaande "Populaire combinaties" blok.
    const HOME_PICKS = [
        {icon:"⛺", title:"Kamperen met kinderen", href:LVL3_WIEWAT("families-kids","camping")},
        {icon:"🐕", title:"Met je hond naar zee", href:"thema-met-je-hond-naar-zee.html"},
        {icon:"💆", title:"Wellness voor twee", href:LVL3_WIEWAT("couples","wellness")},
        {icon:"🌊", title:"Zwemparken voor tieners", href:LVL3_WIEWAT("families-teens","holiday-park")+"&sub=zwemparadijs"},
        {icon:"🏙️", title:"Een stadsweekend met vrienden", href:LVL3_WIEWAT("friends","city-trip")},
        {icon:"🛎️", title:"Een hotel voor senioren", href:LVL3_WIEWAT("seniors","hotel")},
        {icon:"🐾", title:"Kamperen met je hond", href:LVL3_WIEWAT("pets","camping")},
        {icon:"🚶", title:"Een hotel voor je soloreis", href:LVL3_WIEWAT("solo","hotel")}
    ];

    const TABS = [
        {
            id: "populair",
            label: "Populair",
            items: [
                { icon: "👨‍👩‍👧", title: "Gezin + Camping",                    sub: "Populaire combinatie", href: LVL3_WIEWAT("families-kids", "camping") },
                { icon: "👫",     title: "Vrienden + Weekendje weg",            sub: "Populaire combinatie", href: LVL3_WIEWAT("friends",        "city-trip") },
                { icon: "💑",     title: "Koppels + Wellness",                  sub: "Populaire combinatie", href: LVL3_WIEWAT("couples",        "wellness") },
                { icon: "👴",     title: "Senioren + Hotel",                    sub: "Populaire combinatie", href: LVL3_WIEWAT("seniors",        "hotel") },
                { icon: "🐕",     title: "Huisdier + Camping",                  sub: "Populaire combinatie", href: LVL3_WIEWAT("pets",           "camping") },
                { icon: "🌊",     title: "Gezinnen met tieners + Aquapark",     sub: "Populaire combinatie", href: LVL3_WIEWAT("families-teens", "camping") },
                { icon: "⛷️",     title: "Familie + Wintersport",               sub: "Populaire combinatie", href: LVL3_WIEWAT("families-kids",  "winter") },
                { icon: "🧗",     title: "Alleen reizend + Actief / Avontuur",  sub: "Populaire combinatie", href: LVL3_WIEWAT("solo",           "adventure-trip") },
            ],
        },
        {
            id: "reisgezelschap",
            label: "Reisgezelschap",
            items: [
                { icon: "🧑",     title: "Met tieners",        sub: "Reisgezelschap", href: NIVWIE("families-teens") },
                { icon: "💑",     title: "Als koppel",         sub: "Reisgezelschap", href: NIVWIE("couples") },
                { icon: "👫",     title: "Met vrienden",       sub: "Reisgezelschap", href: NIVWIE("friends") },
                { icon: "👨‍👩‍👧", title: "Met familie",        sub: "Reisgezelschap", href: NIVWIE("families-kids") },
                { icon: "🚶",     title: "Alleen reizend",     sub: "Reisgezelschap", href: NIVWIE("solo") },
                { icon: "🐕",     title: "Met huisdieren",     sub: "Reisgezelschap", href: NIVWIE("pets") },
                { icon: "👴",     title: "Met senioren",       sub: "Reisgezelschap", href: NIVWIE("seniors") },
                { icon: "👶",     title: "Met baby's",         sub: "Reisgezelschap", href: NIVWIE("families-babies") },
                { icon: "👧",     title: "Met jonge kinderen", sub: "Reisgezelschap", href: NIVWIE("families-kids") },
            ],
        },
        {
            id: "vakantietype",
            label: "Vakantietype",
            items: [
                // Iedere keuze landt op de NIEUWE Niveau 2 — Wat pagina
                // (eventueel met ?sub= voor refinements). Geen routing
                // meer naar de oude Niveau 1 hotels/campings/
                // vakantieparken landings — die zijn legacy.
                { icon: "⛺",     title: "Camping",       sub: "Vakantietype", href: NIVWAT("camping") },
                { icon: "🌴",     title: "Resort",        sub: "Vakantietype", href: NIVWAT_SUB("hotel", "resort") },
                { icon: "🏨",     title: "Hotel",         sub: "Vakantietype", href: NIVWAT("hotel") },
                { icon: "🎡",     title: "Vakantiepark",  sub: "Vakantietype", href: NIVWAT("holiday-park") },
                { icon: "✨",     title: "Glamping",      sub: "Vakantietype", href: NIVWAT("glamping") },
                { icon: "🌲",     title: "In de natuur",  sub: "Vakantietype", href: NIVWAT("adventure-trip") },
                { icon: "☀️",     title: "Zonvakantie",   sub: "Vakantietype", href: NIVWAT("sun") },
                { icon: "⛷️",     title: "Wintersport",   sub: "Vakantietype", href: NIVWAT("winter") },
            ],
        },
        {
            id: "bestemmingen",
            label: "Bestemmingen",
            items: [
                // Continenten + "aan zee" / "bergen" routen naar
                // Niveau2-Waar.html?region=<aggregaat> zodat de
                // destination als zichzelf gerendeerd wordt (Europa,
                // Azië, Bergen, Aan Zee) i.p.v. de generieke WHERE-
                // overzicht of een toevallig land.
                { icon: "🌍",     title: "Europa",       sub: "Bestemming", href: "Niveau2-Waar.html?region=europa" },
                { icon: "🌏",     title: "Azië",         sub: "Bestemming", href: "Niveau2-Waar.html?region=azie" },
                { icon: "🇳🇱",     title: "Nederland",    sub: "Bestemming", href: "Niveau2-Waar.html?where=netherlands" },
                { icon: "🦁",     title: "Afrika",       sub: "Bestemming", href: "Niveau2-Waar.html?region=afrika" },
                { icon: "🏖️",     title: "Aan zee",      sub: "Bestemming", href: "Niveau2-Waar.html?region=aan-zee" },
                { icon: "⛰️",     title: "In de bergen", sub: "Bestemming", href: "Niveau2-Waar.html?region=bergen" },
                { icon: "❄️",     title: "Scandinavië",  sub: "Bestemming", href: "Niveau2-Waar.html?region=scandinavie" },
            ],
        },
    ];

    // ============================================================
    //  DUAL-CONTEXT GENERATORS (Niveau 3 — twee actieve dimensies)
    // ============================================================
    //  Op een Niveau 3 pagina heeft de bezoeker al twee dimensies
    //  vastgelegd. De Inspiratie-tabs voegen de derde dimensie toe of
    //  swappen sub-refinements binnen de huidige WAT. Iedere URL
    //  preserveert de actieve context (geen verlies van who/what/sub
    //  bij doorklik). De Populair-tab is met de hand gemodelleerd in
    //  9-item-blokken zodat de combo's curated en non-redundant zijn.
    //
    //  Tab-volgorde voor dual-context (zie renderInspirationTabs):
    //    1. Populaire zoekcombinaties   ← primaire discovery
    //    2. Reisgezelschap              (of WAT, afhankelijk van mix)
    //    3. Bestemmingen
    //    4. Vakantietype
    //
    //  De Populair-items zijn opgebouwd als 3-3-3 mix:
    //    • 3× derde dimensie toevoegen (preserveert beide actieve)
    //    • 3× sub-variant binnen huidige WAT (alleen voor WAT-context)
    //    • 3× cross-pollination (drop één dimensie, voeg andere toe)
    //  Hierdoor blijft de tab interessant ook als de actieve combinatie
    //  weinig Niveau-4 alternatieven heeft.

    function _safeSubKeys(what) {
        const map = (typeof SITE_DATA !== 'undefined' && SITE_DATA.subLabels && SITE_DATA.subLabels[what]) || {};
        return Object.keys(map);
    }
    function _resolveSubLabelGlobal(what, sub) {
        if (typeof window !== 'undefined' && typeof window.safeSubLabel === 'function') return window.safeSubLabel(what, sub) || '';
        if (typeof DATA !== 'undefined' && typeof DATA.subLabel === 'function') return DATA.subLabel(what, sub) || '';
        return '';
    }
    function _whatIcon(what)  { return (typeof SITE_DATA !== 'undefined' && SITE_DATA.icons && SITE_DATA.icons[what]) || '📌'; }
    function _whoIcon(who)    { return (typeof SITE_DATA !== 'undefined' && SITE_DATA.icons && SITE_DATA.icons[who])  || '👤'; }
    function _destSuffixDual(whereKey, regionKey) {
        // Reuse the existing _destSuffix definition (see WAAR-context
        // generators above). This local copy is intentional — keeps
        // the dual-context generators self-contained for refactoring.
        if (regionKey && typeof DATA.region === 'function') {
            const def = DATA.region(regionKey);
            if (def) return ` ${def.preposition} ${def.label}`;
        }
        if (whereKey) return ` in ${DATA.label('where', whereKey)}`;
        return '';
    }
    function _subParam(sub) { return sub ? `&sub=${sub}` : ''; }

    // ---- WIE + WAT dual-context (Niveau 3 — WieWat) ----
    function populairForWieWatContext(who, whoLabel, what, whatLabel, sub, subLabel) {
        // Tag-style. Primary tag = sub (kort, bv. "Boutique") of WAT
        // ("Hotel"). 3-dim items gebruiken WIE-short. Voorbeeld:
        // "Boutique + Italië + Solo".
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const wS = tagWho(who);
        const sp = _subParam(sub);
        const N4    = (w) => `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${w}${sp}`;
        const N3R   = (r) => `Niveau3-WaarWat.html?what=${what}&region=${r}${sp}`;
        const N3SUB = (s) => `Niveau3-WieWat.html?who=${who}&what=${what}&sub=${s}`;
        // 3 sub-varianten binnen huidige WAT (verander sub, hou WIE)
        const subItems = _safeSubKeys(what).filter(k => k !== sub).slice(0, 3).map(k => {
            const t = tagSub(what, k);
            return t ? { icon: _whatIcon(what), title: _tagJoin([t, wS]), href: N3SUB(k) } : null;
        }).filter(Boolean);
        return [
            { icon: "🍝", title: _tagJoin([primary, "Italië",    wS]),  href: N4("italie") },
            { icon: "🗼", title: _tagJoin([primary, "Frankrijk", wS]),  href: N4("frankrijk") },
            { icon: "🇳🇱", title: _tagJoin([primary, "Nederland", wS]),  href: N4("netherlands") },
            { icon: "🥘", title: _tagJoin([primary, "Spanje",    wS]),  href: N4("spanje") },
            { icon: "🏖️", title: _tagJoin([primary, "Aan zee",   wS]),  href: N3R("aan-zee") },
            { icon: "⛰️", title: _tagJoin([primary, "Bergen",    wS]),  href: N3R("bergen") },
            ...subItems,
        ].slice(0, 9);
    }
    function reisgezelschapForWieWatContext(who, what, whatLabel, sub, subLabel) {
        // Tag-style: "<sub-of-WAT> + <WIE-fullLabel>". Excludes huidige WIE.
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const sp = _subParam(sub);
        const N3 = (otherWho) => `Niveau3-WieWat.html?who=${otherWho}&what=${what}${sp}`;
        const allWho = [
            { who: "couples",         icon: "💑",      lbl: "Koppels" },
            { who: "families-kids",   icon: "👨‍👩‍👧", lbl: "Gezinnen met kinderen" },
            { who: "families-teens",  icon: "🧑",      lbl: "Gezinnen met tieners" },
            { who: "families-babies", icon: "👶",      lbl: "Gezinnen met baby's" },
            { who: "friends",         icon: "👫",      lbl: "Vrienden" },
            { who: "seniors",         icon: "👴",      lbl: "Senioren" },
            { who: "solo",            icon: "🚶",      lbl: "Alleen reizend" },
            { who: "pets",            icon: "🐕",      lbl: "Met huisdier" },
        ].filter(w => w.who !== who);
        return allWho.slice(0, 9).map(w => ({
            icon: w.icon, title: _tagJoin([primary, w.lbl]), href: N3(w.who),
        }));
    }
    function bestemmingenForWieWatContext(who, whoLabel, what, sub, subLabel) {
        // Tag-style 3-dim: "<sub-of-WAT> + <Bestemming> + <WIE-short>"
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const wS = tagWho(who);
        const sp = _subParam(sub);
        const N4  = (w) => `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${w}${sp}`;
        const N3R = (r) => `Niveau3-WaarWat.html?what=${what}&region=${r}${sp}`;
        return [
            { icon: "🌍", title: _tagJoin([primary, "Europa",    wS]), href: N3R("europa") },
            { icon: "🍝", title: _tagJoin([primary, "Italië",    wS]), href: N4("italie") },
            { icon: "🗼", title: _tagJoin([primary, "Frankrijk", wS]), href: N4("frankrijk") },
            { icon: "🥘", title: _tagJoin([primary, "Spanje",    wS]), href: N4("spanje") },
            { icon: "🍺", title: _tagJoin([primary, "Duitsland", wS]), href: N4("duitsland") },
            { icon: "🇳🇱", title: _tagJoin([primary, "Nederland", wS]), href: N4("netherlands") },
            { icon: "⛵", title: _tagJoin([primary, "Kroatië",   wS]), href: N4("kroatie") },
            { icon: "🏖️", title: _tagJoin([primary, "Aan zee",   wS]), href: N3R("aan-zee") },
            { icon: "⛰️", title: _tagJoin([primary, "Bergen",    wS]), href: N3R("bergen") },
        ];
    }
    function vakantietypeForWieWatContext(who, whoLabel, what) {
        // Sub-varianten met huidige WIE preserved.
        // Tag-style: "<sub-tag> + <WIE-fullLabel>"
        const subs = (typeof SITE_DATA !== 'undefined' && SITE_DATA.subLabels && SITE_DATA.subLabels[what]) || null;
        const wL = whoLabel || tagWho(who);
        if (subs) {
            return Object.entries(subs).map(([k]) => {
                const t = tagSub(what, k);
                return {
                    icon: _whatIcon(what),
                    title: _tagJoin([t, wL]),
                    href: `Niveau3-WieWat.html?who=${who}&what=${what}&sub=${k}`,
                };
            }).slice(0, 9);
        }
        return vakantietypeForWieContext(who, whoLabel);
    }

    // ---- WAT + WAAR dual-context (Niveau 3 — WaarWat) ----
    function populairForWatWaarContext(what, whatLabel, sub, subLabel, whereKey, regionKey) {
        // Tag-style: primary tag = sub of WAT. 3-dim: "<primary> +
        // <Bestemming> + <WIE-short>". 2-dim sub-varianten:
        // "<sub-variant> + <Bestemming>". Cross-pollination drops
        // WAAR: "<primary> + <WIE-full>".
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const dest = tagWhere(whereKey, regionKey);
        const sp = _subParam(sub);
        const destParam = whereKey ? `where=${whereKey}` : `region=${regionKey}`;
        const N4   = (w) => whereKey
            ? `Niveau4-WieWatWaar.html?who=${w}&what=${what}&where=${whereKey}${sp}`
            : `Niveau3-WaarWat.html?who=${w}&what=${what}&region=${regionKey}${sp}`;
        const N3SUB = (s) => `Niveau3-WaarWat.html?what=${what}&${destParam}&sub=${s}`;
        const N3WIE = (w) => `Niveau3-WieWat.html?who=${w}&what=${what}${sp}`;
        const subItems = _safeSubKeys(what).filter(k => k !== sub).slice(0, 3).map(k => {
            const t = tagSub(what, k);
            return t ? { icon: _whatIcon(what), title: _tagJoin([t, dest]), href: N3SUB(k) } : null;
        }).filter(Boolean);
        return [
            { icon: "💑",      title: _tagJoin([primary, dest, "Koppels"]),     href: N4("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([primary, dest, "Familie"]),     href: N4("families-kids") },
            { icon: "👴",      title: _tagJoin([primary, dest, "Senioren"]),    href: N4("seniors") },
            ...subItems,
            { icon: "👫", title: _tagJoin([primary, "Vrienden"]),        href: N3WIE("friends") },
            { icon: "🚶", title: _tagJoin([primary, "Alleen reizend"]),  href: N3WIE("solo") },
            { icon: "🐕", title: _tagJoin([primary, "Met huisdier"]),    href: N3WIE("pets") },
        ].slice(0, 9);
    }
    function reisgezelschapForWatWaarContext(what, whatLabel, sub, subLabel, whereKey, regionKey) {
        // Tag-style 3-dim: "<primary> + <Bestemming> + <WIE-fullLabel>"
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const dest = tagWhere(whereKey, regionKey);
        const sp = _subParam(sub);
        const N4 = (w) => whereKey
            ? `Niveau4-WieWatWaar.html?who=${w}&what=${what}&where=${whereKey}${sp}`
            : `Niveau3-WaarWat.html?who=${w}&what=${what}&region=${regionKey}${sp}`;
        return [
            { icon: "💑",      title: _tagJoin([primary, dest, "Koppels"]),                    href: N4("couples") },
            { icon: "👨‍👩‍👧", title: _tagJoin([primary, dest, "Gezinnen met kinderen"]),     href: N4("families-kids") },
            { icon: "🧑",      title: _tagJoin([primary, dest, "Gezinnen met tieners"]),      href: N4("families-teens") },
            { icon: "👶",      title: _tagJoin([primary, dest, "Gezinnen met baby's"]),       href: N4("families-babies") },
            { icon: "👫",      title: _tagJoin([primary, dest, "Vrienden"]),                   href: N4("friends") },
            { icon: "👴",      title: _tagJoin([primary, dest, "Senioren"]),                   href: N4("seniors") },
            { icon: "🚶",      title: _tagJoin([primary, dest, "Alleen reizend"]),            href: N4("solo") },
            { icon: "🐕",      title: _tagJoin([primary, dest, "Met huisdier"]),              href: N4("pets") },
        ];
    }
    function bestemmingenForWatWaarContext(what, whatLabel, sub, subLabel, whereKey, regionKey) {
        // Tag-style: "<primary> + <Andere bestemming>"
        const primary = sub ? tagSub(what, sub) : tagWhat(what);
        const sp = _subParam(sub);
        const N3 = (w) => `Niveau3-WaarWat.html?what=${what}&where=${w}${sp}`;
        const N3R = (r) => `Niveau3-WaarWat.html?what=${what}&region=${r}${sp}`;
        const allWhere = [
            { key: "italie",      icon: "🍝",  label: "Italië" },
            { key: "frankrijk",   icon: "🗼",  label: "Frankrijk" },
            { key: "spanje",      icon: "🥘",  label: "Spanje" },
            { key: "duitsland",   icon: "🍺",  label: "Duitsland" },
            { key: "kroatie",     icon: "⛵",  label: "Kroatië" },
            { key: "netherlands", icon: "🇳🇱",  label: "Nederland" },
            { key: "belgie",      icon: "🍫",  label: "België" },
            { key: "portugal",    icon: "🏖️",  label: "Portugal" },
        ].filter(w => w.key !== whereKey).slice(0, 6);
        const regionItems = [
            { key: "europa",  icon: "🌍",  label: "Europa" },
            { key: "bergen",  icon: "⛰️",  label: "Bergen" },
            { key: "aan-zee", icon: "🏖️",  label: "Aan zee" },
        ].filter(r => r.key !== regionKey).slice(0, 3);
        return [
            ...allWhere.map(w => ({
                icon: w.icon, title: _tagJoin([primary, w.label]), href: N3(w.key),
            })),
            ...regionItems.map(r => ({
                icon: r.icon, title: _tagJoin([primary, r.label]), href: N3R(r.key),
            })),
        ].slice(0, 9);
    }
    function vakantietypeForWatWaarContext(what, whereKey, regionKey) {
        // Tag-style: "<sub-tag> + <Bestemming>"
        const subs = (typeof SITE_DATA !== 'undefined' && SITE_DATA.subLabels && SITE_DATA.subLabels[what]) || null;
        const dest = tagWhere(whereKey, regionKey);
        const destParam = whereKey ? `where=${whereKey}` : `region=${regionKey}`;
        if (subs) {
            return Object.entries(subs).map(([k]) => {
                const t = tagSub(what, k);
                return {
                    icon: _whatIcon(what),
                    title: _tagJoin([t, dest]),
                    href: `Niveau3-WaarWat.html?what=${what}&${destParam}&sub=${k}`,
                };
            }).slice(0, 9);
        }
        return vakantietypeForWaarContext(whereKey, regionKey);
    }

    // ---- WIE + WAAR dual-context (Niveau 3 — WieWaar) ----
    function populairForWieWaarContext(who, whoLabel, whereKey, regionKey) {
        // 3-dim items: "<WAT> + <Bestemming> + <WIE-short>".
        // 2-dim items (drop WIE): "<WAT> + <Bestemming>".
        const dest = tagWhere(whereKey, regionKey);
        const wS = tagWho(who);
        const destParam = whereKey ? `where=${whereKey}` : `region=${regionKey}`;
        const N4 = (what) => whereKey
            ? `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${whereKey}`
            : `Niveau3-WaarWat.html?who=${who}&what=${what}&region=${regionKey}`;
        const N3WAARWAT = (what) => `Niveau3-WaarWat.html?what=${what}&${destParam}`;
        return [
            { icon: "🏨", title: _tagJoin(["Hotel",        dest, wS]), href: N4("hotel") },
            { icon: "⛺", title: _tagJoin(["Camping",      dest, wS]), href: N4("camping") },
            { icon: "🎡", title: _tagJoin(["Vakantiepark", dest, wS]), href: N4("holiday-park") },
            { icon: "💆", title: _tagJoin(["Wellness",     dest, wS]), href: N4("wellness") },
            { icon: "✨", title: _tagJoin(["Glamping",     dest, wS]), href: N4("glamping") },
            { icon: "☀️", title: _tagJoin(["Zonvakantie",  dest, wS]), href: N4("sun") },
            { icon: "🏨", title: _tagJoin(["Hotel",        dest]),     href: N3WAARWAT("hotel") },
            { icon: "⛺", title: _tagJoin(["Camping",      dest]),     href: N3WAARWAT("camping") },
            { icon: "🎡", title: _tagJoin(["Vakantiepark", dest]),     href: N3WAARWAT("holiday-park") },
        ];
    }
    function reisgezelschapForWieWaarContext(who, whereKey, regionKey) {
        // Tag-style: "<Bestemming> + <Andere WIE-fullLabel>". Excludes huidige WIE.
        const N3 = (otherWho) => whereKey
            ? `Niveau3-WieWaar.html?who=${otherWho}&where=${whereKey}`
            : `Niveau3-WieWaar.html?who=${otherWho}&region=${regionKey}`;
        const dest = tagWhere(whereKey, regionKey);
        const all = [
            { who: "couples",         icon: "💑",      lbl: "Koppels" },
            { who: "families-kids",   icon: "👨‍👩‍👧", lbl: "Gezinnen met kinderen" },
            { who: "families-teens",  icon: "🧑",      lbl: "Gezinnen met tieners" },
            { who: "families-babies", icon: "👶",      lbl: "Gezinnen met baby's" },
            { who: "friends",         icon: "👫",      lbl: "Vrienden" },
            { who: "seniors",         icon: "👴",      lbl: "Senioren" },
            { who: "solo",            icon: "🚶",      lbl: "Alleen reizend" },
            { who: "pets",            icon: "🐕",      lbl: "Met huisdier" },
        ].filter(w => w.who !== who);
        return all.slice(0, 9).map(w => ({
            icon: w.icon, title: _tagJoin([dest, w.lbl]), href: N3(w.who),
        }));
    }
    function bestemmingenForWieWaarContext(who, whoLabel, whereKey, regionKey) {
        // Tag-style: "<Andere bestemming> + <WIE-fullLabel>"
        const wL = whoLabel || tagWho(who);
        const N3W = (w)  => `Niveau3-WieWaar.html?who=${who}&where=${w}`;
        const N3R = (r)  => `Niveau3-WieWaar.html?who=${who}&region=${r}`;
        const allWhere = [
            { key: "italie",      icon: "🍝",  label: "Italië" },
            { key: "frankrijk",   icon: "🗼",  label: "Frankrijk" },
            { key: "spanje",      icon: "🥘",  label: "Spanje" },
            { key: "duitsland",   icon: "🍺",  label: "Duitsland" },
            { key: "kroatie",     icon: "⛵",  label: "Kroatië" },
            { key: "netherlands", icon: "🇳🇱",  label: "Nederland" },
        ].filter(w => w.key !== whereKey).slice(0, 6);
        const regionItems = [
            { key: "europa",  icon: "🌍",  label: "Europa" },
            { key: "bergen",  icon: "⛰️",  label: "Bergen" },
            { key: "aan-zee", icon: "🏖️",  label: "Aan zee" },
        ].filter(r => r.key !== regionKey).slice(0, 3);
        return [
            ...allWhere.map(w => ({
                icon: w.icon, title: _tagJoin([w.label, wL]), href: N3W(w.key),
            })),
            ...regionItems.map(r => ({
                icon: r.icon, title: _tagJoin([r.label, wL]), href: N3R(r.key),
            })),
        ].slice(0, 9);
    }
    function vakantietypeForWieWaarContext(who, whoLabel, whereKey, regionKey) {
        // Tag-style 3-dim: "<WAT> + <Bestemming> + <WIE-fullLabel>"
        const wL = whoLabel || tagWho(who);
        const dest = tagWhere(whereKey, regionKey);
        const N4 = (what) => whereKey
            ? `Niveau4-WieWatWaar.html?who=${who}&what=${what}&where=${whereKey}`
            : `Niveau3-WaarWat.html?who=${who}&what=${what}&region=${regionKey}`;
        return [
            { icon: "🏨", title: _tagJoin(["Hotel",        dest, wL]), href: N4("hotel") },
            { icon: "⛺", title: _tagJoin(["Camping",      dest, wL]), href: N4("camping") },
            { icon: "🎡", title: _tagJoin(["Vakantiepark", dest, wL]), href: N4("holiday-park") },
            { icon: "✨", title: _tagJoin(["Glamping",     dest, wL]), href: N4("glamping") },
            { icon: "💆", title: _tagJoin(["Wellness",     dest, wL]), href: N4("wellness") },
            { icon: "☀️", title: _tagJoin(["Zonvakantie",  dest, wL]), href: N4("sun") },
            { icon: "⛷️", title: _tagJoin(["Wintersport",  dest, wL]), href: N4("winter") },
            { icon: "🧗", title: _tagJoin(["Avontuur",     dest, wL]), href: N4("adventure-trip") },
            { icon: "🏙️", title: _tagJoin(["Citytrip",     dest, wL]), href: N4("city-trip") },
        ];
    }

    function escapeHTML(s) {
        return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    }

    function renderInspirationTabs(containerId, options) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const opts = options || {};
        // ---- CONTEXT RESOLUTION ----
        // Tot drie dimensies tegelijk ondersteund (Niveau 2 + Niveau 3).
        // Iedere dimensie wordt los geresolved — er is GEEN auto-nulling
        // van WIE/WAAR wanneer WAT óók aanwezig is, want Niveau 3
        // pagina's hebben juist meerdere dimensies tegelijk.
        //
        // De dispatchers detecteren single-context vs dual-context op
        // basis van de gecombineerde booleans (isDualWieWat etc.).
        const contextWhat   = opts.contextWhat   || null;
        const contextWho    = opts.contextWho    || null;
        const contextWhere  = opts.contextWhere  || null;
        const contextRegion = opts.contextRegion || null;

        // Booleans voor single- en dual-context scenario's.
        const hasContextWat  = !!contextWhat;
        const hasContextWie  = !!contextWho;
        const hasContextWaar = !!contextWhere || !!contextRegion;

        // Dual-context = Niveau 3 (precies 2 dimensies aan). Drie 3-
        // way combinaties; ene uitsluitend, dus mutex via && !...
        const isDualWieWat   = hasContextWie  && hasContextWat  && !hasContextWaar;
        const isDualWatWaar  = hasContextWat  && hasContextWaar && !hasContextWie;
        const isDualWieWaar  = hasContextWie  && hasContextWaar && !hasContextWat;
        const isDual         = isDualWieWat || isDualWatWaar || isDualWieWaar;

        // Single-context = Niveau 2 (exact 1 dimensie aan).
        const isSingleWat  = hasContextWat  && !hasContextWie  && !hasContextWaar;
        const isSingleWie  = hasContextWie  && !hasContextWat  && !hasContextWaar;
        const isSingleWaar = hasContextWaar && !hasContextWat  && !hasContextWie;

        // Labels die hieronder door alle generators worden gebruikt.
        const contextWhoLabel    = contextWho   ? DATA.label('who', contextWho)        : '';
        const contextWhatLabel   = contextWhat  ? DATA.label('what', contextWhat)      : '';
        const contextWhereLabel  = contextWhere ? DATA.label('where', contextWhere)    : '';
        const contextRegionLabel = contextRegion ? DATA.regionDisplayName(contextRegion) : '';
        // contextSub = sub-niveau binnen contextWhat (bijv. 'wellness',
        // 'boutique', 'glamping'). Wanneer gezet, regenereren we
        // Reisgezelschap / Bestemmingen / Populair zodat de
        // sub-context behouden blijft in álle URL's en titels.
        //
        // We gebruiken window.safeSubLabel (uit sub-context.js) i.p.v.
        // DATA.subLabel direct. safeSubLabel valt namelijk terug op een
        // inline labelmap wanneer een browser-cache nog een oude
        // site-data.js heeft zonder SITE_DATA.subLabels. Zonder die
        // fallback zou een verouderde site-data.js de sub-context-
        // detectie laten falen — contextSub zou null worden en het
        // blok zou degeneren naar generieke WAT-combinaties (bijv.
        // "Wellness hotels voor koppels" op een Boutique Hotels
        // pagina). Bewuste defensieve programmering.
        const _resolveSubLabel = (typeof window !== 'undefined' && typeof window.safeSubLabel === 'function')
            ? window.safeSubLabel
            : (typeof DATA !== 'undefined' && typeof DATA.subLabel === 'function'
                ? DATA.subLabel.bind(DATA)
                : function () { return ''; });
        const _resolvedSubLabel = (contextWhat && opts.contextSub)
            ? _resolveSubLabel(contextWhat, opts.contextSub)
            : '';
        const contextSub = (contextWhat && opts.contextSub && _resolvedSubLabel)
            ? opts.contextSub
            : null;
        const contextSubLabel = _resolvedSubLabel || '';
        // Diagnostic: zie in DevTools direct of de sub-context goed
        // wordt herkend ("contextSub: 'boutique'" / contextSubLabel:
        // 'Boutique Hotels'). Bij null is dat het smoking gun voor
        // een stale fallback-bug.
        console.log('[inspiration-tabs]', {
            contextWhat,
            inputContextSub: opts.contextSub,
            contextSub,
            contextSubLabel,
            contextWho,
            contextWhere,
            contextRegion,
            resolverUsed: (typeof window !== 'undefined' && typeof window.safeSubLabel === 'function') ? 'safeSubLabel' : 'DATA.subLabel',
        });

        // Tab-volgorde + label-override per context.
        //   • Niveau 3 dual-context (WIE+WAT / WAT+WAAR / WIE+WAAR):
        //     Populaire zoekcombinaties EERST → primaire discovery
        //     ("Boutique Hotels voor solo in Italië"). Dan Reisgezel-
        //     schap / Bestemmingen / Vakantietype voor verdieping.
        //   • Niveau 2 — Wat (single WAT-context): Vakantietype eerst
        //     (sub-refinements), dán Reisgezelschap / Bestemmingen /
        //     Populair.
        //   • Niveau 2 — Wie: Reisgezelschap weg (al gekozen). Tabs:
        //     Vakantietype / Bestemmingen / Populair.
        //   • Niveau 2 — Waar: Bestemmingen weg (al gekozen). Tabs:
        //     Vakantietype / Reisgezelschap / Populair.
        //   • Homepage (geen context): standaard 4 tabs.
        //
        // Populair-tab krijgt op iedere context-pagina de label
        // "Populaire zoekcombinaties" om duidelijk te maken dat het
        // combinatorische verfijningen zijn van de huidige context.
        let orderedTabIds;
        if (isDual) {
            // Start met de dimensie die nog ontbreekt.
            const next=isDualWieWat?"bestemmingen":isDualWatWaar?"reisgezelschap":"vakantietype";
            orderedTabIds = [next,...["populair","reisgezelschap","bestemmingen","vakantietype"].filter(id=>id!==next)];
        } else if (isSingleWat && contextSub) {
            // Niveau 2 — Wat met sub (bv. Boutique Hotels, Glamping,
            // Kindercampings): zelfde discovery-driven volgorde als
            // Niveau 3. Vakantietype gaat naar achteren — de bezoeker
            // heeft de sub al gekozen, dus refinement-tab is minder
            // primair dan combinatie-exploration.
            orderedTabIds = ["populair", "reisgezelschap", "bestemmingen", "vakantietype"];
        } else if (isSingleWat && !WHAT_REFINEMENTS[contextWhat]) {
            // Niveau 2 — Wat voor "leaf"-categorieën (sun / winter /
            // glamping / wellness / adventure-trip / city-trip):
            // geen sub-refinements beschikbaar, dus Vakantietype-tab is
            // niet een refinement-keuze maar een cross-suggestion naar
            // andere WAT-types. Populair-first voelt dan
            // discovery-driven, net als op subtype-pagina's.
            orderedTabIds = ["populair", "reisgezelschap", "bestemmingen", "vakantietype"];
        } else if (isSingleWat) {
            // Niveau 2 — Wat met sub-refinements (Alle hotels / Alle
            // campings / Alle vakantieparken): Vakantietype eerst zodat
            // de bezoeker direct naar een sub kan verfijnen.
            orderedTabIds = ["reisgezelschap", "bestemmingen", "populair", "vakantietype"];
        } else if (isSingleWie) {
            orderedTabIds = ["vakantietype", "bestemmingen", "populair"];
        } else if (isSingleWaar) {
            orderedTabIds = ["vakantietype", "reisgezelschap", "populair"];
        } else {
            orderedTabIds = TABS.map(t => t.id);
        }
        const hasAnyContext = hasContextWat || hasContextWie || hasContextWaar;
        const contextual = opts.contextualLayout === true && hasAnyContext;
        const base = {who:contextWho,what:contextWhat,where:contextWhere,region:contextRegion,sub:contextSub};
        const exactMatches = q => DATA.filterWithSub({...q,exactSub:true});
        const geoRegions = new Set(['europa','azie','afrika','scandinavie']);
        function isGeographicDestination(target) {
            const where=target.searchParams.get('where'), region=target.searchParams.get('region');
            return where ? Object.hasOwn(SITE_DATA.labels.countries,where)||Object.hasOwn(SITE_DATA.labels.whereNL,where)
                : geoRegions.has(region);
        }
        function validChoices(id, input) {
            const seen=new Set(), ready=[];
            for(const it of input){
                if(!it?.href)continue;
                const target=new URL(it.href,location.href);
                if(id==='bestemmingen'&&!isGeographicDestination(target))continue;
                if(!/^Niveau[234]-/.test(target.pathname.split('/').pop()))continue;
                const q={...base};
                if(id==='populair') {
                    if(['who','what','sub'].some(k=>base[k]&&target.searchParams.get(k)&&target.searchParams.get(k)!==base[k]))continue;
                    if(base.where&&(target.searchParams.has('region')||(target.searchParams.has('where')&&target.searchParams.get('where')!==base.where)))continue;
                    if(base.region&&(target.searchParams.has('where')||(target.searchParams.has('region')&&target.searchParams.get('region')!==base.region)))continue;
                }
                for(const k of ['who','what','where','region','sub']) if(target.searchParams.get(k))q[k]=target.searchParams.get(k);
                if(target.searchParams.has('where'))q.region=null;
                if(target.searchParams.has('region'))q.where=null;
                if(target.searchParams.has('what') && q.what!==base.what && !target.searchParams.has('sub'))q.sub=null;
                if(id==='vakantietype' && target.searchParams.has('what')&&!target.searchParams.has('sub'))q.sub=null;
                const matching=exactMatches(q);
                if(!matching.some(a=>a.photo)) continue;
                if(['who','what','where','region','sub'].every(k=>(q[k]||null)===(base[k]||null)))continue;
                const fields=Object.entries(q).filter(([,v])=>v);
                const dest=q.where||q.region;
                let path=q.who&&q.what&&dest?'Niveau4-WieWatWaar.html':q.who&&q.what?'Niveau3-WieWat.html':q.who&&dest?'Niveau3-WieWaar.html':q.what&&dest?'Niveau3-WaarWat.html':q.who?'Niveau2-Wie.html':q.what?'Niveau2-Wat.html':'Niveau2-Waar.html';
                const href=path+'?'+new URLSearchParams(fields).toString();
                if(seen.has(href))continue;
                seen.add(href);
                ready.push({...it,href,coverage:matching.length});
            }
            return ready;
        }
        function contextOptions(id) {
            if(id==='populair'){
                if (hasContextWat&&hasContextWie&&hasContextWaar) return exactMatches(base).filter(a=>a.photo).slice(0,8).map(a=>({icon:'⌂',title:a.name,href:USCatalog.detail(a),escaped:true}));
                const ids=isSingleWie?['vakantietype','bestemmingen']:isSingleWaar?['vakantietype','reisgezelschap']:['bestemmingen','reisgezelschap','vakantietype'];
                return validChoices(id,ids.flatMap(fallbackOptions)).sort((a,b)=>b.coverage-a.coverage);
            }
            return validChoices(id,fallbackOptions(id));
        }
        function fallbackOptions(id) {
            if(id==='reisgezelschap')return DATA.who().filter(([k])=>k!==base.who).map(([k,t])=>({icon:DATA.icon(k),title:t,href:NIVWIE(k)}));
            if(id==='vakantietype')return [...(WHAT_REFINEMENTS[base.what]||[]),...DATA.what().filter(([k])=>k!==base.what).map(([k,t])=>({icon:DATA.icon(k),title:t,href:NIVWAT(k)}))];
            if(id==='bestemmingen')return [
                ...DATA.countries(),...DATA.whereNL()
            ].filter(([k])=>k!==base.where).map(([k,t])=>({icon:DATA.icon(k),title:t,href:NIVWAAR(k)})).concat(
                Object.entries(SITE_DATA.labels.regions).filter(([k])=>k!==base.region&&(id!=='bestemmingen'||geoRegions.has(k))).map(([k,r])=>({icon:'⌂',title:r.displayName||r.label,href:'Niveau2-Waar.html?region='+encodeURIComponent(k)}))
            );
            return [];
        }
        const themeChoices=contextual&&!(hasContextWat&&hasContextWie&&hasContextWaar)?window.USDiscover?.inspirationChoices(base)||[]:[];
        if(themeChoices.length)orderedTabIds.push('themas');
        const TAB_LABEL_OVERRIDES = hasAnyContext
            ? { populair: "Populaire zoekcombinaties", themas:"Thema’s" }
            : {};
        function tabsInOrder() {
            return orderedTabIds.map(id => {
                const base = TABS.find(t => t.id === id) || { id, label: id };
                const label = contextual && id==="populair" ? "Populair" : (TAB_LABEL_OVERRIDES[id] || base.label);
                return Object.assign({}, base, { label });
            });
        }

        let activeTab = orderedTabIds[0];
        
        const compactHome = opts.compactHome === true && !hasAnyContext;
        const compact = compactHome || contextual;
        function visibleChoices(){
            if(activeTab==='themas')return themeChoices;
            const options=itemsForCurrentTab();
            const legacy=activeTab==='bestemmingen'
                ? options.filter(it=>isGeographicDestination(new URL(it.href,location.href)))
                : options;
            if(!contextual) {
                if(hasAnyContext||activeTab!=='bestemmingen')return legacy;
                const visible=legacy.filter(it=>{
                    const q=new URL(it.href,location.href).searchParams;
                    return exactMatches({where:q.get('where'),region:q.get('region')}).some(a=>a.photo);
                });
                const known=new Set(visible.map(it=>new URL(it.href,location.href).searchParams.get('where')));
                const countries=DATA.countries().filter(([where])=>!known.has(where)&&exactMatches({where}).length)
                    .map(([where,title])=>({icon:DATA.icon(where),title,href:NIVWAAR(where)}));
                return [...visible,...countries];
            }
            if(hasContextWat&&hasContextWie&&hasContextWaar)return contextOptions(activeTab);
            const fits=validChoices(activeTab,legacy);
            const seen=new Set(fits.map(x=>x.href));
            const supplementary=contextOptions(activeTab).filter(x=>!seen.has(x.href));
            const merged=[...(activeTab==='populair'?themeChoices.slice(0,2).map(t=>({...t,theme:true})):[]),...fits,...supplementary];
            return merged.slice(0, activeTab==='populair' ? 12 : 10);
        }

        function tabsHTML() {
            return tabsInOrder().map(t => `
                <button type="button"
                        class="it-tab${t.id === activeTab ? ' active' : ''}"
                        data-it-tab="${t.id}"
                        role="tab"
                        aria-selected="${t.id === activeTab}">${escapeHTML(t.label)}</button>
            `).join("");
        }

        function itemsForCurrentTab() {
            const tab = TABS.find(t => t.id === activeTab) || TABS[0];

            // ---- NIVEAU 3 DUAL-CONTEXT ----
            // Twee dimensies actief — Populair toont curated 9-item
            // combo's met derde dimensie of sub-twist; overige tabs
            // preserveren beide actieve dimensies in elke URL.
            if (isDualWieWat) {
                if (activeTab === "populair")       return populairForWieWatContext(contextWho, contextWhoLabel, contextWhat, contextWhatLabel, contextSub, contextSubLabel);
                if (activeTab === "reisgezelschap") return reisgezelschapForWieWatContext(contextWho, contextWhat, contextWhatLabel, contextSub, contextSubLabel);
                if (activeTab === "bestemmingen")   return bestemmingenForWieWatContext(contextWho, contextWhoLabel, contextWhat, contextSub, contextSubLabel);
                if (activeTab === "vakantietype")   return vakantietypeForWieWatContext(contextWho, contextWhoLabel, contextWhat);
                return tab.items;
            }
            if (isDualWatWaar) {
                if (activeTab === "populair")       return populairForWatWaarContext(contextWhat, contextWhatLabel, contextSub, contextSubLabel, contextWhere, contextRegion);
                if (activeTab === "reisgezelschap") return reisgezelschapForWatWaarContext(contextWhat, contextWhatLabel, contextSub, contextSubLabel, contextWhere, contextRegion);
                if (activeTab === "bestemmingen")   return bestemmingenForWatWaarContext(contextWhat, contextWhatLabel, contextSub, contextSubLabel, contextWhere, contextRegion);
                if (activeTab === "vakantietype")   return vakantietypeForWatWaarContext(contextWhat, contextWhere, contextRegion);
                return tab.items;
            }
            if (isDualWieWaar) {
                if (activeTab === "populair")       return populairForWieWaarContext(contextWho, contextWhoLabel, contextWhere, contextRegion);
                if (activeTab === "reisgezelschap") return reisgezelschapForWieWaarContext(contextWho, contextWhere, contextRegion);
                if (activeTab === "bestemmingen")   return bestemmingenForWieWaarContext(contextWho, contextWhoLabel, contextWhere, contextRegion);
                if (activeTab === "vakantietype")   return vakantietypeForWieWaarContext(contextWho, contextWhoLabel, contextWhere, contextRegion);
                return tab.items;
            }

            // ---- NIVEAU 2 SINGLE-CONTEXT ----
            if (isSingleWie) {
                if (activeTab === "vakantietype") return vakantietypeForWieContext(contextWho, contextWhoLabel);
                if (activeTab === "bestemmingen") return bestemmingenForWieContext(contextWho, contextWhoLabel);
                if (activeTab === "populair")     return populairForWieContext(contextWho, contextWhoLabel);
                return tab.items;
            }
            if (isSingleWaar) {
                if (activeTab === "vakantietype")  return vakantietypeForWaarContext(contextWhere, contextRegion);
                if (activeTab === "reisgezelschap") return reisgezelschapForWaarContext(contextWhere, contextRegion);
                if (activeTab === "populair")      return populairForWaarContext(contextWhere, contextRegion);
                return tab.items;
            }
            if (isSingleWat) {
                // WAT-SUB-CONTEXT (bijv. "Wellness Hotels"): álle
                // dynamische tabs preserveren het sub-niveau in label
                // én URL. Vakantietype blijft de refinement-lijst
                // tonen zodat de gebruiker naar een andere sub kan
                // overstappen.
                if (contextSub) {
                    if (activeTab === "populair")       return populairForSubContext(contextWhat, contextSub, contextSubLabel);
                    if (activeTab === "reisgezelschap") return reisgezelschapForSubContext(contextWhat, contextSub, contextSubLabel);
                    if (activeTab === "bestemmingen")   return bestemmingenForSubContext(contextWhat, contextSub, contextSubLabel);
                    if (activeTab === "vakantietype" && WHAT_REFINEMENTS[contextWhat]) return WHAT_REFINEMENTS[contextWhat];
                    return tab.items;
                }
                // WAT-CONTEXT zonder sub.
                //   Hotel / Camping / Vakantiepark → curated WAT-maps.
                //   Andere WAT-keys (sun / winter / glamping / wellness /
                //   adventure-trip / city-trip) → generieke generators
                //   zodat ze nooit meer terugvallen op de homepage
                //   default tab-items.
                if (activeTab === "populair") {
                    return POPULAIR_BY_WAT[contextWhat]     || genericPopulairForWat(contextWhat, contextWhatLabel);
                }
                if (activeTab === "vakantietype") {
                    return WHAT_REFINEMENTS[contextWhat]    || genericVakantietypeForWat(contextWhat);
                }
                if (activeTab === "bestemmingen") {
                    return BESTEMMINGEN_BY_WAT[contextWhat] || bestemmingenForWat(contextWhat);
                }
                if (activeTab === "reisgezelschap") {
                    return REISGEZELSCHAP_BY_WAT[contextWhat] || reisgezelschapForWat(contextWhat);
                }
                return tab.items;
            }

            // De compacte aanbevelingen gelden alleen op de homepage.
            if (compactHome && activeTab === "populair") return HOME_PICKS;
            return tab.items;
        }

        const audiencePhrases = {
            'families-kids':'met kinderen', 'families-babies':'met baby’s en peuters',
            'families-teens':'met tieners', couples:'voor twee', friends:'met vrienden',
            seniors:'voor senioren', solo:'voor je soloreis', pets:'met je hond'
        };
        const typePhrases = {
            camping:'Kamperen', glamping:'Glamping', hotel:'Een hotel', 'holiday-park':'Vakantieparken',
            wellness:'Wellness', 'city-trip':'Een stadsweekend', 'adventure-trip':'Actief op vakantie',
            sun:'Een zonvakantie', winter:'Wintersport'
        };
        const subtypePhrases = {
            'camping:waterpark':'Campings met aquapark', 'camping:kids':'Kindercampings',
            'camping:zee':'Kamperen aan zee', 'holiday-park:zwemparadijs':'Zwemparken',
            'hotel:budget':'Budgethotels', 'hotel:boutique':'Boetiekhotels', 'hotel:design':'Designhotels',
            'hotel:wellness':'Wellnesshotels', 'hotel:city':'Hotels in de stad'
        };
        function choiceTitle(item){
            if(activeTab==='themas'||item.theme)return item.title;
            if(!contextual && !item.title.includes('+')) return item.title;
            const p=new URL(item.href,location.href).searchParams;
            const who=p.get('who'),what=p.get('what'),sub=p.get('sub'),where=p.get('where'),region=p.get('region');
            const trip=(sub&&(subtypePhrases[what+':'+sub]||DATA.subLabel(what,sub)))||typePhrases[what]||DATA.label('what',what)||'Op vakantie';
            const audience=audiencePhrases[who]||'';
            const dest=_destSuffix(where,region).trim();
            const lower=s=>s?s[0].toLocaleLowerCase('nl-NL')+s.slice(1):'';
            const upper=s=>s?s[0].toLocaleUpperCase('nl-NL')+s.slice(1):'';
            if(activeTab==='reisgezelschap' && contextWhat && (contextWhere||contextRegion)) return upper(audience||trip);
            if(activeTab==='bestemmingen' && contextWho && contextWhat) return upper(dest||trip);
            if(activeTab==='vakantietype' && contextWho && (contextWhere||contextRegion)) return trip;
            if(what&&who&&where) return trip+' '+audience+' '+dest;
            if(what&&who) return trip+' '+audience+(dest?' '+dest:'');
            if(what&&dest) return trip+' '+dest;
            if(who&&dest) return 'Op vakantie '+audience+' '+dest;
            if(who) return upper(audience);
            if(dest) return upper(dest);
            return what?trip:lower(item.title).replace(/\s*\+\s*/g,' · ');
        }

        const placeTypes={camping:'campings', hotel:'hotels', 'holiday-park':'vakantieparken',
            glamping:'glampingverblijven', wellness:'wellnessverblijven', 'city-trip':'stedentrips',
            'adventure-trip':'actieve vakanties', sun:'zonvakanties', winter:'wintersportverblijven'};
        const specificTypes={'camping:zee':'campings aan zee','camping:waterpark':'campings met aquapark',
            'camping:natuur':'natuurcampings','camping:glamping':'glampingverblijven',
            'camping:honden':'hondvriendelijke campings','camping:kids':'kindercampings',
            'holiday-park:zwemparadijs':'vakantieparken met zwemparadijs',
            'hotel:boutique':'boetiekhotels','hotel:wellness':'wellnesshotels','hotel:budget':'budgethotels'};
        const lc=s=>s?s[0].toLocaleLowerCase('nl-NL')+s.slice(1):'';
        const uc=s=>s?s[0].toLocaleUpperCase('nl-NL')+s.slice(1):'';
        const simple=s=>s.toLocaleLowerCase('nl-NL').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
        function descriptionFor(q){
            return {
                type:q.what?((q.sub&&(specificTypes[q.what+':'+q.sub]||lc(DATA.subLabel(q.what,q.sub)||'')))||placeTypes[q.what]||lc(DATA.label('what',q.what)||'verblijven')):'',
                who:audiencePhrases[q.who]||(q.who?lc(DATA.label('who',q.who)||''):''),
                place:_destSuffix(q.where,q.region).trim()
            };
        }
        function contextIntro() {
            if(!hasAnyContext)return '<p class="it-photo-intro">Kies wat je leuk vindt en ontdek bijpassende verblijven.</p>';
            const {type,who,place}=descriptionFor(base);
            const current=[type||'vakanties',who,place].filter(Boolean).join(' ');
            return '<p class="it-photo-intro it-choice-context">Je bekijkt <strong>'+escapeHTML(current)+'</strong>. Op de kaarten zie je welke combinatie je opent.</p>';
        }
        function choiceContext(it,title) {
            if(!hasAnyContext)return '';
            const target=new URL(it.href,location.href);
            if(!/^(?:Niveau[234]-|thema(?:[.-]|$))/i.test(target.pathname.split('/').pop()))return '';
            const p=target.searchParams,q=Object.fromEntries(['who','what','sub','where','region'].map(k=>[k,p.get(k)]));
            if([q.what,q.who,q.where||q.region].filter(Boolean).length<2)return '';
            const {type,who,place}=descriptionFor(q), t=simple(title);
            const present=v=>!!v&&t.includes(simple(v));
            const typeShown=present(type)||(!q.sub&&present(typePhrases[q.what]));
            const whoShown=present(who);
            const placeShown=present(place)||present(tagWhere(q.where,q.region));
            return uc([typeShown?'':type,whoShown?'':who,placeShown?'':place].filter(Boolean).join(' '));
        }
        // Kaartbeeld is uitsluitend presentatie: dezelfde keuzes, teksten en links.
        const photoKeywords={
            winter:/sneeuw|ski|piste|winter/i, camping:/\btent\b|kampeer|camping|plaatsen/i,
            water:/waterglijbaan|waterpark|aquapark|aqua mundo|glijbanen bij aqua/i,
            wellness:/spa|therm|wellness|baden/i, zee:/strand|zee|duin|kust/i,
            stad:/oude stad|stadsplein|stad|uitzicht|rotterdam|dublin/i,
            glamping:/safaritent|yurt|lodge|glamping/i, natuur:/bos|meer|bergen|natuur|wandel/i,
            boutique:/boutique|boetiek|design|interieur|kamer|stijlvol/i,
            park:/vakantie(park|huis)|bungalow|cottage|parklandschap|verblijven/i,
            hotel:/hotel|receptie|hotelkamer|lobby|resort/i, resort:/resort|palmbomen|zwembad/i,
            baby:/peuterbad|baby|peuter|waterspeel/i, attractie:/pretpark|achtbaan|attractie|efteling/i
        };
        // Redactionele sfeerbeelden tonen de activiteit of reisgroep, niet een specifiek verblijf.
        const scenePhotos={
            gezin:['inspiratie-gezin.webp','rakhmat suwandi / Pexels','https://www.pexels.com/photo/family-camping-trip-with-children-outdoors-35840887/'],
            wellness:['inspiratie-wellness.webp','Andrea Piacquadio / Pexels','https://www.pexels.com/photo/couple-in-a-hot-tub-3851247/'],
            vrienden:['inspiratie-vrienden.webp','William Fortunato / Pexels','https://www.pexels.com/photo/positive-multiethnic-friends-walking-on-sidewalk-6140650/'],
            hond:['inspiratie-hond-strand.webp','Alexey Demidov / Pexels','https://www.pexels.com/photo/a-dog-on-the-sand-10429343/'],
            kamperenhond:['inspiratie-kamperen-hond.webp','Eddy Billard / Unsplash','https://unsplash.com/photos/long-coated-white-dog-near-teal-dome-tent-AI_UTNl6HlE']
        };
        function sceneFor(q,themeKey) {
            if(q.where||q.region) return null;
            if(themeKey==='hond' && !q.sub) return scenePhotos.hond;
            if(q.sub && !(q.what==='hotel'&&q.sub==='wellness')) return null;
            if(q.who==='pets' && q.what==='camping') return scenePhotos.kamperenhond;
            if(q.who==='families-kids' && q.what==='camping') return scenePhotos.gezin;
            if(q.who==='couples' && (q.what==='wellness'||q.sub==='wellness')) return scenePhotos.wellness;
            if(q.who==='friends' && q.what==='city-trip') return scenePhotos.vrienden;
            return null;
        }

        // Bepaal wat de kaart toevoegt. Bij ‘Reisgezelschap’ staat het gezelschap
        // in beeld, bij ‘Vakantietype’ het verblijf/de activiteit en bij
        // ‘Bestemmingen’ een foto die daadwerkelijk in de getoonde regio ligt.
        const newScenes={"tieners": ["inspiratie-v4-tieners.webp", "Ron Lach / Pexels", "https://www.pexels.com/photo/group-of-teenagers-walking-together-10484503/"], "senioren": ["inspiratie-v4-senioren.webp", "Zeeshaan Shabbir / Pexels", "https://www.pexels.com/photo/elderly-couple-walking-on-sidewalk-13778902/"], "baby": ["inspiratie-v4-baby.webp", "Pexels", "https://www.pexels.com/photo/photo-of-a-woman-looking-her-baby-1007773/"], "koppel": ["inspiratie-v4-koppel.webp", "Filip Rankovic Grobgaard / Pexels", "https://www.pexels.com/photo/couple-holding-hands-and-walking-on-beach-27139657/"], "familie": ["inspiratie-v4-familie.webp", "Pexels", "https://www.pexels.com/photo/a-family-walking-together-on-a-boardwalk-8575942/"], "ski": ["inspiratie-v4-ski.webp", "Hayk Paytyan / Pexels", "https://www.pexels.com/photo/skiing-on-snowy-mountain-slope-outdoors-30584874/"], "solo": ["inspiratie-v4-solo.webp", "Pexels", "https://www.pexels.com/photo/woman-waiting-at-airport-terminal-with-suitcase-32176084/"], "huisdieren": ["inspiratie-v4-huisdieren.webp", "Pexels", "https://www.pexels.com/photo/bernese-mountain-dog-on-a-walk-with-owner-29330006/"], "natuur": ["inspiratie-v4-natuur.webp", "Pexels", "https://www.pexels.com/photo/scenic-mountain-view-with-forest-trail-28811857/"], "zon": ["inspiratie-v4-zon.webp", "Asad Photo Maldives / Pexels", "https://www.pexels.com/photo/palm-trees-in-tropical-resort-22480992/"], "hotel": ["inspiratie-v4-hotel.webp", "Pexels", "https://www.pexels.com/photo/bedroom-in-hotel-20778678/"], "tent": ["inspiratie-v4-tent.webp", "Pexels", "https://www.pexels.com/photo/a-tent-in-a-forest-15939147/"]};
        const destinationPhotos={"nederland": ["inspiratie-v4-land-nederland.webp", "Zaanse Schans, Nederland / Pexels", "https://www.pexels.com/photo/scenic-view-of-dutch-windmills-in-zaanse-schans-35720297/"], "frankrijk": ["inspiratie-v4-land-frankrijk.webp", "Provence, Frankrijk / Pexels", "https://www.pexels.com/photo/lavender-fields-surrounding-senanque-abbey-in-provence-33565606/"], "japan": ["inspiratie-v4-land-japan.webp", "Fuji en de Chureitō-pagode, Japan / Pexels", "https://www.pexels.com/photo/chureito-pagoda-with-cherry-blossoms-and-mount-fuji-31418358/"], "italie": ["inspiratie-v4-land-italie.webp", "Colosseum in Rome, Italië / Pexels", "https://www.pexels.com/photo/historic-colosseum-in-rome-on-a-sunny-day-34818669/"], "egypte": ["inspiratie-v4-land-egypte.webp", "Piramides van Gizeh, Egypte / Pexels", "https://www.pexels.com/photo/majestic-view-of-the-pyramids-of-giza-at-daytime-36224716/"], "indonesie": ["inspiratie-v4-land-indonesie.webp", "Rijstterrassen op Bali, Indonesië / Pexels", "https://www.pexels.com/photo/scenic-rice-terraces-in-bali-indonesia-35753265/"]};
        const peopleCues={
            'families-teens':'tieners','families-babies':'baby','families-kids':'familie',
            couples:'koppel', friends:'vrienden', solo:'solo', pets:'huisdieren', seniors:'senioren'
        };
        const categoryCovers={
            camping:'park-camping-islas-cies', glamping:'park-dierenbos', park:'park-coldenhove',
            water:'park-center-parcs-het-heijderbos', resort:'park-lopesan-costa-meloneras',
            attractie:'park-efteling-wonder-hotel', zee:'park-maistra-camping-porto-sole',
            stad:'park-hotel-new-york', party:'park-ushuaia-ibiza-beach-hotel',
            natuur:'park-camping-temel-altaussee', sauna:'park-aqua-dome-laengenfeld'
        };
        const geographicRefs={
            netherlands:['park-europarcs-bad-hoophuizen','park-hotel-new-york','park-camping-kogerstrand'],
            frankrijk:['park-center-parcs-le-lac-d-ailette','park-camping-la-sirene'],
            italie:['park-camping-bella-italia','park-camping-marina-di-venezia'],
            spanje:['park-camping-islas-cies','park-lopesan-costa-meloneras'],
            kroatie:['park-maistra-camping-vestar','park-maistra-camping-porto-sole'],
            oostenrijk:['park-camping-temel-altaussee','park-aqua-dome-laengenfeld'],
            portugal:['park-orbitur-caminha','park-cascais-miragem-health-spa'],
            zwitserland:['park-camping-morteratsch','park-tcs-camping-gwatt-thunersee'],
            duitsland:['park-camping-edersee-paradies','park-seecamping-langlau'],
            egypte:['park-pickalbatros-jungle-aqua-park-neverland'],
            indonesie:['park-grand-hyatt-bali'],
            japan:['park-hotel-gracery-shinjuku'],
            ierland:['park-travelodge-plus-dublin-city-centre'],
            europa:['park-camping-morteratsch','park-camping-temel-altaussee'],
            azie:['park-hotel-gracery-shinjuku','park-grand-hyatt-bali'],
            afrika:['park-pickalbatros-jungle-aqua-park-neverland']
        };
        function creditReady(a){
            return a?.photo && (a.credit==='Kids Vakantiegids'||(a.credit&&a.photoSource&&a.photoLicenseUrl));
        }
        function useScene(s){
            if(!s)return null;
            const [file,by,source]=s;
            const photo=window.USInspirationAssetBase?new URL(file,window.USInspirationAssetBase).href:file;
            return {photo:escapeHTML(photo),credit:escapeHTML(by)+' (sfeerbeeld)',photoSource:escapeHTML(source)};
        }
        function catalogueScene(id,eligible){
            if(!id)return null;
            const items=eligible||(window.USCatalog?.parks||[]);
            return items.find(a=>a.cmsId===id&&creditReady(a))||null;
        }
        function visualCue(it,title,used){
            if(compactHome&&activeTab==='populair')return null; // Deze acht goedgekeurde kaarten blijven exact gelijk.
            const target=new URL(it.href,document.baseURI), p=target.searchParams;
            if(p.has('acc'))return null; // Echt verblijf: altijd de foto van precies die accommodatie.
            const page=target.pathname.split('/').pop(), q=Object.fromEntries(['who','what','where','region','sub'].map(k=>[k,p.get(k)]));
            const theme=window.USDiscover?.themes?.find(t=>p.get('thema')===t.key||t.href===page);
            const qClean={...q};
            const where=q.where||q.region;
            // Op geografische kaarten nooit een algemeen sfeerbeeld uit een ander land gebruiken.
            const destinationCue=(activeTab==='bestemmingen' || (where && !q.who && !q.what && !theme)
                || /^(?:in |naar |aan )/i.test(title) && where && (q.where!==base.where || q.region!==base.region));
            if(destinationCue&&where){
                if(!q.who&&!q.what&&destinationPhotos[where])return useScene(destinationPhotos[where]);
                let choices=exactMatches(qClean).filter(creditReady);
                if(!choices.length) choices=exactMatches({where:q.where,region:q.region}).filter(creditReady);
                const preferred=geographicRefs[where]||[];
                const geoScore=a=> (preferred.includes(a.cmsId)?160-preferred.indexOf(a.cmsId):0)
                    +(a.credit==='Kids Vakantiegids'?10:0)
                    +(/uitzicht|bergen|landschap|strand|duin|meer|kust|stad|historisch/i.test(a.alt||'')?47:0)
                    -(/binnenzwembad|interieur|kamer|glijbaan|receptie|speeltoestel|wellness/i.test(a.alt||'')?34:0)
                    -(used.has(a.photo)?12:0);
                return choices.sort((a,b)=>geoScore(b)-geoScore(a))[0]||null;
            }
            const combined=[title,q.sub,q.what,theme?.title].filter(Boolean).join(' ');
            const pick=
                /hond|huisdier/i.test(combined)&&/strand|duin|kust|zee/i.test(combined)?'hond':
                (/hond|huisdier/i.test(combined)||q.who==='pets')&&/camping|kamperen/i.test(combined)?'kamperenhond':
                /zwemparadijs|zwempark|waterpret|waterpark|waterglijbaan|aquapark|glijbanen/i.test(combined)?'water':
                /welness|wellness|spa\b|thermen|thermaal/i.test(combined)?'wellness':
                /wintersport|ski|sneeuw/i.test(combined)?'ski':
                /themapark|attractiepark|pretpark/i.test(combined)?'attractie':
                /feestvakantie|uitgaan|nachtleven/i.test(combined)?'party':
                /glamping|safaritent|yurt/i.test(combined)?'glamping':
                /boutique|boetiek|designhotels?/i.test(combined)?'boutique':
                /resort|all.?inclusive/i.test(combined)?'resort':
                /strand|duin|kust|\bzee\b/i.test(combined)?'zee':
                /zonvakantie|\bsun\b/i.test(combined)?'zon':
                /avontuur|adventure|natuur|wandel/i.test(combined)?'natuur':
                /stad|city|centrum/i.test(combined)?'stad':
                /camping|kamperen/i.test(combined)?'camping':
                /vakantiepark|holiday-park/i.test(combined)?'park':
                /hotel/i.test(combined)?'hotel':null;
            const qualifying=exactMatches(qClean).filter(creditReady);
            const themeRows=theme?qualifying.filter(theme.fit):qualifying;
            const topic=title.toLowerCase();
            const purelyPeople= /^(?:met (?:tieners|vrienden|familie|huisdieren|senioren|baby|kinderen|jonge kinderen)|als koppel|voor twee|alleen reizend|solo|voor senioren)/i.test(topic) &&
                !/camping|kamperen|glamping|hotel|park|wellness|stedentrip|strand/i.test(topic);
            if(q.who && (activeTab==='reisgezelschap'||purelyPeople||!pick&&!theme)){
                if(q.who==='pets' && q.what==='camping')return useScene(scenePhotos.kamperenhond);
                if(q.who==='families-kids' && q.what==='camping')return useScene(scenePhotos.gezin);
                if(q.who==='couples' && (q.what==='wellness'||q.sub==='wellness'))return useScene(scenePhotos.wellness);
                return useScene(newScenes[peopleCues[q.who]]||scenePhotos[peopleCues[q.who]]);
            }
            if(pick==='wellness' && q.who==='couples')return useScene(scenePhotos.wellness);
            if(pick==='water') {
                const swimming=themeRows.find(a=>/waterglijban|aqua mundo|glijbaan in het zwembad|aquapark/i.test(a.alt||''));
                return swimming||catalogueScene(categoryCovers.water);
            }
            if(pick==='ski')return useScene(newScenes.ski);
            if(pick==='hond'||pick==='kamperenhond')return useScene(scenePhotos[pick]);
            if(pick==='natuur'||pick==='zon')return useScene(newScenes[pick]);
            if(pick==='camping'){
                if(q.who==='families-kids')return useScene(scenePhotos.gezin);
                const visibleTent=themeRows.find(a=>/\btenten?\b|kampeerplaatsen|kampeerterrein/i.test(a.alt||'') && !/huisje|veranda/i.test(a.alt||''));
                return visibleTent||useScene(newScenes.tent);
            }
            if(pick==='boutique'){
                const room=themeRows.find(a=>/boetiek|lobby|hotelkamer|interieur/i.test(a.alt||''));
                return room||{...useScene(['thema-boutique-sfeer.webp','Shixart1985 / Wikimedia Commons','https://commons.wikimedia.org/wiki/File:Elegant_hotel_room_with_dining_setup_and_cozy_ambiance_near_the_city_center_in_the_early_morning.jpg']),photoLicense:'CC BY 2.0',photoLicenseUrl:'https://creativecommons.org/licenses/by/2.0/'};
            }
            if(pick==='hotel'&&!q.sub) return useScene(newScenes.hotel);
            if(pick==='wellness')return useScene(scenePhotos.wellness);
            const canonical=categoryCovers[pick];
            if(canonical){
                const pattern={
                    glamping:/safaritent|glamping|yurt/i, park:/vakantiehuis|cottages|bungalow/i,
                    attractie:/pretpark|achtbaan|efteling/i, zee:/strand|zee|kust/i,
                    resort:/resort|palm|buitenzwembad/i, stad:/stad|haven|gevel/i, party:/ibiza|nachtleven/i
                }[pick];
                const exactVisual=catalogueScene(canonical,themeRows)||themeRows.find(a=>pattern?.test(a.alt||'')&&!used.has(a.photo));
                if(exactVisual)return exactVisual;
                // Voor omliggende iconen altijd een onderwerpbeeld, nooit een ander land op een bestemmingskaart.
                const illustrative=catalogueScene(canonical);
                if(illustrative)return {...illustrative,credit:illustrative.credit+' (sfeerbeeld)'};
            }
            return null;
        }
        function coverFor(it,title,used) {
            const target = new URL(it.href,document.baseURI);
            const p=target.searchParams, file=target.pathname.split('/').pop();
            const q=Object.fromEntries(['who','what','where','region','sub'].map(k=>[k,p.get(k)]));
            const theme=window.USDiscover?.themes?.find(t=>p.get('thema')===t.key||t.href===file);
            const scene=sceneFor(q,theme?.key || (file==='thema-met-je-hond-naar-zee.html'?'hond':undefined));
            if(scene){
                const [fileName,credit,photoSource]=scene;
                const src=window.USInspirationAssetBase?new URL(fileName,window.USInspirationAssetBase).href:fileName;
                used.add(src);
                return {photo:escapeHTML(src),credit:escapeHTML(credit)+' (sfeerbeeld)',photoSource:escapeHTML(photoSource)};
            }
            const themeRows=exactMatches(q);
            let candidates=p.has('acc')
                ? (window.USCatalog?.parks||[]).filter(a=>String(a.id)===p.get('acc'))
                : theme ? themeRows.filter(theme.fit) : themeRows;
            if(!candidates.length && q.what==='sun' && ![q.who,q.where,q.region,q.sub].some(Boolean)) {
                candidates=exactMatches({what:'hotel'}).filter(a=>a.rawFacilities?.includes('aan-zee'));
            }
            const key=[q.sub,q.what,title].join(' ');
            const hint=/waterpark|aquapark|zwemparadijs|glijbaan|waterpret|zwempark/i.test(key)?'water'
                :/peuterbad|peuter|baby/i.test(key)?'baby'
                :/themapark|attractiepark|efteling/i.test(key)?'attractie'
                :/winter|ski/i.test(key)?'winter'
                :/wellness|therma|spa\b/i.test(key)?'wellness'
                :/boutique|boetiek|design/i.test(key)?'boutique'
                :/strand|duin|kust|\bzee\b|\bsun\b/i.test(key)?'zee'
                :/glamping/i.test(key)?'glamping'
                :/stads|city|centrum/i.test(key)?'stad'
                :/natuur|bergen|avontuur/i.test(key)?'natuur'
                :/resort/i.test(key)?'resort'
                :q.what==='camping'?'camping':q.what==='hotel'?'hotel':q.what==='holiday-park'?'park':null;
            const priority = title==='Zwemparken voor tieners' ? 'park-center-parcs-het-heijderbos' : '';
            const usable = a=>a.photo && (a.credit==='Kids Vakantiegids' || (a.credit&&a.photoSource&&a.photoLicenseUrl));
            const score = a => (used.has(a.photo)?-34:0) + (a.cmsId===priority?145:0)
                + (theme?.cover===a.cmsId?22:0) + (photoKeywords[hint]?.test(a.alt||'')?73:0)
                + (a.type===q.what?25:0) + (q.what==='hotel'&&/hotel|resort|inn/i.test(a.name||'')?14:0)
                + (q.what==='hotel'&&/camping|vakantiepark|strandpark/i.test(a.name||'')?-35:0)
                + (a.credit==='Kids Vakantiegids'?13:0) + (a.editorialStatus==='VERIFIED'?4:0);
            const chosen=candidates.filter(usable).sort((a,b)=>score(b)-score(a))[0];
            if(chosen) { used.add(chosen.photo); return chosen; }
            if(theme?.scene?.photo) return {photo:escapeHTML(theme.scene.photo),credit:escapeHTML(theme.scene.author),photoSource:escapeHTML(theme.scene.source),photoLicense:escapeHTML(theme.scene.license),photoLicenseUrl:escapeHTML(theme.scene.licenseUrl)};
            return null;
        }
        let viewCredits=[];
        function gridHTML() {
            const items = visibleChoices();
            const used = new Set(), credits = new Map();
            viewCredits=[];
            if(!items.length)return '<p class="it-empty">Bij deze filters zijn nog geen extra combinaties beschikbaar.</p>';
            const links=items.map(it => {
                const title=choiceTitle(it);
                const context=choiceContext(it,title);
                const cover=visualCue(it,title,used)||coverFor(it,title,used);
                if(cover?.photo) used.add(cover.photo);
                if(cover?.credit) credits.set(cover.photoSource||cover.credit,cover);
                const icon=window.USIcon?.(activeTab==='themas'?it.icon:title) || "";
                return `
                    <a class="it-item it-pictured" href="${escapeHTML(it.href)}">
                        <span class="it-photo-cover" aria-hidden="true"><span class="it-photo-placeholder">${icon}</span>${cover?.photo?`<img src="${cover.photo}" alt="" loading="lazy" decoding="async" width="600" height="360">`:''}</span>
                        <span class="it-item-title">${escapeHTML(title)}<svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="m6 3.5 4.5 4.5L6 12.5"/></svg></span>
                        ${context ? `<span class="it-card-context">${escapeHTML(context)}</span>` : ''}
                    </a>`;
            }).join("");
            viewCredits=[...credits.values()];
            return links;
        }
        function creditHTML() {
            if(!viewCredits.length)return '';
            return '<details class="it-photo-credits"><summary>Beeldcredits</summary><ul>'+viewCredits.map(c=>'<li>'+(c.photoSource?`<a href="${c.photoSource}" target="_blank" rel="noopener noreferrer">${c.credit}</a>`:c.credit)+(c.photoLicenseUrl?` · <a href="${c.photoLicenseUrl}" target="_blank" rel="noopener noreferrer">${c.photoLicense}</a> · bijgesneden`:'')+'</li>').join('')+'</ul></details>';
        }

        function render() {
            container.innerHTML = `
                <section class="it-section${compact?" it-home-compact":""}${contextual?" it-contextual":""}" aria-label="Inspiratie voor jou">
                    <h2 class="it-title">Inspiratie voor jou</h2>
                    ${contextIntro()}
                    <div class="it-tabs">
                        <div class="it-tabs-track" role="tablist" data-it-track>
                            ${tabsHTML()}
                        </div>
                    </div>
                    <div class="it-grid" id="${containerId}-panel" data-it-grid role="tabpanel" aria-label="${escapeHTML(tabsInOrder().find(t=>t.id===activeTab).label)}">
                        ${gridHTML()}
                    </div>
                    <div class="it-photo-credits-slot">${creditHTML()}</div>
                </section>
            `;
            updateOverflowHint();
        }

        function updateOverflowHint() {
            const tabs  = container.querySelector(".it-tabs");
            const track = container.querySelector("[data-it-track]");
            if (!tabs || !track) return;
            const overflowing = track.scrollWidth > track.clientWidth + 2;
            tabs.classList.toggle("has-overflow", overflowing);
        }

        function bindEvents() {
            container.addEventListener("error", event=>{
                if(event.target.matches?.(".it-photo-cover img")) event.target.hidden=true;
            }, true);
            container.addEventListener("click", (e) => {
                const tab = e.target.closest("[data-it-tab]");
                if (!tab) return;
                const next = tab.dataset.itTab;
                if (next === activeTab) return;
                activeTab = next;
                // Re-render alleen tab-states + grid; geen page reload.
                container.querySelectorAll(".it-tab").forEach(b => {
                    const isActive = b.dataset.itTab === activeTab;
                    b.classList.toggle("active", isActive);
                    b.setAttribute("aria-selected", isActive ? "true" : "false");
                });
                const grid = container.querySelector("[data-it-grid]");
                if (grid) {
                    grid.innerHTML = gridHTML();
                    const credits=container.querySelector(".it-photo-credits-slot");
                    if(credits) credits.innerHTML=creditHTML();
                    const label=tabsInOrder().find(t=>t.id===activeTab)?.label;
                    if(label)grid.setAttribute("aria-label",label);
                }
                updateOverflowHint();
            });

            // Update overflow-hint bij resize zodat de chevron alleen
            // verschijnt wanneer de tabs daadwerkelijk overlopen.
            window.addEventListener("resize", updateOverflowHint, { passive: true });
        }

        render();
        bindEvents();
    }

    window.renderInspirationTabs = renderInspirationTabs;
})();
