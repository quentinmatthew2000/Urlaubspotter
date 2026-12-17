(() => {
    'use strict';
    const cat=window.USCatalog, state=window.URLAUBSPOTTER_CMS||{};
    const arr=v=>Array.isArray(v)?v:[];
    const esc=cat.esc, validSlug=v=>typeof v==='string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v);
    function https(v) {
        try {const u=new URL(v); return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';} catch {return '';}
    }
    const types={
        blogArticle:{label:'Blog',plural:'Blogs & tips',index:'blogs.html',detail:'blog-detail.html'},
        tripReport:{label:'Reisverslag',plural:'Reisverslagen',index:'reisverslagen.html',detail:'reisverslag-detail.html'}
    };
    const seen=new Set();
    const entries=arr(state.editorial).filter(a=>{
        if(!a || !Object.hasOwn(types,a._type) || !validSlug(a.slug) || typeof a._id!=='string' || /^(drafts|versions)\./.test(a._id) || !a.title || !a.intro || !arr(a.body).length || (a._type==='tripReport'&&(!a.author||!https(a.visitSource))))return false;
        const key=a._type+':'+a.slug;
        if(seen.has(key))return false;
        seen.add(key);return true;
    });
    const detail=a=>types[a._type].detail+'?slug='+encodeURIComponent(a.slug);
    function photo(a) {
        const url=https(a.image?.url);
        return (a.image?.rightsConfirmed===true && a.image?.credit && /^https:\/\/cdn\.sanity\.io\/images\/ao94wq02\/test\//.test(url)) ?
          '<img src="'+esc(url)+'" alt="'+esc(a.image.alt||a.title)+'" loading="lazy" decoding="async">':'';
    }
    function span(s,defs) {
        if(s?._type!=='span')return '';
        let h=esc(s.text).replace(/\n/g,'<br>');
        const marks=arr(s.marks);
        if(marks.includes('strong'))h='<strong>'+h+'</strong>';
        if(marks.includes('em'))h='<em>'+h+'</em>';
        const link=defs.find(d=>d?._type==='link'&&marks.includes(d._key)&&https(d.href));
        return link?'<a href="'+esc(https(link.href))+'">'+h+'</a>':h;
    }
    function body(blocks) {
        let out='',list='';
        for(const b of arr(blocks)){
            if(b?._type!=='block')continue;
            const h=arr(b.children).map(c=>span(c,arr(b.markDefs))).join('');
            const next=b.listItem==='bullet'?'ul':b.listItem==='number'?'ol':'';
            if(next!==list){ if(list)out+='</'+list+'>';if(next)out+='<'+next+'>';list=next; }
            const tag=next?'li':['h2','h3','blockquote'].includes(b.style)?b.style:'p';
            out+='<'+tag+'>'+h+'</'+tag+'>';
        }
        return out+(list?'</'+list+'>':'');
    }
    function cards(items) {
        return '<div class="guide-grid">'+items.map(a=>'<article class="guide-card">'+photo(a)+'<div class="guide-card-copy"><p class="guide-count">'+types[a._type].label+'</p><h3><a href="'+detail(a)+'">'+esc(a.title)+'</a></h3><p>'+esc(a.intro)+'</p></div></article>').join('')+'</div>';
    }
    function parks(a) {
        return arr(a.parkIds).map(id=>cat.parks.find(p=>p.cmsId===id)).filter(Boolean);
    }
    function render(id,type,slug) {
        const root=document.getElementById(id),info=types[type];
        if(!root||!info)return;
        if(slug===null){
            const items=entries.filter(a=>a._type===type);
            root.innerHTML='<h1>'+info.plural+'</h1>'+(items.length?cards(items):'<p role="status">'+(state.error?'De artikelen zijn tijdelijk niet beschikbaar.':'Er staan nog geen artikelen in deze rubriek.')+'</p><p><a href="gidsen.html">Bekijk de vakantiegidsen</a></p>');
            return;
        }
        const a=entries.find(x=>x._type===type&&x.slug===slug);
        if(!a){root.innerHTML='<h1>Artikel niet beschikbaar</h1><p><a href="'+info.index+'">Terug naar '+info.plural.toLowerCase()+'</a></p>';return;}
        document.title=a.title+' · Urlaubspotter';
        const img=photo(a), linked=[...new Set(parks(a))];
        const src=[...new Set([...arr(a.sourceUrls),a.visitSource].map(https).filter(Boolean))];
        const visit=[a.visitPeriod,a.visitDate && /^\d{4}-\d{2}-\d{2}$/.test(a.visitDate)?a.visitDate:''].filter(Boolean).join(' · ');
        root.innerHTML='<a class="guide-back" href="'+info.index+'">← '+info.plural+'</a><article class="editorial-article"><p class="guide-count">'+info.label+'</p><h1>'+esc(a.title)+'</h1>'+
            (a.author?'<p>'+esc(a.author)+(visit?' · '+esc(visit):'')+'</p>':'')+(a.paidCollaboration===true?'<p><strong>Betaalde samenwerking</strong></p>':'')+
            '<p class="guide-intro">'+esc(a.intro)+'</p>'+(img?'<figure>'+img+'<figcaption>Beeld: '+esc(a.image.credit)+'</figcaption></figure>':'')+
            body(a.body)+(linked.length?'<h2>Parken in dit artikel</h2><ul>'+linked.map(p=>'<li><a href="'+cat.detail(p)+'">'+p.name+'</a></li>').join('')+'</ul>':'')+
            (src.length?'<h2>Bronnen</h2><ul>'+src.map(u=>'<li><a href="'+esc(u)+'">'+esc(new URL(u).hostname.replace(/^www\./,''))+'</a></li>').join('')+'</ul>':'')+'</article>';
    }
    function home(id){
        const el=document.getElementById(id);if(!el)return;
        el.hidden=!entries.length;
        el.innerHTML=entries.length?'<h2 id="editorial-home-title">Tips en reisverslagen</h2>'+cards(entries.slice(0,3)):'';
    }
    function related(id,park) {
        const el=document.getElementById(id);if(!el||!park)return;
        const items=entries.filter(a=>arr(a.parkIds).includes(park.cmsId));
        el.hidden=!items.length;
        el.innerHTML=items.length?'<h2>Verder lezen over dit park</h2><ul>'+items.map(a=>'<li><a href="'+detail(a)+'">'+esc(a.title)+'</a></li>').join('')+'</ul>':'';
    }
    window.USEditorial={entries,render,home,related};
})();
