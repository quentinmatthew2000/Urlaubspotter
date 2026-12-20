// De keuzehulp gebruikt dezelfde Sanity-catalogus als de andere pagina’s.
window.KEUZEHULP_ACCOMMODATIONS = window.USCatalog?.parks || [];

// Aanvullende liggingen voor oudere profielen zonder ingevuld liggingveld.
// Alleen concrete kenmerken uit de genoemde aanbieder, geen afleiding uit
// algemene woorden zoals 'rustig' of uit het accommodatietype.
window.USQuizSettingEvidence = {
    'de-luttenberg': {
        natuur: ['Aan de rand van de Sallandse Heuvelrug', 'https://www.luttenberg.nl/natuur']
    },
    'de-zandstuve': {
        natuur: ['Het bos van de Rheezerbelten ligt tegenover de camping', 'https://www.zandstuve.nl/kamperen-met-hond']
    },
    'de-flaasbloem': {
        natuur: ['In de Chaamse bossen', 'https://www.rcn.nl/nl/vakantieparken/nederland/brabant/rcn-de-flaasbloem/faciliteiten/recreatiemeer-op-rcn-de-flaasbloem'],
        'aan-meer': ['Recreatiemeer ’t Smokkelstrand op de camping', 'https://www.rcn.nl/nl/vakantieparken/nederland/brabant/rcn-de-flaasbloem/faciliteiten/recreatiemeer-op-rcn-de-flaasbloem']
    },
    terspegelt: {
        natuur: ['Direct bij Natuurpoort TerSpegelt', 'https://www.terspegelt.nl/camping-aan-natuurgebied-brabant'],
        'aan-meer': ['Recreatieplassen op de camping', 'https://www.terspegelt.nl/camping-recreatieplas']
    },
    'de-leistert': {
        natuur: ['Natuurgebied Leudal ligt in de buurt', 'https://www.leistert.nl/omgeving/natuurgebied-leudal']
    },
    'beerze-bulten': {
        natuur: ['In het groene Salland, bij rivier de Vecht', 'https://www.beerzebulten.nl/camping-salland']
    },
    'eiland-van-maurik': {
        'aan-meer': ['Recreatiemeer met strand op het vakantiepark', 'https://www.eilandvanmaurik.nl/accommodaties/kampeerplaats-zomerdijk']
    },
    sallandshoeve: {
        natuur: ['Bij de Holterberg en de Sallandse Heuvelrug', 'https://www.sallandshoeve.nl/natuurcamping-overijssel']
    },
    molke: {
        natuur: ['Aan de Regge, met de Sallandse Heuvelrug op fietsafstand', 'https://www.molke.nl/omgeving/sallandse-heuvelrug']
    }
};
