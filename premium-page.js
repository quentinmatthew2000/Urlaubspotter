// ============================================================
// premium-page.js — shared "premium category page" orchestrator.
// ============================================================
//
// Eén entry-point: window.applyPremiumPage(ctx) — Niveau 2 + 3
// pagina's roepen 'm aan met de actieve {who, what, where,
// region, sub} context en de helper bouwt vervolgens:
//
//   1. Editorial hero (.ph-hero met thema-variant)
//   2. Mount + render van #inspiration-tabs (sub-aware)
//   3. "Tips per vakantietype" carousel met SITE_DATA.blogs
//      gescoord op relevantie tegen de context
//   4. "Reisverslagen van onze redactie" carousel met
//      SITE_DATA.stories idem gescoord
//   5. "De ultieme zoektool" verplaatsing naar direct onder
//      het matches-listing (zodat de zoektool de logische
//      volgende stap is na de accommodatie-suggesties)
//
// Bewust ZONDER per-pagina hardcoding van card-inhoud: alle
// content komt uit site-data.js. Hierdoor introduceren we
// nieuwe premium-pagina's door simpelweg applyPremiumPage()
// aan te roepen — geen card-arrays per pagina meer.
//
// Hangt af van (in deze volgorde geladen):
//   site-data.js (DATA, SITE_DATA)
//   sub-context.js (window.safeSubLabel)
//   context-copy.js (window.buildContextLead)  [optional]
//   site.js (renderHeader / renderListingPreview / ...)
//   inspiration-tabs.js (window.renderInspirationTabs) [optional]
//   premium-hero.css (visuele basis + thema-varianten)
// ============================================================

(function () {
    'use strict';

    // ---------- helpers: label-resolution ----------
    function safeSubLabelLocal(what, sub) {
        if (!what || !sub) return '';
        if (typeof window.safeSubLabel === 'function') return window.safeSubLabel(what, sub) || '';
        return (DATA.subLabel && DATA.subLabel(what, sub)) || '';
    }

    function labelOrEmpty(dim, key) {
        return key ? DATA.label(dim, key) : '';
    }

    // ---------- THEME RESOLUTION ----------
    // Destination (region / where) heeft visuele voorrang op WAT —
    // de pagina "Hotels in Italië" voelt italiaans, niet hotel-goud.
    // Sub-themes alleen voor sterke visuele identiteit (wellness,
    // glamping). Daaronder de WAT-base. Default: 'generic'.
    function themeForContext(ctx) {
        const { what, sub, where, region } = ctx;
        if (region === 'bergen')      return 'bergen';
        if (region === 'aan-zee')     return 'aan-zee';
        if (region === 'europa')      return 'europa';
        if (region === 'scandinavie') return 'bergen';
        if (where === 'italie')       return 'italie';
        if (where === 'frankrijk')    return 'frankrijk';
        if (where === 'spanje')       return 'aan-zee';
        if (where === 'portugal')     return 'aan-zee';
        if (where === 'kroatie')      return 'aan-zee';
        if (where === 'oostenrijk')   return 'bergen';
        if (where === 'duitsland')    return 'generic';
        if (where === 'belgie')       return 'generic';
        if (what === 'hotel' && sub === 'wellness')   return 'wellness';
        if (what === 'camping' && sub === 'glamping') return 'glamping';
        if (what === 'hotel')         return 'hotel';
        if (what === 'camping')       return 'camping';
        if (what === 'holiday-park')  return 'vakantiepark';
        if (what === 'glamping')      return 'glamping';
        if (what === 'wellness')      return 'wellness';
        if (what === 'sun')           return 'aan-zee';
        if (what === 'winter')        return 'bergen';
        if (what === 'city-trip')     return 'citytrip';
        if (what === 'adventure-trip')return 'avontuur';
        return 'generic';
    }

    // ---------- HERO COPY ----------
    // Bouwt {title, lead, eyebrow} op uit de actieve context.
    // - Title: <noun> [voor <who>] [in/aan <where|region>]
    // - Lead: probeer buildContextLead() (sub × WIE × WAAR matrix);
    //         fallback op een vriendelijke generieke zin.
    // - Eyebrow: chip-style "WIE · WAT · WAAR" segmenten.
    function heroCopyForContext(ctx) {
        const { what, sub, who, where, region } = ctx;
        const whatLabel  = labelOrEmpty('what', what);
        const subLabel   = safeSubLabelLocal(what, sub);
        const whoLabel   = labelOrEmpty('who', who);
        const whereLabel = labelOrEmpty('where', where);
        const regionLabel   = region ? DATA.regionLabel(region) : '';
        const regionDisplay = region ? DATA.regionDisplayName(region) : '';
        const regionPrep    = region ? DATA.regionPreposition(region) : 'in';

        // WIE-only (Niveau 2 — Wie): editoriaal startpunt — niet de
        // generieke "Vakantie voor X" maar een uitnodiging om verder
        // te ontdekken. Past in de nieuwe premium hiërarchie i.p.v.
        // de oude Niveau 1 audience-landings.
        // WAAR-only (Niveau 2 — Waar): zelfde aanpak — destination-
        // first, met preposition uit de region-config voor
        // natuurlijke NL-zinnen.
        let title;
        if (who && !what && !sub && !where && !region) {
            title = `De mooiste vakanties voor ${whoLabel.toLowerCase()}`;
        } else if ((where || region) && !what && !sub && !who) {
            const destPhrase = region ? `${regionPrep} ${regionLabel}` : `in ${whereLabel}`;
            title = `Op vakantie ${destPhrase}`;
        } else if (what || sub || where || region || who) {
            const noun = subLabel || ({hotel:'Hotels',camping:'Campings','holiday-park':'Vakantieparken'}[what]) || whatLabel || (region || where ? 'Vakantie' : 'Jouw vakantie');
            const destPhrase = region ? `${regionPrep} ${regionLabel}` : (where ? `in ${whereLabel}` : '');
            const audPhrase = who === 'pets' ? 'met je hond' : who === 'solo' ? 'voor soloreizigers' : (whoLabel ? `voor ${whoLabel.toLowerCase()}` : '');
            const parts = [noun];
            if (audPhrase)  parts.push(audPhrase);
            if (destPhrase) parts.push(destPhrase);
            title = parts.join(' ');
        } else {
            title = 'Vind jouw perfecte vakantie';
        }

        let lead = '';
        if (typeof window.buildContextLead === 'function') {
            lead = window.buildContextLead({ what, sub, who, where, region }) || '';
        }
        if (!lead) {
            if (who && !what && !sub && !where && !region) {
                lead = `Hotels, campings, vakantieparken en bestemmingen die wij speciaal voor ${whoLabel.toLowerCase()} aanbevelen — gescoord op rust, gemak en wat écht past bij dit reisgezelschap.`;
            } else if ((where || region) && !what && !sub && !who) {
                const destPhrase = region ? `${regionPrep} ${regionLabel}` : `in ${whereLabel}`;
                lead = `Onze redactie test honderden accommodaties ${destPhrase}. Hieronder vind je hotels, campings en vakantieparken die wij zelf zouden boeken.`;
            } else {
                const nounLower = (subLabel || whatLabel || 'vakantie').toLowerCase();
                const destPhrase = region ? `${regionPrep} ${regionLabel}` : (where ? `in ${whereLabel}` : '');
                const destExtra = destPhrase ? ` ${destPhrase}` : '';
                lead = `Onze redactie selecteerde de mooiste ${nounLower}${destExtra} — handpicked, eerlijk getest en met persoonlijke tips voor jouw reis.`;
            }
        }

        if (what === 'camping' && !sub && who === 'families-kids') {
            const place = region ? `${regionPrep} ${regionLabel}` : where ? `in ${whereLabel}` : '';
            title = ['Samen kamperen met kinderen',place].filter(Boolean).join(' ');
        }

        const eyebrowParts = [];
        if (whoLabel) eyebrowParts.push(whoLabel);
        if (subLabel || whatLabel) eyebrowParts.push(subLabel || whatLabel);
        if (regionDisplay || whereLabel) eyebrowParts.push(regionDisplay || whereLabel);
        const eyebrow = '';
        const leads = {
            'camping|families-kids': 'Van je eigen tent tot een safaritent die al klaarstaat. Ontdek waar jullie fijn buiten kunnen zijn.',
            'camping|families-babies': 'Van schaduw bij de tent tot een rustig plekje voor het middagslaapje. Kies wat je kampeertrip makkelijker maakt.',
            'camping|families-teens': 'Tijd samen én ruimte voor een eigen plan. Ontdek campings om met tieners naartoe te gaan.',
            'camping|pets': 'Kijk niet alleen of je hond welkom is, maar ook waar je samen zo naar buiten loopt.',
            'hotel|couples': 'Voor een weekend met z’n tweeën: kijk welk hotel bij je plannen én je tempo past.',
            'holiday-park|families-kids': 'Van samen zwemmen tot buiten spelen. Ontdek welk park bij jullie dagen past.'
        };
        lead = (!sub && leads[[what,who].join('|')]) || (ctx.level===4
             ? 'Deze accommodaties passen bij de combinatie die je hebt gekozen.'
             : 'Bekijk de selectie of verfijn je vakantie op gezelschap, type en bestemming.');
 
        return { title, lead, eyebrow };
    }

    // ---------- BREADCRUMB / CHIPS ----------
    function breadcrumbForContext(ctx, root) {
        const { what, sub, who, where, region } = ctx;
        const whoLabel   = labelOrEmpty('who', who);
        const whatLabel  = labelOrEmpty('what', what);
        const subLabel   = safeSubLabelLocal(what, sub);
        const destDisplay = region ? DATA.regionDisplayName(region)
                                   : labelOrEmpty('where', where);
        const identity = [whoLabel, subLabel || whatLabel, destDisplay].filter(Boolean).join(' · ');
        const crumb = (root && root.length) ? root.slice() : [
            { href: 'Homepagina.html', text: 'Home' }
        ];
        if (identity) crumb.push({ text: identity });
        return crumb;
    }

    function chipsForContext(ctx) {
        const { what, sub, who, where, region } = ctx;
        const chips = [];
        if (who) {
            chips.push({ icon: window.USIcon?.(who), label: DATA.label('who', who), active: true });
        }
        if (what || sub) {
            const subLabel = safeSubLabelLocal(what, sub);
            chips.push({
                icon: window.USIcon?.(sub || what),
                label: subLabel || DATA.label('what', what),
                active: true,
            });
        }
        if (region) {
            chips.push({ icon: window.USIcon?.('globe'), label: DATA.regionDisplayName(region), active: true });
        } else if (where) {
            chips.push({ icon: window.USIcon?.('pin'), label: DATA.label('where', where), active: true });
        }
        return chips;
    }

    // ---------- TIPS / STORIES SCORING ----------
    // Scoort een blog/story tegen de context. Hoger = meer relevant.
    // De scores zijn empirisch ingesteld op de huidige SITE_DATA
    // omvang (10 blogs, 11 stories). Sub-treffers wegen het zwaarst
    // omdat een "Wellness Hotels" pagina vooral wellness-content
    // moet surface'en, niet algemene hotel-content.
    function scoreEntry(entry, ctx) {
        const { what, sub, where, region, who } = ctx;
        const haystack = [
            entry.title || '', entry.intro || '', entry.content || '',
            entry.category || '', entry.author || ''
        ].join(' ').toLowerCase();
        let score = 0;

        if (what) {
            const whatLabel = DATA.label('what', what).toLowerCase();
            if (entry.category && entry.category.toLowerCase().includes(whatLabel)) score += 6;
            if (haystack.includes(whatLabel)) score += 3;
            if (haystack.includes(what.toLowerCase())) score += 2;
        }
        if (sub) {
            const subLabel = safeSubLabelLocal(what, sub).toLowerCase();
            if (subLabel && haystack.includes(subLabel)) score += 9;
            if (haystack.includes(sub.toLowerCase())) score += 6;
        }
        if (where) {
            const whereLabel = DATA.label('where', where).toLowerCase();
            if (whereLabel && haystack.includes(whereLabel)) score += 4;
        }
        if (region) {
            const regionLabel   = DATA.regionLabel(region).toLowerCase();
            const regionDisplay = DATA.regionDisplayName(region).toLowerCase();
            if (regionLabel && haystack.includes(regionLabel)) score += 3;
            if (regionDisplay && haystack.includes(regionDisplay)) score += 3;
            const wheres = (DATA.region(region) && DATA.region(region).wheres) || [];
            wheres.forEach(w => {
                const lbl = DATA.label('where', w).toLowerCase();
                if (lbl && haystack.includes(lbl)) score += 1;
            });
        }
        if (who) {
            const whoLabel = DATA.label('who', who).toLowerCase();
            // who-treffer is een lichte boost — content is zelden
            // expliciet "voor koppels" geschreven maar wel "romantisch".
            // Extra regex-bonussen per WIE-categorie geven de scoring
            // genoeg signaal om Tips/Stories te selecteren die qua
            // sfeer aansluiten, ook als de tekst niet letterlijk de
            // WIE-key bevat.
            if (haystack.includes(whoLabel)) score += 2;
            if (who.includes('couples')        && /romantisch|koppel|samen|twee/.test(haystack)) score += 2;
            if (who.includes('families')       && /gezin|kind|familie|kinderen/.test(haystack)) score += 2;
            if (who.includes('friends')        && /vrienden|groep|samen|sociale/.test(haystack)) score += 2;
            if (who === 'seniors'              && /senior|rust|comfort|gemak|stil/.test(haystack)) score += 2;
            if (who === 'solo'                 && /alleen|solo|hostel|backpack/.test(haystack)) score += 2;
            if (who === 'pets'                 && /huisdier|hond|dier/.test(haystack)) score += 2;
            if (who === 'families-babies'      && /baby|peuter|kleine kinder/.test(haystack)) score += 2;
            if (who === 'families-teens'       && /tiener|teenager|jonger|sport/.test(haystack)) score += 2;
        }
        return score;
    }

    // image-formaat "gradient:#xxx,#yyy|emoji" → {gradient, emoji}.
    // Fallback genereert een neutraal grijs verloop zodat ontbrekend
    // beeld nooit een lege card oplevert.
    function parseGradient(image) {
        const m = (image || '').match(/^gradient:(#[0-9a-fA-F]+),(#[0-9a-fA-F]+)\|(.+)$/);
        if (m) return {
            gradient: `linear-gradient(135deg, ${m[1]} 0%, ${m[2]} 100%)`,
            emoji: m[3],
        };
        return {
            gradient: 'linear-gradient(135deg, #e6e6e6 0%, #bdbdbd 100%)',
            emoji: '📰',
        };
    }

    // Compacte intro voor stories — eerste 160 tekens met clean cut-off.
    function shortIntro(text, maxLen) {
        if (!text) return '';
        const lim = maxLen || 160;
        if (text.length <= lim) return text;
        return text.slice(0, lim).replace(/\s+\S*$/, '') + '…';
    }

    const storyScope={
      'de-leistert-met-kleine-en-grote-kinderbenen':{what:['camping','holiday-park'],who:['families-kids','families-teens']},
      'de-zeeuwse-kust-in-drie-seizoenen':{what:['camping','holiday-park'],who:['families-babies','families-kids']},
      'hof-van-saksen-baby-tot-glijbaan':{what:['holiday-park'],who:['families-babies','families-kids','families-teens']}
    };
    const scopedTopics={
      'kamperen-met-kinderen-regenplan':{what:['camping'],who:['families-kids']},
      'kinderen-natte-kampeerdag':{what:['camping'],who:['families-kids']},
      'camping-frankrijk-ardeche-of-dordogne':{what:['camping','glamping']},
      'hond-aan-zee-kiezen':{what:['holiday-park'],who:['pets']},
      'hond-bospark':{what:['holiday-park'],who:['pets']},
      'hond-kamperen':{what:['camping'],who:['pets']},
      'tieners-zwempark':{what:['holiday-park'],who:['families-teens']},
      'binnenzwembad-kiezen-met-peuters':{what:['holiday-park'],who:['families-babies']}
    };
    function editorialSpec(entry,ctx,spec,eligible,isStory=false) {
      const meta=entry.scope||spec[entry.slug];
      if(meta&&ctx.who&&meta.who?.length&&!meta.who.includes(ctx.who))return false;
      if(ctx.what && (meta?.what?.length?!meta.what.includes(ctx.what):isStory||ctx.what==='hotel'||ctx.what==='wellness'))return false;
      const subs=Array.isArray(meta?.sub)?meta.sub:meta?.sub?[meta.sub]:[];
      if(ctx.sub&&subs.length&&!subs.includes(ctx.sub))return false;
      const where=ctx.where, nl=Object.keys(SITE_DATA.labels.whereNL);
      if(where&&meta?.where?.length&&!meta.where.includes(where)&&!(nl.includes(where)&&meta.where.includes('netherlands'))&&!(where==='netherlands'&&meta.where.some(k=>nl.includes(k))))return false;
      if(isStory)return entry.parkIds.length>0&&entry.parkIds.every(id=>eligible.has(id));
      return entry.parkIds.some(id=>eligible.has(id));
    }
    function tipsForContext(ctx, limit) {
        const eligible = new Set(DATA.filterWithSub({...ctx,exactSub:true}).map(a=>a.cmsId));
        const all = (SITE_DATA.blogs || []).filter(b=>editorialSpec(b,ctx,scopedTopics,eligible));
        const scored = all
            .map(b => ({ entry: b, s: scoreEntry(b, ctx) }))
            .sort((a, z) => z.s - a.s)
            .slice(0, limit || 4)
            .map(({ entry }) => {
                const g = parseGradient(entry.image);
                return {
                    tag: entry.category || 'Inspiratie',
                    photo: entry.photo,
                    photoCaption: entry.photoCaption,
                    emoji: g.emoji,
                    gradient: g.gradient,
                    title: entry.title,
                    intro: entry.intro,
                    href: `blog-detail.html?id=${entry.id}`,
                };
            });
        return scored;
    }

    function storiesForContext(ctx, limit) {
        const eligible = new Set(DATA.filterWithSub({...ctx,exactSub:true}).map(a=>a.cmsId));
        const all = (SITE_DATA.stories || []).filter(b=>editorialSpec(b,ctx,storyScope,eligible,true));
        const scored = all
            .map(s => ({ entry: s, s: scoreEntry(s, ctx) }))
            .sort((a, z) => z.s - a.s)
            .slice(0, limit || 5)
            .map(({ entry }) => {
                const g = parseGradient(entry.image);
                return {
                    photo: entry.photo,
                    emoji: g.emoji,
                    gradient: g.gradient,
                    author: `Door ${entry.author}`,
                    title: entry.title,
                    intro: shortIntro(entry.content, 160),
                    href: `reisverslag-detail.html?id=${entry.id}`,
                };
            });
        return scored;
    }

    function tipsTitleForContext(ctx) {
        const { what, sub } = ctx;
        const specific={
            'hotel|wellness':'Tips voor je wellnessverblijf','hotel|boutique':'Tips voor een fijn verblijf in een boutiquehotel',
            'camping|waterpark':'Tips voor kamperen met een waterpark','holiday-park|zwemparadijs':'Tips voor een vakantie met waterpret'
        }[[what,sub].join('|')];
        if(specific)return specific;
        return {hotel:'Tips voor je hotelverblijf',camping:'Handige kampeertips','holiday-park':'Tips voor je verblijf op een vakantiepark',wellness:'Tips voor je wellnessverblijf',glamping:'Tips voor glamping','city-trip':'Tips voor je stedentrip'}[what]||'Tips die bij je vakantie passen';
    }

    function storiesTitleForContext(/* ctx */) {
        // Story-rail-titel houden we bewust constant — het gaat om de
        // redactie-personae, niet om filtering. De cards zelf zijn
        // gescoord op de context, dus de relevantie zit in de selectie.
        return 'Reisverslagen van onze redactie';
    }

    // ---------- DRAG RAIL ----------
    // Touch/swipe is native; deze helper voegt muis-drag toe voor
    // desktop. Click-blocker voorkomt dat een drag per ongeluk een
    // card-klik triggert.
    function makePhDragRail(el) {
        if (!el || el.dataset.phDragBound === '1') return;
        el.dataset.phDragBound = '1';
        let isDown = false, startX = 0, startLeft = 0, moved = 0, dragging = false;
        el.addEventListener('mousedown', (e) => {
            if (e.button !== 0) return;
            isDown = true; moved = 0; dragging = false;
            startX = e.clientX; startLeft = el.scrollLeft;
        });
        window.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            const dx = e.clientX - startX;
            moved = Math.abs(dx);
            if (moved > 5) {
                if (!dragging) {
                    dragging = true;
                    el.style.cursor = 'grabbing';
                    el.style.userSelect = 'none';
                }
                el.scrollLeft = startLeft - dx;
                e.preventDefault();
            }
        });
        window.addEventListener('mouseup', () => {
            if (!isDown) return;
            isDown = false;
            if (dragging) {
                const blocker = (ev) => { ev.preventDefault(); ev.stopPropagation(); };
                el.addEventListener('click', blocker, { capture: true, once: true });
                setTimeout(() => el.removeEventListener('click', blocker, true), 50);
            }
            dragging = false;
            el.style.cursor = '';
            el.style.userSelect = '';
        });
        el.style.cursor = 'grab';
        el.addEventListener('wheel', (e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                el.scrollLeft += e.deltaY;
                e.preventDefault();
            }
        }, { passive: false });
    }

    // ---------- HERO INJECTOR ----------
    // Hide de bestaande "vanilla" header (#bc breadcrumb + section.tight
    // met h1+lead) en injecteer de premium hero ONDER de search-nav
    // zodat de zoekbalk altijd bovenaan blijft als primaire interactie-
    // laag.
    function applyPremiumHero(config) {
        // Idempotentie: een tweede call mag geen tweede hero produceren.
        if (document.querySelector('.ph-hero')) return;

        const oldCrumb = document.getElementById('bc');
        const oldHeadSection = document.querySelector('section.section.tight');
        if (oldCrumb) oldCrumb.style.display = 'none';
        if (oldHeadSection) oldHeadSection.style.display = 'none';
        // Sommige Niveau 3 paginas hebben een tweede .section.tight
        // (de chips-strook); die hoort ook niet meer in de premium
        // flow want de chips komen mee in de hero.
        document.querySelectorAll('section.section.tight').forEach(el => el.style.display = 'none');

        const crumbHTML = (config.breadcrumb || []).map((seg, i, arr) => {
            const isLast = i === arr.length - 1;
            const sep = i > 0 ? `<span class="ph-sep">/</span>` : '';
            const node = seg.href && !isLast
                ? `<a href="${seg.href}">${seg.text}</a>`
                : `<span class="ph-current">${seg.text}</span>`;
            return sep + node;
        }).join('');

        const chipsHTML = (config.chips || []).map(c => `
            <span class="ph-chip${c.active ? ' ph-chip--active' : ''}">
                ${c.icon ? `<span class="ph-chip-icon" aria-hidden="true">${c.icon}</span>` : ''}
                <span>${c.label}</span>
            </span>
        `).join('');

        const cover = config.cover;
        const photo = cover?.photo
            ? `<figure class="ph-hero-media"><img src="${cover.photo}" alt="" width="780" height="500" fetchpriority="high"><figcaption><a href="${USCatalog.detail(cover)}">${cover.name}</a></figcaption></figure>` : '';
        const heroHTML = `
            <section class="ph-hero ph-hero--${config.theme || 'generic'} ph-hero--discovery${config.compact?' ph-hero--results':''}">
                <div class="ph-hero-inner">
                    <nav class="ph-hero-breadcrumb" aria-label="Kruimelpad">${crumbHTML}</nav>
                    <div class="ph-hero-feature"><div class="ph-hero-feature-copy">
                    ${config.eyebrow ? `<span class="ph-hero-eyebrow">${config.eyebrow}</span>` : ''}
                    <h1 class="ph-hero-title">${config.title}</h1>
                    ${config.lead ? `<p class="ph-hero-lead">${config.lead}</p>` : ''}
                    ${chipsHTML ? `<div class="ph-hero-chips">${chipsHTML}</div>` : ''}
                    </div>${photo}</div>
                </div>
            </section>
        `;

        // #hero-searchbar leeft sinds de unified-header refactor BINNEN
        // .site-header (samen één sticky systeem). "afterend" van die
        // mount zou de hero dus binnen de sticky chrome plaatsen — wat
        // de hero visueel boven de categorie-nav duwt. Anchor daarom
        // altijd op .site-header zelf: dan landt de hero als sibling
        // direct ná de header (en ná de geïntegreerde categorie-nav).
        const anchor = document.querySelector('header.site-header')
            || document.getElementById('hero-searchbar');
        if (anchor) anchor.insertAdjacentHTML('afterend', heroHTML);
        document.title = `${config.title} · Urlaubspotter`;
    }

    // ---------- TIPS INJECTOR ----------
    function applyPremiumTips(config) {
        if (document.querySelector('.ph-tips') || !config.cards?.length) return;

        const anchor = document.querySelector('.ph-layout-niveau4 .subtype-guide') || document.querySelector('.ph-layout-niveau4 .search-matches') || document.querySelector('.level-themes:not(.level-themes--early)') || document.querySelector('.ph-premium-page :is(#listing,#matches-listing)')?.closest('section') || document.getElementById('inspiration-tabs')
            || document.querySelector('.ph-hero');
        if (!anchor) return;

        const cardsHTML = (config.cards || []).map(c => `
            <a class="ph-tip-card${c.photo?'':' ph-tip-card--text'}" href="${c.href}">
                ${c.photo?`<div class="ph-tip-img"><img src="${c.photo}" alt="" loading="lazy" decoding="async">${c.photoCaption?`<span class="ph-photo-caption">${c.photoCaption}</span>`:''}</div>`:''}
                <div class="ph-tip-body">
                    <span class="ph-tip-tag">${c.tag}</span>
                    <h3 class="ph-tip-title">${c.title}</h3>
                    <p class="ph-tip-intro">${c.intro}</p>
                </div>
            </a>
        `).join('');

        const sectionHTML = `
            <section class="ph-tips ph-tips--${config.theme || 'generic'}" aria-label="${config.title}">
                <div class="ph-tips-inner">
                    <div class="ph-tips-head">
                        <div>
                            <span class="ph-tips-eyebrow">${config.eyebrow || 'Inspiratie'}</span>
                            <h2 class="ph-tips-title">${config.title}</h2>
                        </div>
                        ${config.moreHref ? `<a class="ph-tips-more" href="${config.moreHref}">${config.moreLabel || 'Alle tips →'}</a>` : ''}
                    </div>
                    <div class="ph-tips-grid">${cardsHTML}</div>
                </div>
            </section>
        `;
        anchor.insertAdjacentHTML('afterend', sectionHTML);

        // Hide de legacy blog-strook (id=blog-preview in een
        // .section-bg-alt-wrap) om duplicate content te voorkomen.
        const blogPreview = document.getElementById('blog-preview');
        const legacyWrap = blogPreview ? blogPreview.closest('.section-bg-alt-wrap') : null;
        if (legacyWrap) legacyWrap.style.display = 'none';

        const newGrid = document.querySelector('.ph-tips-grid');
        if (newGrid) makePhDragRail(newGrid);
    }

    // ---------- STORIES INJECTOR ----------
    function applyPremiumStories(config) {
        if (document.querySelector('.ph-stories') || !config.stories?.length) return;

        const tipsSection = document.querySelector('.ph-tips');
        const anchor = tipsSection
            || document.querySelector('.ph-layout-niveau4 .search-matches')
            || document.querySelector('.level-themes')
            || document.querySelector('.ph-premium-page :is(#listing,#matches-listing)')?.closest('section') || document.getElementById('inspiration-tabs')
            || document.querySelector('.ph-hero');
        if (!anchor) return;

        const cardsHTML = (config.stories || []).map(s => `
            <article class="ph-story-card">
                <div class="ph-story-img" style="background: ${s.gradient}">
                    ${s.photo ? `<img src="${s.photo}" alt="" loading="lazy">` : `<span class="ph-story-emoji" aria-hidden="true">${window.USIcon?.('book')||''}</span>`}
                </div>
                <div class="ph-story-body">
                    <span class="ph-story-author">${s.author}</span>
                    <h3 class="ph-story-title">${s.title}</h3>
                    <p class="ph-story-intro">${s.intro}</p>
                    ${s.href ? `<a class="ph-story-link" href="${s.href}">Lees het verslag →</a>` : ''}
                </div>
            </article>
        `).join('');

        const sectionHTML = `
            <section class="ph-stories ph-stories--${config.theme || 'generic'}" aria-label="${config.title}">
                <div class="ph-stories-inner">
                    <div class="ph-tips-head">
                        <div>
                            <span class="ph-tips-eyebrow">${config.eyebrow || 'Van de redactie'}</span>
                            <h2 class="ph-tips-title">${config.title}</h2>
                        </div>
                        ${config.moreHref ? `<a class="ph-tips-more" href="${config.moreHref}">${config.moreLabel || 'Alle verslagen →'}</a>` : ''}
                    </div>
                    <div class="ph-stories-rail">${cardsHTML}</div>
                </div>
            </section>
        `;
        anchor.insertAdjacentHTML(config.beforeTips && tipsSection ? 'beforebegin' : 'afterend', sectionHTML);

        // Hide legacy editorial-grid blokken (Niveau 2 + 3 hadden
        // allemaal een hardcoded "Reisverslagen" sectie onder hun
        // listing). Iedere .section-bg-alt-wrap die een
        // .editorial-grid bevat wordt nu vervangen door de premium
        // stories-carousel.
        document.querySelectorAll('.section-bg-alt-wrap').forEach(el => {
            if (el.querySelector('.editorial-grid')) el.style.display = 'none';
        });

        const newRail = document.querySelector('.ph-stories-rail');
        if (newRail) makePhDragRail(newRail);
    }

    // ---------- INSPIRATION TABS MOUNT ----------
    // Sommige Niveau 3 paginas hebben geen #inspiration-tabs div in
    // de HTML staan. Deze helper plaatst hem direct na de hero zodat
    // renderInspirationTabs() altijd een mount-punt heeft.
    function ensureInspirationMount() {
        let mount = document.getElementById('inspiration-tabs');
        if (mount) return mount;
        // Zelfde reden als bij applyPremiumHero: nooit #hero-searchbar
        // gebruiken als fallback-anchor, want die zit nu binnen
        // .site-header — anders landen de inspiratie-tabs binnen de
        // sticky chrome i.p.v. eronder. Gebruik de header zelf.
        const anchor = document.querySelector('.ph-hero')
            || document.querySelector('header.site-header')
            || document.getElementById('hero-searchbar');
        if (!anchor) return null;
        mount = document.createElement('div');
        mount.id = 'inspiration-tabs';
        anchor.insertAdjacentElement('afterend', mount);
        return mount;
    }

    // ---------- NIVEAU 3 LAYOUT REORDER ----------
    // Telt actieve dimensies — (WIE, WAT+sub, WAAR+region) elk
    // tellen als 1. Op een Niveau 3 pagina staan er precies 2 aan;
    // Niveau 2 = 1, Niveau 4 = 3.
    function activeDimensionCount(ctx) {
        let n = 0;
        if (ctx.who) n++;
        if (ctx.what || ctx.sub) n++;
        if (ctx.where || ctx.region) n++;
        return n;
    }

    // Levels 2/3 start with discovery; level 4 starts with exact results.
    function arrangeCategoryPage(level, mount) {
        const hero=document.querySelector('.ph-hero');
        const listing=document.getElementById('listing')||document.getElementById('matches-listing');
        const results=listing?.closest('section');
        if(!hero)return;
        if(level===4) {
            mount?.remove();
            if(results)hero.after(results);
            return;
        }
        if(mount)hero.after(mount);
        if(results)(mount||hero).after(results);
    }

    function renderSubtypeStrip(ctx, level) {
        const types=SITE_DATA.labels.subLabels[ctx.what];
        if(level<2 || (level===4&&!types) || !window.USCategoryRoute || document.querySelector('.subtype-guide'))return false;
        const results=(document.getElementById('listing')||document.getElementById('matches-listing'))?.closest('section');
        const mount=document.getElementById('inspiration-tabs');
        const beforeInspiration = level < 4 && ctx.what === 'camping' && !!mount;
        const after=level===4 ? results : (mount||document.querySelector('.ph-hero'));
        if(!after)return false;
        const base={...ctx,sub:null};
        const secondary=!!ctx.what&&!types;
        const name=(level===4
            ? {hotel:'Welk hotel past bij je?',camping:'Campingtypes','holiday-park':'Ontdek de soorten vakantieparken'}
            : {hotel:'Welk hotel past bij je?',camping:'Welk type camping past bij je?','holiday-park':'Welk vakantiepark past bij je?'})[ctx.what]||(secondary?'Verfijn je selectie':'Welk type verblijf past bij je?');
        const esc=USCatalog.esc;
        const shortLabels={
            camping:{'':'Alle campings',waterpark:'Met aquapark',honden:'Met de hond',zee:'Aan zee',kids:'Kindercampings'},
            hotel:{'':'Alle hotels',budget:'Budgethotels',boutique:'Boutiquehotels',wellness:'Wellnesshotels',design:'Designhotels',city:'Hotels in het centrum',resort:'Resorts'},
            'holiday-park':{'':'Alle vakantieparken',zwemparadijs:'Met zwemparadijs',kids:'Voor gezinnen'}
        }[ctx.what]||{};
        let entries;
        if(types) {
            entries=[[null,'Alles'],...Object.entries(types)].map(([sub,label])=>({q:{...base,sub},label:shortLabels[sub||'']||label,current:(ctx.sub||null)===sub}));
        } else if(secondary) {
            // Keep the secondary type; add only genuinely narrower choices
            // from available inventory without switching WHO/WHAT/WHERE.
            const q={...base,sub:ctx.sub};
            entries=[{q,label:DATA.label('what',ctx.what),current:true}];
            if(!ctx.where&&!ctx.region) {
                for(const [where,label] of [...DATA.whereNL(),...DATA.countries()]) {
                    entries.push({q:{...q,where},label});
                }
            } else if(!ctx.who) {
                for(const [who,label] of DATA.who()) entries.push({q:{...q,who},label});
            }
        } else {
            // A WHO/WHERE page offers the three parent types in that context.
            entries=[['hotel','Resorts & hotels'],['camping','Campings'],['holiday-park','Vakantieparken']]
                .map(([what,label])=>({q:{...base,what},label}));
        }
        let stores=entries.map(entry=>{
            const rows=DATA.filterWithSub({...entry.q,exactSub:true});
            const photos=rows.filter(a=>a.photo);
            return {...entry,photos,count:rows.length,resultKey:rows.map(a=>a.id).sort().join(',')};
        });
        if((types||secondary)&&!stores[0].count)return false;
        if(secondary) {
            const [current,...alternatives]=stores;
            const seen=new Set([current.resultKey]);
            stores=[current,...alternatives.filter(a=>{
                if(!a.count||seen.has(a.resultKey))return false;
                seen.add(a.resultKey);
                return true;
            }).sort((a,b)=>b.count-a.count).slice(0,7)];
        }
        const used=new Set();
        for(const entry of [...stores].sort((a,b)=>(types&&!a.q.sub?999:a.photos.length)-(types&&!b.q.sub?999:b.photos.length))){
            entry.cover=entry.photos.find(a=>!used.has(a.photo))||entry.photos[0];
            if(entry.cover)used.add(entry.cover.photo);
        }
        const card=({q,label,cover,count,current},empty=false)=>{
           const coverHTML=empty?'':cover?`<img alt="" src="${esc(cover.photo)}" loading="lazy" decoding="async" width="300" height="180">`
               :`<div class="subtype-cover-placeholder" aria-hidden="true">${window.USIcon?.(q.sub||q.what)||''}</div>`;
           return `<a href="${esc(window.USCategoryRoute(q))}"${current?' aria-current="page"':''}${empty?' class="type-empty"':''}>${coverHTML}<span class="subtype-card-label"><strong>${esc(label)}</strong>${empty?'':`<small>${count} ${count===1?'adres':'adressen'}</small>`}</span></a>`;
        };
        const backed=stores.filter(x=>x.cover);
        const waiting=types?stores.filter(r=>!backed.includes(r)):[];
        if(!backed.length&&!waiting.length)return false;
        after.insertAdjacentHTML(beforeInspiration?'beforebegin':'afterend',`<nav class="section subtype-guide subtype-guide--visual subtype-guide--${esc(ctx.what||'categories')}" aria-label="${name}"><h2>${name}</h2><div class="subtype-photo-grid">${backed.map(r=>card(r)).join('')}</div>
           ${waiting.length?`<details class="subtype-waiting"><summary>Bekijk andere types</summary><p>Deze types hebben nog geen foto of geen adressen binnen je selectie.</p><div class="subtype-pills">${waiting.map(r=>card(r,true)).join('')}</div></details>`:''}</nav>`);
        return true;
    }

    // Dezelfde compacte adviesbox als op de redactionele themapagina’s.
    // Per actieve zoekdimensie één concreet punt; geen aannames over een verblijf.
    function adviceForContext(ctx) {
        const subtype = {
            'hotel|boutique':['boutique','Bekijk de foto’s van je exacte kamertype. De kamers kunnen per verdieping verschillen in sfeer, licht en indeling.'],
            'hotel|design':['','Bekijk foto’s van je exacte kamertype: zit er een deur tussen slaapgedeelte en badkamer, en kun je goed verduisteren?'],
            'hotel|city':['','Bekijk de looproute naar de plekken die je wilt bezoeken. Vraag om een kamer aan de rustige kant als het hotel aan een drukke straat ligt.'],
            'hotel|adult-only':['','Controleer de minimumleeftijd én of die ook voor het zwembad en restaurant geldt.'],
            'hotel|all-inclusive':['','Vergelijk wat er echt inbegrepen is: drankjes, tussendoortjes en eten bij late aankomst kunnen per arrangement verschillen.'],
            'hotel|resort':['','Bekijk hoe groot het resort is en wat er op de door jou gekozen dagen open is. Check of een shuttle of interne transfer inbegrepen is.'],
            'hotel|wellness':['wellness','Check of spa-entree op aankomst- én vertrekdag inbegrepen is. Bekijk badkledingdagen en reserveer behandelingen zo nodig apart.'],
            'camping|glamping':['glamping','Vraag wat al in de tent of lodge ligt: beddengoed, kookspullen en eigen sanitair zijn niet vanzelfsprekend.'],
            'camping|waterpark':['','Vraag welke glijbanen op je reisdata open zijn, welke minimumlengte geldt en of entree bij de kampeerplek inbegrepen is.'],
            'camping|natuur':['','Bekijk de plattegrond voor schaduw, ondergrond en afstand tot het sanitair. Check ook of er stroom op je plek is als je die nodig hebt.'],
            'camping|kids':['','Kies een plek met een veilige looproute naar speelveld en sanitair. Kijk of de animatie op jullie dagen en voor de juiste leeftijden draait.'],
            'camping|honden':['','Vraag of honden zijn toegestaan op jouw type kampeerplek, hoeveel er mee mogen en waar je direct vanaf de camping kunt uitlaten.'],
            'camping|zee':['','Bekijk vanaf je kampeerplek de echte looproute naar het strand. Let op zandpaden, duintrappen en schaduw op je kampeerplek.'],
            'holiday-park|zwemparadijs':['waterpret','Kijk welke baden binnen liggen, wanneer de glijbanen open zijn en vanaf welke lengte je ze mag gebruiken.'],
            'holiday-park|attractiepark':['','Check of parkentree bij je boeking zit en of je ook op de aankomst- en vertrekdag naar binnen kunt.'],
            'holiday-park|luxe':['','Controleer bij je exacte woning of sauna, bubbelbad en andere extra’s privé zijn en bij de prijs zitten.'],
            'holiday-park|kids':['','Bekijk de route van het huisje naar de speelplek en het zwembad. Check wat kinderen op de aankomstdag al kunnen doen.'],
            'holiday-park|natuur':['','Kijk welke wandelroutes vanaf het park te bereiken zijn en of je een auto nodig hebt voor boodschappen.'],
            'holiday-park|themaparken':['','Vergelijk de geldigheid van toegang per overnachting en controleer voor welke onderdelen je apart moet reserveren.']
        };
        const what = {
            camping:['Meet je tent en auto samen op. Vergelijk de maat en ondergrond van de kampeerplek en of stroom en schaduw aanwezig zijn.','Bekijk hoe ver het sanitair lopen is en of er een plek is waar je droog kunt eten.'],
            hotel:['Vergelijk de foto’s van het exacte kamertype, niet alleen die van het hotel. Kijk naar bedindeling, ventilatie en ligging aan de straat.','Controleer wat ontbijt en parkeren kosten en tot hoe laat je zonder gedoe kunt inchecken.'],
            'holiday-park':['Kijk op de parkplattegrond hoever het huisje van zwembad, winkel en speeltuin ligt.','Vraag wat inbegrepen is voor je exacte huisje, zoals bedlinnen, eindschoonmaak en toegang tot voorzieningen.'],
            glamping:['Bekijk of de tent een eigen badkamer en een overdekte zitplek heeft.','Vraag wat klaarstaat bij aankomst en wat je zelf moet meenemen.'],
            wellness:['Check of toegang tot de spa op aankomst- en vertrekdag inbegrepen is.','Bekijk de badkledingdagen en of behandelingen apart geboekt moeten worden.'],
            'adventure-trip':['Vergelijk de moeilijkheid, duur en uitrusting per activiteit.','Vraag wat de aanbieder doet als de activiteit door het weer uitvalt en of je kunt omboeken.'],
            'city-trip':['Vergelijk de looproute vanaf het station of de parkeerplek, ook met bagage.','Kies welke wijk je ’s avonds fijn vindt en bekijk hoe je terugkomt als het OV minder vaak rijdt.'],
            sun:['Check of je echte schaduw hebt bij je verblijf. Airco en een koel terras staan niet altijd standaard bij het kamertype.','Bekijk of je het strand of zwembad te voet bereikt en waar je tussen de middag uit de zon kunt zitten.'],
            winter:['Vraag welke winteractiviteiten draaien op je reisdata en houd een alternatief achter de hand als het weer tegenzit.','Controleer vóór vertrek de bereikbaarheid én wat er aan verwarming of droogruimte in je verblijf is.']
        };
        const who = {
            'families-babies':['Bekijk of je slaapruimte kunt verduisteren en vraag vooraf naar een babybed.','Check of je met de kinderwagen van je verblijf naar de voorzieningen kunt, zonder trappen of een lange omweg.'],
            'families-kids':['Kies alvast één binnenactiviteit die open is op jullie dagen en dichtbij het verblijf ligt.','Kijk of er een veilige looproute naar de speelplek is. Een stip op de plattegrond vertelt niet of je een parkeerweg moet oversteken.'],
            'families-teens':['Kijk of tieners zelfstandig kunnen sporten of zwemmen en welke leeftijdsregels gelden.','Vraag hoeveel aparte bedden en slaapruimtes je werkelijk krijgt. Een slaapbank in de woonkamer is niet altijd handig.'],
            seniors:['Vraag of de route vanaf de ingang tot aan je eigen kamer drempelvrij is. Een lift in het gebouw alleen zegt niet genoeg.','Vergelijk waar je kunt uitstappen en hoe lang je moet lopen tot ontbijt, station of parkeerplek.'],
            couples:['Bepaal of jullie vooral samen op pad willen of juist tijd bij het verblijf willen doorbrengen. Dat maakt ligging makkelijker te vergelijken.','Wil je uitslapen? Vraag om een rustige kamer en check tot hoe laat je kunt uitchecken.'],
            friends:['Vraag of jullie onder de groepsregels vallen, welke borg geldt en of de kamers of kampeerplekken bij elkaar liggen.','Check of de accommodatie genoeg aparte bedden heeft en tot hoe laat je samen buiten kunt zitten.'],
            pets:['Vraag voor jouw exacte kamertype of vakantiehuis of de hond mee mag, hoeveel honden zijn toegestaan en welke toeslag geldt.','Bedenk waar je ’s ochtends je eerste uitlaatrondje loopt en of daar een aanlijnplicht geldt.'],
            solo:['Bekijk hoe je ook na een late aankomst op je verblijf komt en wanneer de receptie sluit.','Vergelijk de totaalprijs voor één persoon, inclusief een eventuele eenpersoonstoeslag.']
        };
        const place = {
            drenthe:'Kijk of je vanaf je verblijf bij het bos of fietspad komt zonder met kinderen langs een drukke doorgaande weg te moeten.',
            gelderland:'Vergelijk aan welke kant van je geplande uitstapjes je slaapt. Een adres op de Veluwe is een andere uitvalsbasis dan een verblijf in de Achterhoek.',
            limburg:'Bekijk het hoogteprofiel van je wandel- of fietsroute als je in Zuid-Limburg zoekt. Een korte route kan alsnog flink klimmen.',
            zeeland:'Bekijk de route vanaf je eigen huisje of kamer naar de strandopgang. Let op duintrappen en houd rekening met wind op open stukken.',
            'noord-holland':'Wil je naar het strand én een stad in? Vergelijk de reistijden voor beide en kijk of je het drukste deel met de trein of fiets kunt doen.',
            overijssel:'Kies eerst of je voor natuur in Salland en Twente komt of voor water in de Kop van Overijssel. Dat scheelt heen en weer rijden.',
            flevoland:'Kijk of de beoogde wandel- of fietsroute beschut ligt. Plan bij veel wind ook iets korts of iets binnen in de buurt.',
            friesland:'Wil je het water op? Check loopafstand naar een verhuurder, of je vooraf moet reserveren en welk alternatief je hebt bij harde wind.',
            groningen:'Bepaal of je vooral de stad in wilt of richting het kustgebied gaat. Vergelijk voor beide de reistijd vanaf het adres zelf.',
            'noord-brabant':'Kies voor een verblijf aan dezelfde kant van je belangrijkste uitstapje en check de route op het tijdstip dat jullie echt vertrekken.',
            'zuid-holland':'Wil je stad en strand combineren? Vergelijk de ov-route voor beide en kijk waar parkeren op stranddagen praktisch is.',
            utrecht:'Vergelijk als je stad en natuur combineert de treinverbinding én de afstand tot de wandelroute die je wilt lopen.',
            netherlands:'Vergelijk de route vanaf je verblijf naar je belangrijkste uitstapje. Een provincie of streeknaam zegt weinig over de dagelijkse reistijd.',
            belgie:'Kijk of je verblijf handig ligt voor je geplande uitstapjes aan de kust, in de stad of in de Ardennen. Check de laatste kilometers van de route.',
            duitsland:'Controleer voor een stadsbezoek met de auto bij de gemeente of een milieusticker nodig is op je route of bij je hotel.',
            frankrijk:'Check bij een lange autorit hoe laat je nog kunt aankomen. Vraag op een camping ook welke voorzieningen in jouw reisperiode open zijn.',
            spanje:'Vergelijk bereikbaarheid en schaduw op het warmste deel van de dag. Check bij strandplannen ook de route terug omhoog naar je verblijf.',
            italie:'Ligt je verblijf in een oude binnenstad? Vraag vóór aankomst waar je legaal mag rijden of parkeren en waar je met bagage kunt uitstappen.',
            oostenrijk:'Bekijk hoe steil de route vanaf het verblijf is en controleer bij bergplannen of de lift op jouw reisdata draait.',
            portugal:'Controleer bij een kustverblijf de route naar het strand en kies ook een plek waar je fijn kunt zitten als het hard waait.',
            kroatie:'Bekijk bij kustplannen of jouw strand zand, kiezels of rotsen heeft en hoe makkelijk de route vanaf je verblijf is.'
        };
        const regions = {
            'aan-zee':'Bekijk de echte looproute naar het strand, inclusief trappen, oversteekplaatsen en waar je met je spullen kunt uitstappen.',
            bergen:'Check hoogteverschil, de laatste kilometers naar je verblijf en de openingstijden van bergliften als je die nodig hebt.',
            europa:'Vergelijk niet alleen de kilometers: kijk ook naar rijtijd, treinverbindingen en waar je onderweg kunt pauzeren.',
            azie:'Bekijk lokaal per streek welke maanden het warmst of natst zijn. Houd bij aankomst tijd vrij om rustig te wennen aan het tijdsverschil.',
            afrika:'Vergelijk reistijd tussen stops, vooral de laatste kilometers. Vraag hoe je het verblijf bereikt als je na zonsondergang aankomt.',
            scandinavie:'Controleer of veerboten en de geplande activiteiten op jouw dagen varen of open zijn. Plan een alternatief voor een late aankomst.'
        };
        const generic = ['Kijk wat op je reisdata open is en welke voorzieningen je vooraf moet reserveren.','Meet de route van je eigen verblijf naar de plek waar je het vaakst wilt zijn.'];
        const sub = subtype[ctx.what+'|'+ctx.sub];
        const fromTheme = sub?.[0] && window.USDiscover?.themes?.find(t => t.key === sub[0])?.tips;
        const typeTips = fromTheme?.length ? fromTheme : sub ? [sub[1]] : what[ctx.what] || [];
        const groupTips = who[ctx.who] || [];
        const placeTip = place[ctx.where] || regions[ctx.region];
        const boutiqueOnly = ctx.what === 'hotel' && ctx.sub === 'boutique' && !ctx.who && !ctx.where && !ctx.region;
        if (boutiqueOnly && typeTips.length >= 2) return typeTips.slice(0,2);
        // Eén uit elke actieve dimensie eerst. Op verdiepend niveau
        // voegt een tweede subtip alleen iets toe als er plek over is.
        const firstGroup = ctx.what === 'hotel' && ctx.sub === 'boutique' && ctx.who === 'seniors'
            ? 'Wil je na een stadswandeling rustig kunnen lezen of uitrusten? Vergelijk of jouw kamer een fijne zitplek heeft en vraag naar de rustigste kant van het pand.' : groupTips[0];
        const boutique = ctx.what === 'hotel' && ctx.sub === 'boutique';
        const topical = (boutique ? [typeTips[0], typeTips[1], placeTip || firstGroup] : [typeTips[0],firstGroup,placeTip,typeTips[1],groupTips[1]]).filter(Boolean);
        if (topical.length<2 && placeTip) topical.push('Kies één uitstapje dat je sowieso wilt doen en vergelijk verblijven op de reistijd daarheen, ook zonder auto.');
        return [...new Set([...topical,...generic])].slice(0,activeDimensionCount(ctx)>1 ? 3 : 2);
    }

    function practicalGuide(ctx, level) {
        if(level<2 || level>4 || document.getElementById('context-check-heading')) return;
        const listing=document.getElementById('listing')||document.getElementById('matches-listing');
        const results=listing?.closest('section');
        const anchor=level===4
            ? (document.querySelector('.subtype-guide')||results)
            : (document.querySelector('.ph-hero')||results);
        if(!anchor) return;
        const tips = adviceForContext(ctx);
        const esc=USCatalog.esc;
        const adviceContent = `<h2 id="context-check-heading">Hier zou ik op letten</h2>
            <ul>${tips.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`;
        const intro = level<4 && anchor.querySelector('.ph-hero-feature');
        if (intro) {
            intro.classList.add('joined-travel-intro');
            intro.insertAdjacentHTML('beforeend',`<section class="discover-advice context-advice" aria-labelledby="context-check-heading">${adviceContent}</section>`);
        } else {
            anchor.insertAdjacentHTML('afterend',`<section class="section context-advice-section" aria-labelledby="context-check-heading">
              <div class="discover-advice context-advice">${adviceContent}</div></section>`);
        }
    }

    // ---------- ORCHESTRATOR ----------
    // ctx accepteert:
    //   who, what, where, region, sub : URL-params strings
    //   root      : optionele breadcrumb root array (default Home)
    //   eyebrow   : optionele eyebrow override
    //   title     : optionele title override (anders auto)
    //   lead      : optionele lead override (anders auto)
    //   renderInspirationTabs : default true (zet op false voor
    //                           pagina's waar de tabs niet passen)
    function applyPremiumPage(ctx) {
        ctx = ctx || {};
        const theme = themeForContext(ctx);
        // 2 actieve dimensies = Niveau 3. Daar krijgt de bezoeker
        // eerst de "Voor jou geselecteerd" listing, dán pas Inspiratie
        // (zie applyNiveau3Layout). Op Niveau 2 (1 dim) blijft de
        // volgorde Inspiratie → Tips → Stories → Matches → Zoektool.
        const dims = activeDimensionCount(ctx);
        const level=dims+1;
        const layout = 'niveau'+level;

        // Body classes: ph-premium-page voor de generieke styling
        // (sticky tabs, hidden search-pill, tight hero spacing).
        // Backwards-compat: hotel-thema houdt z'n eigen body-class
        // zodat oude selectors blijven werken. Layout-class maakt
        // CSS-tweaks per niveau mogelijk zonder JS-werk.
        document.body.classList.add('ph-premium-page');
        document.body.classList.add(`ph-theme-${theme}`);
        document.body.classList.add(`ph-layout-${layout}`);
        if (theme === 'hotel') document.body.classList.add('ph-hotel-page');

        const categoryAccents = {
            hotel: 'hotel', wellness: 'hotel',
            camping: 'camping', glamping: 'camping',
            'holiday-park': 'park'
        };
        const categoryAccent = Object.hasOwn(categoryAccents, ctx.what) ? categoryAccents[ctx.what] : '';
        if (categoryAccent) document.body.dataset.stayAccent = categoryAccent;
        else delete document.body.dataset.stayAccent;

        const copy       = heroCopyForContext(ctx);
        const breadcrumb = breadcrumbForContext(ctx, ctx.root);
        const chips      = chipsForContext(ctx);

        applyPremiumHero({
            theme,
            eyebrow: ctx.eyebrow || copy.eyebrow,
            title:   ctx.title   || copy.title,
            lead:    level===4 ? '' : (ctx.lead || copy.lead),
            compact: level===4,
            breadcrumb,
            chips,
            cover: level===4 ? null : window.USDiscover?.heroPhoto(ctx),
        });

        // Niveau 2/3: keuzes komen eerst. Niveau 4: de selectie staat vast.
        const hasAnyContext = !!(ctx.what || ctx.sub || ctx.who || ctx.where || ctx.region);
        const existingMount = document.getElementById('inspiration-tabs');

        const wantTabs = level<4 && ctx.renderInspirationTabs !== false
                         && hasAnyContext
                         && typeof window.renderInspirationTabs === 'function';
        if (wantTabs) {
            ensureInspirationMount();
            window.renderInspirationTabs('inspiration-tabs', {
                contextualLayout: true,
                contextWhat:   ctx.what   || null,
                contextSub:    ctx.sub    || null,
                contextWho:    ctx.who    || null,
                contextWhere:  ctx.where  || null,
                contextRegion: ctx.region || null,
            });
        }

        arrangeCategoryPage(level,document.getElementById('inspiration-tabs'));
        renderSubtypeStrip(ctx,level);
        const tips=tipsForContext(ctx,4);
        const stories=storiesForContext(ctx,5);

        const legacyBlog=document.getElementById('blog-preview');
        if(legacyBlog) {
            const old=legacyBlog.closest('.section-bg-alt-wrap')||legacyBlog.closest('section');
            if(old)old.hidden=true;
        }


        applyPremiumTips({
            theme,
            eyebrow:  'Inspiratie',
            title:    tipsTitleForContext(ctx),
            moreHref: 'blogs.html',
            moreLabel:'Alle tips →',
            cards:    tips,
        });

        applyPremiumStories({
            theme,
            eyebrow:  'Van de redactie',
            title:    storiesTitleForContext(ctx),
            moreHref: 'reisverslagen.html',
            moreLabel:'Alle reisverslagen →',
            beforeTips: level===2 || level===3,
            stories,
        });

        practicalGuide(ctx,level);
        if (level>=3 && hasAnyContext && window.USSelection) {
            const results = (document.getElementById('listing')||document.getElementById('matches-listing'))?.closest('section');
            const fullLink = results?.querySelector('#matches-all-link, #all-link');
            window.USSelection.render({ctx,results,
                anchor:level>=3 ? document.querySelector('.ph-hero') : null,
                fullHref:level<4 ? fullLink?.getAttribute('href') : null
            });
        }
    }

    // ---------- EXPORT ----------
    window.applyPremiumPage   = applyPremiumPage;
    window.applyPremiumHero   = applyPremiumHero;
    window.applyPremiumTips   = applyPremiumTips;
    window.applyPremiumStories = applyPremiumStories;
    window.makePhDragRail     = makePhDragRail;
    window.themeForContext    = themeForContext;
    window.tipsForContext     = tipsForContext;
    window.storiesForContext  = storiesForContext;
    window.heroCopyForContext = heroCopyForContext;
})();
