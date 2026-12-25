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

const DATE_STEP=3;
const DESTINATION_STEP=6;
const stepKeys={1:'reisgezelschap',4:'vakantietype',5:'budget',[DESTINATION_STEP]:'bestemming',7:'ligging',8:'faciliteiten'};
const LAST_QUESTION=8;
const RESULTS_STEP=LAST_QUESTION+1;

const state = {
    currentStep: 1,
    dates: null,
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

const DIRECT_HOLIDAY_STYLES=['feestvakantie','strand-wellness','winter'];
function holidayFit(p, option) {
    if(option==='feestvakantie')return p.rawFacilities?.includes('uitgaan-nabij')?1:0;
    if(option==='strand-wellness')return p.rawFacilities?.includes('spa')&&p.rawFacilities?.some(v=>['aan-zee','strand-nabij'].includes(v))?1:0;
    if(option==='winter')return p.what?.includes('winter')&&p.rawFacilities?.includes('ski-nabij')?1:0;
    if (PRIMARY_TYPES.includes(option)) return hasType(p, option) ? 1 : 0;
    if (option === 'adult-only-trip') return p.audience.adultOnly ? 1 : 0;
    if (p.what?.includes(option) || (option === 'ontspanning-vakantie' &&
        (p.what?.includes('wellness') || p.rawFacilities?.some(v => ['spa','sauna'].includes(v))))) return 1;
    const intents = TAG_INTENTS[option] || [];
    return intersection(intents, p.themes).length / Math.max(1, intents.length);
}

const practicalMatchers={
    binnenzwembad:/\bbinnen(?:zwem)?bad(?:en)?\b|\boverdekt(?:e)? (?:zwem)?bad(?:en)?\b|\boverdekt(?:e)? zwembad\b/,
    buitenzwembad:/\bbuiten(?:zwem)?bad(?:en)?\b|\bopenlucht(?:zwem)?bad\b|\bzwembad in de openlucht\b|\binfinitypool\b|\binfinitybad\b/,
    glijbanen:/\b(?:reuze[n]?|familie)?waterglijba(?:an|nen)(?:toren)?\b|\b(?:zwembad|binnenbad|buitenbad|peuterbad|kinderbad|zwemmeer)(?:\s+\w+){0,3}\s+met\s+(?:een\s+|kleine\s+)?glijba(?:an|nen)\b|^glijbanen, kinderbad\b/,
    peuterbad:/\bpeuter(?:zwem)?bad(?:en)?\b/,
    'kids-fun':/\b(?:peuter(?:zwem)?bad(?:en)?|kinderbad(?:en)?|kinderclub|miniclub|kids[ -]?club|kinderanimatie|animatie voor kinderen|(?:binnen|buiten|water)?speeltuin(?:en)?|binnenspeelparadijs|waterspeelplaats)\b/,
    relax:/\bwellness(?:ruimte|centrum|gedeelte|bad(?:en)?|behandeling(?:en)?|complex|voorzieningen|faciliteiten|zone|wereld|resort|toegang|eiland)?\b|\bspa(?:ruimte|behandeling(?:en)?|complex|centrum|faciliteiten|zone)?\b|\bthalassotherapie\b|\bthermaal(?:\s+(?:binnen|buiten))?\s*(?:zwem)?bad(?:en)?\b/,
    sauna:/\b(?:bio|finse |panorama|infrarood)?sauna(?:s|['’]s)?\b|\bha(?:m|mm)am\b|\bstoombad(?:en)?\b/,
    ontbijt:/\bontbijt(?:buffet|optie|service|mand|restaurant)?\b|\bbreakfast\b/,
    restaurant:/\b(?:restaurant(?:s)?|brasserie|pizzeria|bistro|terrasrestaurant|buffetrestaurant|à-la-carterestaurant)\b/,
    'bar-verblijf':/\b(?:bar|bars|poolbar|lobbybar|strandbar|rooftopbar|wijnbar|snackbar)\b/,
    'keuken-verblijf':/\b(?:kitchenette|keukentje|keuken)\b/,
    'fitness-verblijf':/\b(?:fitness(?:ruimte|centrum|zaal)?|gym|fitnessapparatuur)\b/,
    'parkeren-verblijf':/\b(?:parkeren|parkeergarage|parkeerplaats(?:en)?|parkeergelegenheid|parkeerterrein|parkeerruimte|valetparking)\b/,
    'wifi-verblijf':/\bwi[ -]?fi\b/,
    'fietsverhuur':/\bfiets(?:en)?verhuur\b|\be-bikeverhuur\b|\bfiets- en (?:e-bike|mountainbike|skelter)verhuur\b/,
    'laadpunt-auto':/laad(?:punt|paal|station|mogelijkheid|palen|punten).*(?:elektrische auto|auto’s|auto's|voertuig)|\bev[ -]laadpunt\b/,
    airco:/\bairco\b|\bairconditioning\b|\bklimaatregeling\b/,
    'aangepaste-kamer':/\baangepaste? (?:eenpersoonskamer|tweepersoonskamer|kamer|appartement|woning|huisje|cottages?|bungalows?)\b|\brolstoel(?:vriendelijke|toegankelijke|aangepaste) (?:kamers?|cottages?|woning|bungalows?)\b/,
    'skiberging':/\bski(?:berging|-opslag|opslag|locker|ruimte|verhuur)\b/,
    faciliteiten_sport:/\btennis\b|\bpadel\b|\bvolleybal\b|\bsportvelden?\b|\bminigolf\b|\bbowling\b/
};
function practicalFacilityFits(p, option){
    const re=practicalMatchers[option==='sports-games'?'faciliteiten_sport':option];
    if(!re)return false;
    const known=window.USDetailInfoData?.[p.route];
    if(!known?.facilitySource&&!known?.practical)return false;
    return (known.facilities||[]).some(value=>{
        if(typeof value!=='string')return false;
        const line=value.toLowerCase().replace(/\u00a0/g,' ');
        if(option==='relax'&&(/^(?:baby\s*spa|spa[- ]?bar)\b/.test(line)||/\b(?:via lokale partners|bij lokale partners|in de omgeving|in de buurt|alleen voor leden)\b/.test(line)))return false;
        return !/\b(?:geen|zonder|gesloten voor hotelgasten|niet aanwezig|buiten gebruik|permanent gesloten)\b/.test(line)&&re.test(line);
    });
}

function facilityFits(p, option, party = null) {
    if(option==='peuterbad')return p.rawFacilities?.some(v=>['peuterbad','peuterzwembad'].includes(v))
        ||practicalFacilityFits(p,option);
    if(option==='kids-fun'&&p.rawFacilities?.some(v=>['speeltuin','binnenspeeltuin','waterspeeltuin','kinderclub','kidsclub','miniclub','kinderanimatie','kinderbad','peuterzwembad'].includes(v)))return true;
    if(option==='uitgaan'||option==='cultuur') {
        const nearby=window.USDetailInfoData?.[p.route]?.nearby;
        const hasLinkedSpot=matcher=>Array.isArray(nearby)&&nearby.some(spot=>Array.isArray(spot)
            &&typeof spot[4]==='string'&&spot[4].startsWith('https://')&&matcher.test(spot[2]||''));
        if(option==='uitgaan')return !!p.rawFacilities?.includes('uitgaan-nabij')||p.facilities.includes('uitgaan')
            ||hasLinkedSpot(/^uitgaan$/i);
        return !!p.rawFacilities?.includes('cultuur-nabij')||p.facilities.includes('cultuur')
            ||hasLinkedSpot(/\b(?:museum|architectuur|cultuur|erfgoed|monument|bezienswaardigheid|uitzichtpunt|geschiedenis|kunst)\b/i);
    }
    if(option==='vrouwen-slaapzaal') {
        if(!p.rawFacilities?.includes('dames-slaapzaal'))return false;
        const max=Math.max(0,...(window.USDetailStays?.[p.cmsId]||[]).filter(s=>/^Slaapzaal voor vrouwen/i.test(s.name))
            .map(s=>Number(s.name.match(/met (?:zes|6) bedden/i)?6:s.name.match(/met (?:acht|8) bedden/i)?8:0)));
        return !party?.total || party.total<=max;
    }
    if(option==='prive-groepsverblijf')return !!p.rawFacilities?.includes('privé-groepskamer')&&(!party?.total||groupFit(p,party,party.pets>0).status==='fit');
    if(option==='losse-bedden')return !!p.rawFacilities?.includes('losse-bedden');
    if(option==='relax')return !!p.rawFacilities?.some(v=>['spa','wellness','wellnesscentrum','wellnesscomplex','thermaalbad','thalassotherapie'].includes(v))
        ||practicalFacilityFits(p,'relax');
    if(option==='sauna')return !!p.rawFacilities?.some(v=>['sauna','stoombad','hammam','hamam'].includes(v))
        ||practicalFacilityFits(p,'sauna');
    return practicalFacilityFits(p,option)||p.facilities.includes(option);
}

function confirmedTier(p){
    return p.tier || (p.rawFacilities?.includes('luxe')?'luxe':
        p.rawFacilities?.some(v=>['comfort','middenklasse'].includes(v))?'comfort':null);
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
    if (destinations.length && !destinations.some(v => matchesDestination(acc,v))) {
        return { conflict: true, reason: 'Buiten de gekozen bestemming' };
    }
    const withPet = groups.includes('pets');
    if (withPet && !acc.audience.petFriendly) {
        return { conflict: true, reason: 'Huisdieren niet toegestaan' };
    }
    const holidays = answers.vakantietype;
    const chosenProductTypes = holidays.filter(v => PRIMARY_TYPES.includes(v) || v === 'adult-only-trip' || DIRECT_HOLIDAY_STYLES.includes(v));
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
    { when: (a, x) => !!x.location && a.bestemming.some(v=>matchesDestination(x,v)),
      say: (a, x) => x.location },
    // Faciliteiten — alleen tonen als de gebruiker er om vraagt
    { when: (a, x) => a.faciliteiten.includes('all-inclusive') && (x.facilities.includes('all-inclusive') || hasTheme(x, ['all-inclusive'])),
      say: "All-inclusive beschikbaar" },
    { when: (a, x) => a.faciliteiten.includes('binnenzwembad') && x.facilities.includes('binnenzwembad'),
      say: "Heeft een binnenzwembad" },
    { when: (a, x) => a.faciliteiten.includes('glijbanen') && facilityFits(x,'glijbanen'),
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
    { when: (a, x) => a.faciliteiten.includes('relax') && facilityFits(x,'relax'),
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

// Land → continent (gebruikt door bestemming-scoring om azie/afrika/
// amerika-keuzes te matchen op landen buiten Europa).
const CONTINENT_OF = {
    'netherlands':'europa','duitsland':'europa','frankrijk':'europa','italie':'europa',
    'spanje':'europa','oostenrijk':'europa','belgie':'europa','portugal':'europa','kroatie':'europa','luxemburg':'europa','denemarken':'europa','tsjechie':'europa','polen':'europa','zwitserland':'europa','slovenie':'europa','ierland':'europa','griekenland':'europa',
    'indonesie':'azie','thailand':'azie','japan':'azie','vietnam':'azie','singapore':'azie','malaisie':'azie','hongkong':'azie','zuid-korea':'azie','taiwan':'azie','maldiven':'azie','sri-lanka':'azie',
    'marokko':'afrika','tanzania':'afrika','zuid-afrika':'afrika','egypte':'afrika',
    'usa':'amerika','canada':'amerika','costa-rica':'amerika','mexico':'amerika','brazilie':'amerika'
};

const PROVINCE_LABELS=SITE_DATA.labels.whereNL;
function matchesDestination(park,choice){
    const country=typeof park==='string'?park:park?.country;
    if(!country||!choice)return false;
    if(Object.hasOwn(PROVINCE_LABELS,choice))return country==='netherlands'&&park.where===choice;
    if(choice==='buitenland')return country!=='netherlands';
    if(choice==='europa-buitenland')return country!=='netherlands'&&CONTINENT_OF[country]==='europa';
    return country===choice||CONTINENT_OF[country]===choice;
}

const COUNTRY_LABELS = {
    netherlands: 'Nederland', duitsland: 'Duitsland', frankrijk: 'Frankrijk',
    italie: 'Italië', spanje: 'Spanje', oostenrijk: 'Oostenrijk',
    belgie: 'België', portugal: 'Portugal', kroatie: 'Kroatië', luxemburg:'Luxemburg', 'denemarken':'Denemarken', 'tsjechie':'Tsjechië', 'polen':'Polen', 'zwitserland':'Zwitserland', 'slovenie':'Slovenië', 'ierland':'Ierland', 'griekenland':'Griekenland',
    indonesie:'Indonesië', thailand:'Thailand', japan:'Japan', vietnam:'Vietnam', singapore:'Singapore', malaisie:'Maleisië', hongkong:'Hongkong', 'zuid-korea':'Zuid-Korea', taiwan:'Taiwan', maldiven:'Maldiven', 'sri-lanka':'Sri Lanka',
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
        if(score===null)return;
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
        const tier=confirmedTier(x);
        if(!tier)return null; // onbekend is geen match, maar telt niet als strafpunt
        vals.forEach(v => {
            if (v === tier) { best = Math.max(best, 1); return; }
            if (tierOrder[v] !== undefined && tierOrder[tier] !== undefined) {
                const dist = Math.abs(tierOrder[v] - tierOrder[tier]);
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
            if(matchesDestination(x,v))best=1;
        });
        return best;
    });

    // Ligging — direct setting-match
    categoryScore('ligging', clean.ligging, (vals, x) => {
        let best = 0;
        vals.forEach(v => {
            if (matchesSetting(x,v)) { best = Math.max(best, 1); return; }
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
    if(document.body?.dataset.khView==='all'){ renderAllMatches(); return; }
    populateFlexibleDates();
    buildDestinationOptions();
    const saved=readSearchState();
    if(saved){
        state.answers=saved.answers;
        for(const key of Object.keys(partyFields))partyInput(key).value=String(saved.party[key]);
        state.party=saved.party;
        unknownPartyInput().checked=!!saved.party.unknown;
        state.dates=saved.dates;
        if(saved.dates?.period){
            dateInput('period').value=saved.dates.period;
            setTravelDateMode(true);
        }else if(saved.dates){
            dateInput('arrival').value=saved.dates.arrival;
            dateInput('departure').value=saved.dates.departure;
        }
        state.currentStep=saved.edit?1:RESULTS_STEP;
    }
    const preset=new URLSearchParams(location.search);
    const valid=(n,v,key)=>v&&(key==='bestemming'?!!destinationGroup(v):[...document.querySelectorAll('#step-'+n+' [data-value]')].some(el=>el.dataset.value===v)&&choiceHasSupply(key,v));
    const orgWhere=preset.get('where'),reg=preset.get('region');
    const knownRange={bergen:'in-bergen','aan-zee':'aan-zee'};
    const type=preset.get('what');
    const country=orgWhere==='nederland'?'netherlands':orgWhere||reg;
    const pairs=[[1,preset.get('who')],[4,type],[DESTINATION_STEP,country],[7,knownRange[reg]]];
    for(const [number,value] of saved?[]:pairs){
        const key=getStepKey(number);
        if(valid(number,value,key))state.answers[key]=[value];
    }
    updateUI();
    if(state.currentStep===RESULTS_STEP)showResults();
    attachEventListeners();
    for(const key of ['arrival','departure']){
        dateInput(key).addEventListener('input',()=>{
            syncDateInputs();
            document.getElementById('kh-step-error').hidden=true;
        });
    }
    for(const mode of ['exact','flex']){
        dateInput('mode-'+mode).addEventListener('change',()=>{
            setTravelDateMode(mode==='flex');
            document.getElementById('kh-step-error').hidden=true;
        });
    }
    document.getElementById('kh-date-clear').addEventListener('click',()=>{
        clearTravelDates();
        dateInput('arrival').focus();
    });
    unknownPartyInput().addEventListener('change',()=>{
        document.getElementById('kh-step-error').hidden=true;
        state.party=null;
        readParty(false);
    });
    document.querySelectorAll('.kh-party-button').forEach(button=>{
        button.addEventListener('click',()=>{
            if(button.getAttribute('aria-disabled')==='true'||button.closest('.kh-party-row').hidden)return;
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
    document.querySelectorAll('[data-dest-reset]').forEach(button=>{
        button.addEventListener('click',()=>{
            applyDestinationChoice(button.dataset.destReset,true);
            document.querySelector('.kh-dest-modes button[data-value="'+button.dataset.destReset+'"]').focus();
        });
    });
}

function getStepKey(step) {
    return stepKeys[step];
}

const partyFields = {adults:null,babies:'families-babies',children:'families-kids',teens:'families-teens',seniors:'seniors',pets:'pets'};
const partyInput = key => document.getElementById('kh-party-'+key);
const unknownPartyInput = () => document.getElementById('kh-party-unknown');
function splitEligible(groups,party){
    const adultsOnly=['friends','volwassenen','seniors','couples','geen-voorkeur'];
    return !party?.unknown&&party?.total>=3&&groups.every(g=>adultsOnly.includes(g))
        &&!party.pets&&!party.babies&&!party.children&&!party.teens;
}
function coupleSplitEligible(groups,party){
    return !party?.unknown&&party?.total>=4&&party.total%2===0&&groups.includes('couples')
        &&groups.every(g=>g==='couples'||g==='volwassenen')&&!party.pets&&!party.babies&&!party.children&&!party.teens;
}
function partyWithRooms(groups,party){
    if(!party)return party;
    const couplesRooms=coupleSplitEligible(groups,party);
    const split=couplesRooms||splitEligible(groups,party);
    const {split:_split,couplesRooms:_couples,...counts}=party;
    return {...counts,...(split?{split:true}:{}),...(couplesRooms?{couplesRooms:true}:{})};
}
function visiblePartyKeys(groups){
    const visible=new Set(Object.entries(partyFields).filter(([,tag])=>tag&&groups.includes(tag)).map(([k])=>k));
    const adultIntent=['volwassenen','friends','couples','solo'].some(v=>groups.includes(v));
    // Volwassenen begeleiden kinderen tenzij er alleen begeleiders in 'Senioren' zijn gekozen.
    if(adultIntent||!visible.has('seniors'))visible.add('adults');
    return visible;
}
function soloFixed(groups){return groups.includes('solo')&&groups.every(v=>v==='solo'||v==='pets');}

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
    const words={adults:['volwassene','volwassenen'],babies:['baby of peuter','baby’s en peuters'],children:['kind','kinderen'],teens:['tiener','tieners'],seniors:['senior','senioren']};
    return Object.entries(words).filter(([k])=>p[k]).map(([k,labels])=>p[k]+' '+labels[p[k]===1?0:1]).join(', ');
}
function readParty(validate) {
    const values={};
    const notice=document.getElementById('kh-step-error');
    const groups=state.answers.reisgezelschap, visible=visiblePartyKeys(groups), fixed=soloFixed(groups);
    const unknownInput=unknownPartyInput();
    document.getElementById('kh-unknown-row').hidden=fixed;
    if(fixed)unknownInput.checked=false;
    const unknown=!!unknownInput.checked;
    let invalid=null, missing=null;
    for(const key of Object.keys(partyFields)){
        const control=partyInput(key), row=control.closest('.kh-party-row');
        row.hidden=unknown||!visible.has(key);
        control.removeAttribute('aria-invalid');
        if(!visible.has(key)){control.value='0';values[key]=0;continue;}
        if(unknown){values[key]=0;continue;}
        if(fixed&&key==='adults')control.value='1';
        const n=control.valueAsNumber;
        if(!Number.isInteger(n) || n<0 || n>99){if(!invalid)invalid=control;}
        if(n===0&&!missing&&(groups.includes(partyFields[key])||(key==='adults'&&groups.includes('volwassenen'))))missing=control;
        values[key]=Number.isInteger(n)&&n>=0&&n<=99?n:0;
    }
    document.getElementById('kh-party-help').textContent=unknown
        ? 'Je reisgezelschap blijft meetellen, ook als jullie het aantal nog niet weten.'
        : fixed
        ? (visible.has('pets')?'Je reist alleen. Geef je huisdieren apart op.':'Je reist alleen, dus we tellen één persoon.')
        : visible.has('pets')?'Tel iedereen één keer mee. Huisdieren geef je apart op.'
        : visible.size===1&&visible.has('adults')?'Tel jezelf mee bij het aantal volwassenen.':
          'Tel iedereen één keer mee. Ga terug als je iemand wilt toevoegen of weghalen.';
    const {adults,babies,children,teens,seniors,pets}=values;
    const total=adults+babies+children+teens+seniors;
    for(const key of Object.keys(partyFields)){
        const row=partyInput(key).closest('.kh-party-row');
        const minus=row.querySelector('[data-party-delta="-1"]');
        const plus=row.querySelector('[data-party-delta="1"]');
        const locked=fixed&&key==='adults';
        minus.setAttribute('aria-disabled',String(locked||values[key]===0));
        plus.setAttribute('aria-disabled',String(locked||(key==='pets'?pets:total)>=99));
        minus.tabIndex=locked?-1:0;
        plus.tabIndex=locked?-1:0;
    }
    const line=document.getElementById('kh-party-total');
    line.hidden=unknown;
    line.textContent=(total?personCount(total)+' in totaal':'Voeg minstens één persoon toe.')+(pets?' · '+petCount(pets):'');
    if(unknown){
        if(validate)state.party={...values,total:0,unknown:true};
        return validate?true:undefined;
    }
    if(!validate)return;
    if(invalid || missing || !total || total>99){
        const firstPerson=Object.keys(partyFields).find(k=>visible.has(k)&&k!=='pets');
        const chosen=invalid||missing||partyInput(firstPerson);
        chosen.setAttribute('aria-invalid','true');
        notice.textContent=missing&&!invalid&&total<=99
          ? 'Vul het aantal in bij elke gekozen groep, of ga terug om de keuze weg te halen.'
          : 'Geef aan hoeveel personen meegaan (1 t/m 99). Huisdieren tellen apart.';
        notice.hidden=false;
        chosen.closest('.kh-party-row').querySelector('[data-party-delta="1"]').focus();
        return false;
    }
    state.party=partyWithRooms(groups,{...values,total});
    return true;
}

function handleCardClick(card) {
    const value = card.getAttribute('data-value');
    const stepKey = getStepKey(state.currentStep);
    let current = state.answers[stepKey];
    if(stepKey==='bestemming'){applyDestinationChoice(value);return;}
    if (value === 'geen-voorkeur') {
        current = card.classList.contains('selected')&&card.closest('.options-grid').querySelectorAll('.option-card:not([hidden])').length>1 ? [] : ['geen-voorkeur'];
    } else {
        if (current.includes('geen-voorkeur')) current = current.filter(v => v !== 'geen-voorkeur');
        const idx = current.indexOf(value);
        if (idx > -1) current.splice(idx, 1); else current.push(value);
    }
    state.answers[stepKey] = current;
    if(stepKey==='reisgezelschap'){
        state.party=null;
        if(soloFixed(current))unknownPartyInput().checked=false;
        const allowed=visiblePartyKeys(current);
        for(const key of Object.keys(partyFields)){if(!allowed.has(key))partyInput(key).value='0';}
    }
    document.getElementById('kh-step-error').hidden = true;
    renderStepOptions(state.currentStep);
}

const dateInput=key=>document.getElementById('kh-date-'+key);
const flexibleMode=()=>dateInput('mode-flex')?.checked===true;
function populateFlexibleDates(){
    const select=dateInput('period');
    const attachOptions=(title,rows)=>{
        const group=document.createElement('optgroup');group.label=title;
        rows.forEach(([value,text])=>{
            const option=document.createElement('option');
            option.value=value;option.textContent=text;group.append(option);
        });
        select.append(group);
    };
    attachOptions('Maanden',window.USFlexibleDates.months());
    attachOptions('Seizoenen',Object.entries(window.USFlexibleDates.seasons));
}
function setTravelDateMode(flex){
    dateInput('mode-flex').checked=flex;
    dateInput('mode-exact').checked=!flex;
    dateInput('flex-panel').hidden=dateInput('flex-panel').disabled=!flex;
    dateInput('exact-panel').hidden=dateInput('exact-panel').disabled=flex;
    syncDateInputs();
}
function localDateKey(date=new Date()){
    return [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
function civilDate(value){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value||''))return null;
    const date=new Date(value+'T00:00:00Z');
    return Number.isNaN(date.getTime())||date.toISOString().slice(0,10)!==value?null:date;
}
function travelDates(arrival,departure,today=localDateKey()){
    return civilDate(arrival)&&civilDate(departure)&&arrival>=today&&departure>arrival?{arrival,departure}:null;
}
function travelDatesLabel(dates){
    if(dates?.period)return window.USFlexibleDates.label(dates.period);
    const formatter=new Intl.DateTimeFormat('nl-NL',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
    const start=civilDate(dates.arrival),end=civilDate(dates.departure);
    return formatter.formatRange?formatter.formatRange(start,end):formatter.format(start)+' – '+formatter.format(end);
}
function nightAfter(value){
    const date=civilDate(value);
    if(!date)return '';
    date.setUTCDate(date.getUTCDate()+1);
    const next=date.toISOString().slice(0,10);
    return civilDate(next)?next:'';
}
function syncDateInputs(){
    const a=dateInput('arrival'),d=dateInput('departure'),today=localDateKey();
    a.min=today;
    d.min=nightAfter(civilDate(a.value)&&a.value>=today?a.value:today);
    a.removeAttribute('aria-invalid');d.removeAttribute('aria-invalid');
    const hasDate=!!(a.value||d.value||a.validity.badInput||d.validity.badInput);
    document.getElementById('kh-date-clear').hidden=!hasDate;
    document.getElementById('btnNext').textContent=(hasDate||flexibleMode())?'Volgende →':'Overslaan →';
}
function clearTravelDates(){
    dateInput('arrival').value='';
    dateInput('departure').value='';
    state.dates=null;
    document.getElementById('kh-step-error').hidden=true;
    syncDateInputs();
}
function readTravelDates(){
    if(flexibleMode()){
        state.dates=window.USFlexibleDates.parse(dateInput('period').value)||window.USFlexibleDates.parse('geen-voorkeur');
        return true;
    }
    const a=dateInput('arrival'),d=dateInput('departure');
    if(!a.value&&!d.value&&!a.validity.badInput&&!d.validity.badInput){state.dates=null;return true;}
    const valid=travelDates(a.value,d.value);
    if(valid){state.dates=valid;return true;}
    let input=d,message='Kies een vertrekdatum na je aankomst.';
    if(!civilDate(a.value)){input=a;message='Vul je aankomstdatum in.';}
    else if(a.value<localDateKey()){input=a;message='Kies een aankomstdatum vanaf vandaag.';}
    else if(!civilDate(d.value)){message='Vul je vertrekdatum in.';}
    input.setAttribute('aria-invalid','true');
    const notice=document.getElementById('kh-step-error');
    notice.textContent=message+' Nog niet zeker? Wis je reisdata om deze stap over te slaan.';
    notice.hidden=false;
    input.focus();
    return false;
}
function showTravelDatesNote(el,dates){
    if(!el)return;
    el.hidden=!dates;
    el.textContent=dates?(dates.period?'Jouw reisperiode: ':'Jouw reisdata: ')+travelDatesLabel(dates)+'. Check beschikbaarheid en prijzen bij de aanbieder.':'';
}
function nextStep() {
    const stepKey = getStepKey(state.currentStep);
    if (state.currentStep === 2) {
        if(!readParty(true))return;
    } else if (state.currentStep===DATE_STEP) {
        if(!readTravelDates())return;
    } else if (state.answers[stepKey].length === 0) {
        const notice = document.getElementById('kh-step-error');
        notice.textContent='Kies minstens één optie of kies ‘Geen voorkeur’.';
        notice.hidden=false;
        return;
    }
    state.currentStep++;
    if (state.currentStep === RESULTS_STEP) showResults();
    updateUI();
}

function previousStep() {
    if (state.currentStep > 1) { state.currentStep--; updateUI(); }
}

function updateUI() {
    document.querySelectorAll('.step').forEach(s => s.classList.remove('active'));
    document.getElementById(`step-${state.currentStep}`).classList.add('active');

    const displayedSteps = LAST_QUESTION;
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

    if (state.currentStep === RESULTS_STEP) {
        navEl.style.display = 'none';
    } else {
        navEl.style.display = 'flex';
        btnPrev.textContent = '← Terug';
        btnNext.textContent = state.currentStep === LAST_QUESTION ? 'Zie resultaten →' : 'Volgende →';
        if(state.currentStep===2)readParty(false);
        else if(state.currentStep===DATE_STEP)syncDateInputs();
        else renderStepOptions(state.currentStep);
    }
    renderSelectionSummary();
    const heading=document.querySelector('.step.active h2');
    if(heading&&document.activeElement!==document.body){heading.focus({preventScroll:true});heading.scrollIntoView({block:'start'});}
    document.querySelector('.progress-bar')?.setAttribute('aria-valuenow',String(Math.min(state.currentStep,displayedSteps)));
    document.getElementById('kh-step-error').hidden=true;
}

const bedroomPreferences = ['prive-groepsverblijf','vrouwen-slaapzaal','losse-bedden'];
const realChoices = values => (values||[]).filter(v=>v!=='geen-voorkeur');
function matchesAudience(p, groups){
    if(groups.includes('pets')&&!p.audience.petFriendly)return false;
    const ages=groups.filter(v=>v.startsWith('families-'));
    if(ages.length&&!ages.some(v=>p.who.includes(v)))return false;
    const intentions=groups.filter(v=>['friends','couples','seniors','solo'].includes(v));
    return !intentions.length||ages.length>0||intentions.some(v=>p.who.includes(v));
}
function matchesSetting(p,value){
    const editorial=window.USQuizSettingEvidence?.[p.route];
    return p.settings.includes(value)||(value==='natuur'&&p.rawFacilities?.includes('natuur'))
        ||Boolean(editorial&&Object.hasOwn(editorial,value));
}
function matchesDimension(p,key,value,party){
    if(key==='reisgezelschap')return value==='volwassenen'||matchesAudience(p,[value]);
    if(key==='vakantietype')return holidayFit(p,value)>0;
    if(key==='budget')return confirmedTier(p)===value;
    if(key==='bestemming')return matchesDestination(p,value);
    if(key==='ligging')return matchesSetting(p,value);
    if(key==='faciliteiten')return facilityFits(p,value,party);
    return false;
}
function contextOffers(step, answers=state.answers, party=state.party, includeUnknownBudget=true){
    const groups=realChoices(effectivePartyGroups(answers.reisgezelschap,party));
    const dimensions=Object.entries(stepKeys)
        .filter(([n,key])=>Number(n)<step && key!=='reisgezelschap' && key!=='faciliteiten')
        .map(([,key])=>[key,realChoices(answers[key])]).filter(([,values])=>values.length);
    return accommodations.filter(p=>p.photo&&(step===1||matchesAudience(p,groups))
        &&!(step>1&&p.audience.adultOnly&&groups.some(v=>v.startsWith('families-')))
        &&dimensions.every(([key,values])=>(includeUnknownBudget&&key==='budget'&&!confirmedTier(p))
            ||values.some(v=>matchesDimension(p,key,v,party))));
}
// URL presets are checked globally; visible choices then use the specific earlier answers.
function choiceHasSupply(key,value){
    return value==='geen-voorkeur'||accommodations.some(p=>p.photo&&matchesDimension(p,key,value,null));
}
const destinationModes=['netherlands','buitenland','geen-voorkeur'];
const legacyDestinations=['europa','europa-buitenland','azie','afrika','amerika'];

function destinationGroup(value){
    if(destinationModes.includes(value))return value;
    if(Object.hasOwn(PROVINCE_LABELS,value))return 'netherlands';
    if(Object.hasOwn(COUNTRY_LABELS,value)||legacyDestinations.includes(value))return 'buitenland';
    return null;
}
function toggleDestination(current,value,reset=false){
    const group=destinationGroup(value);
    if(!group)return current;
    if(destinationModes.includes(value)){
        return !reset&&current.length>0&&current.every(v=>destinationGroup(v)===value)?current:[value];
    }
    const specifics=current.filter(v=>destinationGroup(v)===group&&!destinationModes.includes(v)&&!legacyDestinations.includes(v));
    const updated=specifics.includes(value)?specifics.filter(v=>v!==value):[...specifics,value];
    return updated.length?updated:[group];
}
function applyDestinationChoice(value,reset=false){
    state.answers.bestemming=toggleDestination(state.answers.bestemming,value,reset);
    renderDestinationOptions();
    document.getElementById('kh-step-error').hidden=true;
}
function destinationLists(){
    const available=new Set(accommodations.filter(p=>p.photo&&p.country!=='netherlands').map(p=>p.country));
    const sorted=entries=>entries.sort((a,b)=>a[1].localeCompare(b[1],'nl'));
    const countries=sorted(Object.entries(COUNTRY_LABELS).filter(([country])=>available.has(country)));
    return {
        province:sorted(Object.entries(PROVINCE_LABELS)),
        europe:countries.filter(([country])=>CONTINENT_OF[country]==='europa'),
        outside:countries.filter(([country])=>CONTINENT_OF[country]&&CONTINENT_OF[country]!=='europa'),
    };
}
function buildDestinationOptions(){
    for(const [list,entries] of Object.entries(destinationLists())){
        const target=document.getElementById('kh-dest-'+list+'-list');
        for(const [value,label] of entries){
            const button=document.createElement('button');
            button.type='button';
            button.className='option-card';
            button.dataset.value=value;
            button.setAttribute('aria-pressed','false');
            const title=document.createElement('span');
            title.className='kh-option-title';
            title.textContent=label;
            button.append(title);
            target.append(button);
        }
    }
}
function renderDestinationOptions(){
    const step=document.getElementById('step-'+DESTINATION_STEP);
    if(!step)return;
    const selected=state.answers.bestemming||[];
    const groups=new Set(selected.map(destinationGroup));
    for(const mode of ['netherlands','buitenland']){
        const open=groups.has(mode);
        step.querySelector(mode==='netherlands'?'#kh-dest-domestic':'#kh-dest-foreign').hidden=!open;
        const reset=step.querySelector('[data-dest-reset="'+mode+'"]');
        reset.hidden=!open||!selected.some(v=>v!==mode&&destinationGroup(v)===mode);
    }
    for(const card of step.querySelectorAll('.option-card')){
        const value=card.dataset.value, main=destinationModes.includes(value);
        const active=main?groups.has(value):selected.includes(value);
        card.classList.toggle('selected',active);
        card.setAttribute('aria-pressed',String(active));
        if(main&&value!=='geen-voorkeur')card.setAttribute('aria-expanded',String(active));
    }
    const legacy=step.querySelector('#kh-dest-legacy');
    const regions=selected.filter(v=>legacyDestinations.includes(v));
    legacy.hidden=!regions.length;
    legacy.textContent=regions.length?'Eerder gekozen regio: '+regions.map(v=>valueLabels[v]).join(', ')+'.':'';
    const note=step.querySelector('.kh-context-note');
    const preferred=realChoices(selected);
    if(note){
        note.hidden=!preferred.length||contextOffers(DESTINATION_STEP).some(p=>preferred.some(v=>matchesDestination(p,v)));
        if(!note.hidden)note.textContent='Bij je eerdere keuzes hebben we hier nog geen passend aanbod. Kies een andere bestemming of pas je eerdere wensen aan.';
    }
}
const isFamilyChoice=value=>value.startsWith('families-');
function facilityOptionContext(pool, answers=state.answers, party=state.party){
    const groups=effectivePartyGroups(answers.reisgezelschap,party);
    const family=groups.some(isFamilyChoice);
    const young=groups.some(g=>g==='families-babies'||g==='families-kids');
    const withPet=groups.includes('pets');
    const bedroomGroup=groups.some(g=>g==='friends'||g==='solo');
    const wantedEvenWithoutMatch=new Set([
        ...(family?['kids-fun','glijbanen']:[]),
        ...(young?['peuterbad']:[]),
        ...(withPet?['pet-friendly']:[]),
        ...(answers.vakantietype?.some(v=>['strand-wellness','ontspanning-vakantie'].includes(v))?['relax']:[])
    ]);
    const applicable=value=>{
        if(value==='pet-friendly')return withPet;
        if(value==='kids-fun')return family;
        if(value==='peuterbad')return young;
        if(value==='vrouwen-slaapzaal')return bedroomGroup&&!family;
        if(bedroomPreferences.includes(value))return bedroomGroup;
        return true;
    };
    return value=>{
        if(value==='geen-voorkeur')return 'matched';
        if(!applicable(value))return 'hidden';
        if(pool.some(p=>facilityFits(p,value,party)))return 'matched';
        return wantedEvenWithoutMatch.has(value)?'preference':'hidden';
    };
}
function renderStepOptions(stepNumber) {
    if(stepNumber===DESTINATION_STEP){renderDestinationOptions();return;}
    const stepEl = document.getElementById('step-'+stepNumber);
    if (!stepEl) return;
    const key=getStepKey(stepNumber), opts=[...stepEl.querySelectorAll('.option-card')];
    const pool=contextOffers(stepNumber);
    const provisionStatus=key==='faciliteiten'?facilityOptionContext(pool):null;
    const visibility=new Map(opts.map(card=>{
        const v=card.dataset.value;
        return [v,provisionStatus?provisionStatus(v):
            v==='geen-voorkeur'||key==='budget'||pool.some(p=>matchesDimension(p,key,v,state.party))?'matched':'hidden'];
    }));
    const visible=new Set([...visibility].filter(([,status])=>status!=='hidden').map(([v])=>v));
    const previous=state.answers[key];
    let selected=previous.filter(v=>visible.has(v));
    if(visible.size===1) selected=['geen-voorkeur'];
    state.answers[key]=selected;
    for(const card of opts){
        const v=card.dataset.value;
        if(provisionStatus){
            const withoutMatch=visibility.get(v)==='preference';
            const badge=card.querySelector('.kh-facility-status');
            if(badge)badge.hidden=!withoutMatch;
        }
        card.hidden=!visible.has(v);
        card.classList.toggle('selected',selected.includes(v));
        card.setAttribute('aria-pressed',String(selected.includes(v)));
    }
    const empty=stepEl.querySelector('.kh-context-note');
    if(empty){
        if(key==='budget'){
            const hasKnown=pool.some(p=>confirmedTier(p));
            const chosen=realChoices(selected);
            const hasChosen=chosen.length===0||pool.some(p=>chosen.includes(confirmedTier(p)));
            empty.hidden=hasKnown&&hasChosen;
            if(!empty.hidden)empty.textContent=chosen.length
                ? 'Voor deze prijsklasse kennen we nog geen passend verblijf bij je eerdere keuzes. Waar de prijsklasse onbekend is, geven we dat aan.'
                : 'Voor je eerdere keuzes zijn de prijsklassen nog niet bekend. Je kunt wel je voorkeur doorgeven.';
        }else{
            const hasConfirmed=[...visibility].some(([v,status])=>v!=='geen-voorkeur'&&status==='matched');
            empty.hidden=provisionStatus?hasConfirmed:visible.size>1;
            if(!empty.hidden)empty.textContent=provisionStatus&&visible.size>1
                ? 'Bij je eerdere keuzes is nog geen van deze voorzieningen bevestigd. Je kunt je wensen wel aangeven of teruggaan om ruimer te zoeken.'
                : 'Geen extra opties met bevestigd aanbod. Kies ‘Geen voorkeur’ of ga terug om je keuzes aan te passen.';
        }
    }
}

// Display label-lookup voor summary-chips (keuzes die door de
// flow verzameld zijn). Synchroon met keuzehulp.html data-value's.
const valueLabels = {
    'families-babies': 'Baby’s en peuters', 'families-kids': 'Kinderen',
    'families-teens': 'Tieners', 'volwassenen': 'Volwassenen',
    'seniors': 'Senioren', 'couples': 'Mijn partner', 'friends': 'Vrienden',
    'solo': 'Alleen ik', 'pets': 'Huisdieren',
    'hotel': 'Hotels', 'camping': 'Campings', 'holiday-park': 'Vakantieparken',
    'city-trip': 'Weekendjes weg', 'sun': 'Zonvakanties', 'winter': 'Skiën & wintersport', 'feestvakantie':'Feestvakantie', 'strand-wellness':'Strand & wellness',
    'adult-only-trip': 'Alleen voor volwassenen', 'ontspanning-vakantie': 'Een ontspannen vakantie',
    'actief-vakantie': 'Een actieve vakantie',
    'budget': 'Voordelig', 'comfort': 'Middenklasse', 'luxe': 'Luxe',
    'duitsland': 'Duitsland', 'netherlands': 'Nederland', 'frankrijk': 'Frankrijk',
    'italie': 'Italië', 'spanje': 'Spanje', 'belgie': 'België', 'oostenrijk': 'Oostenrijk', 'portugal': 'Portugal', 'kroatie': 'Kroatië', 'luxemburg':'Luxemburg', 'denemarken':'Denemarken', 'tsjechie':'Tsjechië', 'polen':'Polen', 'zwitserland':'Zwitserland', 'slovenie':'Slovenië', 'ierland':'Ierland', 'griekenland':'Griekenland', 'egypte':'Egypte',
    ...COUNTRY_LABELS, ...PROVINCE_LABELS, 'buitenland':'Buitenland', 'europa-buitenland':'Europa buiten Nederland',
    'europa': 'Heel Europa', 'azie': 'Azië', 'afrika': 'Afrika', 'amerika': 'Amerika',
    'aan-zee': 'Aan zee', 'in-bergen': 'In de bergen', 'aan-meer': 'Aan een meer of recreatieplas',
    'natuur': 'Dicht bij de natuur', 'centrum': 'In de stad of dicht bij het centrum',
    'afgelegen': 'Afgelegen',
    'tent': 'Tent', 'caravan': 'Caravan', 'mobile-home': 'Stacaravan', 'bungalow': 'Bungalow',
    'chalet': 'Chalet', 'safari-tent': 'Safaritent', 'villa': 'Villa',
    'hotel-kamer': 'Hotelkamer', 'appartement': 'Appartement',
    'uitgaan':'Uitgaan in de buurt', 'cultuur':'Bezienswaardigheden in de buurt', 'woestijnexcursies':'Woestijnexcursies in de regio',
    'binnenzwembad': 'Binnenzwembad', 'glijbanen': 'Glijbanen', 'kids-fun': 'Kinderpret', peuterbad:'Peuterbad',
    'all-inclusive': 'All-inclusive', 'sports-games': 'Sport en spel',
    'outdoor': 'Buitenactiviteiten', 'relax': 'Wellness of spa',
    'bezienswaardigheden': 'Bezienswaardigheden', 'fietsroutes': 'Fietsroutes',
    'looproutes': 'Looproutes', 'pet-friendly': 'Huisdieren welkom', 'facility-luxe': 'Luxe',
    'entertainment': 'Entertainment', 'open-bar': 'Open bar', 'live-muziek': 'Livemuziek',
    'aan-strand': 'Aan het strand',
    'prive-groepsverblijf':'Eigen verblijf voor jullie groep','vrouwen-slaapzaal':'Slaapzaal alleen voor vrouwen','losse-bedden':'Losse bedden beschikbaar',
    'buitenzwembad':'Buitenzwembad', 'sauna':'Sauna of stoombad', 'ontbijt':'Ontbijt mogelijk', 'restaurant':'Restaurant bij het verblijf', 'bar-verblijf':'Bar bij het verblijf', 'keuken-verblijf':'Zelf koken', 'fitness-verblijf':'Fitness', 'parkeren-verblijf':'Parkeren', 'wifi-verblijf':'Wifi', 'fietsverhuur':'Fietsverhuur', 'laadpunt-auto':'Laadpunt voor elektrische auto', 'airco':'Airconditioning', 'aangepaste-kamer':'Aangepast verblijf of kamer', 'skiberging':'Skiberging of -verhuur',
    'geen-voorkeur': 'Geen voorkeur'
};

function renderSelectionSummary() {
    const stepEl = document.getElementById(`step-${state.currentStep}`);
    if (!stepEl) return;
    const existing = stepEl.querySelector('.selection-summary');
    if (existing) existing.remove();

    const chips = [];
    for (let s = 1; s < state.currentStep; s++) {
        if(s===DATE_STEP&&state.dates){
            chips.push(travelDatesLabel(state.dates));
            continue;
        }
        if(s===2 && state.party?.unknown){
            chips.push('Aantal reizigers nog onbekend');
            continue;
        }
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
    const isResults=state.currentStep===RESULTS_STEP;
    summary.className='selection-summary'+(isResults?' kh-results-choices':'');
    if(isResults){summary.setAttribute('role','group');summary.setAttribute('aria-label','Jouw gekozen voorkeuren');}
    const label=isResults?'Jouw keuzes:':'Jouw keuzes tot nu toe:';
    summary.innerHTML=`<span class="label">${label}</span>`+
        [...new Set(chips)].map(c=>`<span class="selection-chip">${USCatalog.esc(c)}</span>`).join('');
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
        return {total:Number(groups[1])+Number(groups[2]),adults:Number(groups[1]),minors:Number(groups[2]),under12:/jonger dan 12 jaar|onder 12 jaar/.test(meta)};
    }
    let match=meta.match(/(?:^|[^\d+])(?:\d{1,2}\s*(?:[-–—]|tot|t\/m|of)\s*)?(\d{1,2})\s*(?:perso(?:on|nen)|gasten|pers\.(?![a-z]))\b|(?:^|[^\d+])(\d{1,2})\s+pers\.(?=\s|$)/i);
    if(/\d+\s*\+\s*\d+\s*(?:perso(?:on|nen)|gasten)/.test(meta))return null;
    if(!match)match=name.match(/^\s*(\d{1,2})[-\s]persoons(?:kamer|chalet|bungalow|cottage|vakantiehuis|villa|tent|lodge|appartement|woning)?\b/);
    if(!match)return null;
    const total=Number(match[1]||match[2]);
    if(total<1||total>99)return null;
    const limit=meta.match(/\bmax(?:imaal|imum)?\.?\s*(\d{1,2})\s+volwassenen?\b/);
    return {total,adults:limit?Number(limit[1]):null,minors:null};
}

function splitRoomFit(acc,party,verified){
    if(!hasType(acc,'hotel'))return null;
    const hostel=acc.rawFacilities?.includes('hostel');
    const rooms=verified.filter(s=>{
        if(!/\b(?:room|zimmer|kamers?|suite|suites|doppelzimmer|mehrbettzimmer|chambre|twin|double)\b/i.test(s.name))return false;
        if(/\b(?:slaapzaal|dorm|dormitory|gedeeld|shared)\b/i.test(s.context)
            &&!/\b(?:privé|privekamer|privékamer|private|gehele|volledige)\b/i.test(s.name))return false;
        if(hostel&&!/\b(?:privé|privékamer|private|tweepersoonskamer|twin|double|doppelzimmer|suite)\b/i.test(s.name+' '+s.context))return false;
        return s.total>0;
    }).map(s=>({...s,limit:Math.min(s.total,s.adults??s.total)})).sort((a,b)=>a.limit-b.limit);
    if(!rooms.length)return null;
    if(party.couplesRooms){
        const room=rooms.find(s=>s.limit>=2);
        if(!room||party.total/2>12)return null;
        return {status:'split',plan:Array.from({length:party.total/2},()=>({people:2,name:room.name}))};
    }
    const pieces=Math.ceil(party.total/rooms.at(-1).limit);
    if(pieces<2||pieces>12)return null;
    const perRoom=Math.floor(party.total/pieces),extra=party.total%pieces;
    const plan=Array.from({length:pieces},(_,i)=>{
        const people=perRoom+(i<extra?1:0);
        return {people,name:rooms.find(r=>r.limit>=people).name};
    });
    return {status:'split',plan};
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
    const fitting=verified.filter(s=>party.total<=s.total&&(s.adults===null||(party.adults+(party.seniors||0))<=s.adults)&&(s.minors===null||minors<=s.minors)&&(!s.under12||!party.teens))
        .sort((a,b)=>a.total-b.total);
    if(withPet){
        const dogFit=(party.pets||1)===1 && fitting.find(s=>!/(?:honden?|huisdieren?)\s+(?:zijn\s+)?niet|geen (?:honden?|huisdieren?)/i.test(s.context)
            && (/hondencottage|honden cottage|hondenbungalow|hondvriendelijk|huisdiervriendelijk|honden? (?:is |zijn )?(?:toegestaan|welkom)|huisdieren? (?:is |zijn )?(?:toegestaan|welkom)/i.test(s.context)));
        if(dogFit)return {status:'fit',capacity:dogFit,checkPetType:true};
        if(fitting.length)return {status:'pet-unknown',capacity:fitting[0]};
    }else if(fitting.length&&!party.couplesRooms)return {status:'fit',capacity:fitting[0]};
    if(!withPet&&party.split&&!party.pets&&!minors){
        const privateBedrooms=item=>{
            const text=item.context.toLowerCase();
            const match=text.match(/(?:^|\s)(\d{1,2}|twee|drie|vier|vijf|zes)\s+slaapkamers?\b/);
            if(!match)return 0;
            return Number(match[1])||({twee:2,drie:3,vier:4,vijf:5,zes:6})[match[1]]||0;
        };
        const singleForCouples=party.couplesRooms&&fitting.find(s=>privateBedrooms(s)>=party.total/2);
        if(singleForCouples)return {status:'fit',capacity:singleForCouples};
        const split=splitRoomFit(acc,party,verified);
        if(split)return split;
    }
    if(!withPet&&fitting.length)return {status:'fit',capacity:fitting[0]};
    if(verified.length && verified.every(s=>s.total<party.total))
        return {status:'smaller',capacity:null, max:Math.max(...verified.map(s=>s.total))};
    return {status:'unknown',capacity:null};
}

const groupRank = f=>({fit:4,split:3,'pet-unknown':2,unknown:1,smaller:0})[f?.status]??1;
function groupCardNote(f,party) {
    if(!party?.total)return '';
    const esc=USCatalog.esc;
    if(f.status==='split'){
        const groups=new Map();
        for(const room of f.plan){
            const key=room.people+'::'+room.name;
            const prev=groups.get(key);
            groups.set(key,{...room,count:(prev?.count||0)+1});
        }
        const labels=[...groups.values()].map(({people,name,count})=>count+' × '+esc(name)+' ('+personCount(people)+' per kamer)');
        return '<p class="kh-party-note kh-party-note--split"><strong>'+f.plan.length+' kamers voor '+personCount(party.total)+'</strong><br>'+labels.join(' · ')+'<br>Bij hetzelfde hotel. Voorbeeldindeling, geen live beschikbaarheid.</p>';
    }
    if(f.status==='fit'||f.status==='pet-unknown'){
        const qualifier=f.status==='fit'?(party.total>1?'Samen in 1 verblijf':'1 verblijf voor 1 persoon'):'Ruimte voor jullie groep; vraag of '+(party.pets>1?'alle '+petCount(party.pets)+' mee mogen':'je huisdier mee mag');
        return '<p class="kh-party-note'+(f.status==='fit'?' kh-party-note--fit':'')+'"><strong>'+qualifier+'</strong><br>'+esc(f.capacity.name)+' · tot '+(f.capacity.under12?f.capacity.adults+' volwassenen en '+f.capacity.minors+' kinderen onder 12':personCount(f.capacity.total))+(f.checkPetType?'<br>Check welke huisdieren welkom zijn.':'')+'</p>';
    }
    if(f.status==='smaller')return '<p class="kh-party-note"><strong>Meerdere verblijven navragen</strong><br>Bekende verblijven gaan tot '+f.max+' '+(f.max===1?'persoon':'personen')+'.</p>';
    return '<p class="kh-party-note"><strong>Groepsgrootte nog niet bevestigd</strong><br>Vraag de aanbieder of jullie samen in één verblijf passen.</p>';
}

function chooseResults(answers, party=state.party) {
    answers={...answers,reisgezelschap:effectivePartyGroups(answers.reisgezelschap,party)};
    const withPet=answers.reisgezelschap.includes('pets');
    party=partyWithRooms(answers.reisgezelschap,party);
    const desired = answers.faciliteiten.filter(v => v && v !== 'geen-voorkeur');
    const ranked = accommodations.filter(p => p.photo)
        .map(p => ({
            ...p,
            evalResult: evaluateMatch(p, answers),
            groupMatch: groupFit(p,party,withPet),
            facilityHits: desired.filter(v => facilityFits(p, v, party))
        }))
        .filter(p => !p.evalResult.excluded && p.evalResult.score > 0)
        .sort((a,b) => groupRank(b.groupMatch)-groupRank(a.groupMatch) || b.evalResult.score - a.evalResult.score || b.facilityHits.length - a.facilityHits.length);

    // Een adres zonder bevestigde groepscapaciteit blijft een alternatief.
    // Prijsklasse zonder live tarief is neutraal: een inhoudelijk geschikte
    // accommodatie valt daardoor niet uit de selectie. Bekende afwijkende
    // prijsklassen en harde randvoorwaarden blijven gewoon meewegen.
    const eligibleIds=new Set(contextOffers(8,answers,party,true).map(p=>p.id));
    const contextualIds=eligibleIds;
    const relevant=p=>!desired.length||p.facilityHits.length>0;
    const exact=ranked.filter(p=>contextualIds.has(p.id)&&(!party?.total||['fit','split'].includes(p.groupMatch.status))&&relevant(p));
    const exactIds = new Set(exact.map(p => p.id));
    const review=ranked.filter(p=>!exactIds.has(p.id)&&eligibleIds.has(p.id)&&p.groupMatch.status!=='smaller'&&relevant(p));
    const reviewIds=new Set(review.map(p=>p.id));
    // Beste kandidaat eerst; geef daarna gekozen alternatieven een plek.
    const options = [
        [answers.vakantietype, (p,v) => holidayFit(p,v)],
        [answers.bestemming, (p,v) => Number(matchesDestination(p,v))],
        [desired, (p,v) => Number(p.facilityHits.includes(v))],
        [answers.budget, (p,v) => Number(confirmedTier(p)===v)],
        [answers.ligging, (p,v) => Number(matchesSetting(p,v))]
    ];
    const featured=exact.slice(0,1);
    const coverageCap=exact.length>=10?8:exact.length>=5?5:exact.length>=3?3:exact.length;
    const lanes=options.map(([choices,fit])=>({
        fit, remaining:realChoices(choices).map(value=>({
            value,fitsAt:exact.some(p=>fit(p,value)>=1)?1:Number.MIN_VALUE
        }))
    })).filter(lane=>lane.remaining.length>1);
    while(featured.length<coverageCap&&lanes.some(lane=>lane.remaining.length)){
        for(const lane of lanes){
            if(featured.length>=coverageCap)break;
            while(lane.remaining.length){
                const {value,fitsAt}=lane.remaining.shift();
                if(featured.some(p=>lane.fit(p,value)>=fitsAt))continue;
                const representative=exact.find(p=>lane.fit(p,value)>=fitsAt);
                if(representative){
                    featured.push(representative);
                    break;
                }
            }
        }
    }
    const featuredIds = new Set(featured.map(p => p.id));
    const ordered=[...featured,...exact.filter(p=>!featuredIds.has(p.id))];
    if(party?.split)ordered.sort((a,b)=>groupRank(b.groupMatch)-groupRank(a.groupMatch));
    return {scored: [...ordered,
        ...review,...ranked.filter(p=>!exactIds.has(p.id)&&!reviewIds.has(p.id))],
        exactIds, reviewIds, hasFacilities: desired.length > 0};
}

function topSize(count){
    return Math.min(15,count);
}
// Use the same ordered selection on the preview and full results page.
// If group capacity is not established, frame the selection as suggestions
// rather than promising confirmed suitability.
function resultSelection(scored,exactIds,reviewIds){
    const exact=scored.filter(p=>exactIds.has(p.id));
    const review=scored.filter(p=>reviewIds.has(p.id));
    if(exact.length){
        // Keep the strongest matches first. If the shortlist is sparse,
        // retain relevant options with less certain capacity as suggestions.
        const extras=review.slice(0,Math.max(0,3-exact.length));
        return {items:[...exact,...extras],kind:extras.length?'mixed':'match'};
    }
    if(review.length)return {items:review,kind:'suggestion'};
    return {items:scored,kind:'alternative'};
}
// Laat beide indelingen zien als beide passen, ook in een korte selectie.
function withRoomVariety(matches,limit){
    if(limit<2||matches.length<=limit)return matches;
    const front=matches.slice(0,limit);
    const missing=['fit','split'].find(kind=>!front.some(p=>p.groupMatch.status===kind));
    if(!missing)return matches;
    const next=matches.findIndex((p,i)=>i>=limit&&p.groupMatch.status===missing);
    if(next<0)return matches;
    const ordered=matches.slice();
    ordered.splice(limit-1,0,ordered.splice(next,1)[0]);
    return ordered;
}
function showResults() {
    const resultsContainer = document.getElementById('accommodationResults');
    const matchText=document.getElementById('matchText');
    const previewNote=document.getElementById('kh-preview-note');
    previewNote.hidden=true;

    const {scored,exactIds,reviewIds,hasFacilities}=chooseResults(state.answers);
    const all=document.getElementById('kh-all-link');
    const selection=resultSelection(scored,exactIds,reviewIds);
    const number=selection.items.length;
    const isMatch=selection.kind==='match';
    document.querySelector('#step-9 h2').textContent=isMatch||selection.kind==='mixed'?'Deze accommodaties passen bij jou':'Deze accommodaties zijn het bekijken waard';
    all.hidden=!number;
    const size=topSize(number);
    all.textContent=size>=3?'Bekijk jouw Top '+size
        :size===2?'Bekijk beide '+(isMatch?'passende accommodaties':'suggesties')
        :'Bekijk '+(isMatch?'de passende accommodatie':'de suggestie');
    if(number)all.href='Passende-accommodaties.html'+encodeSearchState(state.answers,state.party,false,state.dates);
    else all.removeAttribute('href');
    showTravelDatesNote(document.getElementById('kh-results-dates'),state.dates);
    const groupSummary=document.getElementById('kh-results-party');
    const party=state.party;
    groupSummary.hidden=!(party?.total||party?.unknown);
    if(party?.unknown){
        groupSummary.textContent='We zoeken op jullie voorkeuren, nog niet op het aantal reizigers.';
    }else if(party?.total){
        groupSummary.textContent=personCount(party.total)+' · '+partyBreakdown(party)
            +(party.pets?' · '+petCount(party.pets):'')
            +(party.split?' · We kijken naar één verblijf én naar kamers op hetzelfde adres.':'')
            + (state.dates?'':' Je checkt beschikbaarheid bij de aanbieder.');
    }
    if (scored.length === 0) {
        // Edge: alle accos uitgesloten of <40%. Toon een eerlijke
        // boodschap i.p.v. niets — laat de gebruiker weten dat de
        // combinatie te beperkend was, en bied "opnieuw"-knop aan.
        resultsContainer.innerHTML = `
            <div class="kh-empty">
                <h3>Geen passende accommodaties met foto</h3>
                <p>Binnen je keuzes hebben we nu geen passend adres met foto. Ga terug en probeer ruimere bestemmingen, andere voorzieningen of een ander vakantietype.</p>
            </div>
        `;
        matchText.textContent='Geen passende accommodaties gevonden.';
        return;
    }

    const shortlist=withRoomVariety(withRoomVariety(selection.items,size),Math.min(3,size));
    const showScore=showMeaningfulScore(shortlist.slice(0,3).filter(p=>exactIds.has(p.id)),state.answers);
    const renderCard=acc=>resultCard(acc,{exactIds,reviewIds,hasFacilities,party,answers:state.answers,showScore});

    let next = 0;
    resultsContainer.replaceChildren();
    function updateSummary() {
        const shown=resultsContainer.children.length;
        const noun=isMatch?'passende accommodatie':'suggestie';
        const plural=isMatch?'passende accommodaties':'suggesties';
        matchText.textContent=number===1?'1 '+noun+' gevonden':number+' '+plural+' gevonden';
        previewNote.hidden=!shown;
        if(shown){
            previewNote.textContent=[size>=3?'Jouw Top '+size:'',
                shown<number?'Hieronder zie je '+shown+' van de '+number+'.':'',
                selection.kind==='alternative'?'Deze alternatieven sluiten niet aan op al je voorkeuren.':selection.kind==='suggestion'?'Deze verblijven sluiten aan op je voorkeuren; zie de informatie over de groepsindeling.':selection.kind==='mixed'?'De beste matches staan eerst; daarna aanvullende suggesties.':''].filter(Boolean).join(' · ');
            if(!previewNote.textContent.trim())previewNote.hidden=true;
        }
        if(!shown)resultsContainer.innerHTML='<div class="kh-empty"><h3>De foto’s laden niet</h3><p>Probeer het later opnieuw of pas je keuzes aan.</p></div>';
    }
    function addCard() {
        const acc = shortlist[next++];
        if (!acc) return;
        const card=makeResultCard(acc,renderCard);
        card.querySelector('img')?.addEventListener('error', () => {
            if (!card.isConnected) return;
            card.remove();
            addCard();
            updateSummary();
        }, {once:true});
        resultsContainer.append(card);
    }
    for (let i=0; i<Math.min(3,shortlist.length); i++) addCard();
    updateSummary();
}

function makeResultCard(acc,render){
    const template=document.createElement('template');
    template.innerHTML=render(acc).trim();
    const card=template.content.firstElementChild;
    card.dataset.id=String(acc.id);
    return card;
}

// Keep the evidence above the percentage. A label never implies confirmed
// availability, missing data never turns into a claim of absence, and the
// existing editorial note is property-specific instead of repeated tags.
function matchEvidence(acc,answers,{hasFacilities=false,alternative=false}={}){
    const esc=USCatalog.esc;
    const matchedSettings=realChoices(answers.ligging).filter(v=>matchesSetting(acc,v));
    const requestedFacilities=realChoices(answers.faciliteiten);
    const how=matchedSettings.slice(0,2).map(v=>window.USQuizSettingEvidence?.[acc.route]?.[v]?.[0]||valueLabels[v]);
    const facilityWishes=acc.facilityHits.map(v=>valueLabels[v]||v);
    const notes=[];
    if(alternative && realChoices(answers.ligging).length&&!matchedSettings.length)notes.push('Gekozen ligging niet bevestigd.');
    if(alternative && realChoices(answers.reisgezelschap).length&&!matchesAudience(acc,realChoices(answers.reisgezelschap)))notes.push('Deze plek is niet geselecteerd voor het gekozen reisgezelschap.');
    if(alternative && realChoices(answers.vakantietype).length&&!realChoices(answers.vakantietype).some(v=>holidayFit(acc,v)>0))notes.push('Wijkt af van het gekozen vakantietype.');
    if((hasFacilities||requestedFacilities.length)&&!facilityWishes.length)notes.push('Geen van je gekozen voorzieningen bevestigd.');
    if(acc.facilityHits.includes('vrouwen-slaapzaal'))notes.push('Vraag of de hele groep samen kan slapen; je boekt meestal per bed.');
    if(acc.facilityHits.some(v=>v==='prive-groepsverblijf'||v==='losse-bedden'))notes.push('Controleer de bedindeling van jullie type bij de aanbieder.');
    const matches=[...new Set([...facilityWishes,...how])];
    return '<div class="kh-match-evidence">'
        +(matches.length?'<p class="kh-match-specific"><strong>Past bij je wensen:</strong> '+matches.map(esc).join(' · ')+
            (requestedFacilities.length>1&&facilityWishes.length?' <span class="kh-facility-count">('+facilityWishes.length+' van '+requestedFacilities.length+' gekozen voorzieningen)</span>':'')+'</p>':'')
        +(acc.fitReason?'<p><strong>Van de redactie:</strong> '+acc.fitReason+'</p>':'')
        +(acc.goodToKnow?'<p><strong>Goed om te weten:</strong> '+acc.goodToKnow+'</p>':'')
        +(notes.length?'<p class="kh-match-check"><strong>Let op:</strong> '+notes.map(esc).join(' ')+'</p>':'')
        +'</div>';
}

// Compare scores only inside a set of confirmed results. Equal scores
// are honest ties, not separate numbers that need repeating on each card.
function showMeaningfulScore(results,answers){
    const hasPreferences=Object.values(answers).some(values=>realChoices(values).length);
    return hasPreferences&&new Set(results.map(p=>p.evalResult.score)).size>1;
}
function resultScoreBadge(acc,showScore,compact=false){
    if(!showScore)return '';
    const {score}=acc.evalResult;
    const hint="Inschatting op basis van je keuzes, geen bewijs van beschikbaarheid";
    if(compact){
        const strength=score>=75?'strong':score>=60?'good':'soft';
        return '<div class="kh-compact-matches"><span title="'+hint+'" class="kh-compact-score is-'+strength+'"><strong>'+score+'%</strong> matchscore</span></div>';
    }
    const tone=score>=90?'tier-perfect':score>=75?'tier-strong':score>=60?'tier-good':'tier-okay';
    return '<div class="accommodation-card-match '+tone+'" title="'+hint+'"><span class="match-dot" aria-hidden="true"></span>'+
        '<span class="match-pct">'+score+'%</span><span class="match-label">Matchscore</span></div>';
}
function resultCard(acc,{exactIds,reviewIds,hasFacilities,party,answers,showScore}) {
    const alternative = !exactIds.has(acc.id);
    const matchLabel=reviewIds.has(acc.id)?'Ook interessant':alternative?'Alternatief':'Matchscore';
    return `
        <div class="accommodation-card" onclick="goToDetail(${acc.id})">
            <div class="accommodation-card-image">${USCatalog.photo(acc)}</div>
            <div class="accommodation-card-content">
                ${USCatalog.badge(acc)}
                <h3>${acc.title}</h3>
                <div class="accommodation-card-location">${acc.location}</div>
                ${alternative?'<p class="kh-match-review">'+matchLabel+'</p>':''}
                ${matchEvidence(acc,answers,{hasFacilities,alternative})}
                ${groupCardNote(acc.groupMatch,party)}
                ${resultScoreBadge(acc,!alternative&&showScore)}
                <button class="accommodation-card-button" onclick="event.stopPropagation(); goToDetail(${acc.id})">Bekijk accommodatie</button>
            </div>
        </div>
    `;
}

const SEARCH_KEYS=['reisgezelschap','vakantietype','budget','bestemming','ligging','faciliteiten'];
function addTravelDates(params,dates){
    if(dates?.period){params.set('periode',dates.period);}
    else if(dates){params.set('aankomst',dates.arrival);params.set('vertrek',dates.departure);}
}
function detailForDates(acc,dates){
    const base=USCatalog.detail(acc);
    if(!dates)return base;
    const url=new URL(base,location.href);
    addTravelDates(url.searchParams,dates);
    return url.href;
}
function encodeSearchState(answers,party,edit=false,dates=null){
    const params=new URLSearchParams();
    SEARCH_KEYS.forEach(key=>(answers[key]||[]).forEach(v=>params.append(key,v)));
    if(party?.unknown)params.set('aantal','onbekend');
    else for(const key of Object.keys(partyFields))if(party?.[key]>0)params.set(key,String(party[key]));
    addTravelDates(params,dates);
    if(edit)params.set('bewerken','1');
    return '#zoek?'+params.toString();
}
function readSearchState(hash=location.hash){
    if(!hash.startsWith('#zoek?')||hash.length>6000)return null;
    const search=new URLSearchParams(hash.slice(6)),answers={};
    for(const key of SEARCH_KEYS){
        const choices=[...new Set(search.getAll(key))].filter(v=>Object.hasOwn(valueLabels,v)&&(key!=='bestemming'||destinationGroup(v))).slice(0,40);
        answers[key]=choices.some(v=>v!=='geen-voorkeur')?realChoices(choices):['geen-voorkeur'];
    }
    const priceChoices=['budget','comfort','luxe','geen-voorkeur'];
    answers.budget=answers.budget.filter(v=>priceChoices.includes(v));
    if(!answers.budget.length)answers.budget=['geen-voorkeur'];
    const visible=visiblePartyKeys(answers.reisgezelschap);
    const unknown=search.get('aantal')==='onbekend'&&!soloFixed(answers.reisgezelschap);
    const party={};
    for(const key of Object.keys(partyFields)){
        const n=Number(search.get(key));
        party[key]=!unknown&&visible.has(key)&&Number.isInteger(n)&&n>=0&&n<=99?n:0;
    }
    if(soloFixed(answers.reisgezelschap))party.adults=1;
    party.total=party.adults+party.babies+party.children+party.teens+party.seniors;
    if(unknown)party.unknown=true;
    if((!unknown&&!party.total)||party.total>99||!SEARCH_KEYS.every(key=>search.has(key)))return null;
    return {answers,party:partyWithRooms(answers.reisgezelschap,party),
        dates:travelDates(search.get('aankomst'),search.get('vertrek'))||window.USFlexibleDates.parse(search.get('periode')),edit:search.get('bewerken')==='1'};
}
const MATCH_STAY_LABELS={hotel:'Hotel of resort',camping:'Camping','holiday-park':'Vakantiepark',hostel:'Hostel'};
function compactMatchCard(acc,party,rank,featured=false,dates=null,answers,showScore=false,alternative=false){
    const type=acc.rawFacilities?.includes('hostel')?'Hostel':MATCH_STAY_LABELS[acc.type];
    const location=[acc.town||acc.location,COUNTRY_LABELS[acc.country]].filter(Boolean).join(', ');
    const tier=valueLabels[confirmedTier(acc)];
    const image=USCatalog.photo(acc);
    const card=document.createElement('article');
    card.className='kh-compact-card'+(featured?' is-top-featured':'');
    card.dataset.id=String(acc.id);
    card.innerHTML='<div class="kh-compact-body"><div class="kh-compact-photo">'+image
        +'<span class="kh-top-rank" aria-label="Plaats '+rank+'">'+rank+'</span></div>'
        +'<div class="kh-compact-info">'
        +(featured?'<span class="kh-top-feature-label">'+'Uitgelicht'+'</span>':'')
        +'<div class="kh-compact-meta">'+(type?'<span>'+type+'</span>':'')
        +(tier?'<span>'+tier+'</span>':'')+'</div>'
        +'<h2 id="kh-name-'+acc.id+'">'+acc.title+'</h2><p class="kh-compact-location">'+location+'</p>'
        +'<div class="kh-compact-matches">'+USCatalog.badge(acc)+'</div>'
        +(alternative?'<p class="kh-match-review">Ook interessant</p>':'')
        +matchEvidence(acc,answers,{alternative})
        +groupCardNote(acc.groupMatch,party)
        +resultScoreBadge(acc,showScore,true)
        +'<a href="'+USCatalog.esc(detailForDates(acc,dates))+'" class="kh-compact-more" aria-label="Bekijk verblijf: '+acc.title+'">Bekijk verblijf <span aria-hidden="true">→</span></a></div></div>';
    return card;
}
function renderAllMatches(){
    const byId=id=>document.getElementById(id);
    const saved=readSearchState();
    const status=byId('kh-all-status'), grid=byId('kh-all-grid');
    const chips=byId('kh-all-chips'), filters=byId('kh-filters');
    if(!saved){
        filters.hidden=true;
        status.textContent='Doorloop eerst de keuzehulp om passende accommodaties te zien.';
        byId('kh-edit-link').textContent='Start de keuzehulp';
        return;
    }
    const {answers,party,dates}=saved;
    byId('kh-back-link').href='Keuzehulp.html'+encodeSearchState(answers,party,false,dates);
    byId('kh-edit-link').href='Keuzehulp.html'+encodeSearchState(answers,party,true,dates);
    showTravelDatesNote(byId('kh-top-dates'),dates);
    const labels=[
        party.unknown?'Aantal reizigers nog onbekend':personCount(party.total),
        ...(party.pets?[petCount(party.pets)]:[]),
        ...(dates?[travelDatesLabel(dates)]:[]),
        ...SEARCH_KEYS.flatMap(key=>realChoices(key==='reisgezelschap'
            ? effectivePartyGroups(answers[key],party):answers[key]).map(v=>valueLabels[v]))
    ];
    for(const label of new Set(labels)){
        if(!label)continue;
        const chip=document.createElement('span');chip.className='selection-chip';chip.textContent=label;chips.append(chip);
    }
    const {scored,exactIds,reviewIds}=chooseResults(answers,party);
    const selection=resultSelection(scored,exactIds,reviewIds);
    const isMatch=selection.kind==='match';
    const size=topSize(selection.items.length);
    const matches=withRoomVariety(withRoomVariety(selection.items,size),Math.min(3,size)).slice(0,size);
    const heading=byId('kh-all-title');
    if(size>=3){
        heading.textContent='Jouw Top '+size+(isMatch?' accommodaties':' suggesties');
        document.title=heading.textContent+' | Urlaubspotter';
    }else if(!isMatch)heading.textContent='Jouw vakantiesuggesties';
    const introduction=document.querySelector('.kh-top-intro');
    if(size===1&&isMatch)introduction.textContent='Dit verblijf past het beste bij wat je zoekt.';
    if(selection.kind==='mixed')introduction.textContent='De beste matches staan bovenaan, gevolgd door aanvullende suggesties voor jullie gezelschap.';
    if(selection.kind==='suggestion')introduction.textContent='Deze verblijven sluiten aan op je voorkeuren. Kijk per verblijf naar de mogelijkheden voor jullie groepsgrootte.';
    if(selection.kind==='alternative')introduction.textContent='Geen directe match? Deze alternatieven sluiten aan op een deel van je voorkeuren.';
    if(!size)introduction.hidden=true;
    byId('kh-top-note').hidden=!party.unknown;
    const withSplit=matches.some(p=>p.groupMatch.status==='split');
    const splitNote=byId('kh-top-split-note');
    splitNote.hidden=!(party.split&&withSplit);
    if(!matches.some(p=>p.groupMatch.status==='fit'))splitNote.textContent='Deze hotels passen qua kamerindeling als jullie meerdere kamers boeken. Check beschikbaarheid voor jullie reisdata.';
    const pager=document.querySelector('.kh-match-pages'),prev=byId('kh-page-prev'),next=byId('kh-page-next');
    const perPage=5;
    let page=1, viewId=0;
    function paint(focus){
        const id=++viewId;
        const max=Math.max(1,Math.ceil(matches.length/perPage));
        const first=(page-1)*perPage,last=Math.min(page*perPage,matches.length);
        const count=matches.length>perPage?(first+1)+'–'+last+' van '+matches.length+' in je selectie'
            : matches.length===1?(isMatch?'1 passende accommodatie':'1 suggestie'):matches.length+' in je selectie';
        const summary=count+(matches.length<selection.items.length?' · '+selection.items.length+(isMatch?' passende accommodaties gevonden':' suggesties gevonden'):'');
        grid.replaceChildren();
        status.textContent=matches.length?summary:'Geen passende accommodaties met deze keuzes. Pas je zoekopdracht aan.';
        const pageMatches=matches.slice(first,last);
        const more=document.createElement('header');
        more.className='kh-top-more-heading';
        more.innerHTML='<h2>'+(page===1?'Ook een goede keuze':'Meer uit jouw selectie')+'</h2>';
        pageMatches.forEach((acc,index)=>{
            const featured=page===1&&index===0;
            if(index===(page===1?1:0))grid.append(more);
            const card=compactMatchCard(acc,party,first+index+1,featured,dates,answers,exactIds.has(acc.id)&&showMeaningfulScore(pageMatches.filter(p=>exactIds.has(p.id)),answers),!exactIds.has(acc.id));
            card.querySelector('img')?.addEventListener('error',()=>{
                if(viewId!==id||!card.isConnected)return;
                card.remove();
                const remaining=[...grid.querySelectorAll('.kh-compact-card')];
                if(featured&&remaining.length){
                    remaining[0].classList.add('is-top-featured');
                    if(more.isConnected)more.before(remaining[0]);
                    const label=document.createElement('span');
                    label.className='kh-top-feature-label';label.textContent='Uitgelicht';
                    remaining[0].querySelector('.kh-compact-info').prepend(label);
                }
                if(remaining.length<=(page===1?1:0))more.remove();
                if(!remaining.length)status.textContent='De foto’s op deze pagina laden niet.';
            },{once:true});
            grid.append(card);
        });
        pager.hidden=max<2;
        prev.disabled=page<=1;next.disabled=page>=max;
        byId('kh-page-count').textContent='Pagina '+page+' van '+max;
        if(focus){status.focus({preventScroll:true});status.scrollIntoView({block:'start'});}
    }
    prev.addEventListener('click',()=>{if(page>1){page--;paint(true);}});
    next.addEventListener('click',()=>{if(page<Math.ceil(matches.length/perPage)){page++;paint(true);}});
    paint(false);
}

function goToDetail(id) {
    const park = accommodations.find(a => a.id === id);
    if (park) window.location.href = detailForDates(park,state.dates);
}

function restartFlow() {
    state.currentStep = 1;
    if(readSearchState())history.replaceState(null,'',location.pathname+location.search);
    state.party=null;
    clearTravelDates();
    dateInput('period').value='geen-voorkeur';
    setTravelDateMode(false);
    unknownPartyInput().checked=false;
    Object.keys(partyFields).forEach(key=>{partyInput(key).value='0';partyInput(key).removeAttribute('aria-invalid');});
    Object.keys(state.answers).forEach(k => state.answers[k] = []);
    document.querySelectorAll('.option-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('navButtons').style.display = 'flex';
    updateUI();
}

const KH_GLYPHS={netherlands:'pin',buitenland:'compass','europa-buitenland':'compass',azie:'compass',afrika:'compass',amerika:'compass',camping:'camping',tent:'camping','safari-tent':'camping',hotel:'hotel','hotel-kamer':'hotel','city-trip':'hotel',relax:'water',binnenzwembad:'water',glijbanen:'water',peuterbad:'water','kids-fun':'spark','aan-zee':'water','aan-meer':'water','holiday-park':'park',bungalow:'park',chalet:'park',villa:'park',seniors:'people',couples:'heart',pets:'pet',solo:'person',feestvakantie:'spark','strand-wellness':'water',buitenzwembad:'water',sauna:'water',restaurant:'hotel',ontbijt:'spark',winter:'compass','prive-groepsverblijf':'hotel','vrouwen-slaapzaal':'people','losse-bedden':'hotel',luxe:'spark','geen-voorkeur':'check'};
document.querySelectorAll('.option-card').forEach(button=>{
 const b=button.querySelector('.card-icon');
 if(b)b.innerHTML=window.USIcon?.(KH_GLYPHS[button.dataset.value]||button.dataset.value)||'';
});
