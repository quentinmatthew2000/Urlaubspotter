// ============================================================
//  KEUZEHULP — Slimme Aanbevelingsengine
//
//  Doel van dit bestand: de matching-laag onder de Keuzehulp-flow
//  van "letterlijke tag-vergelijking" naar "ervaren reisadviseur"
//  tillen. Geen UI-, routing- of layout-wijzigingen.
//
//  De engine redeneert in drie lagen:
//
//   1. HARDE EISEN (exclude bij conflict)
//      Verblijfstype + Adult-Only + gezin-met-kinderen + harde
//      vakantietype-keuze (Hotels/Campings/Vakantieparken). Een
//      adult-only resort verschijnt nooit bij een gezin met
//      kinderen; een tent-keuze sluit hotelkamers uit.
//
//   2. INTENT-MATCHING (gewogen score)
//      Iedere keuzehulp-optie wordt vertaald naar één of meer
//      onderliggende thema's (TAG_INTENTS). "Koppels" impliceert
//      romantisch + rust + boutique + wellness. "Wintervakanties"
//      impliceert ski + bergen + chalet. De engine telt thema-
//      overlap, niet labels — zo wint een wellness-resort bij
//      "Koppels + Ontspanning" ook zonder dat het label "Koppels"
//      op de accommodatie staat.
//
//   3. MENSELIJKE UITLEG (positives + cautions)
//      We genereren géén robotachtige tag-readouts ("heeft
//      wellness, geen zwembad") maar contextuele zinnen
//      ("Rustige wellness sfeer", "Mooie ligging aan zee",
//      "Minder geschikt voor jonge kinderen"). De regels staan
//      in HUMAN_RULES — elke regel matched op een combinatie
//      van user-keuze + accommodatie-eigenschap.
//
//  De keuzehulp-opties in Keuzehulp.html zijn de canonical source
//  of truth: data-value attributen mogen NIET veranderen. Dit
//  bestand consumeert die exacte values.
// ============================================================

const state = {
    currentStep: 1,
    totalSteps: 8,
    party: null,
    answers: {
        reisgezelschap: [],
        vakantietype: [],
        budget: [],
        bestemming: [],
        ligging: [],
        faciliteiten: []
    }
};

// ============================================================
//  GEWICHTEN per categorie (uit de spec)
//  Reisgezelschap en Verblijfstype zijn de zwaarste — een gezin
//  past niet bij adult-only, en een hotelkamer-zoeker accepteert
//  geen tent. Faciliteiten zijn het lichtst — wensen, geen eisen.
// ============================================================
const WEIGHTS = {
    reisgezelschap: 10,
    vakantietype:   8,
    budget:         7,
    bestemming:     6,
    ligging:        5,
    faciliteiten:   4
};

// ============================================================
//  TAG → THEMA-INTENT
//  Vertaalt iedere user-keuze naar onderliggende reisthema's.
//  Een thema is een free-form sleutel die ook op de
//  accommodatie als acc.themes staat. Match = thema-overlap.
// ============================================================
const TAG_INTENTS = {
    // -- Reisgezelschap --
    'families-babies':  ['family', 'kid-safe', 'rust', 'clean', 'baby-friendly', 'near-amenities'],
    'families-kids':    ['family', 'kids-fun', 'entertainment', 'active', 'kid-safe'],
    'families-teens':   ['family', 'active', 'sports', 'adventure', 'social', 'teen-friendly'],
    'volwassenen':      ['adult', 'comfort', 'quality'],
    'seniors':          ['rust', 'comfort', 'wellness', 'cultuur', 'accessible', 'quiet'],
    'couples':          ['romantic', 'wellness', 'rust', 'boutique', 'adult', 'intimate'],
    'friends':          ['social', 'entertainment', 'nightlife', 'active', 'group'],
    'solo':             ['cultural', 'boutique', 'centrum', 'flexible', 'safe-solo'],
    'pets':             ['pet-friendly', 'nature', 'space'],

    // -- Vakantietype (atmosfeer-componenten; type-componenten zijn HARD) --
    'hotel':            ['comfort', 'service'],
    'camping':          ['outdoor', 'nature', 'budget-friendly'],
    'holiday-park':     ['family', 'entertainment', 'all-in-one'],
    'city-trip':        ['centrum', 'cultural', 'short-break'],
    'sun':              ['warm', 'beach', 'summer'],
    'winter':           ['snow', 'ski', 'mountain', 'cozy'],
    'adult-only-trip':  ['adult', 'rust', 'romantic', 'wellness'],
    'ontspanning-vakantie': ['rust', 'wellness', 'spa', 'quiet'],
    'actief-vakantie':  ['active', 'adventure', 'sports', 'outdoor'],

    // -- Budget --
    'budget':           ['affordable', 'value'],
    'comfort':          ['comfort', 'mid-tier'],
    'luxe':             ['luxury', 'premium', 'boutique'],

    // -- Bestemming — geen thema's; pure country/continent match --

    // -- Ligging --
    'aan-zee':          ['beach', 'coast'],
    'in-bergen':        ['mountain', 'alpine', 'cozy'],
    'aan-meer':         ['lake', 'nature', 'water'],
    'natuur':           ['nature', 'quiet', 'green'],
    'centrum':          ['centrum', 'urban', 'cultural'],
    'afgelegen':        ['remote', 'quiet', 'nature'],

    // -- Verblijfstype — HARD; thema-impact als bonus --
    'tent':             ['outdoor', 'budget-friendly'],
    'caravan':          ['outdoor', 'family'],
    'mobile-home':      ['outdoor', 'family'],
    'bungalow':         ['family', 'space'],
    'chalet':           ['cozy', 'mountain'],
    'safari-tent':      ['glamping', 'nature', 'unique'],
    'villa':            ['luxury', 'space', 'privacy'],
    'hotel-kamer':      ['service', 'comfort'],
    'appartement':      ['flexible', 'self-catering'],

    // -- Faciliteiten --
    'binnenzwembad':    ['swimming', 'rainy-day-proof'],
    'glijbanen':        ['kids-fun', 'water'],
    'kids-fun':         ['kids-fun', 'family'],
    'all-inclusive':    ['all-inclusive', 'convenient'],
    'sports-games':     ['active', 'sports'],
    'outdoor':          ['active', 'outdoor'],
    'relax':            ['rust', 'wellness'],
    'bezienswaardigheden': ['cultural'],
    'fietsroutes':      ['active', 'outdoor', 'nature'],
    'looproutes':       ['active', 'outdoor', 'nature'],
    'pet-friendly':     ['pet-friendly'],
    'facility-luxe':    ['luxury', 'premium'],
    'entertainment':    ['entertainment', 'social'],
    'open-bar':         ['social', 'adult'],
    'live-muziek':      ['entertainment', 'social'],
    'aan-strand':       ['beach', 'coast']
};

// ============================================================
//  HARDE CONFLICTEN (exclude rules)
//  Combinaties die fundamenteel onmogelijk zijn — een adult-only
//  resort kan niet bij een gezin met kinderen passen, ongeacht
//  hoe goed alle andere vinkjes kloppen.
//
//  De conflict-detectie loopt in evaluateMatch() vóór de
//  gewogen score; matched een rule → score 0 → niet in
//  resultaten.
// ============================================================
const PRIMARY_TYPES = ['hotel', 'camping', 'holiday-park'];
const hasType = (p, type) => p.what?.includes(type) || p.type === type ||
    (type === 'camping' && (p.what?.includes('glamping') || p.type === 'glamping')) ||
    (type === 'holiday-park' && p.type === 'bungalow-park');

function holidayFit(p, option) {
    if (PRIMARY_TYPES.includes(option)) return hasType(p, option) ? 1 : 0;
    if (option === 'adult-only-trip') return p.audience.adultOnly ? 1 : 0;
    if (p.what?.includes(option) || (option === 'ontspanning-vakantie' &&
        (p.what?.includes('wellness') || p.rawFacilities?.some(v => ['spa','sauna'].includes(v))))) return 1;
    const intents = TAG_INTENTS[option] || [];
    return intersection(intents, p.themes).length / Math.max(1, intents.length);
}

function facilityFits(p, option) {
    return p.facilities.includes(option) || (option === 'relax' &&
        p.rawFacilities?.some(v => ['spa','sauna'].includes(v)));
}

function hardConflict(answers, acc) {
    // Meerdere antwoorden zijn alternatieven binnen een vraag.
    // Kinderen/huisdieren blijven praktische randvoorwaarden.
    const groups = answers.reisgezelschap;
    const hasFamilyWithKids = groups.some(v => v.startsWith('families-'));
    if (hasFamilyWithKids && acc.audience.adultOnly) {
        return { conflict: true, reason: 'Adult-only — niet geschikt voor kinderen' };
    }
    const destinations = answers.bestemming;
    if (destinations.length && !destinations.some(v => v === acc.country || v === CONTINENT_OF[acc.country])) {
        return { conflict: true, reason: 'Buiten de gekozen bestemming' };
    }
    const withPet = groups.includes('pets');
    if (withPet && !acc.audience.petFriendly) {
        return { conflict: true, reason: 'Huisdieren niet toegestaan' };
    }
    const holidays = answers.vakantietype;
    const chosenProductTypes = holidays.filter(v => PRIMARY_TYPES.includes(v) || v === 'adult-only-trip');
    if (chosenProductTypes.length && !holidays.some(v => holidayFit(acc, v) > 0)) {
        return { conflict: true, reason: 'Geen van de gekozen vakantietypes' };
    }
    return { conflict: false };
}

// ============================================================
//  MENSELIJKE UITLEG-REGELS
//  Iedere regel checkt of een combinatie van user-keuze +
//  accommodatie-eigenschap aanwezig is, en levert dan een
//  hand-geschreven zin. We stoppen na 4 positives + 2 cautions
//  zodat de card leesbaar blijft.
//
//  Iedere rule: { when(answers, acc) => bool, say: 'Tekst' }
//  Cautions zijn dezelfde structuur maar gaan in het cautions-
//  blok ("iets om rekening mee te houden").
// ============================================================
const HUMAN_POSITIVES = [
    // Gezin / kinderen
    { when: (a, x) => a.reisgezelschap.includes('families-babies') && x.audience.kidFriendly && hasTheme(x, ['rust','clean','kid-safe']),
      say: "Ideaal voor gezinnen met baby's" },
    { when: (a, x) => a.reisgezelschap.includes('families-kids') && hasTheme(x, ['kids-fun','family']),
      say: "Ideaal voor gezinnen met kinderen" },
    { when: (a, x) => a.reisgezelschap.includes('families-teens') && hasTheme(x, ['active','sports','adventure']),
      say: "Genoeg te doen voor tieners" },
    // Koppels / wellness / romantisch
    { when: (a, x) => a.reisgezelschap.includes('couples') && hasTheme(x, ['romantic','intimate','boutique']),
      say: "Perfect voor koppels" },
    { when: (a, x) => (a.reisgezelschap.includes('couples') || a.vakantietype.includes('ontspanning-vakantie'))
                   && hasTheme(x, ['wellness','spa']),
      say: "Rustige wellness-sfeer" },
    { when: (a, x) => a.vakantietype.includes('adult-only-trip') && x.audience.adultOnly,
      say: "Adult-only — geen kinderlawaai" },
    // Senioren / rust
    { when: (a, x) => a.reisgezelschap.includes('seniors') && hasTheme(x, ['rust','comfort','quiet']),
      say: "Rustig en comfortabel — geschikt voor senioren" },
    // Vrienden / sociaal
    { when: (a, x) => a.reisgezelschap.includes('friends') && hasTheme(x, ['social','entertainment','nightlife']),
      say: "Levendige sfeer — leuk met vrienden" },
    // Alleen reizend
    { when: (a, x) => a.reisgezelschap.includes('solo') && hasTheme(x, ['centrum','cultural','safe-solo']),
      say: "Goede uitvalsbasis voor solo-reizigers" },
    // Huisdieren
    { when: (a, x) => a.reisgezelschap.includes('pets') && x.audience.petFriendly,
      say: "Huisdieren welkom" },
    // Actief / avontuur
    { when: (a, x) => a.vakantietype.includes('actief-vakantie') && hasTheme(x, ['active','adventure','sports']),
      say: "Veel buitenactiviteiten in de buurt" },
    // Winter / ski
    { when: (a, x) => a.vakantietype.includes('winter') && hasTheme(x, ['snow','ski','mountain']),
      say: "Op skiafstand van de pistes" },
    // Zon / strand
    { when: (a, x) => a.vakantietype.includes('sun') && hasTheme(x, ['warm','beach','summer']),
      say: "Garantie op zon en strand" },
    // City trip
    { when: (a, x) => a.vakantietype.includes('city-trip') && hasTheme(x, ['centrum','cultural','urban']),
      say: "Op loopafstand van het centrum" },
    // Budget tier match
    { when: (a, x) => a.budget.includes('luxe') && x.tier === 'luxe',
      say: "Echt luxueus verblijf" },
    { when: (a, x) => a.budget.includes('budget') && x.tier === 'budget',
      say: "Prima prijs voor wat je krijgt" },
    { when: (a, x) => a.budget.includes('comfort') && x.tier === 'comfort',
      say: "Solide comfort voor een eerlijke prijs" },
    // Ligging match — concrete zinnen per setting
    { when: (a, x) => a.ligging.includes('aan-zee') && x.settings.includes('aan-zee'),
      say: "Mooie ligging aan zee" },
    { when: (a, x) => a.ligging.includes('in-bergen') && x.settings.includes('in-bergen'),
      say: "Direct in de bergen" },
    { when: (a, x) => a.ligging.includes('aan-meer') && x.settings.includes('aan-meer'),
      say: "Aan een meer met uitzicht" },
    { when: (a, x) => a.ligging.includes('natuur') && x.settings.includes('natuur'),
      say: "Midden in de natuur" },
    { when: (a, x) => a.ligging.includes('centrum') && x.settings.includes('centrum'),
      say: "Centraal gelegen in de stad" },
    { when: (a, x) => a.ligging.includes('afgelegen') && x.settings.includes('afgelegen'),
      say: "Afgelegen — heerlijk rustig" },
    // Bestemming — toon de echte regio + land, geen artificiële
    // "Centraal in Europa"-zinnen meer. Iedere keuzehulp-acco heeft
    // een location-veld in "Regio, Land" formaat (bv. "Costa Brava,
    // Spanje", "Toscane, Italië", "Tirol, Oostenrijk", "Algarve,
    // Portugal"); die tonen we letterlijk. Werkt ook voor de
    // continent-keuzes (europa/azie/afrika/amerika) omdat we via
    // CONTINENT_OF de match leggen naar de specifieke acco-locatie.
    // Eén geconsolideerde rule — voorheen vijf aparte zinnen die
    // allemaal generiek bleven.
    { when: (a, x) => !!x.location && (
            a.bestemming.includes(x.country)
            || (a.bestemming.includes('europa')  && CONTINENT_OF[x.country] === 'europa')
            || (a.bestemming.includes('azie')    && CONTINENT_OF[x.country] === 'azie')
            || (a.bestemming.includes('afrika')  && CONTINENT_OF[x.country] === 'afrika')
            || (a.bestemming.includes('amerika') && CONTINENT_OF[x.country] === 'amerika')
      ),
      say: (a, x) => x.location },
    // Faciliteiten — alleen tonen als de gebruiker er om vraagt
    { when: (a, x) => a.faciliteiten.includes('all-inclusive') && (x.facilities.includes('all-inclusive') || hasTheme(x, ['all-inclusive'])),
      say: "All-inclusive beschikbaar" },
    { when: (a, x) => a.faciliteiten.includes('binnenzwembad') && x.facilities.includes('binnenzwembad'),
      say: "Heeft een binnenzwembad" },
    { when: (a, x) => a.faciliteiten.includes('glijbanen') && x.facilities.includes('glijbanen'),
      say: "Glijbanen en waterpret" },
    { when: (a, x) => a.faciliteiten.includes('aan-strand') && (x.facilities.includes('aan-strand') || hasTheme(x, ['beach'])),
      say: "Direct aan het strand" },
    { when: (a, x) => a.faciliteiten.includes('open-bar') && x.facilities.includes('open-bar'),
      say: "Open bar bij het verblijf" },
    { when: (a, x) => a.faciliteiten.includes('live-muziek') && x.facilities.includes('live-muziek'),
      say: "Live muziek-avonden" },
    { when: (a, x) => a.faciliteiten.includes('entertainment') && x.facilities.includes('entertainment'),
      say: "Eigen entertainment-programma" },
    { when: (a, x) => a.faciliteiten.includes('sports-games') && x.facilities.includes('sports-games'),
      say: "Veel sport & spel op locatie" },
    { when: (a, x) => a.faciliteiten.includes('bezienswaardigheden') && x.facilities.includes('bezienswaardigheden'),
      say: "Op loopafstand van bezienswaardigheden" },
    { when: (a, x) => a.faciliteiten.includes('fietsroutes') && x.facilities.includes('fietsroutes'),
      say: "Fietsroutes vanaf de deur" },
    { when: (a, x) => a.faciliteiten.includes('looproutes') && x.facilities.includes('looproutes'),
      say: "Mooie wandelmogelijkheden" },
    { when: (a, x) => a.faciliteiten.includes('relax') && (x.facilities.includes('relax') || hasTheme(x, ['wellness','spa'])),
      say: "Ruime ontspanningsfaciliteiten" },
    { when: (a, x) => a.faciliteiten.includes('outdoor') && x.facilities.includes('outdoor'),
      say: "Veel buitenactiviteiten" },
    { when: (a, x) => a.faciliteiten.includes('facility-luxe') && (x.facilities.includes('facility-luxe') || x.tier === 'luxe'),
      say: "Luxe afwerking en service" }
];

const HUMAN_CAUTIONS = [
    // Tier mismatches — niet uitsluitend, wel relevant
    { when: (a, x) => a.budget.includes('budget') && x.tier === 'luxe',
      say: "Wat aan de prijs (luxe segment)" },
    { when: (a, x) => a.budget.includes('luxe') && x.tier === 'budget',
      say: "Eenvoudiger dan luxe — geen 5-sterren" },
    // Atmosfeer-mismatches
    { when: (a, x) => (a.reisgezelschap.includes('couples') || a.vakantietype.includes('ontspanning-vakantie'))
                   && hasTheme(x, ['kids-fun','entertainment']) && !hasTheme(x, ['adult', 'rust']),
      say: "Kan druk worden met gezinnen" },
    { when: (a, x) => a.reisgezelschap.includes('seniors') && hasTheme(x, ['nightlife','entertainment'])
                   && !hasTheme(x, ['rust','quiet']),
      say: "Levendig — kan minder rustig zijn" },
    { when: (a, x) => a.ligging.includes('afgelegen') && hasTheme(x, ['entertainment','social']),
      say: "Niet écht afgelegen — wel gezellig" },
    // Gemiste ligging — gebruiker wilde zee maar acco zit in bergen
    { when: (a, x) => a.ligging.length === 1 && a.ligging.includes('aan-zee') && !x.settings.includes('aan-zee'),
      say: "Niet direct aan zee" },
    { when: (a, x) => a.ligging.length === 1 && a.ligging.includes('in-bergen') && !x.settings.includes('in-bergen') && !a.ligging.includes('geen-voorkeur'),
      say: "Geen bergligging" },
    // Faciliteit-misser bij belangrijke wens
    { when: (a, x) => a.faciliteiten.length === 1 && a.faciliteiten.includes('binnenzwembad') && !x.facilities.includes('binnenzwembad'),
      say: "Geen binnenzwembad" }
];

// ============================================================
//  HULPFUNCTIES
// ============================================================
function hasTheme(acc, themes) {
    if (!acc.themes) return false;
    return themes.some(t => acc.themes.includes(t));
}
function intersection(a, b) {
    if (!a || !b) return [];
    const set = new Set(b);
    return a.filter(x => set.has(x));
}

// Lijst met landen die onder "Europa" vallen (voor continentaal match)
const EUROPEAN_COUNTRIES = ['netherlands', 'duitsland', 'frankrijk', 'italie', 'spanje', 'oostenrijk', 'belgie', 'portugal', 'kroatie','luxemburg','denemarken','tsjechie','polen','zwitserland','slovenie','ierland','griekenland'];

// Land → continent (gebruikt door bestemming-scoring om azie/afrika/
// amerika-keuzes te matchen op landen buiten Europa).
const CONTINENT_OF = {
    'netherlands':'europa','duitsland':'europa','frankrijk':'europa','italie':'europa',
    'spanje':'europa','oostenrijk':'europa','belgie':'europa','portugal':'europa','kroatie':'europa','luxemburg':'europa','denemarken':'europa','tsjechie':'europa','polen':'europa','zwitserland':'europa','slovenie':'europa','ierland':'europa','griekenland':'europa',
    'indonesie':'azie','thailand':'azie','japan':'azie','vietnam':'azie',
    'marokko':'afrika','tanzania':'afrika','zuid-afrika':'afrika','egypte':'afrika',
    'usa':'amerika','canada':'amerika','costa-rica':'amerika','mexico':'amerika','brazilie':'amerika'
};

const COUNTRY_LABELS = {
    netherlands: 'Nederland', duitsland: 'Duitsland', frankrijk: 'Frankrijk',
    italie: 'Italië', spanje: 'Spanje', oostenrijk: 'Oostenrijk',
    belgie: 'België', portugal: 'Portugal', kroatie: 'Kroatië', luxemburg:'Luxemburg', 'denemarken':'Denemarken', 'tsjechie':'Tsjechië', 'polen':'Polen', 'zwitserland':'Zwitserland', 'slovenie':'Slovenië', 'ierland':'Ierland', 'griekenland':'Griekenland',
    indonesie: 'Bali', thailand: 'Thailand', japan: 'Japan', vietnam: 'Vietnam',
    marokko: 'Marokko', tanzania: 'Tanzania', 'zuid-afrika': 'Zuid-Afrika', egypte: 'Egypte',
    usa: 'de VS', canada: 'Canada', 'costa-rica': 'Costa Rica', mexico: 'Mexico', brazilie: 'Brazilië'
};

// ============================================================
//  ACCOMMODATIES — geladen uit keuzehulp-data.js
//  De catalogus leeft in een aparte module zodat dit bestand
//  kan focussen op de engine. Loading-volgorde wordt afgedwongen
//  in Keuzehulp.html: keuzehulp-data.js komt vóór keuzehulp.js.
//
//  Profielvelden per record — zie keuzehulp-data.js voor de
//  volledige documentatie.
// ============================================================
const accommodations = (window.KEUZEHULP_ACCOMMODATIONS || []);

// ============================================================
//  ENGINE — evaluateMatch(acc, answers)
//  Hardconflict-check → vroege exit met score 0.
//  Anders: per categorie de overlap-score berekenen via
//  intent-thema's, gewogen optellen, en pct = earned/possible
//  via een lichte ease-out curve zodat realistische top-matches
//  85-95% halen i.p.v. wiskundig wat-laag-uitgevallen 60-70%.
// ============================================================
function evaluateMatch(acc, answers) {
    // 0) Geen-voorkeur vervalt globaal: filter eruit voor scoring
    const clean = {};
    Object.keys(answers).forEach(k => {
        clean[k] = (answers[k] || []).filter(v => v && v !== 'geen-voorkeur');
    });

    // 1) Hard conflicts — exclude
    const hc = hardConflict(clean, acc);
    if (hc.conflict) {
        return { excluded: true, score: 0, tier: 'excluded', reason: hc.reason, positives: [], cautions: [] };
    }

    // 2) Gewogen thema-score per categorie
    let earned = 0;
    let possible = 0;

    // Helper: bereken match-graad [0..1] voor een set keuzes binnen een categorie
    function categoryScore(catKey, values, scorer) {
        if (!values.length) return; // categorie overgeslagen → niet meetellen
        const w = WEIGHTS[catKey] || 1;
        const score = scorer(values, acc);
        possible += w;
        earned += w * score;
    }

    // Reisgezelschap — audience-fit + thema-overlap
    categoryScore('reisgezelschap', clean.reisgezelschap, (vals, x) => {
        let best = 0;
        vals.forEach(v => {
            if (x.cms && x.who.includes(v)) { best = 1; return; }
            const intents = TAG_INTENTS[v] || [];
            const overlap = intersection(intents, x.themes).length;
            // Audience-bonus: voorheen +0.4, dat duwde elke
            // doelgroep-match boven 90% via de ease-out hieronder.
            // 0.25 voelt eerlijker: een audience-fit telt mee, maar
            // overstemt de inhoudelijke thema-overlap niet meer.
            const audienceBonus =
                (v === 'pets' && x.audience.petFriendly) ? 0.25 :
                (v.startsWith('families-') && x.audience.kidFriendly && !x.audience.adultOnly) ? 0.25 :
                (v === 'couples' && (x.audience.adultOnly || hasTheme(x, ['romantic','intimate']))) ? 0.25 :
                (v === 'seniors' && hasTheme(x, ['rust','quiet','comfort'])) ? 0.25 :
                (v === 'friends' && hasTheme(x, ['social','entertainment'])) ? 0.25 :
                (v === 'solo' && hasTheme(x, ['centrum','safe-solo','flexible'])) ? 0.25 :
                0;
            // Cap op 1.0; thema-overlap weegt mee + audience-bonus
            const s = Math.min(1, overlap / Math.max(1, intents.length) * 0.7 + audienceBonus);
            if (s > best) best = s;
        });
        return best;
    });

    categoryScore('vakantietype', clean.vakantietype, (vals, x) =>
        Math.max(...vals.map(v => holidayFit(x, v)))
    );

    // Budget — exact tier-match = 1.0, één tier-stap weg = 0.5, twee weg = 0.1.
    // Stap 3 biedt nu uitsluitend de drie budget-tiers (budget /
    // comfort / luxe) plus "Geen voorkeur". Last-minute / aanbiedingen
    // / pakketreizen zijn verwijderd — die hoorden niet thuis in een
    // budget-vraag (een luxe accommodatie kan een last-minute zijn,
    // een budget verblijf kan een aanbieding zijn, etc.).
    categoryScore('budget', clean.budget, (vals, x) => {
        const tierOrder = { budget: 0, comfort: 1, luxe: 2 };
        let best = 0;
        vals.forEach(v => {
            if (v === x.tier) { best = Math.max(best, 1); return; }
            if (tierOrder[v] !== undefined && tierOrder[x.tier] !== undefined) {
                const dist = Math.abs(tierOrder[v] - tierOrder[x.tier]);
                best = Math.max(best, dist === 1 ? 0.5 : 0.1);
            }
        });
        return best;
    });

    // Bestemming — country direct = 1.0, continent = 0.7
    //   • Direct: keuzehulp-land = acco.country (bv. 'spanje' = 'spanje').
    //   • Continent: keuzehulp-continent (europa/azie/afrika/amerika)
    //     matched via CONTINENT_OF op acco.country, zodat een Bali-
    //     accommodatie correct verschijnt bij "In Azië".
    categoryScore('bestemming', clean.bestemming, (vals, x) => {
        let best = 0;
        vals.forEach(v => {
            if (v === x.country) { best = Math.max(best, 1); return; }
            if (CONTINENT_OF[x.country] === v) {
                best = Math.max(best, 0.7);
            }
        });
        return best;
    });

    // Ligging — direct setting-match
    categoryScore('ligging', clean.ligging, (vals, x) => {
        let best = 0;
        vals.forEach(v => {
            if (x.settings.includes(v)) { best = Math.max(best, 1); return; }
            const intents = TAG_INTENTS[v] || [];
            const overlap = intersection(intents, x.themes).length;
            best = Math.max(best, Math.min(0.6, overlap * 0.3));
        });
        return best;
    });


    // Eén aantoonbare gekozen voorziening voldoet; extra keuzes
    // verlagen de score niet.
    categoryScore('faciliteiten', clean.faciliteiten, (vals, x) =>
        vals.some(v => facilityFits(x, v)) ? 1 : 0
    );

    // 3) Geen filters gezet → toon iedereen op 50%
    let pct;
    if (possible === 0) {
        pct = 50;
    } else {
        const raw = earned / possible;
        // Lineaire mapping: pct = raw * 100. Voorheen werd hier een
        // ease-out (^1.5) toegepast die ALLE redelijke matches naar
        // 85-98% duwde (raw 0.6 → 75%, raw 0.8 → 91%, raw 0.9 → 97%),
        // wat ervoor zorgde dat accommodaties nauwelijks meer
        // differentieerden — een 80%-match en een 95%-match zagen er
        // visueel hetzelfde uit en de tier-labels ("Perfecte match",
        // "Sterke match") werden te ruim toegekend. Linear voelt
        // eerlijker: 50% is écht middelmatig, 90% is écht sterk, 95%
        // is bijna ideaal. Cap blijft 98% — 100% is gereserveerd voor
        // een theoretisch perfecte overlap die we bewust niet
        // toekennen ("perfect maar niet perfect").
        pct = Math.round(raw * 100);
    }
    pct = Math.max(0, Math.min(98, pct));

    // 4) Human positives + cautions — dynamische cap op basis van
    //    match-sterkte. Sterke matches verdienen meer contextuele
    //    explanation chips ("Adult Only", "Aan de Spaanse kust",
    //    "Luxe resort", "Infinity pool", "Ontspanning", ...); zwakke
    //    matches blijven beknopt. Volgorde van HUMAN_POSITIVES bepaalt
    //    de prioritering — audience/sfeer/ligging staan boven
    //    facility-specifieke rules, dus de meest UX-relevante chips
    //    vullen eerst. De dedupe via `positives.includes(text)`
    //    voorkomt dubbele zinnen.
    const maxPositives = pct >= 90 ? 8 : pct >= 75 ? 6 : 5;
    const positives = [];
    const cautions = [];
    HUMAN_POSITIVES.forEach(rule => {
        if (positives.length >= maxPositives) return;
        try {
            if (rule.when(clean, acc)) {
                const text = typeof rule.say === 'function' ? rule.say(clean, acc) : rule.say;
                if (!positives.includes(text)) positives.push(text);
            }
        } catch (_) { /* defensief */ }
    });
    HUMAN_CAUTIONS.forEach(rule => {
        // Cautions blijven bewust beknopt (max 2) — een lijst met
        // mitsen-en-maren maakt een aanbeveling onzeker; de echte
        // dealbreakers worden door hardConflict al uitgesloten.
        if (cautions.length >= 2) return;
        try {
            if (rule.when(clean, acc)) {
                const text = typeof rule.say === 'function' ? rule.say(clean, acc) : rule.say;
                if (!cautions.includes(text)) cautions.push(text);
            }
        } catch (_) { /* defensief */ }
    });

    // 5) Match-tier label
    const tier = pct >= 90 ? 'Perfecte match'
               : pct >= 75 ? 'Sterke match'
               : pct >= 60 ? 'Goede match'
               : pct >= 40 ? 'Wellicht iets voor jou'
               : 'Zwakke match';

    return { excluded: false, score: pct, tier, positives, cautions };
}

// ============================================================
//  UI HANDLERS — ONGEWIJZIGD
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
    const preset=new URLSearchParams(location.search);
    const valid=(n,v,key)=>v&&[...document.querySelectorAll('#step-'+n+' [data-value]')].some(el=>el.dataset.value===v)&&choiceHasSupply(key,v);
    const orgWhere=preset.get('where'),reg=preset.get('region');
    const knownRange={bergen:'in-bergen','aan-zee':'aan-zee'};
    const type=preset.get('what');
    const province=Object.hasOwn(SITE_DATA.labels.whereNL,orgWhere||'');
    const country=province||orgWhere==='nederland'?'netherlands':orgWhere||reg;
    const pairs=[[1,preset.get('who')],[3,type],[5,country],[6,knownRange[reg]]];
    for(const [number,value] of pairs){
        const key=getStepKey(number);
        if(valid(number,value,key))state.answers[key]=[value];
    }
    updateUI();
    attachEventListeners();
    document.querySelectorAll('.kh-party-button').forEach(button=>{
        button.addEventListener('click',()=>{
            if(button.getAttribute('aria-disabled')==='true')return;
            const key=button.dataset.partyKey;
            const input=partyInput(key);
            const delta=Number(button.dataset.partyDelta);
            input.value=String(Math.max(0,(input.valueAsNumber||0)+delta));
            document.getElementById('kh-step-error').hidden=true;
            readParty(false);
        });
    });
});

function attachEventListeners() {
    document.querySelectorAll('.option-card').forEach(card => {
        card.addEventListener('click', () => handleCardClick(card));
    });
}

function getStepKey(step) {
    return ({1:'reisgezelschap', 3:'vakantietype', 4:'budget', 5:'bestemming',
             6:'ligging', 7:'faciliteiten'})[step];
}

const partyFields = {adults:null,babies:'families-babies',children:'families-kids',teens:'families-teens',seniors:'seniors',pets:'pets'};
const partyInput = key => document.getElementById('kh-party-'+key);

function effectivePartyGroups(groups, party) {
    if(!party?.total)return groups;
    const counted=Object.entries(partyFields).filter(([,tag])=>tag);
    const countTags=new Set(counted.map(([,tag])=>tag));
    const selected=groups.filter(tag=>!countTags.has(tag));
    for(const [key,tag] of counted){
        if(party[key]>0)selected.push(tag);
    }
    return selected.length>1 ? selected.filter(tag=>tag!=='geen-voorkeur') : selected;
}

function personCount(n){return n+(n===1?' persoon':' personen');}
function petCount(n){return n+(n===1?' huisdier':' huisdieren');}

function partyBreakdown(p) {
    if(!p?.total)return '';
    const words={adults:['volwassene','volwassenen'],babies:['baby','baby’s'],children:['kind','kinderen'],teens:['tiener','tieners'],seniors:['senior','senioren']};
    return Object.entries(words).filter(([k])=>p[k]).map(([k,labels])=>p[k]+' '+labels[p[k]===1?0:1]).join(', ');
}
function readParty(validate) {
    const values={};
    const notice=document.getElementById('kh-step-error');
    let invalid=null;
    for(const key of Object.keys(partyFields)){
        const control=partyInput(key);
        control.removeAttribute('aria-invalid');
        const n=control.valueAsNumber;
        if(!Number.isInteger(n) || n<0 || n>99){
            if(!invalid)invalid=control;
        }
        values[key]=Number.isInteger(n)&&n>=0&&n<=99?n:0;
    }
    const {adults,babies,children,teens,seniors,pets}=values;
    const total=adults+babies+children+teens+seniors;
    for(const key of Object.keys(partyFields)){
        const row=partyInput(key).closest('.kh-party-row');
        const minus=row.querySelector('[data-party-delta="-1"]');
        const plus=row.querySelector('[data-party-delta="1"]');
        minus.setAttribute('aria-disabled',String(values[key]===0));
        plus.setAttribute('aria-disabled',String((key==='pets'?pets:total)>=99));
    }
    const line=document.getElementById('kh-party-total');
    line.textContent=(total?personCount(total)+' in totaal':'Voeg minstens één persoon toe.')+(pets?' · '+petCount(pets):'');
    if(!validate)return;
    if(invalid || !total || total>99){
        const chosen=invalid||partyInput('adults');
        chosen.setAttribute('aria-invalid','true');
        notice.textContent='Geef aan hoeveel personen meegaan (1 t/m 99). Huisdieren tellen apart.';
        notice.hidden=false;
        chosen.closest('.kh-party-row').querySelector('[data-party-delta="1"]').focus();
        return false;
    }
    state.party={...values,total};
    return true;
}

function handleCardClick(card) {
    const value = card.getAttribute('data-value');
    const stepKey = getStepKey(state.currentStep);
    let current = state.answers[stepKey];
    if (value === 'geen-voorkeur') {
        current = card.classList.contains('selected') ? [] : ['geen-voorkeur'];
    } else {
        if (current.includes('geen-voorkeur')) current = current.filter(v => v !== 'geen-voorkeur');
        const idx = current.indexOf(value);
        if (idx > -1) current.splice(idx, 1); else current.push(value);
    }
    state.answers[stepKey] = current;
    document.getElementById('kh-step-error').hidden = true;
    renderStepOptions(state.currentStep);
}

function nextStep() {
    const stepKey = getStepKey(state.currentStep);
    if (state.currentStep === 2) {
        if(!readParty(true))return;
    } else if (state.answers[stepKey].length === 0) {
        const notice = document.getElementById('kh-step-error');
        notice.textContent='Kies minstens één optie of kies ‘Geen voorkeur’.';
        notice.hidden=false;
        return;
    }
    state.currentStep++;
    if (state.currentStep === 8) showResults();
    updateUI();
}

function previousStep() {
    if (state.currentStep > 1) { state.currentStep--; updateUI(); }
}

function updateUI() {
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    document.getElementById(`step-${state.currentStep}`).classList.add('active');

    const displayedSteps = state.totalSteps - 1;
    const progress = Math.min(state.currentStep, displayedSteps) / displayedSteps * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    const counter = document.getElementById('stepCounter');
    counter.innerHTML = state.currentStep <= displayedSteps
        ? `<span class="step-label">Stap ${state.currentStep}</span> van ${displayedSteps}`
        : `Resultaten`;

    const btnPrev = document.getElementById('btnPrevious');
    const btnNext = document.getElementById('btnNext');
    const navEl = document.getElementById('navButtons');
    btnPrev.disabled = state.currentStep === 1;

    if (state.currentStep === 8) {
        navEl.style.display = 'none';
    } else {
        navEl.style.display = 'flex';
        btnPrev.textContent = '← Terug';
        btnNext.textContent = state.currentStep === 7 ? 'Zie resultaten →' : 'Volgende →';
        if(state.currentStep===2)readParty(false);
        else renderStepOptions(state.currentStep);
        renderSelectionSummary();
    }
    const heading=document.querySelector('.step.active h2');
    if(heading&&document.activeElement!==document.body){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
    document.querySelector('.progress-bar')?.setAttribute('aria-valuenow',String(Math.min(state.currentStep,7)));
    document.getElementById('kh-step-error').hidden=true;
}

function choiceHasSupply(key,value) {
    if(value==='geen-voorkeur')return true;
    const illustrated = accommodations.filter(p => p.photo);
    if(key==='faciliteiten'&&['uitgaan','cultuur','woestijnexcursies'].includes(value))return illustrated.some(p=>facilityFits(p,value));
    if(key==='bestemming')return illustrated.some(p=>p.country===value||CONTINENT_OF[p.country]===value);
    if(key==='vakantietype'&&[...PRIMARY_TYPES,'adult-only-trip'].includes(value))return illustrated.some(p=>holidayFit(p,value)>0);
    return true;
}
function renderStepOptions(stepNumber) {
    const stepEl = document.getElementById(`step-${stepNumber}`);
    if (!stepEl) return;
    const selected = state.answers[getStepKey(stepNumber)];
    stepEl.querySelectorAll('.option-card').forEach(card => {
        const v=card.getAttribute('data-value');
        card.hidden=!choiceHasSupply(getStepKey(stepNumber),v) && !selected.includes(v);
        card.classList.toggle('selected', selected.includes(v));
        card.setAttribute('aria-pressed',String(selected.includes(v)));
    });
}

// Display label-lookup voor summary-chips (keuzes die door de
// flow verzameld zijn). Synchroon met keuzehulp.html data-value's.
const valueLabels = {
    'families-babies': 'Baby’s', 'families-kids': 'Kinderen',
    'families-teens': 'Tieners', 'volwassenen': 'Volwassenen',
    'seniors': 'Senioren', 'couples': 'Mijn partner', 'friends': 'Vrienden',
    'solo': 'Alleen ik', 'pets': 'Huisdieren',
    'hotel': 'Hotels', 'camping': 'Campings', 'holiday-park': 'Vakantieparken',
    'city-trip': 'Weekendjes weg', 'sun': 'Zonvakanties', 'winter': 'Wintervakanties',
    'adult-only-trip': 'Alleen voor volwassenen', 'ontspanning-vakantie': 'Een ontspannen vakantie',
    'actief-vakantie': 'Een actieve vakantie',
    'budget': 'Voordelig', 'comfort': 'Middenklasse', 'luxe': 'Luxe',
    'duitsland': 'Duitsland', 'netherlands': 'Nederland', 'frankrijk': 'Frankrijk',
    'italie': 'Italië', 'spanje': 'Spanje', 'belgie': 'België', 'oostenrijk': 'Oostenrijk', 'portugal': 'Portugal', 'kroatie': 'Kroatië', 'luxemburg':'Luxemburg', 'denemarken':'Denemarken', 'tsjechie':'Tsjechië', 'polen':'Polen', 'zwitserland':'Zwitserland', 'slovenie':'Slovenië', 'ierland':'Ierland', 'griekenland':'Griekenland', 'egypte':'Egypte',
    'europa': 'Heel Europa', 'azie': 'Azië', 'afrika': 'Afrika', 'amerika': 'Amerika',
    'aan-zee': 'Aan zee', 'in-bergen': 'In de bergen', 'aan-meer': 'Aan een meer',
    'natuur': 'Dicht bij de natuur', 'centrum': 'Dicht bij het centrum',
    'afgelegen': 'Afgelegen',
    'tent': 'Tent', 'caravan': 'Caravan', 'mobile-home': 'Stacaravan', 'bungalow': 'Bungalow',
    'chalet': 'Chalet', 'safari-tent': 'Safaritent', 'villa': 'Villa',
    'hotel-kamer': 'Hotelkamer', 'appartement': 'Appartement',
    'uitgaan':'Uitgaan in de buurt', 'cultuur':'Musea en cultuur', 'woestijnexcursies':'Woestijnexcursies in de regio',
    'binnenzwembad': 'Binnenzwembad', 'glijbanen': 'Glijbanen', 'kids-fun': 'Kinderpret',
    'all-inclusive': 'All-inclusive', 'sports-games': 'Sport en spel',
    'outdoor': 'Buitenactiviteiten', 'relax': 'Ontspanning',
    'bezienswaardigheden': 'Bezienswaardigheden', 'fietsroutes': 'Fietsroutes',
    'looproutes': 'Looproutes', 'pet-friendly': 'Huisdieren welkom', 'facility-luxe': 'Luxe',
    'entertainment': 'Entertainment', 'open-bar': 'Open bar', 'live-muziek': 'Livemuziek',
    'aan-strand': 'Aan het strand',
    'geen-voorkeur': 'Geen voorkeur'
};

function renderSelectionSummary() {
    const stepEl = document.getElementById(`step-${state.currentStep}`);
    if (!stepEl) return;
    const existing = stepEl.querySelector('.selection-summary');
    if (existing) existing.remove();

    const chips = [];
    for (let s = 1; s < state.currentStep; s++) {
        if(s===2 && state.party?.total){
            chips.push(personCount(state.party.total));
            if(state.party.pets)chips.push(petCount(state.party.pets));
            continue;
        }
        const values = s===1&&state.currentStep>2 ? effectivePartyGroups(state.answers.reisgezelschap,state.party) : state.answers[getStepKey(s)] || [];
        values.forEach(v => {
            if (v !== 'geen-voorkeur') chips.push(valueLabels[v] || v);
        });
    }
    if (chips.length === 0) return;

    const summary = document.createElement('div');
    summary.className = 'selection-summary';
    summary.innerHTML = `<span class="label">Jouw keuzes tot nu toe:</span>` +
        chips.map(c => `<span class="selection-chip">${c}</span>`).join('');
    const subtitle = stepEl.querySelector('.subtitle');
    subtitle.insertAdjacentElement('afterend', summary);
}

// ============================================================
//  RESULTS RENDERING
//  Hier sluit de engine aan op het bestaande card-template.
//  We voegen toe: tier-label naast de match-pct, en de cautions
//  als aparte "minder geschikt"-rij onderin de explainer.
// ============================================================
// Occupancy is derived only from limits published for exact units in the
// existing editorial stay catalogue. A bed, room size or generic range
// without a specific unit is not evidence that the whole group fits.
function publishedCapacity(stay) {
    const meta=String(stay.meta||'').toLowerCase();
    const name=String(stay.name||'').toLowerCase();
    if(/per type|afhankelijk van (?:type|indeling)|gedeelde slaapzaal|bed in (?:een )?(?:gedeelde|slaapzaal)/i.test(meta+' '+name))return null;
    const groups=meta.match(/\b(\d{1,2})\s+volwassenen?\s*(?:en|\+)\s*(\d{1,2})\s+(?:kinderen?|baby(?:’s|'s)?)(?![a-z])/);
    if(groups){
        return {total:Number(groups[1])+Number(groups[2]),adults:Number(groups[1]),minors:Number(groups[2])};
    }
    let match=meta.match(/(?:^|[^\d+])(?:\d{1,2}\s*(?:[-–—]|tot|t\/m|of)\s*)?(\d{1,2})\s*(?:personen?|gasten|pers\.(?![a-z]))\b|(?:^|[^\d+])(\d{1,2})\s+pers\.(?=\s|$)/i);
    if(/\d+\s*\+\s*\d+\s*(?:personen?|gasten)/.test(meta))return null;
    if(!match)match=name.match(/^\s*(\d{1,2})[-\s]persoons(?:kamer|chalet|bungalow|cottage|vakantiehuis|villa|tent|lodge|appartement|woning)?\b/);
    if(!match)return null;
    const total=Number(match[1]||match[2]);
    if(total<1||total>99)return null;
    const limit=meta.match(/\bmax(?:imaal|imum)?\.?\s*(\d{1,2})\s+volwassenen?\b/);
    return {total,adults:limit?Number(limit[1]):null,minors:null};
}

function groupFit(acc, party, withPet) {
    if(!party?.total)return {status:'unknown',capacity:null};
    const stays=window.USDetailStays?.[acc.cmsId]||[];
    const minors=party.babies+party.children+party.teens;
    const verified=stays.flatMap(stay=>{
        if(!stay.name||!/^https:\/\//.test(stay.url||''))return [];
        const limit=publishedCapacity(stay);
        return limit?[{...limit,name:stay.name,context:stay.name+' '+(stay.meta||'')+' '+(stay.note||'')}]:[];
    });
    const fitting=verified.filter(s=>party.total<=s.total&&(s.adults===null||(party.adults+(party.seniors||0))<=s.adults)&&(s.minors===null||minors<=s.minors))
        .sort((a,b)=>a.total-b.total);
    if(withPet){
        const dogFit=(party.pets||1)===1 && fitting.find(s=>!/(?:honden?|huisdieren?)\s+(?:zijn\s+)?niet|geen (?:honden?|huisdieren?)/i.test(s.context)
            && (/hondencottage|honden cottage|hondenbungalow|hondvriendelijk|huisdiervriendelijk|honden? (?:is |zijn )?(?:toegestaan|welkom)|huisdieren? (?:is |zijn )?(?:toegestaan|welkom)/i.test(s.context)));
        if(dogFit)return {status:'fit',capacity:dogFit,checkPetType:true};
        if(fitting.length)return {status:'pet-unknown',capacity:fitting[0]};
    }else if(fitting.length)return {status:'fit',capacity:fitting[0]};
    if(verified.length && verified.every(s=>s.total<party.total))
        return {status:'smaller',capacity:null, max:Math.max(...verified.map(s=>s.total))};
    return {status:'unknown',capacity:null};
}

const groupRank = f=>({fit:3,'pet-unknown':2,unknown:1,smaller:0})[f?.status]??1;
function groupCardNote(f,party) {
    if(!party?.total)return '';
    const esc=USCatalog.esc;
    if(f.status==='fit'||f.status==='pet-unknown'){
        const qualifier=f.status==='fit'?'Ruimte voor jullie groep':'Ruimte voor jullie groep; vraag of '+(party.pets>1?'alle '+petCount(party.pets)+' mee mogen':'je huisdier mee mag');
        return '<p class="kh-party-note'+(f.status==='fit'?' kh-party-note--fit':'')+'"><strong>'+qualifier+'</strong><br>'+esc(f.capacity.name)+' · tot '+f.capacity.total+' '+(f.capacity.total===1?'persoon':'personen')+(f.checkPetType?'<br>Check welke huisdieren welkom zijn.':'')+'</p>';
    }
    if(f.status==='smaller')return '<p class="kh-party-note"><strong>Meerdere verblijven navragen</strong><br>Bekende verblijven gaan tot '+f.max+' '+(f.max===1?'persoon':'personen')+'.</p>';
    return '<p class="kh-party-note"><strong>Groepsgrootte nog niet bevestigd</strong><br>Vraag de aanbieder of jullie samen in één verblijf passen.</p>';
}

function chooseResults(answers, party=state.party) {
    answers={...answers,reisgezelschap:effectivePartyGroups(answers.reisgezelschap,party)};
    const withPet=answers.reisgezelschap.includes('pets');
    const desired = answers.faciliteiten.filter(v => v && v !== 'geen-voorkeur');
    const ranked = accommodations.filter(p => p.photo)
        .map(p => ({
            ...p,
            evalResult: evaluateMatch(p, answers),
            groupMatch: groupFit(p,party,withPet),
            facilityHits: desired.filter(v => facilityFits(p, v))
        }))
        .filter(p => !p.evalResult.excluded && p.evalResult.score > 0)
        .sort((a,b) => groupRank(b.groupMatch)-groupRank(a.groupMatch) || b.evalResult.score - a.evalResult.score || b.facilityHits.length - a.facilityHits.length);

    // Een adres zonder bevestigde groepscapaciteit blijft een alternatief.
    const exact = ranked.filter(p => (!party?.total || p.groupMatch.status==='fit') && p.evalResult.score >= 40 && (!desired.length || p.facilityHits.length));
    const exactIds = new Set(exact.map(p => p.id));
    // Laat bij echte alternatieven ook verschil zien in de eerste zes,
    // in plaats van zes vrijwel gelijke resultaten met dezelfde score.
    const options = [
        [answers.vakantietype, (p,v) => holidayFit(p,v) >= 1],
        [answers.bestemming, (p,v) => p.country === v || CONTINENT_OF[p.country] === v],
        [desired, (p,v) => p.facilityHits.includes(v)]
    ];
    const featured = exact.slice(0, 1);
    for (const [choices, fits] of options) {
        const accepted = choices.filter(v => v !== 'geen-voorkeur');
        if (accepted.length < 2) continue;
        for (const v of accepted) {
            if (featured.length >= 5 || featured.some(p => fits(p,v))) continue;
            const comparable = exact.find(p => fits(p,v) && p.evalResult.score >= exact[0].evalResult.score - 15);
            if (comparable) featured.push(comparable);
        }
    }
    const featuredIds = new Set(featured.map(p => p.id));
    return {scored: [...featured, ...exact.filter(p => !featuredIds.has(p.id)),
        ...ranked.filter(p => !exactIds.has(p.id))], exactIds, hasFacilities: desired.length > 0};
}

function showResults() {
    const resultsContainer = document.getElementById('accommodationResults');
    const matchText = document.getElementById('matchText');

    const {scored,exactIds,hasFacilities}=chooseResults(state.answers);
    const groupSummary=document.getElementById('kh-results-party');
    const party=state.party;
    groupSummary.hidden=!party?.total;
    if(party?.total){
        groupSummary.textContent=personCount(party.total)+' · '+partyBreakdown(party)
            +(party.pets?' · '+petCount(party.pets):'')
            +'. De genoemde capaciteit is geen bevestiging van beschikbaarheid.';
    }
    // Aantal totaal gekozen criteria voor de subtitle
    const totalCriteria = Object.values(state.answers)
        .flat()
        .filter(v => v && v !== 'geen-voorkeur').length;

    if (scored.length === 0) {
        // Edge: alle accos uitgesloten of <40%. Toon een eerlijke
        // boodschap i.p.v. niets — laat de gebruiker weten dat de
        // combinatie te beperkend was, en bied "opnieuw"-knop aan.
        resultsContainer.innerHTML = `
            <div class="kh-empty">
                <h3>Geen passende accommodaties met foto</h3>
                <p>Binnen je keuzes hebben we nu geen passend adres met foto. Kies bijvoorbeeld een extra bestemming of pas je vakantietype aan.</p>
            </div>
        `;
        matchText.textContent = `${totalCriteria} criteria • Geen passende matches gevonden`;
        return;
    }

    const renderCard = acc => {
        const alternative = !exactIds.has(acc.id);
        const facilityNote = acc.facilityHits.length
            ? '<p class="kh-facility-note"><strong>Past bij je wensen:</strong> '+acc.facilityHits.map(v => USCatalog.esc(valueLabels[v] || v)).join(', ')+'</p>'
            : hasFacilities ? '<p class="kh-facility-note"><strong>Geen van je gekozen voorzieningen bevestigd.</strong></p>' : '';
        const { score, tier, positives, cautions } = acc.evalResult;
        const tierClass = score >= 90 ? 'tier-perfect' : score >= 75 ? 'tier-strong' : score >= 60 ? 'tier-good' : 'tier-okay';

        const matchPctHTML = `
            <div class="accommodation-card-match ${tierClass}">
                <span class="match-dot" aria-hidden="true"></span>
                <span class="match-pct">${score}%</span>
                <span class="match-label">${alternative ? 'Alternatief' : tier}</span>
            </div>`;

        const explainHTML = (positives.length || cautions.length)
            ? `<ul class="match-explain" aria-label="Waarom dit past">
                   ${positives.map(p => `
                       <li class="match-explain-row match-explain-row--yes">
                           <svg class="match-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
                           <span>${p}</span>
                       </li>`).join('')}
                   ${cautions.map(n => `
                       <li class="match-explain-row match-explain-row--no">
                           <svg class="match-icon" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M8 4v5M8 12v.5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="8" cy="8" r="6.5" stroke="currentColor" stroke-width="1.4" fill="none"/></svg>
                           <span>${n}</span>
                       </li>`).join('')}
               </ul>`
            : '';
        return `
            <div class="accommodation-card" onclick="goToDetail(${acc.id})">
                <div class="accommodation-card-image">${USCatalog.photo(acc)}</div>
                <div class="accommodation-card-content">
                    ${USCatalog.badge(acc)}
                    <h3>${acc.title}</h3>
                    <div class="accommodation-card-location">${acc.location}</div>
                    ${matchPctHTML}
                    ${groupCardNote(acc.groupMatch,party)}
                    ${facilityNote}
                    ${explainHTML}
                    ${USCatalog.comparison(acc)}
                    <button class="accommodation-card-button" onclick="event.stopPropagation(); goToDetail(${acc.id})">Bekijk accommodatie</button>
                </div>
            </div>
        `;
    };

    let next = 0;
    resultsContainer.replaceChildren();
    function updateSummary() {
        const cards = [...resultsContainer.children];
        const exactCount = cards.filter(el => exactIds.has(Number(el.dataset.id))).length;
        matchText.textContent = !cards.length ? 'Geen passende foto’s gevonden'
            : !exactCount ? cards.length+(cards.length===1?' alternatief':' alternatieven')
            : cards.length+' '+(cards.length === 1 ? 'suggestie' : 'suggesties')+
                (cards.length > exactCount ? ' · inclusief alternatieven' : '');
        if (!cards.length) resultsContainer.innerHTML = '<div class="kh-empty"><h3>De foto’s laden niet</h3><p>Probeer het later opnieuw of pas je keuzes aan.</p></div>';
    }
    function addCard() {
        const acc = scored[next++];
        if (!acc) return;
        const template = document.createElement('template');
        template.innerHTML = renderCard(acc).trim();
        const card = template.content.firstElementChild;
        card.dataset.id = String(acc.id);
        card.querySelector('img').addEventListener('error', () => {
            if (!card.isConnected) return;
            card.remove();
            addCard();
            updateSummary();
        }, {once:true});
        resultsContainer.append(card);
    }
    for (let i=0; i<Math.min(6,scored.length); i++) addCard();
    updateSummary();
}

function goToDetail(id) {
    const park = accommodations.find(a => a.id === id);
    if (park) window.location.href = USCatalog.detail(park);
}

function restartFlow() {
    state.currentStep = 1;
    state.party=null;
    Object.keys(partyFields).forEach(key=>{partyInput(key).value='0';partyInput(key).removeAttribute('aria-invalid');});
    Object.keys(state.answers).forEach(k => state.answers[k] = []);
    document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('navButtons').style.display = 'flex';
    updateUI();
}

const KH_GLYPHS={camping:'camping',tent:'camping','safari-tent':'camping',hotel:'hotel','hotel-kamer':'hotel','city-trip':'hotel',relax:'water',binnenzwembad:'water',glijbanen:'water','aan-zee':'water','aan-meer':'water','holiday-park':'park',bungalow:'park',chalet:'park',villa:'park',seniors:'people',couples:'heart',pets:'pet',solo:'person',luxe:'spark','geen-voorkeur':'check'};
document.querySelectorAll('.option-card').forEach(button=>{
 const b=button.querySelector('.card-icon');
 if(b)b.innerHTML=window.USIcon?.(KH_GLYPHS[button.dataset.value]||button.dataset.value)||'';
});
