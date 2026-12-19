/* Redactionele thema's. Alleen resultaten die aan het thema én de actieve filters voldoen. */
window.USDiscover = (() => {
    const themes = [
        {key:'hond',audiences:['pets'], icon:'pet',types:['camping','holiday-park'], href:'thema-met-je-hond-naar-zee.html', title:'Met je hond naar zee', category:'Samen naar buiten',
         intro:'Een strandwandeling voor het ontbijt? Deze plekken liggen aan zee en hebben verblijven waar een hond welkom is.',
         fit:a=>a.petAccommodationTypes.length>0&&a.rawFacilities.includes('aan-zee'), cover:'park-beach-resort-nieuwvliet-bad',
         guide:'hond-aan-zee-kiezen', tips:['Check waar en wanneer je hond het strand op mag. Dat kan per strand en seizoen verschillen.','Kies een specifiek verblijf waar honden welkom zijn. Dat geldt niet altijd voor het hele park.']},
        {key:'regen', icon:'camping',types:['camping'], href:'thema-kamperen-met-een-regenplan.html', title:'Kamperen met een goed regenplan', category:'Ook leuk als het regent',
         intro:'Buiten als het kan, naar het binnenbad als het tegenzit. Op deze campings hoeft een bui je dag niet te bepalen.',
         fit:a=>a.rawStayTypes.includes('camping')&&a.rawFacilities.includes('binnenzwembad'), cover:'park-de-luttenberg',
         guide:'kamperen-met-kinderen-regenplan', tips:['Kijk of het binnenbad open is tijdens jouw reis en of toegang bij je boeking zit.','Een overdekte speelplek of een verblijf met genoeg binnenruimte maakt ook buiten het zwembad verschil.']},
        {key:'waterpret', icon:'water',types:['holiday-park'], href:'thema-vakantieparken-met-waterpret.html', title:'Vakantieparken met waterpret', category:'Voor echte waterratten',
         intro:'Een vakantiepark met een binnenzwembad én waterglijbanen. Handig als de kinderen het liefst hun zwemspullen al in de auto aantrekken.',
         fit:a=>a.what.includes('holiday-park')&&a.rawFacilities.includes('waterglijbanen')&&a.rawFacilities.includes('binnenzwembad'), cover:'park-de-huttenheugte',
         guide:'tieners-zwempark', story:'hof-van-saksen-baby-tot-glijbaan', tips:['Vergelijk de minimumlengte voor glijbanen en kijk of er ook een peuterbad is.','Controleer welke baden en glijbanen binnen liggen en welke in jouw periode open zijn.']},
        {key:'glamping', icon:'camping',types:['camping','glamping'], href:'thema-glamping-zonder-eigen-tent.html', title:'Kamperen zonder eigen tent', category:'Buiten zijn, goed slapen',
         intro:'Wel dat buitengevoel, geen tent die je zelf moet opzetten. Deze plekken hebben glampingverblijven die bij aankomst al klaarstaan.',
         fit:a=>a.rawStayTypes.includes('glamping'), cover:'park-de-zeeuwse-kust',
         story:'de-zeeuwse-kust-in-drie-seizoenen', tips:['Vergelijk de indeling: slapen de kinderen in een aparte ruimte en kan die donker worden?','Check of je eigen sanitair hebt en wat er beschikbaar is om binnen te koken als het regent.']},
        {key:'wellness',scene:{"photo":"thema-wellness-sfeer.webp","author":"Hotels 42","source":"https://commons.wikimedia.org/wiki/File:Spa_area.jpg","license":"CC0 1.0","licenseUrl":"https://creativecommons.org/publicdomain/zero/1.0/"},audiences:['couples'],icon:'water',href:'thema-wellness-voor-twee.html',title:'Wellness voor twee: rustig logeren of uitgebreid naar de spa',category:'Samen ontspannen',intro:'Van thermale baden tot een hotel bij een saunacomplex. Kies vooral hoe jullie samen willen ontspannen.',fit:a=>a.what.includes('hotel')&&a.what.includes('wellness')&&a.who.includes('couples'),types:['hotel','wellness'],guide:'spaweekend-met-verschillend-ritme',tips:["Check of entree voor de spa is inbegrepen, en of je die op je aankomst- en vertrekdag kunt gebruiken.", "Vergelijk badkledingdagen en boek een massage of beautybehandeling los als die niet bij het arrangement zit."]},
        {key:'boutique',scene:{"photo":"thema-boutique-sfeer.webp","author":"Shixart1985","source":"https://commons.wikimedia.org/wiki/File:Elegant_hotel_room_with_dining_setup_and_cozy_ambiance_near_the_city_center_in_the_early_morning.jpg","license":"CC BY 2.0","licenseUrl":"https://creativecommons.org/licenses/by/2.0/"},audiences:['seniors'],icon:'hotel',href:'thema-boutiquehotels-op-je-eigen-tempo.html',title:'Boutiquehotels op je eigen tempo',category:'Comfortabel de stad in',intro:'Een bijzonder stadshotel waar je na een museum, lunch of wandeling makkelijk kunt uitrusten.',fit:a=>a.what.includes('hotel')&&a.rawFacilities.includes('boutique')&&a.who.includes('seniors'),types:['hotel','city-trip'],guide:'boutiquehotel-in-eigen-tempo',tips:["Kijk naar de foto’s van jouw kamertype, niet alleen naar de lobby. In een boetiekhotel kan elke kamer anders zijn: een lichte hoekkamer voelt heel anders dan een knusse kamer onder het dak.", "Kies waar je wakker wilt worden: een kamer aan de binnenplaats voor meer rust, of een kamer aan de straatkant voor uitzicht op de stad. Vraag het hotel welke kamers bij die voorkeur passen."]},
        {"key": "kustparken", "icon": "water", "types": ["holiday-park"], "href": "thema-vakantieparken-aan-zee.html", "title": "Vakantieparken aan zee", "category": "Dicht bij de kust", "intro": "Een huisje als uitvalsbasis en het strand voor de deur of op loopafstand. Ontdek welke parken bij jullie kustvakantie passen.", "cover": "park-beach-resort-nieuwvliet-bad", "story": "de-zeeuwse-kust-in-drie-seizoenen", "tips": ["Controleer de wandelroute naar het strand vanaf het huisje, niet alleen de afstand vanaf de ingang van het park.", "Kijk of er voor jullie reisperiode een overdekt alternatief op het park open is."],fit:a=>a.what.includes('holiday-park')&&a.rawFacilities.includes('aan-zee')},
        {"key": "peuterpret", "audiences": ["families-babies", "families-kids"], "icon": "water", "types": ["holiday-park"], "href": "thema-vakantieparken-met-peuterbad.html", "title": "Vakantieparken met een peuterbad", "category": "Voor kleine waterratten", "intro": "Een ondiep bad om rustig aan het water te wennen. Deze vakantieparken hebben een apart peuterbad.", "cover": "park-de-huttenheugte", "story": null, "tips": ["Vraag of het peuterbad binnen of buiten ligt en of het tijdens jouw reis open is.", "Controleer of zwemluiers verplicht zijn en of je voor het zwembad moet reserveren."],fit:a=>a.what.includes('holiday-park')&&a.rawFacilities.includes('peuterbad')},
        {key:'solo-stad', icon:'hotel', types:['hotel','city-trip'], audiences:['solo'], href:'thema.html?thema=solo-stad',
         title:'Alleen op stedentrip, zonder gedoe bij aankomst', category:'Makkelijk aankomen', guide:'eerste-soloweekend-zonder-auto',
         intro:'Een stadshotel als uitvalsbasis: leg je bagage neer en begin je weekend met een wandeling die je zelf kiest.',
         fit:a=>a.who.includes('solo')&&a.what.includes('hotel')&&(a.what.includes('city-trip')||a.rawFacilities.includes('city')),
         tips:['Kijk wanneer de receptie sluit en hoe je vanaf het station of de parkeerplaats naar je hotel loopt.','Vergelijk een rustige kamer aan de binnenkant met een kamer aan de straatkant. Vraag wat beschikbaar is op je reisdata.']},
        {key:'solo-buiten', icon:'camping', types:['camping','glamping'], audiences:['solo'], href:'thema.html?thema=solo-buiten',
         title:'Alleen kamperen, midden in het groen', category:'Buiten zijn op je eigen ritme', guide:'solo-kamperen-stad-texel-of-bergen',
         intro:'Een groene plek als uitvalsbasis voor een wandeling of om juist een dag nergens heen te hoeven.',
         fit:a=>a.who.includes('solo')&&a.what.includes('camping')&&a.rawFacilities.some(k=>['natuur','natuurcamping','bosrijke-omgeving'].includes(k)),
         tips:['Check waar sanitair en receptie liggen en vraag of je ook laat kunt aankomen.','Bekijk of je meteen vanaf de camping kunt wandelen, en hoe je boodschappen kunt doen als je zonder auto reist.']},
        {key:'vrienden-camping', icon:'camping', types:['camping','glamping'], audiences:['friends'], href:'thema.html?thema=vrienden-camping',
         title:'Kamperen met vrienden die graag buiten zijn', category:'Samen iets ondernemen', guide:'vrienden-actief-kampeerweekend',
         intro:'Een camping als uitvalsbasis om samen te wandelen, fietsen of het water op te gaan. Bekijk per plek wat je er echt kunt doen.',
         fit:a=>a.who.includes('friends')&&a.what.includes('camping')&&a.rawFacilities.includes('actief-buiten'),
         tips:['Vraag de camping vooraf of jullie als vriendengroep welkom zijn. Leeftijdsregels en een eventuele borg verschillen per adres.','Wil je kampeerplekken naast elkaar? Vraag wat de camping kan bevestigen voordat iedereen apart boekt.']},
        {key:'vrienden-park', icon:'park', types:['holiday-park'], audiences:['friends'], href:'thema.html?thema=vrienden-park',
         title:'Een huisje voor een weekend met vrienden', category:'Samen weg met zes of meer',
         intro:'Dit zijn vakantieparken met een verblijf voor zes of meer personen. Check per huisje hoe de bedden zijn verdeeld en welke groepsregels gelden.',
         fit:a=>a.who.includes('friends')&&a.what.includes('holiday-park')&&a.rawFacilities.includes('groep-6-plus'),
         guide:'vriendenhuis-tel-slaapkamers',
         tips:['Tel echte bedden, badkamers en zitplaatsen. “Voor acht personen” betekent niet altijd dat het huis geschikt is voor acht volwassenen.','Vraag het park naar regels voor vriendengroepen, een mogelijke borg en toegang tot het binnenbad.']},
        {key:'hond-camping', icon:'pet', types:['camping','glamping'], audiences:['pets'], href:'thema.html?thema=hond-camping',
         title:'Kamperen met je hond', category:'Samen naar buiten',
         intro:'Zoek een camping waar voor jullie kampeerplek of huurverblijf is vastgelegd dat een hond welkom is.',
         fit:a=>a.who.includes('pets')&&a.what.includes('camping')&&a.petAccommodationTypes.length>0,
         guide:'kamperen-met-de-hond-buiten-nederland',
         tips:['Controleer de regels voor jouw kampeerplek of huurverblijf, inclusief kosten en het aantal honden.','Kijk waar je meteen kunt wandelen en of honden daar aan de lijn moeten.']},
        {key:'rustige-parken', icon:'park', types:['holiday-park'], audiences:['couples','seniors'], href:'thema.html?thema=rustige-parken',
         title:'Een rustig weekend tussen het groen', category:'Een huisje op je eigen tempo',
         intro:'Een huisje bij bos of water waar je zelf bepaalt hoeveel je wilt doen.',
         fit:a=>a.what.includes('holiday-park')&&a.settings.includes('natuur')&&a.who.some(x=>x==='couples'||x==='seniors'),
         guide:'rustig-vakantiepark-volwassenen',tips:['Gebruik de parkplattegrond om een ligging weg van doorgaand verkeer te zoeken.','Vraag of je de ligging echt kunt vastleggen. Buiten drukke periodes kunnen receptie en horeca andere tijden hebben.']},
        {key:'all-inclusive', icon:'hotel', types:['hotel'], audiences:['families-kids','families-babies','families-teens'], href:'thema.html?thema=all-inclusive',
         title:'All-inclusive met het gezin', category:'Kijk wat echt inbegrepen is',
         intro:'Kies tussen een resort met veel op het terrein en een hotel waarvan je vaker naar buiten wilt.',
         fit:a=>a.what.includes('hotel')&&a.rawFacilities.includes('all-inclusive'),guide:'all-inclusive-mallorca-gezin',tips:['Vergelijk een pakket met een los tarief voor jouw kamer en reisdata.','Controleer welke drankjes, snacks, strandvoorzieningen en activiteiten bij het tarief horen.']}
        ,{key:'vrienden-budget', icon:'hotel', types:['hotel','city-trip'], audiences:['friends'], href:'thema.html?thema=vrienden-budget',
         title:'Budgethotels voor een stedentrip met vrienden', category:'Meer overhouden voor de stad',
         intro:'Vergelijk eenvoudige hotelkamers en hostels met privékamers. Kijk wat de hele groep betaalt, niet alleen naar het instaptarief.',
         fit:a=>a.what.includes('hotel')&&a.rawFacilities.includes('budget'),guide:'budget-weekend-met-vrienden-buiten-duitsland',
         tips:['Kijk of er losse bedden of stapelbedden in de kamer staan. Kies geen los bed als jullie samen willen slapen.','Vergelijk bij dezelfde reisdata de totaalprijs inclusief ontbijt, late aankomst, handdoeken en vervoer.']},
        {key:'wellness-buitenland', icon:'water', types:['hotel','wellness'], audiences:['couples','seniors'], href:'thema.html?thema=wellness-buitenland',
         title:'Samen naar een wellnesshotel over de grens', category:'Wellness in Europa',
         intro:'Vergelijk wellnesshotels en echte thermenresorts buiten Nederland. Kies of jullie vooral in de spa willen blijven of ook op pad willen.',
         fit:a=>a.country!=='netherlands'&&a.what.includes('hotel')&&a.what.includes('wellness')&&a.rawFacilities.includes('spa'),
         guide:'wellness-aan-zee-of-kuurstad',tips:['Controleer welke baden en sauna’s bij jouw tarief horen.','Kijk of je op aankomst- en vertrekdag naar de spa kunt en welke kledingregels gelden.']}
,
        {key:'adult-only',icon:'hotel',types:['hotel','wellness','city-trip'],audiences:['couples','seniors','solo'],href:'thema.html?thema=adult-only',
         title:'Samen weg naar een adults-only hotel',category:'Kies tussen stad, strand en wellness',
         intro:'Een volwassenenhotel kan rustig zijn of juist midden in de stad liggen. Vergelijk op locatie én sfeer.',
         fit:a=>a.audience.adultOnly,guide:'adults-only-stad-strand-of-meer',tips:['Minimumleeftijden verschillen. Controleer die voor het specifieke hotel.','Kijk naar waar je kamer ligt en vraag of zwembad of spa tijdens je data open is.']},
        {key:'toegankelijk-verblijf',icon:'hotel',types:['hotel','holiday-park','city-trip'],href:'thema.html?thema=toegankelijk-verblijf',
         title:'Verblijven met concrete toegankelijkheidsinfo',category:'Vraag naar het exacte kamertype',
         intro:'Deze aanbieders geven informatie over een aangepaste kamer of een specifiek aangepast huisje. Het is geen garantie dat ieder verblijf past.',
         fit:a=>a.rawFacilities.includes('toegankelijkheidsinfo'),guide:'toegankelijk-verblijf-kies-op-maatvoering',tips:['Laat deurbreedte, drempels en badkamer voor jouw boeking bevestigen.','Vraag ook naar de route tussen parkeerplaats, kamer, ontbijt en eventuele voorzieningen.']},
        {key:'vrienden-uitgaan',friendFocus:true,icon:'spark',types:['hotel','city-trip'],audiences:['friends'],href:'thema.html?thema=vrienden-uitgaan',
         title:'Samen uit op Ibiza of Kreta',category:'Uitgaan met vrienden',
         intro:'Vergelijk een hotel midden in de actie met een verblijf waar je na afloop liever uitrust. Geen belofte over tickets, openingstijden of toegang.',
         fit:a=>a.who.includes('friends')&&a.rawFacilities.includes('uitgaan-nabij')&&['ibiza','kreta'].includes(a.destinationArea)&&!!a.photo,
         guide:'uitgaan-ibiza-of-chersonissos',tips:['Controleer de clubagenda én de minimumleeftijd van hotel en evenement. Een kamer is niet automatisch een toegangsbewijs.','Bekijk vooraf hoe jullie ’s avonds terugkomen. Vraag voor een rustige nacht of je kamer aan de weg, het zwembad of het podium ligt.']},
        {key:'vrienden-dublin',friendFocus:true,icon:'hotel',types:['hotel','city-trip'],audiences:['friends','solo'],href:'thema.html?thema=vrienden-dublin',
         title:'Dublin met vrienden, ook zonder kroegentocht',category:'Musea, muziek en de stad in',
         intro:'Logeer bij de Liffey of aan de noordkant van het centrum. Overdag zijn er musea, sportgeschiedenis en stadswandelingen.',
         fit:a=>a.country==='ierland'&&a.destinationArea==='dublin'&&a.rawFacilities.includes('cultuur-nabij')&&!!a.photo,
         guide:'dublin-met-vrienden-zonder-kroegentocht',tips:['Kijk naar het verschil tussen een privékamer en losse bedden in een gedeelde slaapzaal.','Plan een dag rond Trinity en een dag voor musea of een uitstap buiten de binnenstad.']},
        {key:'vriendinnen-weg',friendFocus:true,icon:'heart',types:['hotel','city-trip','wellness','holiday-park','winter','sun'],audiences:['friends'],href:'thema.html?thema=vriendinnen-weg',
         title:'Een paar dagen weg met vriendinnen',category:'Kies wat je samen wilt doen',cover:'park-pine-cliffs-village',
         intro:'Een eigen huis, een hotel aan zee, samen naar de spa of de bergen in. Kies waar jullie zin in hebben. Gedeelde slaapzalen zijn hier niet de standaard.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&!a.rawFacilities.includes('hostel')&&(
             a.rawFacilities.some(k=>['uitgaan-nabij','strand-nabij','aan-zee','ski-nabij','privé-groepskamer','losse-bedden'].includes(k))
             ||a.what.includes('wellness')&&a.rawFacilities.includes('spa')),
         offshoots:['vriendinnen-strand','vriendinnen-strand-wellness','vriendinnen-uitgaan','vriendinnen-ski','vriendinnen-eigen-huis'],
         guide:'vriendinnen-kies-je-vakantie',tips:['Bepaal eerst of je één verblijf wilt delen of juist aparte hotelkamers zoekt. Kijk daarna naar losse bedden en hoeveel badkamers je echt hebt.','Met verschillende plannen kan iedereen op dezelfde plek slapen: kies bijvoorbeeld een hotel bij het strand met een spa én een makkelijke terugweg na een avond uit.']},
        {key:'vriendinnen-strand',icon:'water',types:['hotel','holiday-park','wellness','sun'],audiences:['friends'],href:'thema.html?thema=vriendinnen-strand',navLabel:'Strand',
         title:'Met vriendinnen naar het strand',category:'Hotel of eigen verblijf aan zee',cover:'park-praia-del-rey-beachfront',
         intro:'Voor stranddagen met ruimte voor jullie eigen plannen. Vergelijk een privéappartement met een hotelkamer.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&!a.rawFacilities.includes('hostel')&&a.rawFacilities.some(k=>['aan-zee','strand-nabij'].includes(k)),
         guide:'vriendinnen-kies-je-vakantie',tips:['Check de route naar het strand vanaf het exacte gebouw. Kliffen, trappen en verschil tussen openbare en private toegang maken uit.','Wie een keuken wil kan een appartement boeken zonder telkens samen uit eten te hoeven.']},
        {key:'vriendinnen-strand-wellness',icon:'water',types:['hotel','holiday-park','wellness','sun'],audiences:['friends'],href:'thema.html?thema=vriendinnen-strand-wellness',navLabel:'Strand & wellness',
         title:'Strand en wellness met vriendinnen',category:'Twee plannen op één plek',cover:'park-cascais-miragem-health-spa',
         intro:'Hier zit een echte spa én ligt een strand op korte afstand. Kleine waarschuwing: spatoegang en behandelingen kunnen los geprijsd zijn.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&a.rawFacilities.includes('spa')&&a.rawFacilities.some(k=>['aan-zee','strand-nabij'].includes(k)),
         guide:'vriendinnen-kies-je-vakantie',tips:['Vergelijk een twin, suite of appartement en controleer of iedereen een eigen bed heeft als jullie dat willen.','Vraag of de spa in de prijs zit, of je vooraf moet reserveren en welke leeftijdsregels gelden.']},
        {key:'vriendinnen-uitgaan',icon:'spark',types:['hotel','holiday-park','sun','city-trip'],audiences:['friends'],href:'thema.html?thema=vriendinnen-uitgaan',navLabel:'Uitgaan',
         title:'Een strandweekend met een avond uit',category:'Kies zelf hoe dicht je bij het uitgaan zit',cover:'park-muthu-clube-praia-da-oura',
         intro:'Een hotel of eigen appartement bij plekken om uit te gaan. Vergelijk een verblijf bij een podium met een adres van waaruit je zelf naar de uitgaansbuurt gaat.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&a.rawFacilities.includes('uitgaan-nabij')&&!a.rawFacilities.includes('hostel'),
         guide:'vriendinnen-kies-je-vakantie',tips:['Bekijk de actuele agenda en of toegang los is. Vraag vooraf naar het geluidsniveau van het exacte kamertype.','Plan jullie terugweg apart van het avondprogramma.']},
        {key:'vriendinnen-ski',icon:'compass',types:['hotel','holiday-park','winter'],audiences:['friends'],href:'thema.html?thema=vriendinnen-ski',navLabel:'Skiën & wintersport',
         title:'Samen skiën, slapen in een eigen kamer of appartement',category:'In de bergen, op jullie tempo',
         intro:'Vergelijk een appartement met eigen keuken en een hotel vlak bij een lift. Ook wie een skidag overslaat heeft iets om te doen.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&a.what.includes('winter')&&a.rawFacilities.includes('ski-nabij'),
         guide:'vriendinnen-ski-zonder-slaapzaal',tips:['Bekijk of je vanaf het exacte gebouw te voet of per skibus bij de lift komt.','Laat losse bedden, skiberging en eventuele wellness vooraf bevestigen.']},
        {key:'vriendinnen-eigen-huis',icon:'park',types:['holiday-park','hotel','wellness','winter','sun'],audiences:['friends'],href:'thema.html?thema=vriendinnen-eigen-huis',navLabel:'Eigen huis of appartement',
         title:'Een eigen huis of appartement met vriendinnen',category:'Samen onder één dak',cover:'park-pine-cliffs-village',
         intro:'Eén privéverblijf met ruimte om samen te ontbijten. Kijk welk type jullie als complete unit boeken.',
         fit:a=>a.who.includes('friends')&&!!a.photo&&!a.rawFacilities.includes('hostel')&&a.rawFacilities.includes('privé-groepskamer')&&a.accommodationTypes.some(v=>['chalet','vakantiehuis','appartement','bungalow','villa'].includes(v)),
         guide:'vriendinnen-kies-je-vakantie',tips:['Bekijk vaste bedden en slaapbanken apart. Vier slaapplaatsen zijn niet altijd vier losse bedden.','Bij een groot resort kunnen gebouwen of appartementen verschillende faciliteiten en strandroutes hebben.']},
        {key:'vrienden-actief',friendFocus:true,icon:'compass',types:['hotel','adventure-trip','holiday-park'],audiences:['friends'],href:'thema.html?thema=vrienden-actief',
         title:'Woestijn en Rode Zee met vrienden',category:'Actief op pad in Egypte',
         intro:'Verblijven in El Gouna met excursies in de regio. De activiteit boek je apart; check de voorwaarden en het actuele reisadvies voor de exacte route.',
         fit:a=>a.country==='egypte'&&a.who.includes('friends')&&a.rawFacilities.includes('woestijnexcursies-nabij')&&!!a.photo,
         guide:'actief-rode-zee-met-vrienden',tips:['Vraag bij een georganiseerde quadexcursie naar route, leeftijdsgrenzen, bescherming en dekking van je reisverzekering.','Bekijk het officiële reisadvies voor de hele route, niet alleen voor de plaats waar je slaapt. Combineer een excursiedag eventueel met een rustigere dag aan het water.']},
        {key:'istrie-met-kind-en-hond',icon:'pet',types:['camping','holiday-park'],audiences:['pets','families-kids','families-babies','families-teens'],href:'thema.html?thema=istrie-met-kind-en-hond',
         title:'Samen kamperen in Istrië: kind én hond mee',category:'Kroatische kust met het gezin',cover:'park-maistra-camping-vestar',
         intro:'Vergelijk campings met stacaravans, plekken voor eigen kampeermiddelen en duidelijke regels voor de hond.',
         fit:a=>a.country==='kroatie'&&a.who.includes('families-kids')&&a.who.includes('pets')&&a.rawFacilities.includes('hond-toegestaan')&&!!a.photo,
         guide:'istrie-camping-met-kind-en-hond',tips:['Een hond op het terrein is iets anders dan een hond in je huurhuis. Controleer het specifieke type en stranddeel.','Kijk ook naar zwembadseizoen, ondiep kinderwater en de looproute vanaf je eigen verblijf.']}
        ,{key:'spanje-huisje-voor-twee',icon:'camping',types:['camping','glamping'],audiences:['couples'],href:'thema.html?thema=spanje-huisje-voor-twee',cover:'park-camping-altomira-navajas',
         title:'Samen buiten slapen in Spanje',category:'Van eenvoudige tent tot eigen chalet',
         intro:'Vergelijk een bubbel in de Pyreneeën, een hut bij een fietsroute en een chalet dicht bij zee. Het comfort verschilt per verblijf.',
         fit:a=>a.country==='spanje'&&a.who.includes('couples')&&['park-nomading-camp-andorra-lleida','park-yelloh-village-sant-pol','park-camping-islas-cies','park-camping-altomira-navajas','park-camping-el-sur-ronda'].includes(a.cmsId)&&!!a.photo,
         guide:'spanje-met-zn-tweeen-hut-of-chalet',tips:['Controleer of douche en toilet privé of gedeeld zijn.','Vergelijk vervoer en bekijk of je voor het seizoen of de locatie aparte toegang moet regelen.']},
        {key:'solo-wandelen-belgie-ierland',icon:'compass',types:['hotel'],audiences:['solo'],href:'thema.html?thema=solo-wandelen-belgie-ierland',cover:'park-hotel-de-la-poste-bouillon',
         title:'Solo wandelen vanuit een hostel of hotel',category:'België en Ierland',
         intro:'Een privékamer na een dag buiten, met opties van de Voerstreek en de Ardennen tot de Ierse meren.',
         fit:a=>['belgie','ierland'].includes(a.country)&&a.who.includes('solo')&&a.rawFacilities.includes('actief-buiten')&&!!a.photo,
         guide:'solo-buiten-belgie-of-ierland',tips:['Bekijk de laatste bus of trein op je aankomstdag.','Vraag bij een privékamer voor twee naar het tarief als je alleen bent.']},
        {key:'eifel-harz-eigen-tempo',icon:'park',types:['holiday-park'],audiences:['seniors','couples'],href:'thema.html?thema=eifel-harz-eigen-tempo',cover:'park-hasseroeder-ferienpark',
         title:'Op eigen tempo naar de Eifel of Harz',category:'Een huisje bij natuur en erfgoed',
         intro:'Vergelijk vakantiehuizen met eigen keuken en een andere uitstap voor iedere dag. Een gelijkvloerse woning maakt het terrein niet automatisch vlak.',
         fit:a=>['park-hasseroeder-ferienpark','park-nurburgring-ferienpark-drees','park-landal-wirfttal'].includes(a.cmsId)&&!!a.photo,
         guide:'senioren-eifel-harz-huisje-op-eigen-tempo',tips:['Vraag niet alleen naar het aantal trappen in de woning, maar ook op de route van parkeren tot huisje.','Vergelijk de drukte bij het hoofdgebouw en controles op de kalender van lokale evenementen.']}
        ,{key:'vakantiepark-italie-peuter',icon:'water',types:['holiday-park'],audiences:['families-babies','families-kids'],href:'thema.html?thema=vakantiepark-italie-peuter',cover:'park-isola-di-albarella',
         title:'Naar een Italiaans vakantiepark met een peuter',category:'Gardameer of Adriatische kust',
         intro:'Appartementen en huizen met kinderwater of strand binnen bereik. Vergelijk de toegang per verblijf en seizoen.',
         fit:a=>a.country==='italie'&&a.what.includes('holiday-park')&&a.who.includes('families-babies')&&!!a.photo,
         guide:'italie-met-peuter-gardameer-of-podelta',tips:['Vraag hoe diep het kinderbad is en welke delen open zijn.','Controleer de route met een kinderwagen en of een traphekje vooraf is aan te vragen.']}
        ,{key:'wintersport',icon:'compass',types:['hotel','holiday-park','winter'],href:'thema.html?thema=wintersport',
         title:'Wintersport dicht bij de skilift',category:'De sneeuw in',
         intro:'Een hotel of vakantiehuis als uitvalsbasis voor een dag in de sneeuw. Vergelijk de route naar de lift voor het exacte verblijf.',
         fit:a=>a.what.includes('winter')&&a.rawFacilities.includes('ski-nabij')&&!!a.photo,
         guide:'vriendinnen-ski-zonder-slaapzaal',
         tips:['Kijk of je te voet bij de lift bent of een skibus nodig hebt.','Een skiruimte of skischoenverwarmer scheelt gesleep naar je kamer. Controleer wat aanwezig is.']}
    ];
    const dims=['who','what','where','region','sub','campingtype'];
    const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
    function viewContext(ctx={}){return Object.fromEntries(dims.filter(k=>ctx[k]).map(k=>[k,ctx[k]]));}
    const matches=(ctx={})=>DATA.filterWithSub({...viewContext(ctx),exactSub:true});
    function desc(t, row, ctx) {
        const cover=row.find(a=>a.cmsId===t.cover&&a.photo)||row.find(a=>a.photo);
        const coverPhoto=cover?.photo||t.scene?.photo;
        return `<a class="discover-theme" id="thema-${t.key}" href="${esc(themeHref(t,ctx))}">
            ${coverPhoto?`<div class="discover-theme-media"><img src="${coverPhoto}" alt="" loading="lazy" decoding="async" width="640" height="360">${(!cover&&t.scene)?'<span class="scene-badge">Sfeerbeeld</span>':''}</div>`:`<div class="discover-theme-placeholder" aria-hidden="true">${window.USIcon?.(t.icon||'compass')||''}</div>`}
            <div class="discover-theme-copy"><span>${t.category}</span><h3>${t.title}</h3>
            <p>${row.length} ${row.length===1?'plek':'plekken'} <b aria-hidden="true">→</b></p></div></a>`;
    }
    const fitsContext=(t,ctx)=> (!ctx.what||t.types.includes(ctx.what))&&(!ctx.who||!t.audiences||t.audiences.includes(ctx.who));
    const themeHref=(t,ctx={})=>{
        const query=new URLSearchParams(viewContext(ctx)).toString();
        return t.href+(query?(t.href.includes('?')?'&':'?')+query:'');
    };
    function eligibleThemes(ctx={},contextual=false) {
        const list=matches(ctx);
        return (contextual?themes:['wellness','boutique','regen','hond','solo-stad','vrienden-park'].map(key=>themes.find(t=>t.key===key)))
          .filter(t=>fitsContext(t,ctx))
          .map(t=>[t,list.filter(t.fit)])
          .filter(([t,m])=>m.length>=(contextual?2:1) && (!contextual||m.some(a=>a.photo)||!!t.scene?.photo));
    }
    function cards(root,ctx={},contextual=false) {
        const hits=eligibleThemes(ctx,contextual);
        root.innerHTML=hits.map(([t,rows])=>desc(t,rows,ctx)).join('');
        return hits.length;
    }
    function homeSeason(month=new Date().getMonth()+1) {
        return [11,12,1,2,3].includes(month)?'winter':[5,6,7,8,9].includes(month)?'summer':'shoulder';
    }
    function homeCards(root,month) {
        if(!root)return 0;
        const season={winter:'wintersport',summer:'hond',shoulder:'rustige-parken'}[homeSeason(month)];
        const names={waterpret:'Vakantieparken met waterpret',wellness:'Wellness voor twee',glamping:'Kamperen zonder eigen tent',wintersport:'Wintersport bij de skilift',hond:'Met je hond naar zee','rustige-parken':'Een weekend tussen het groen'};
        const picks=[...new Set(['waterpret','wellness','glamping',season,'hond','boutique','regen'])];
        const list=matches({});
        const rows=picks.map(key=>themes.find(t=>t.key===key)).filter(Boolean).map(t=>[t,list.filter(t.fit)]).filter(([,m])=>m.length>=2&&m.some(a=>a.photo)).slice(0,4);
        root.innerHTML=rows.map(([t,m])=>desc({...t,title:names[t.key]||t.title},m,{})).join('');
        return rows.length;
    }
    function homeBlogs(month) {
        const seasonal={winter:'vriendinnen-ski-zonder-slaapzaal',summer:'hond-aan-zee-kiezen',shoulder:'kamperen-met-kinderen-regenplan'}[homeSeason(month)];
        return ['wellnesshotel-voor-twee-kiezen','camping-met-hond-plek-of-huur',seasonal];
    }
    function inspirationChoices(ctx={}) {
        return eligibleThemes(ctx,true)
            .sort(([a],[b])=> (ctx.who==='friends'?Number(!!b.friendFocus)-Number(!!a.friendFocus):0) || Number(!!ctx.who&&!!b.audiences)-Number(!!ctx.who&&!!a.audiences))
            .slice(0,8)
            .map(([t,rows])=>({title:t.title,href:themeHref(t,ctx),icon:t.icon,count:rows.length}));
    }
    function contextThemes(ctx, {aboveResults=false}={}) {
        const anchor=(aboveResults&&document.getElementById('inspiration-tabs'))||(document.getElementById('listing')||document.getElementById('matches-listing'))?.closest('section')||document.getElementById('inspiration-tabs')||document.querySelector('.ph-hero');
        if(!anchor||document.querySelector('.level-themes'))return;
        const el=document.createElement('section'),grid=document.createElement('div');
        el.className='section level-themes discover-level'+(aboveResults?' level-themes--early':'');
        grid.className='discover-theme-grid';
        if(!cards(grid,ctx,true))return;
        el.innerHTML='<div class="section-head"><div><h2>Thema’s die bij je zoekopdracht passen</h2><p class="lead">Kies een thema voor tips en de bijbehorende accommodaties.</p></div></div>';
        el.append(grid);
        anchor.insertAdjacentElement('afterend',el);
    }
    function feature(month=new Date().getMonth()+1) {
        const el=document.getElementById('home-story-feature');
        if(!el)return;
        const seasons={
            winter:['hof-van-saksen-baby-tot-glijbaan','kvg-weekendje-weg-avonturenlogde','kvg-dormio-maastricht'],
            summer:['kvg-camping-bella-italia-gardameer','kvg-haus-piesendorf-zomervakantie','kvg-landal-marina-resort-well'],
            shoulder:['kvg-landal-namur-nature','de-zeeuwse-kust-in-drie-seizoenen','kvg-weekendje-bij-beekse-bergen']
        };
        const alternate={winter:'kvg-preston-palace-met-tieners',summer:'campofelice-met-gijs-en-noortje',shoulder:'landal-eau-dheure-met-esley'};
        const keys=seasons[homeSeason(month)];
        const ordered=month%2===0?keys:[alternate[homeSeason(month)],...keys];
        const bySlug=new Map(SITE_DATA.stories.filter(s=>s.id&&s.photo).map(s=>[s.slug,s]));
        const available=[...new Set([...ordered,...keys,'de-leistert-met-kleine-en-grote-kinderbenen'])].map(s=>bySlug.get(s)).filter(Boolean);
        const [lead,...other]=available;
        if(!lead)return;
        const hasOthers=other.length>0;
        const path=s=>'reisverslag-detail.html?id='+encodeURIComponent(s.id);
        const truncate=(s,n)=>{if(s.length<=n)return s;const cut=s.slice(0,n+1),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('! '),cut.lastIndexOf('? '));return end>=65?cut.slice(0,end+1):cut.replace(/\s+\S*$/,'')+'…';};
        el.innerHTML=`<article class="discover-feature"><a class="discover-feature-photo" href="${esc(path(lead))}" aria-label="Lees: ${esc(lead.title)}"><img src="${esc(lead.photo)}" alt="${esc(lead.photoAlt||'')}" loading="lazy" decoding="async" width="720" height="480"></a>
            <div class="discover-feature-copy"><span class="discover-kicker">Van de redactie · Reisverslag</span><h2>${esc(lead.title)}</h2>
            <p>${esc(truncate(lead.intro||'',205))}</p>
            <div class="discover-links"><a class="btn btn-primary" href="${esc(path(lead))}">Lees het reisverslag</a>${hasOthers?'':'<a class="link" href="reisverslagen.html">Alle reisverslagen →</a>'}</div>
            <p class="discover-sign"><a href="over-ons.html">Zo selecteert de redactie →</a></p></div></article>
            ${hasOthers?`<div class="home-story-more"><h3>Ook uit eigen ervaring</h3><ul>${other.slice(0,2).map(s=>`<li><a class="link" href="${esc(path(s))}">${esc(s.title)} <span aria-hidden="true">→</span></a></li>`).join('')}</ul><a class="link" href="reisverslagen.html">Bekijk alle reisverslagen →</a></div>`:''}`;
    }
    function page(key) {
        const q=new URLSearchParams(location.search);
        const t=themes.find(a=>a.key===(key||q.get('thema')));
        if(!t)return;
        const categoryForType = new Map([
            ['hotel','hotel'], ['wellness','hotel'], ['camping','camping'],
            ['glamping','camping'], ['holiday-park','park']
        ]);
        const activeType = q.get('what');
        const families = new Set(t.types.map(type=>categoryForType.get(type)).filter(Boolean));
        const activeFamily = t.types.includes(activeType) && categoryForType.get(activeType);
        const accent = activeFamily || (families.size===1 ? [...families][0] : null);
        if(accent) document.body.dataset.stayAccent=accent;
        else delete document.body.dataset.stayAccent;
        const liveTitle=document.getElementById('dynamic-theme-title');
        if(liveTitle) {
            liveTitle.textContent=t.title;
            document.getElementById('dynamic-theme-intro').textContent=t.intro;
            document.getElementById('dynamic-theme-crumb').textContent=t.title;
            document.title=t.title+' · Urlaubspotter';
        }
        const ctx=viewContext(Object.fromEntries(q));
        const total=fitsContext(t,ctx)?matches(ctx).filter(t.fit):[];
        const themeOffshoots=(t.offshoots||[]).map(key=>themes.find(x=>x.key===key))
            .filter(x=>x&&fitsContext(x,ctx)&&matches(ctx).some(x.fit));
        if(themeOffshoots.length){
            const guideNav=document.createElement('nav'); guideNav.className='discover-links';
            guideNav.setAttribute('aria-label','Wat willen jullie doen?');
            guideNav.innerHTML=themeOffshoots.map(x=>'<a class="btn btn-secondary" href="'+esc(themeHref(x,ctx))+'">'+esc(x.navLabel)+'</a>').join('');
            document.getElementById('dynamic-theme-intro').after(guideNav);
        }
        const lead=total.find(a=>a.cmsId===t.cover&&a.photo)||total.find(a=>a.photo);
        const labels=[ctx.who&&DATA.label('who',ctx.who), ctx.what&&DATA.label('what',ctx.what),
            ctx.sub&&ctx.what&&DATA.subLabel(ctx.what,ctx.sub),ctx.where&&DATA.label('where',ctx.where),
            ctx.region&&DATA.regionDisplayName(ctx.region)].filter(Boolean);
        if(lead)document.getElementById('theme-cover').innerHTML=`<figure class="discover-theme-cover"><img src="${lead.photo}" alt="${lead.alt}" width="720" height="460" fetchpriority="high"><figcaption>${lead.name}${lead.photoLicenseUrl?` · <a href="${lead.photoSource}">${lead.credit}</a> · <a href="${lead.photoLicenseUrl}">${lead.photoLicense}</a> · verkleind`:""}</figcaption></figure>`;
        else if(t.scene)document.getElementById('theme-cover').innerHTML=`<figure class="discover-theme-cover"><img src="${t.scene.photo}" alt="" width="800" height="500" fetchpriority="high"><figcaption>Sfeerbeeld · <a href="${t.scene.source}">${t.scene.author}</a> · <a href="${t.scene.licenseUrl}">${t.scene.license}</a> · bijgesneden</figcaption></figure>`;
        if(labels.length)document.getElementById('theme-context').innerHTML=`<p><strong>Jouw selectie:</strong> ${labels.map(esc).join(' · ')} <a class="link" href="${t.href}">Bekijk het hele thema</a></p>`;
        document.getElementById('theme-result-count').textContent=total.length?`${total.length} passende ${total.length===1?'plek':'plekken'}`:'Geen plekken binnen deze selectie';
        renderListingPreview('theme-results',total,{limit:total.length});
        if(t.key==='vrienden-actief'&&total.some(a=>a.country==='egypte')) {
            const el=document.createElement('p'); el.className='discover-links'; el.innerHTML='<a class="link" href="https://www.nederlandwereldwijd.nl/reisadvies/egypte">Bekijk het actuele reisadvies voor Egypte ↗</a>'; document.getElementById('theme-context').append(el);
        }
        const accepted=new Set(total.map(a=>a.cmsId));
        const fits=(article,strict)=>article&&article.parkIds.length&&(strict?article.parkIds.every(id=>accepted.has(id)):article.parkIds.some(id=>accepted.has(id)));
        const guide=SITE_DATA.blogs.find(a=>a.slug===t.guide&&fits(a)), story=SITE_DATA.stories.find(a=>a.slug===t.story&&fits(a,true));
        document.getElementById('theme-advice').innerHTML=`<h2>Hier zou ik op letten</h2><ul>${t.tips.map(x=>'<li>'+x+'</li>').join('')}</ul><div class="discover-links">
          ${guide?`<a class="link" href="blog-detail.html?id=${guide.id}">Lees de bijbehorende tips →</a>`:''}
          ${story?`<a class="link" href="reisverslag-detail.html?id=${story.id}">Lees het reisverslag →</a>`:''}</div>`;
    }
    function heroPhoto(ctx) {
        const results=matches(ctx).filter(a=>a.photo);
        const priorities={'camping':'zandstuve','holiday-park':'hof-van-saksen','hotel':'efteling-wonder-hotel','glamping':'beekse-bergen'};
        const pref=priorities[ctx.what];
        if(ctx.what==='hotel'||ctx.what==='wellness')return (pref&&results.find(a=>a.cmsId.includes(pref)))||results.find(a=>a.type==='hotel')||null;
        return (pref&&results.find(a=>a.cmsId.includes(pref)))||results[0]||null;
    }
    function available() {
        const list=matches();
        return themes.map(t=>[t,list.filter(t.fit)]).filter(([,rows])=>rows.length>0);
    }
    function index(root) {
        root.innerHTML=available().map(([t,rows])=>desc(t,rows,{})).join('');
    }
    return {themes,cards,homeCards,homeBlogs,contextThemes,feature,page,heroPhoto,inspirationChoices,available,index};
})();
