/* MyPopPro v2 - Carrier Hub. Renders window.HUB (tool/hub-data.js: the Connected design package's import of the
   Carrier Hub reference, 10 Dec 2026). That import is NOT carrier-verified: every page says so and links the original.
   Ported from the package's prototype (app.js hub/carrier/contactView/nested), in plain ES5 to match the tool.
   Agent-only: lives in the agent workspace, never on the client screen. The agent's own links come from Setup. */
(function(){
  function h(v){ return String(v==null?'':v).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function link(u,label){ if(!/^(https?:|mailto:|tel:)/i.test(u||'')) return ''; return '<a class="v2-a" href="'+h(u)+'" target="_blank" rel="noopener noreferrer">'+h(label||u)+'</a>'; }
  var SKIP=['src','sourceFileId','kind','brochure','brochures','rateGuide'];
  function label(k){ return String(k).replace(/([A-Z])/g,' $1').replace(/_/g,' ').replace(/^./,function(c){ return c.toUpperCase(); }); }
  function nested(v,d){ d=d||0; if(v==null||v===''||d>8) return '';
    if(typeof v==='string') return /^https?:\/\//.test(v)?link(v,'Open reference'):'<p>'+h(v)+'</p>';
    if(typeof v==='number'||typeof v==='boolean') return '<span>'+h(v)+'</span>';
    if(Array.isArray(v)) return v.map(function(x){ return '<div class="v2-hr">'+nested(x,d+1)+'</div>'; }).join('');
    if(v.url) return '<div class="v2-hr">'+link(v.url,v.label||v.title||v.name||'Open reference')+(v.scope?'<p>'+h(v.scope)+'</p>':'')+(v.note?'<p>'+h(v.note)+'</p>':'')+'</div>';
    return Object.keys(v).filter(function(k){ var x=v[k]; return x!=null&&x!==''&&!(Array.isArray(x)&&!x.length)&&SKIP.indexOf(k)<0; })
      .map(function(k){ return '<div class="v2-hr"><strong>'+h(label(k))+'</strong>'+nested(v[k],d+1)+'</div>'; }).join(''); }
  function has(v){ if(v==null||v==='') return false; if(Array.isArray(v)) return v.length>0; if(typeof v==='object') return Object.keys(v).some(function(k){ return has(v[k]); }); return true; }

  /* the agent's own links, from Setup & connections (each agent's own - never another agent's) */
  var MINE={'manhattan-life':[['agentBenefits','Your ManhattanLife benefits page'],['agentDrxLink','Your Direction Rx link']],'bright-life':[['agentBlBen','Your Bright Life benefits page'],['agentBlSignup','Your Bright Life application link']],'amerus':[['agentAmerusBen','Your Amerus benefits page']],'cigna-triad':[['agentTriadBen','Your Triad-Cigna benefits page']],'ameristead':[['agentAmstBen','Your Ameristead benefits page'],['agentAmstSignup','Your Ameristead 1Enrollment link']],'lifex':[['agentLifexBen','Your LifeX benefits page']]};   /* same boxes as Setup -> Carrier links (11 Dec) */
  function mine(id){ var S=window.S||{}; return (MINE[id]||[]).map(function(m){ var u=String(S[m[0]]||'').trim(); if(!u) return ''; if(!/^https?:\/\//i.test(u)) u='https://'+u; return '<div class="v2-hr">'+link(u,m[1])+'</div>'; }).join(''); }

  var SRC=function(id){ var H=window.HUB||{}; return '<div class="v2-src">Source: the supplied Carrier Hub, imported '+h(H.importedAt||'')+'. A third-party reference, not checked against the carrier: confirm before you rely on it. '
    +link('https://rustic-vigil-927v.here.now/'+(id?'#carrier='+id:''),'View the original')+'</div>'; };

  function tabs(cur,list,pre){ return '<div class="v2-tabs">'+list.map(function(t){ return '<button type="button" class="'+(cur===t[0]?'on':'')+'" data-hub="'+pre+t[0]+'">'+h(t[1])+'</button>'; }).join('')+'</div>'; }

  function list(mode){ var H=window.HUB;
    var out='<div class="v2-eyebrow">The Carrier Hub</div><h1>Find the right resource. Keep moving.</h1><p class="v2-lede">Carrier information, service contacts and learning, beside your client workspace.</p>'
      +tabs(mode,[['carriers','Carriers'],['deadlines','Carrier Deadlines'],['rx','Rx Help'],['training','Training']],'hub/');
    if(mode==='carriers'){
      out+='<input type="search" class="v2-search" id="v2hubq" placeholder="Search carriers or plans" aria-label="Search carriers or plans"><div class="v2-grid3">'
        +H.carriers.map(function(c){ var pend=!!c.pending;
          return '<button type="button" class="v2-card v2-dest v2-carrier" data-hub="carrier/'+h(c.id)+'" data-search="'+h((c.name+' '+(c.plans||[]).map(function(p){ return p.name; }).join(' ')).toLowerCase())+'">'
            +'<span class="v2-logo">'+h(c.abbr||c.name[0])+'</span><span class="v2-badge '+(pend?'g':'')+'" style="margin:0 0 8px">'+(pend?'Source needed':'Reference imported')+'</span>'
            +'<h2>'+h(c.name)+'</h2><p>'+h(pend?c.pending:(c.plans||[]).length+' plans in the supplied reference. Portals, contacts, requirements and service help.')+'</p><strong>Open carrier resources</strong></button>'; }).join('')+'</div>';
    } else if(mode==='deadlines'){
      out+='<div class="v2-card"><h2>Enrollment timing & important dates</h2><p class="v2-lede" style="margin:8px 0 14px">Requested effective dates are subject to carrier confirmation. Reference dates may be out of date.</p>'+nested(H.deadlines)+'</div>';
    } else if(mode==='rx'){
      out+='<div class="v2-card"><h2>Prescription support</h2>'+nested(H.rx)+'</div>';
    } else {
      out+='<div class="v2-card"><h2>Learn with the carriers</h2><p class="v2-lede" style="margin:8px 0 14px">Open a carrier to see its sessions. Times and links are imported entries; confirm upcoming sessions with the host.</p>'+trainingAll(H.liveTrainings)+'</div>';
    }
    return out+SRC(''); }


  /* ===== compact views (Jesse, 11 Dec): plans get a row of jump buttons, updates and training fold into rows you open,
     benefit summaries are linked with a note that they're already built into the client journey. ===== */
  function dt(d){ var m=String(d||'').match(/^(\d{4})-(\d\d)-(\d\d)/); if(!m) return h(d||''); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+(+m[3])+', '+m[1]; }
  function chip(u,lab){ return /^https?:/i.test(u||'')?'<a class="v2-chip" href="'+h(u)+'" target="_blank" rel="noopener noreferrer">'+h(lab)+' ↗</a>':''; }
  var BEN_NOTE='<div class="v2-note v2-bennote"><b>You don’t need to download these.</b> Every benefits summary is already built into MyPopPro: the right one goes into your client’s quote, presentation, emails and enrollment, matched to their plan. They’re here if you want to look one up.</div>';
  function plansView(c){ var P=c.plans||[]; if(!P.length) return '<p class="v2-empty">No plans in the supplied reference yet.</p>';
    var pills='<div class="v2-pills" role="navigation" aria-label="Jump to a plan">'+P.map(function(p,i){ return '<button type="button" class="v2-pill" data-jump="v2plan'+i+'">'+h(p.name)+'</button>'; }).join('')+'</div>';
    var cards=P.map(function(p,i){ var L=[p.brochure&&p.brochure.url?chip(p.brochure.url,p.brochure.label||'Benefits summary'):'', p.network&&p.network.url?chip(p.network.url,p.network.label||'Find a doctor'):'', p.formulary&&p.formulary.url?chip(p.formulary.url,p.formulary.label||'Prescriptions'):'', p.uw&&p.uw.url?chip(p.uw.url,p.uw.label||'Underwriting'):''].concat((p.extra||[]).map(function(x){ return x&&x.url?chip(x.url,x.label||'More'):''; })).join('');
      var D=[['Network',p.networkText],['Prescriptions',(p.formularyText||'')+(p.formulary&&p.formulary.scope?' '+p.formulary.scope:'')],['Underwriting',p.uwText],['States',p.states],['Benefits summary',p.brochureText],['Notes',p.notes]].filter(function(x){ return has(x[1]); });
      return '<div class="v2-plan" id="v2plan'+i+'"><div class="v2-plan-h"><h3>'+h(p.name)+'</h3>'+(p.deadline?'<span class="v2-badge g">'+h(p.deadline)+'</span>':'')+'</div>'
        +(L?'<div class="v2-chips">'+L+'</div>':'')
        +(D.length?'<details class="v2-acc v2-acc-in"><summary>Details</summary><div class="v2-acc-b">'+D.map(function(x){ return '<div class="v2-hr"><strong>'+h(x[0])+'</strong>'+(typeof x[1]==='string'?'<p>'+h(x[1])+'</p>':nested(x[1]))+'</div>'; }).join('')+'</div></details>':'')+'</div>'; }).join('');
    return (P.some(function(p){ return p.brochure; })?BEN_NOTE:'')+pills+cards; }
  function updatesView(U){ if(!has(U)) return '<p class="v2-empty">No updates in the supplied reference yet.</p>';
    return U.map(function(u,i){ return '<details class="v2-acc"><summary><span class="v2-acc-t">'+h(u.title||u.id)+'</span><span class="v2-acc-m">'+h(u.dateLabel||'')+' '+dt(u.date)+'</span></summary><div class="v2-acc-b"><p>'+h(u.body||'')+'</p>'
      +((u.links||[]).length?'<div class="v2-chips">'+u.links.map(function(x){ return chip(x.url,x.label||'Open'); }).join('')+'</div>':'')
      +(u.sourceLabel?'<p class="v2-acc-src">Source: '+h(u.sourceLabel)+(u.sourceDate?' · '+dt(u.sourceDate):'')+'</p>':'')+'</div></details>'; }).join(''); }
  function sessRow(x,up){ var L=(x.links||[]).map(function(l){ return chip(l.url,l.label||'Open'); }).join('')+(x.registerUrl?chip(x.registerUrl,x.registerLabel||'Register'):'');
    return '<div class="v2-sess"><span class="v2-date'+(up?' up':'')+'">'+dt(x.date)+(x.time?'<small>'+h(x.time)+'</small>':'')+'</span><span class="v2-sess-t">'+h(x.title||'')+'</span><span class="v2-chips">'+L+'</span></div>'; }
  function trainBody(T){ if(!has(T)) return '<p class="v2-empty">No training in the supplied reference yet.</p>';
    return (T.note?'<p>'+h(T.note)+'</p>':'')+((T.resources||[]).length?'<div class="v2-chips" style="margin:0 0 12px">'+T.resources.map(function(r){ return chip(r.url,r.label); }).join('')+'</div>':'')
      +((T.upcoming||[]).length?'<div class="v2-sub">Upcoming</div>'+T.upcoming.map(function(x){ return sessRow(x,1); }).join(''):'')
      +((T.sessions||[]).length?'<div class="v2-sub">Recordings</div>'+T.sessions.map(function(x){ return sessRow(x,0); }).join(''):''); }
  function trainCount(T){ var u=(T.upcoming||[]).length, r=(T.sessions||[]).length; return [u?u+' upcoming':'',r?r+(r===1?' recording':' recordings'):''].filter(Boolean).join(' · ')||'Resources'; }
  function trainingAll(L){ L=L||{}; var C=L.carriers||{}, names={pal:'Philadelphia American',lifex:'LifeX','enroll-prime':'Enroll Prime','enrollment-first':'Enrollment First',medmutual:'MedMutual',xgb:'XGB',ehp:'EHP',ameribenefit:'AmeriBenefit'}; ((window.HUB||{}).carriers||[]).forEach(function(c){ names[c.id]=c.name; });
    var rows=[['Team meetings',L.teamMeetings]].concat(Object.keys(C).map(function(k){ return [names[k]||label(k.replace(/-/g,' ')),C[k]]; }));
    return rows.filter(function(r){ return has(r[1]); }).map(function(r){ return '<details class="v2-acc"><summary><span class="v2-acc-t">'+h(r[0])+'</span><span class="v2-acc-m">'+trainCount(r[1])+'</span></summary><div class="v2-acc-b">'+(r[1].intro?'<p>'+h(r[1].intro)+'</p>':'')+trainBody(r[1])+'</div></details>'; }).join('')
      +((L.questionResources||[]).length||(L.calendars||[]).length?'<details class="v2-acc"><summary><span class="v2-acc-t">Ask questions &amp; calendars</span><span class="v2-acc-m">'+((L.questionResources||[]).length+(L.calendars||[]).length)+' links</span></summary><div class="v2-acc-b">'+nested({questionResources:L.questionResources,calendars:L.calendars})+'</div></details>':''); }
  if(!window.__v2jump){ window.__v2jump=1; document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-jump]'); if(!b) return; var t=document.getElementById(b.dataset.jump); if(t){ e.preventDefault(); t.scrollIntoView({behavior:'smooth',block:'start'}); t.classList.add('v2-flash'); setTimeout(function(){ t.classList.remove('v2-flash'); },1400); } }); }

  var CATS=['Overview','Plans','Requirements','Application questions','Providers & Rx','Claims & care','Contacts & portals','Updates','Training'];
  function contactView(c){
    return '<h3>Agent access & member portals</h3><div class="v2-grid2 v2-g2eq">'+(c.portalLinks||[]).map(function(x){ return '<div class="v2-card v2-mini"><h3>'+h(x.label)+'</h3><p>Standard carrier destination</p>'+link(x.url,'Open portal')+'</div>'; }).join('')+'</div>'
      +'<h3>Who to contact</h3><div class="v2-grid2 v2-g2eq">'+(c.contacts||[]).map(function(x){ return '<div class="v2-card v2-mini"><h3>'+h(x.purpose||'Carrier contact')+'</h3>'+(x.legacy?'<span class="v2-badge g" style="margin:0">Historical contact · confirm the current route</span>':'')
        +(x.phone?'<p>'+link('tel:'+String(x.phone).replace(/[^+0-9]/g,''),x.phone)+'</p>':'')+(x.email?'<p>'+link('mailto:'+x.email,x.email)+'</p>':'')+(x.hours?'<p>'+h(x.hours)+'</p>':'')+(x.note?'<p>'+h(x.note)+'</p>':'')
        +(x.portal?link(x.portal,x.portalLabel||'Support portal'):'')+(x.srcLink?nested(x.srcLink):'')+'</div>'; }).join('')+'</div>'+(c.supportHub?nested(c.supportHub):''); }

  function carrier(id,tab){ var H=window.HUB, c=H.carriers.filter(function(x){ return x.id===id; })[0]; if(!c) return list('carriers');
    tab=CATS.indexOf(tab)>=0?tab:'Overview'; var v=null;
    if(tab==='Plans') v=c.plans;
    else if(tab==='Requirements') v={stateAvailability:(H.stateAvailability||{})[id],programRequirements:(H.programRequirements||{})[id],participation:c.participationRequirements,underwriting:c.uwLines,underwritingLinks:c.uwDocs,knockouts:c.knockouts};
    else if(tab==='Application questions') v={note:c.hqNote,questions:c.hq,library:c.healthLibrary};
    else if(tab==='Providers & Rx') v={network:c.networkText,networkLinks:c.networkLinks,networkNotes:c.networkLines,prescriptions:c.rxHelpNote,formulary:c.formularyLinks,rxLinks:c.rxLinks};
    else if(tab==='Claims & care') v={claims:c.serviceCards,care:c.careCards,serviceNotes:c.servicingLines};
    else if(tab==='Contacts & portals') v=1;
    else if(tab==='Updates') v=(H.carrierUpdates||{})[id];
    else if(tab==='Training') v=((H.liveTrainings||{}).carriers||{})[id];
    var my=mine(id);
    var body=c.pending?'<div class="v2-note">'+h(c.pending)+'</div>'
      :tab==='Overview'?'<p>Start a client in MyPopPro to compare plans. This page is the reference when you need the detail.</p><div class="v2-grid3">'+['Plans','Requirements','Contacts & portals'].map(function(t){ return '<div class="v2-card v2-mini"><h3>'+t+'</h3><button type="button" class="v2-btn" data-hub="carrier/'+h(id)+'/'+t+'">Explore</button></div>'; }).join('')+'</div>'
      :tab==='Contacts & portals'?contactView(c)
      :tab==='Plans'?plansView(c)
      :tab==='Updates'?updatesView(v)
      :tab==='Training'?trainBody(v||{})
      :has(v)?nested(v):'<p class="v2-empty">Nothing in the supplied reference for this yet.</p>';
    return '<button type="button" class="v2-btn link" data-hub="hub/carriers">← Carrier Hub</button>'
      +'<div class="v2-row" style="justify-content:space-between;align-items:flex-start;margin-top:12px"><div><div class="v2-eyebrow">Carrier reference</div><h1>'+h(c.name)+'</h1><p class="v2-lede">The same reference information supports your client journey.</p></div>'
      +'<button type="button" class="v2-btn navy" data-quote="1">Use with client</button></div>'
      +'<div class="v2-grid2 v2-g2eq"><div class="v2-card"><h3>Your carrier connection</h3>'+(my||'<p class="v2-empty" style="padding:8px 0">No personal link for '+h(c.name)+' in your Setup yet.</p>')+'<p style="margin:12px 0 0"><button type="button" class="v2-btn" data-setup="1">Manage in Setup</button></p></div>'
      +'<div class="v2-card"><h3>Quick access</h3>'+((c.portalLinks||[]).slice(0,3).map(function(x){ return '<div class="v2-hr">'+link(x.url,x.label)+'</div>'; }).join('')||'<p class="v2-empty" style="padding:8px 0">Portal links pending a verified source.</p>')+'</div></div>'
      +tabs(tab,CATS.map(function(t){ return [t,t]; }),'carrier/'+id+'/')
      +'<div class="v2-card"><h2 style="margin-bottom:14px">'+h(tab)+'</h2>'+body+SRC(id)+'</div>'; }

  window.v2Hub=function(route){ var p=String(route||'hub').split('/');
    if(p[0]==='carrier') return carrier(p[1],p.slice(2).join('/'));
    return list(['carriers','deadlines','rx','training'].indexOf(p[1])>=0?p[1]:'carriers'); };
})();
