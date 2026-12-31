"use strict";
(() => {
  const $ = (s,root=document)=>root.querySelector(s);
  const all = (s,root=document)=>Array.from(root.querySelectorAll(s));
  const get=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
  const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const labels={music:"Music",graps:"Graps",sports:"Sports",note:"Notes"};
  const colors=["music","graps","sports","note"];
  const parseDate=s=>new Date(s+"T12:00:00");
  const validDate=s=>/^\d{4}-\d{2}-\d{2}$/.test(s||"")&&!isNaN(parseDate(s));
  const localDate=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  const datef=(s,o)=>parseDate(s).toLocaleDateString("en-US",o||{weekday:"long",month:"long",day:"numeric",year:"numeric"});
  const norm=s=>String(s||"").trim().toLowerCase();
  const mark=c=>'<i class="category-mark '+c+'" aria-hidden="true"></i>';
  const getCat=s=>({music:"music",graps:"graps",wrestling:"graps",sports:"sports",notes:"note",note:"note",rankings:"music"}[norm(s)]);
  function parseHeading(raw,idx) {
    const match=raw.match(/^(Music|Project|Graps|Wrestling|Sports|Notes?|Rankings?)\s*:\s*(.+)$/i);
    const project=match&&norm(match[1])==="project";
    const title=match?match[2].trim():raw.trim();
    return {title,category:project?"music":match?getCat(match[1])||"note":null,project:!!project,navigationOnly:/^(closing thoughts|introduction|track notes)$/i.test(title),id:"entry-"+(idx+1)};
  }
  // Expose no data globally. Published content is generated into the template by Hugo.
  const theme=$("#theme"),mode=$("#mode");
  if(theme){theme.value=document.documentElement.dataset.theme||"pitlane";theme.addEventListener("change",()=>{document.documentElement.dataset.theme=theme.value;save("figure44-theme",theme.value)})}
  function syncMode(){const dark=document.documentElement.dataset.mode!=="paper";mode.textContent=dark?"Dark":"Paper";mode.setAttribute("aria-pressed",String(dark));mode.setAttribute("aria-label",dark?"Switch to paper mode":"Switch to dark mode")}
  if(mode){syncMode();mode.addEventListener("click",()=>{const next=document.documentElement.dataset.mode==="paper"?"dark":"paper";document.documentElement.dataset.mode=next;save("figure44-mode",next);syncMode()})}
  const top=$("#backtop");if(top){const toggle=()=>top.hidden=window.scrollY<350;window.addEventListener("scroll",toggle,{passive:true});toggle()}
  const params=new URLSearchParams(location.search),view=params.get("view")||"archive";
  all("[data-nav]").forEach(a=>{if(a.dataset.nav===view&&$("#archive-app"))a.classList.add("active");if(a.dataset.nav==="about"&&location.pathname.replace(/\/$/,"").endsWith("/about"))a.classList.add("active")});
  const app=$("#archive-app"), data=$("#edition-data");
  if(app&&data){
    const posts=all("article",data.content).map(x=>{
      const tags=all(".post-category",x).map(e=>e.textContent.trim()), entries=all(".entry-heading",x).map((e,i)=>parseHeading(e.textContent,i)).filter(e=>!e.navigationOnly);
      const cats=[...new Set([...tags.map(getCat),...entries.map(e=>e.category)].filter(Boolean))];
      if(!cats.length)cats.push("note");
      for(const en of entries)if(!en.category)en.category=cats.length===1?cats[0]:"note";
      return {date:x.dataset.date,url:x.dataset.url,title:x.dataset.title,summary:x.dataset.summary,tags,entries,cats,ranking:tags.some(t=>norm(t)==="rankings")};
    }).filter(p=>validDate(p.date)).sort((a,b)=>b.date.localeCompare(a.date));
    const byDate=new Map();
    for(const p of posts){if(!byDate.has(p.date))byDate.set(p.date,[]);byDate.get(p.date).push(p)}
    const dates=[...byDate.keys()];
    let selected=validDate(params.get("date"))?params.get("date"):(dates[0]||localDate(new Date()));
    let month=parseDate(selected);
    const getColors=date=>colors.filter(c=>(byDate.get(date)||[]).some(p=>p.cats.includes(c)));
    const link=(p,id)=>esc(p.url+(id?"#"+id:""));
    const headingLink=(p,e)=>'<li>'+mark(e.category)+'<div class="entry-main"><a href="'+link(p,e.id)+'">'+esc(e.title)+'</a>'+(e.project?'<span class="project-mark">Catalog project</span>':'')+'</div></li>';
    function calendar(){
      const y=month.getFullYear(),m=month.getMonth(),offset=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();
      let days='<span class="day blank" aria-hidden="true"></span>'.repeat(offset);
      for(let i=1;i<=n;i++){
        const date=localDate(new Date(y,m,i)), cats=getColors(date);
        days+='<button class="day '+(cats.length?"has-entry ":"")+(date===selected?"selected":"")+'" data-date="'+date+'" type="button" aria-pressed="'+(date===selected)+'" aria-label="'+esc(datef(date)+(cats.length?", "+cats.map(c=>labels[c]).join(", "):", no posts"))+'"><span class="blocks">'+cats.map(c=>'<i class="'+c+'"></i>').join("")+'</span><span class="number">'+i+'</span></button>';
      }
      return '<div class="calendar"><div class="calendar-head"><button id="prevmonth" aria-label="Previous month">‹</button><strong>'+esc(month.toLocaleDateString("en-US",{month:"long",year:"numeric"}))+'</strong><button id="nextmonth" aria-label="Next month">›</button></div><div class="calendar-grid">'+["S","M","T","W","T","F","S"].map(d=>'<div class="dow">'+d+'</div>').join("")+days+'</div><div class="legend">'+colors.map(c=>'<span>'+mark(c)+labels[c]+'</span>').join("")+'</div></div>';
    }
    function renderArchive(){
      const dayPosts=byDate.get(selected)||[], recent=dates.filter(d=>d!==selected).slice(0,6);
      app.innerHTML='<div class="workspace"><section class="sheet"><div class="sectionline"><span>'+esc(datef(selected,{month:"long",year:"numeric"}))+'</span><span class="status">'+(dayPosts.length?dayPosts.length+" "+(dayPosts.length===1?"edition":"entries"):"No entry")+'</span></div><h1>'+esc(datef(selected,{weekday:"long",month:"long",day:"numeric"}))+'</h1>'+
        (dayPosts.length?dayPosts.map(p=>'<article class="post-group"><h2><a href="'+link(p)+'">'+esc(p.title)+'</a></h2>'+(p.summary?'<p class="lead">'+esc(p.summary)+'</p>':'')+
        colors.map(c=>{const group=p.entries.filter(e=>e.category===c);return group.length?'<h3 class="section-label">'+mark(c)+labels[c]+'</h3><ul class="entry-list">'+group.map(e=>headingLink(p,e)).join("")+'</ul>':''}).join("")+
        '<div class="cut"><a class="read" href="'+link(p)+'">Read the whole damn thing</a></div></article>').join(""):'<p>Nothing filed for this date.</p>')+
        (recent.length?'<div class="upcoming"><div class="date-nav">'+recent.map(d=>'<a href="?date='+d+'">'+esc(datef(d,{month:"short",day:"numeric"}))+'</a>').join("")+'</div></div>':'')+
        '</section><aside class="side" aria-label="Datebook">'+calendar()+'<div class="project-slip"><h2>Discography projects</h2><a href="?view=rankings">Rankings and listening lists</a></div></aside></div>';
      $("#prevmonth").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()-1,1);renderArchive();$("#prevmonth").focus()};
      $("#nextmonth").onclick=()=>{month=new Date(month.getFullYear(),month.getMonth()+1,1);renderArchive();$("#nextmonth").focus()};
      all("[data-date]",app).forEach(b=>b.onclick=()=>{selected=b.dataset.date;const url=new URL(location.href);url.search="";url.searchParams.set("date",selected);history.replaceState(null,"",url);renderArchive();app.querySelector('[data-date="'+selected+'"]')?.focus()});
    }
    function renderIndex(){
      const rows=posts.flatMap(p=>p.entries.length?p.entries.map(e=>({...e,p})): [{p,title:p.title,category:p.cats[0],id:""}]);
      app.innerHTML='<section class="sheet wide"><div class="sectionline"><span>The index</span><span class="status">Published entries</span></div><h1>Find something to read.</h1><input id="search" type="search" class="search" placeholder="Search album, artist, subject…" aria-label="Search the archive"><div class="index-tabs" id="filters">'+["all",...colors].map(c=>'<button data-filter="'+c+'">'+(labels[c]||"All")+'</button>').join("")+'</div><div id="results" aria-live="polite"></div></section>';
      let f="all";
      function draw(){const q=norm($("#search").value),found=rows.filter(r=>(f==="all"||r.category===f)&&norm([r.title,r.p.title,r.p.date,...r.p.tags].join(" ")).includes(q));$("#results").innerHTML=found.length?found.map(r=>'<div class="fileline"><div>'+mark(r.category)+' <a href="'+link(r.p,r.id)+'">'+esc(r.title)+'</a></div><span class="small">'+esc(datef(r.p.date,{month:"short",day:"numeric",year:"numeric"}))+'</span></div>').join(""):'<p class="empty-text">Nothing matches.</p>';all("[data-filter]",app).forEach(b=>{b.classList.toggle("active",f===b.dataset.filter);b.setAttribute("aria-pressed",String(f===b.dataset.filter))})}
      $("#search").oninput=draw;all("[data-filter]",app).forEach(b=>b.onclick=()=>{f=b.dataset.filter;draw()});draw();
    }
    function renderRankings(){
      const ranked=posts.filter(p=>p.ranking),projects=posts.flatMap(p=>p.entries.filter(e=>e.project).map(e=>({...e,p})));
      app.innerHTML='<section class="sheet wide"><div class="sectionline"><span>Discography projects</span><span class="status">Published entries</span></div><h1>Rankings</h1>'+
      (ranked.length?ranked.map(p=>'<div class="fileline"><a href="'+link(p)+'">'+esc(p.title)+'</a><span class="small">'+esc(datef(p.date,{month:"short",day:"numeric",year:"numeric"}))+'</span></div>').join(""):'<p>No rankings published yet.</p>')+
      '<h2 class="section-label">'+mark("music")+' Catalog listens</h2><ul class="entry-list">'+projects.map(e=>headingLink(e.p,e)).join("")+'</ul>'+(projects.length?'':'<p>No catalog listens filed yet.</p>')+'</section>';
    }
    if(view==="index")renderIndex();else if(view==="rankings")renderRankings();else renderArchive();
  }
  // Ordinary H2 Markdown sections become standalone clippings; original IDs are retained.
  const body=$("#post-body");
  if(body){
    const headings=Array.from(body.children).filter(n=>n.tagName==="H2");
    const toc=$("#toc-links"),side=$("#post-contents");
    if(headings.length){
      let idx=-1,current=null;const fragment=document.createDocumentFragment();
      for(const node of Array.from(body.childNodes)){
        if(node.nodeType===1&&node.tagName==="H2"){
          idx++;const en=parseHeading(node.textContent,idx);
          current=document.createElement("section");current.className="review";current.id=en.id;
          if(en.category){
            const label=document.createElement("span");label.className="tag "+en.category;label.textContent=en.project?"Catalog project":labels[en.category];current.append(label);
            node.textContent=en.title;
          }
          fragment.append(current);current.append(node);
          if(toc){const a=document.createElement("a");a.href="#"+en.id;a.textContent=en.title;toc.append(a)}
        } else {
          if(!current&&((node.nodeType===3&&!node.textContent.trim())||node.nodeType===8))continue;
          if(!current){current=document.createElement("section");current.className="review";fragment.append(current)}
          current.append(node);
        }
      }
      body.append(fragment);body.classList.add("enhanced");side.hidden=false;
      // A heading named Track listing followed by a numbered list becomes two editorial columns.
      all("h3",body).forEach(h=>{if(/^(track listing|tracklist)$/i.test(h.textContent.trim())&&h.nextElementSibling?.tagName==="OL")h.nextElementSibling.classList.add("track-columns")});
      // Markdown tier headings (S, A, B, C, D, F or Unranked) plus bulleted albums make a public tier board.
      const sections=all(".review",body);
      const tiers=sections.filter(s=>/^(?:tier\s+)?([SABCDF]|Unranked)$/i.test(s.querySelector("h2")?.textContent.trim()||"")&&s.querySelector("ul"));
      if(tiers.length>=2){for(const section of tiers){section.classList.add("tier-section");const h=section.querySelector("h2"),ul=section.querySelector("ul"),row=document.createElement("div");row.className="rank-row";const lab=document.createElement("div");lab.className="rank-label";section.dataset.tier=h.textContent.replace(/^tier\s+/i,"").toUpperCase();lab.textContent=h.textContent.replace(/^tier\s+/i,"").toUpperCase()==="UNRANKED"?"–":h.textContent.replace(/^tier\s+/i,"").toUpperCase();const items=document.createElement("div");items.className="rank-items";for(const li of Array.from(ul.children)){const slip=document.createElement("div");slip.className="rank-slip";while(li.firstChild)slip.append(li.firstChild);items.append(slip)}row.append(lab,items);section.append(row);ul.remove()}}
      if($("#conversation")){const a=document.createElement("a");a.href="#conversation";a.textContent="Discussion";toc.append(a)}
      if(location.hash){let id;try{id=decodeURIComponent(location.hash.slice(1))}catch{id=location.hash.slice(1)};requestAnimationFrame(()=>document.getElementById(id)?.scrollIntoView())}
    }
  }
})();
