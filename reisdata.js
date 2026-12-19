/* Een brede reisvoorkeur, geen beschikbaarheids- of prijsfilter. */
window.USFlexibleDates = (() => {
    'use strict';
    const seasons = Object.freeze({lente:'Lente',zomer:'Zomer',herfst:'Herfst',winter:'Winter'});
    const fmt = new Intl.DateTimeFormat('nl-NL',{month:'long',year:'numeric',timeZone:'UTC'});
    const monthKey=d=>d.toISOString().slice(0,7);
    function months(now=new Date()){
        return Array.from({length:18},(_,i)=>new Date(Date.UTC(now.getFullYear(),now.getMonth()+i,1))).map(d=>[monthKey(d),fmt.format(d)]);
    }
    function parse(period,now=new Date()){
        return typeof period==='string'&&(period==='geen-voorkeur'||Object.hasOwn(seasons,period)||months(now).some(([key])=>key===period))
            ? {period}:null;
    }
    function label(period,now=new Date()){
        if(!parse(period,now))return '';
        if(period==='geen-voorkeur')return 'Flexibel, geen vaste periode';
        return 'Flexibel · '+(seasons[period]||months(now).find(([key])=>key===period)?.[1]);
    }
    return Object.freeze({seasons,months,parse,label});
})();
