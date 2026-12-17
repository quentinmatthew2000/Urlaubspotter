/* Maps the CMS catalog into the existing Dutch site and choice helper. */
(() => {
    'use strict';
    const list = x => Array.isArray(x) ? x : [];
    const unique = xs => [...new Set(xs.filter(Boolean))];
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
    const slug = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    function https(s) { try { const u = new URL(s); return u.protocol === 'https:' && !u.username && !u.password ? u.href : ''; } catch { return ''; } }
    // Existing favorites are numeric. Reserve a separate ID space and use the immutable Sanity ID.
    function idFor(id) { let h=2166136261; for(const c of id) h=Math.imul(h^c.charCodeAt(0),16777619)>>>0; return 1000000+h; }
    const whoKeys = {gezinnen:'families-kids','met-hond':'pets',stellen:'couples',vriendengroepen:'friends',senioren:'seniors',baby:'families-babies',peuters:'families-babies',basisschoolkinderen:'families-kids',tieners:'families-teens'};
    const typeKeys = {vakantiepark:'holiday-park',camping:'camping',glamping:'glamping',vakantiehuis:'holiday-park',hotel:'hotel'};
    const facilityKeys = {binnenzwembad:'binnenzwembad',waterglijbanen:'glijbanen',peuterbad:'kids-fun',zandbak:'kids-fun',boerderijdieren:'kids-fun','aan-zee':'aan-strand','hond-toegestaan':'pet-friendly'};
    const labels = {binnenzwembad:'Binnenzwembad',waterglijbanen:'Glijbanen',peuterbad:'Peuterbad',zandbak:'Zandbak',boerderijdieren:'Boerderijdieren',kleinschalig:'Kleinschalig','aan-zee':'Aan zee','hond-toegestaan':'Diervriendelijk'};
    const cms = window.URLAUBSPOTTER_CMS || {rows:[],error:true};
    const ids = new Set(), slugs = new Set();
    function map(row) {
        if (!row || typeof row._id !== 'string' || row._id.startsWith('drafts.') || row._id.startsWith('versions.')) return null;
        const id=idFor(row._id), route=slug(row.slug), url=https(row.officialUrl);
        if (!row.title || !route || !url || ids.has(id) || slugs.has(route)) return null;
        ids.add(id); slugs.add(route);
        const audiences=list(row.audiences), subs=list(row.subAudiences), features=list(row.facilities);
        const what=unique(list(row.stayTypes).map(k=>typeKeys[k])), who=unique([...audiences,...subs].map(k=>whoKeys[k]));
        const location=esc(unique([row.town,row.region]).join(', '));
        let photo='';
        if (row.image?.rightsConfirmed===true) {
            const candidate=https(row.image.url);
            if(candidate && new URL(candidate).origin==='https://cdn.sanity.io' && new URL(candidate).pathname.startsWith('/images/ao94wq02/test/')) photo=candidate;
        }
        const petFriendly=features.includes('hond-toegestaan'), kidFriendly=audiences.includes('gezinnen');
        const editorialStatus=row.editorialStatus==='verified' && ['kids-vakantiegids','urlaubspotter','beide'].includes(row.visitedBy) ? 'VERIFIED' : 'CURATED';
        const visitedBy={'kids-vakantiegids':'Kids Vakantiegids',urlaubspotter:'Urlaubspotter',beide:'Kids Vakantiegids en Urlaubspotter'}[row.visitedBy] || '';
        return {id,cmsId:row._id,route,name:esc(row.title),title:esc(row.title),location,where:slug(row.region)||slug(row.country),who,what,
                tags:unique(features.map(k=>labels[k])), emoji:what.includes('camping')?'⛺':'🏡',
                rawAudiences:audiences,rawSubAudiences:subs,rawStayTypes:list(row.stayTypes),rawFacilities:features,
                type:what[0]||'',tier:null,country:slug(row.country)==='nederland'?'netherlands':slug(row.country),
                settings:features.includes('aan-zee')?['aan-zee']:[],accommodationTypes:list(row.accommodationTypes),petAccommodationTypes:list(row.petAccommodationTypes),
                themes:unique([kidFriendly&&'family',subs.includes('peuters')&&'kids-fun',subs.includes('tieners')&&'teen-friendly',petFriendly&&'pet-friendly',features.includes('aan-zee')&&'beach']),
                audience:{adultOnly:false,kidFriendly,petFriendly},facilities:unique(features.map(k=>facilityKeys[k])),
                editorialStatus,visitedBy,intro:esc(row.intro),fitReason:esc(row.fitReason),goodToKnow:esc(row.goodToKnow),
                photo:esc(photo),alt:esc(row.image?.alt||row.title),credit:esc(row.image?.credit),url:esc(url),cms:true};
    }
    const parks=list(cms.rows).map(map).filter(Boolean);
    window.USCatalog = {parks,error:cms.error===true,esc,
        detail:a=>'accommodatie.html?slug='+encodeURIComponent(a.route),
        photo:a=>a.photo?'<img src="'+a.photo+'" alt="'+a.alt+'" loading="lazy" decoding="async">':'',
        badge:a=>'<span class="cms-editorial-label">'+a.editorialStatus+'</span>'};
})();
