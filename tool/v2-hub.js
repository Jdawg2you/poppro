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
  var MINE={'manhattan-life':[['agentBenefits','Your ManhattanLife benefits page']],'bright-life':[['agentBlBen','Your Bright Life benefits page'],['agentBlSignup','Your Bright Life application link']],'amerus':[['agentAmerusBen','Your Amerus benefits page']],'cigna-triad':[['agentTriadEnroll','Your enroll page (USA Health / 1Enrollment)'],['agentTriadBen','Your Triad-Cigna benefits page']],'ameristead':[['agentAmstBen','Your Ameristead benefits page'],['agentAmstSignup','Your Ameristead 1Enrollment link']],'lifex':[['agentLifexBen','Your LifeX benefits page']]};   /* same boxes as Setup -> Carrier links (11 Dec) */
  function mine(id){ var S=window.S||{}; return (MINE[id]||[]).map(function(m){ var u=String(S[m[0]]||'').trim(); if(!u) return ''; if(!/^https?:\/\//i.test(u)) u='https://'+u; return '<div class="v2-hr">'+link(u,m[1])+'</div>'; }).join(''); }

  var SRC=function(id){ var H=window.HUB||{}; return '<div class="v2-src">Source: an outside carrier reference, imported '+h(H.importedAt||'')+'. A third-party reference, not checked against the carrier: confirm before you rely on it. '
    +link(window.HEALTH_HUB_URL||'','Open the Health Hub')+'</div>'; };   /* Jesse, 11 Dec: the Health Hub is the link to use */

  function tabs(cur,list,pre){ return '<div class="v2-tabs">'+list.map(function(t){ return '<button type="button" class="'+(cur===t[0]?'on':'')+'" data-hub="'+pre+t[0]+'">'+h(t[1])+'</button>'; }).join('')+'</div>'; }

  function list(mode){ var H=window.HUB;
    var out='<div class="v2-eyebrow">The Carrier Hub</div><h1>Find the right resource. Keep moving.</h1><p class="v2-lede">Carrier information, service contacts and learning, beside your client workspace.</p>'
      +tabs(mode,[['carriers','Carriers'],['deadlines','Carrier Deadlines'],['commissions','Commissions'],['rx','Rx Help'],['training','Training']],'hub/');
    if(mode==='carriers'){
      out+='<input type="search" class="v2-search" id="v2hubq" placeholder="Search carriers or plans" aria-label="Search carriers or plans"><div class="v2-grid3">'
        +mainFirst(allCarriers()).map(function(c){ var ours=how(c.id).length&&(c.pending||c.extra), pend=!!c.pending&&!ours;
          return '<button type="button" class="v2-card v2-dest v2-carrier" data-hub="carrier/'+h(c.id)+'" data-search="'+h((c.name+' '+(c.plans||[]).map(function(p){ return p.name; }).join(' ')).toLowerCase())+'">'
            +'<span class="v2-logo'+((c.abbr||'').length>2?' v2-logo3':'')+'">'+h(c.abbr||c.name[0])+'</span><span class="v2-badge '+(pend?'g':c.native||ours?'gr':'')+'" style="margin:0 0 8px">'+(pend?'Source needed':c.native?'Amaze’s own documents':ours?'From our library':'Reference imported')+'</span>'
            +'<h2>'+h(c.name)+'</h2><p>'+h(c.native?'Virtual care membership. Your sign-up link, the app, brochures and member services.':ours?(c.blurb||(window.CARRIER_BLURB||{})[c.id]||''):pend?c.pending:c.id==='manhattan-life'?'Quoted by state in MyPopPro. Portals, contacts, requirements and service help.':(function(n){ return !n&&isNew()?'Not quoted for new agents':n+(n===1?' plan':' plans')+(isNew()?' for new agents':' in the supplied reference'); })(visPlans(c).length)+'. Portals, contacts, requirements and service help.')+'</p><strong>Open carrier resources</strong></button>'; }).join('')+'</div>';
    } else if(mode==='deadlines'){
      return out+deadlineWall();
    } else if(mode==='commissions'){
      out+='<div class="v2-card"><h2>Commissions</h2><p class="v2-lede" style="margin:8px 0 14px">What each carrier pays you, at your level.</p>'+commissions()+'</div>'; return out;
    } else if(mode==='rx'){
      out+=rxPage(H.rx||{});
    } else return out+trainingPage();
    return out+SRC(''); }


  /* ===== compact views (Jesse, 11 Dec): plans get a row of jump buttons, updates and training fold into rows you open,
     benefit summaries are linked with a note that they're already built into the client journey. ===== */
  function dt(d){ var m=String(d||'').match(/^(\d{4})-(\d\d)-(\d\d)/); if(!m) return h(d||''); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m[2]-1]+' '+(+m[3])+', '+m[1]; }
  function chip(u,lab){ return /^https?:/i.test(u||'')?'<a class="v2-chip" href="'+h(u)+'" target="_blank" rel="noopener noreferrer">'+h(lab)+' ↗</a>':''; }
  var BEN_NOTE='<div class="v2-note v2-bennote"><b>You don’t need to download these.</b> Every benefits summary is already built into MyPopPro: the right one goes into your client’s quote, presentation, emails and enrollment, matched to their plan. They’re here if you want to look one up.</div>';
  /* Plans (Jesse, 11 Dec, second pass): grouped by plan family, a tidy jump panel, one deadline line when every plan
     shares it, and each plan as a small card with its summary of benefits, drug list and doctor search. ManhattanLife's
     plans are NOT listed - too many, and they change by state; MyPopPro quotes them by state instead. */
  var FAM_NAME={MM:'Major Medical',VL:'Visit Limit',HSA:'HSA',PPO:'PPO',EPO:'EPO',Copay:'Copay'};
  function famOf(P,carrierName){ var pre=String(carrierName||'').toLowerCase()+' ';
    var names=P.map(function(p){ var n=String(p.name||'').trim(); return n.toLowerCase().indexOf(pre)===0?n.slice(pre.length):n; });
    var w0=function(n){ return n.split(/\s+/)[0]; }, cnt={}; names.forEach(function(n){ cnt[w0(n)]=(cnt[w0(n)]||0)+1; });
    var common=Object.keys(cnt).filter(function(k){ return cnt[k]>=Math.max(3,P.length*0.6); })[0];
    if(common){ names=names.map(function(n){ return w0(n)===common&&n.split(/\s+/).length>1?n.slice(common.length).trim():n; }); cnt={}; names.forEach(function(n){ cnt[w0(n)]=(cnt[w0(n)]||0)+1; }); }
    return names.map(function(n,i){ var f, l, m=n.match(/^(.*?)\s+([$\d][\d,.]*k?)$/i);
      if(cnt[w0(n)]>=2&&n.split(/\s+/).length>1){ f=w0(n); l=n.slice(f.length).trim(); }
      else if(m){ f=m[1]; l=m[2]; } else { f=''; l=n; }
      return {fam:f, famName:FAM_NAME[f]||f, label:l, full:P[i].name}; }); }
  function act(u,ico,lab,title){ return /^https?:/i.test(u||'')?'<a class="v2-act" href="'+h(u)+'" target="_blank" rel="noopener noreferrer" title="'+h(title||lab)+'"><span class="v2-act-i">'+ico+'</span>'+h(lab)+'<span class="v2-act-x">↗</span></a>':''; }
  /* New agents see in the Hub only what MyPopPro quotes for them (Jesse, 11 Dec): if it doesn't show on the client side it
     doesn't show here. Bright Life = the Copay PPO 1250 (BL_DEFAULT); Amerus = VL 500 on First Health, the one MyPopPro
     quotes; Ameristead = all seven (its plan picker isn't limited by level); a carrier MyPopPro doesn't sell = none.
     Experienced agents see every plan in the reference. */
  var NEW_PLANS={'bright-life':/PPO 1250$/,'amerus':/^VL 500\b/,'ameristead':/./};
  function isNew(){ return !(window.agentExp&&window.agentExp()); }
  function visPlans(c){ var P=(c.plans||[]).filter(function(p){ return String(p.name||'').trim(); }); if(!isNew()) return P; var re=NEW_PLANS[c.id]; return re?P.filter(function(p){ return re.test(p.name); }):[]; }
  function newNote(c,shown,all){ if(!isNew()||shown>=all) return '';
    return '<div class="v2-newnote"><p><b>'+(shown?'You’re seeing our main '+h(c.name)+(shown===1?' plan':' plans'):'MyPopPro doesn’t quote '+h(c.name)+' plans for new agents')+'</b> because you’re set up as a new agent. To see all '+all+' '+h(c.name)+' plans, switch to <b>Experienced agent</b> in Setup.</p>'
      +'<p class="v2-newnote-m">More isn’t always better. Ask your mentor why we focus on certain plans, especially while you’re new.</p><button type="button" class="v2-btn" data-setup="1">Open Setup</button></div>'; }
  function plansView(c){
    if(c.id==='manhattan-life') return '<div class="v2-note v2-bennote"><b>ManhattanLife plans aren’t listed here.</b> There are too many, and what’s sold changes state by state. MyPopPro quotes them for your client’s state, and the right brochure goes into their presentation, emails and enrollment on its own.</div>';
    var ALL=(c.plans||[]).filter(function(p){ return String(p.name||'').trim(); }).length, P=visPlans(c), NN=newNote(c,P.length,ALL); if(!P.length) return NN||'<p class="v2-empty">No plans in the supplied reference yet.</p>';
    var F=famOf(P,c.name), order=[], by={}; F.forEach(function(f,i){ var k=f.fam||'~'; if(!by[k]){ by[k]=[]; order.push(k); } by[k].push(i); });
    var big=by['~']&&order.every(function(k){ return by['~'].length>=by[k].length; });
    if(by['~']){ order=order.filter(function(k){ return k!=='~'; }); if(big) order.unshift('~'); else order.push('~'); }   /* loose plans: first when they're the main lineup (Ameristead's metals), else last */
    var other=big||order.length===1?'Plans':'More plans', fname=function(k){ return k==='~'?other:F[by[k][0]].famName; };
    var dl=P.map(function(p){ return p.deadline||''; }), oneDl=dl[0]&&dl.every(function(d){ return d===dl[0]; });
    var jump='<div class="v2-fams">'+order.map(function(k){ return '<div class="v2-fam"><span class="v2-fam-n">'+h(fname(k))+'</span><span class="v2-fam-b">'+by[k].map(function(i){ return '<button type="button" class="v2-pill" data-jump="v2plan'+i+'" title="'+h(P[i].name)+'">'+h(F[i].label)+'</button>'; }).join('')+'</span></div>'; }).join('')+'</div>';
    var card=function(i){ var p=P[i], f=F[i];
      var A=act(p.brochure&&p.brochure.url,'📄','Summary of benefits',p.brochure&&p.brochure.label)+act(p.formulary&&p.formulary.url,'💊','Drug list',p.formulary&&p.formulary.label)+act(p.network&&p.network.url,'🩺','Find a doctor',p.network&&p.network.label)+act(p.uw&&p.uw.url,'📋','Underwriting',p.uw&&p.uw.label)
        +(p.extra||[]).map(function(x){ return x&&x.url?act(x.url,'🔗',x.label||'More',x.label):''; }).join('');
      var D=[['Deadline',oneDl?'':p.deadline],['Network',p.networkText],['Prescriptions',(p.formularyText||'')+(p.formulary&&p.formulary.scope?' '+p.formulary.scope:'')],['Underwriting',p.uwText],['States',p.states],['Benefits summary',p.brochureText],['Notes',p.notes]].filter(function(x){ return has(x[1]); });
      return '<div class="v2-plan" id="v2plan'+i+'"><div class="v2-plan-h"><h3>'+h(P.length===1&&f.fam?f.fam+' '+f.label:f.label)+'</h3><span class="v2-plan-full">'+h(p.name)+'</span></div>'
        +'<div class="v2-acts">'+(A||'<span class="v2-empty" style="padding:4px 0">No summary in the reference yet.</span>')+'</div>'
        +(D.length?'<details class="v2-acc v2-acc-in"><summary>Details</summary><div class="v2-acc-b">'+D.map(function(x){ return '<div class="v2-hr"><strong>'+h(x[0])+'</strong>'+(typeof x[1]==='string'?'<p>'+h(x[1])+'</p>':nested(x[1]))+'</div>'; }).join('')+'</div></details>':'')+'</div>'; };
    return (P.some(function(p){ return p.brochure; })?BEN_NOTE:'')
      +(oneDl?'<div class="v2-dl"><span>⏱</span><b>'+(P.length>1?'Every plan':'Deadline')+':</b> '+h(dl[0])+'</div>':'')+(P.length>2?jump:'')
      +(P.length===1?'<div class="v2-plan-grid">'+card(0)+'</div>':'')+order.filter(function(){ return P.length>1; }).map(function(k){ return '<div class="v2-famsec"><h3 class="v2-fam-h">'+h(fname(k))+'<small>'+by[k].length+(by[k].length===1?' plan':' plans')+'</small></h3><div class="v2-plan-grid">'+by[k].map(card).join('')+'</div></div>'; }).join('')+NN; }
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
  /* Training (Jesse, 11 Dec): the HealthFirst training first; then only the carrier videos he kept (hub-walls.js) */
  function trainingPage(){ var F=window.HF_TRAINING, C=window.CARRIER_TRAINING||{}, K=window.CHC_CALENDAR;
    return '<div class="v2-card hf-top"><div class="v2-eyebrow">Start here</div><h2>'+h(F.n)+'</h2><p>'+h(F.d)+'</p><p class="gi-n">'+h(F.m)+'</p><a class="v2-btn gold" href="'+h(F.u)+'" target="_blank" rel="noopener noreferrer">Open the HealthFirst training ↗</a></div>'
      +'<div class="v2-card"><h2>Carrier videos</h2><p class="v2-lede" style="margin:6px 0 14px">After the HealthFirst training, when you want more on one carrier.</p>'
        +mainFirst(Object.keys(C),function(x){ return x; }).map(function(id){ var c=hubCar(id); return '<details class="v2-acc"><summary><span class="v2-acc-t">'+h(c?c.name:id)+'</span><span class="v2-acc-m">'+trainCount(C[id])+'</span></summary><div class="v2-acc-b">'+trainBody(C[id])+'</div></details>'; }).join('')+'</div>'
      +'<div class="v2-card"><h2>Live webinars</h2><p class="v2-lede" style="margin:6px 0 12px">'+(isNew()?'Look for the Bright Life sessions on the CHC calendar. It lists other carriers and CHC’s own meetings too; skip those.':'The CHC calendar has sessions from these carriers. It also lists CHC’s own meetings; skip those.')+'</p><div class="ch-br">'+K.brands.filter(function(b){ return !isNew()||b==='Bright Life'; }).map(function(b){ return '<span>'+h(b)+'</span>'; }).join('')+'</div><a class="v2-btn" href="'+h(K.u)+'" target="_blank" rel="noopener noreferrer">Open the CHC live webinar calendar ↗</a></div>'; }
  /* Carrier Deadlines (Jesse, 11 Dec): one row a carrier, the date first, the detail behind the row */
  function kvRows(R){ return R.map(function(r){ return '<div class="dw-kv"><span>'+h(r[0])+'</span><b>'+h(r[1])+'</b></div>'; }).join(''); }
  function abbr(id){ var c=allCarriers().filter(function(x){ return x.id===id; })[0]; return c?c.abbr||c.name[0]:''; }
  function deadlineWall(){ var W=mainFirst(window.DEADLINE_WALL||[]), O=isNew()?[]:window.DEADLINE_OTHER||[];
    return '<div class="dw-top"><div><h2>Carrier deadlines</h2><p>For a start on the 1st of next month. Click a carrier for the rest.</p></div><label>Find a deadline<input type="search" class="v2-search" id="v2dwq" data-hubfilter=".dw-row" placeholder="Carrier or plan"></label></div>'
      +'<div class="dw"><div class="dw-h"><span>Carrier</span><span>Submit by</span></div>'
      +W.map(function(r){ var ab=abbr(r.id); return '<details class="dw-row" data-search="'+h((r.n+' '+(r.sub||'')+' '+(r.rows||[]).concat([].concat.apply([],(r.groups||[]).map(function(g){ return g[1]; }))).map(function(x){ return x[0]; }).join(' ')).toLowerCase())+'"><summary><span class="dw-c"><i class="v2-logo'+(ab.length>2?' v2-logo3':'')+'">'+h(ab)+'</i>'+h(r.n)+'</span><span class="dw-d"><b>'+h(r.by)+'</b>'+(r.sub?'<small>'+h(r.sub)+'</small>':'')+'</span></summary>'
        +'<div class="dw-b">'+(r.groups||[]).map(function(g){ return '<h4>'+h(g[0])+'</h4>'+kvRows(g[1]); }).join('')+kvRows((r.rows||[]).concat(isNew()&&r.newRows||[]))+(r.note?'<p class="dw-n">'+h(r.note)+'</p>':'')+'<button type="button" class="v2-btn link" data-hub="carrier/'+h(r.id)+'">Open the '+h(r.n)+' page →</button></div></details>'; }).join('')+'</div>'
      +'<p class="v2-empty dw-none" hidden>Nothing matches. Try another word.</p>'
      +(!O.length?'':'<details class="v2-acc" style="margin-top:16px"><summary><span class="v2-acc-t">Other carriers, not in our Carrier Hub</span><span class="v2-acc-m">'+O.length+'</span></summary><div class="v2-acc-b">'+O.map(function(o){ return '<div class="dw-kv"><span>'+h(o[0])+'<small>'+h(o[2])+'</small></span><b>'+h(o[1])+'</b></div>'; }).join('')+'</div></details>')
      +'<div class="v2-src">Dates from each carrier’s page in this Hub and the source deadline table, 11 Dec 2026. A requested start date is never a promise: the carrier confirms it.</div>'; }
  /* Rx Help (Jesse, 11 Dec): grouped lists, one line each - name, what it's best for, open for the detail */
  var RXG=[['USE FIRST','Start with these'],['COMPARE','More cash prices to compare'],['ASSISTANCE','Help paying for it'],['CAUTION','Paid or overseas services: be careful']];
  function rxRow(n,best,D,L){ return '<details class="rx-row" data-search="'+h((n+' '+best+' '+D.map(function(x){ return x[1]||''; }).join(' ')).toLowerCase())+'"><summary><b>'+h(n)+'</b><span>'+h(best)+'</span></summary><div class="rx-b">'+(L?'<p><a class="v2-btn" href="'+h(L[0])+'" target="_blank" rel="noopener noreferrer">'+h(L[1])+' ↗</a></p>':'')+D.filter(function(x){ return x[1]; }).map(function(x){ return '<div class="dw-kv rx-kv"><span>'+h(x[0])+'</span><p>'+h(x[1])+'</p></div>'; }).join('')+'</div></details>'; }
  function rxPage(R){ var P=R.programs||[], M=R.medications||[];
    return '<div class="dw-top"><div><h2>Rx Help</h2><p>Where to find a lower price, or help paying, for a prescription.</p></div><label>Find help<input type="search" class="v2-search" id="v2rxq" data-hubfilter=".rx-row" placeholder="Program, medication or type of help"></label></div>'
      +'<div class="rx-first"><b>Check the client’s plan first.</b> These programs are separate from their coverage. Look the drug up on their plan’s own list, then compare that copay with the cash price.</div>'
      +RXG.map(function(g){ var L=P.filter(function(p){ return p.priority===g[0]; }); return L.length?'<section class="rx-sec"><h3>'+g[1]+'</h3><div class="rx-list">'+L.map(function(p){ return rxRow(p.name,p.bestFor||'',[['What it is',p.type],['Cost',p.cost],['How to use it',p.howToUse],['Who can use it',p.restrictions],['Medications',p.targetNotes],['Good to know',p.recommendation]],p.url?[p.url,'Open '+p.name]:null); }).join('')+'</div></section>':''; }).join('')
      +'<section class="rx-sec"><h3>By medication</h3><p class="rx-m">The prescriber chooses the medication. This is only where to look for the price.</p><div class="rx-list">'+M.map(function(m){ return rxRow(m.name,m.firstRoute||'',[['What it is',m.drugClass],['Used for',m.primaryUse],['Also compare',m.alternatives],['Watch out',m.watchout]],m.url?[m.url,'TrumpRx price']:null); }).join('')+'</div></section>'
      +'<p class="v2-empty dw-none" hidden>Nothing matches. Try another word.</p>'; }
  if(!window.__v2hf){ window.__v2hf=1; document.addEventListener('input',function(e){ var i=e.target, sel=i.dataset&&i.dataset.hubfilter; if(!sel) return; var q=i.value.trim().toLowerCase(), n=0;
    [].forEach.call(document.querySelectorAll('#v2home '+sel),function(r){ var on=!q||r.dataset.search.indexOf(q)>=0; r.style.display=on?'':'none'; if(on) n++; });
    [].forEach.call(document.querySelectorAll('#v2home .rx-sec'),function(s){ s.style.display=[].some.call(s.querySelectorAll('.rx-row'),function(r){ return r.style.display!=='none'; })?'':'none'; });
    var z=document.querySelector('#v2home .dw-none'); if(z) z.hidden=n>0; }); }
  if(!window.__v2jump){ window.__v2jump=1; document.addEventListener('click',function(e){ var cp=e.target.closest&&e.target.closest('[data-copy]'); if(cp){ var t=cp.dataset.copy, done=function(){ var o=cp.textContent; cp.textContent='Copied ✓'; setTimeout(function(){ cp.textContent=o; },1400); };
      if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done,function(){ prompt('Copy this:',t); }); else prompt('Copy this:',t); return; }
    var b=e.target.closest&&e.target.closest('[data-jump]'); if(!b) return; var t=document.getElementById(b.dataset.jump); if(t){ e.preventDefault(); t.scrollIntoView({behavior:'smooth',block:'start'}); t.classList.add('v2-flash'); setTimeout(function(){ t.classList.remove('v2-flash'); },1400); } }); }

  /* ===== Amaze (Jesse, 11 Dec): a carrier page built from MyPopPro's own Amaze material, not the imported reference -
     the agent's sign-up link (Setup), the app (Amaze's own onelink from its welcome kit; App Store listing checked 11 Dec),
     the three member PDFs, and member services as printed in those PDFs. ===== */
  var AMZ_APP='https://app.amazepbc.com', AMZ_DL='https://onelink.to/amazehealth', AMZ_IOS='https://apps.apple.com/us/app/id1471720120';
  function docUrl(n){ return (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'https://sandbox.mypoppro.com':location.origin)+'/tool/docs/amaze-'+n+'.pdf'; }
  function own(k){ var u=String((window.S||{})[k]||'').trim(); return !u?'':/^https?:\/\//i.test(u)?u:'https://'+u; }
  function sendRow(lab,u,note){ return '<div class="v2-send"><div><b>'+h(lab)+'</b>'+(u?'<span class="v2-send-u">'+h(u)+'</span>':'')+(note?'<small>'+note+'</small>':'')+'</div>'
    +(u?'<span class="v2-send-b"><button type="button" class="v2-btn" data-copy="'+h(u)+'">Copy</button><a class="v2-btn link" href="'+h(u)+'" target="_blank" rel="noopener noreferrer">Open</a></span>':'')+'</div>'; }
  function amazePage(){ var S=window.S||{}, mine=own('agentAmazeLink'), sign=mine||AMZ_APP, page=own('agentAmazeBen'), mo=window.AMAZE_MO;
    var first=String(((S.client||{}).pname||'').trim().split(/\s+/)[0]||'');
    var txt='Hi'+(first?' '+first:'')+'! Here’s Amaze, your doctor any time by phone, video or message — no appointment and no fee per visit. 1) Sign up here: '+sign+'  2) Get the app (iPhone or Android): '+AMZ_DL+'  Step-by-step setup: '+docUrl('setup');
    return '<button type="button" class="v2-btn link" data-hub="hub/carriers">← Carrier Hub</button>'
      +'<div class="v2-row" style="justify-content:space-between;align-items:flex-start;margin-top:12px"><div><div class="v2-eyebrow">Carrier</div><h1>Amaze</h1><p class="v2-lede">Concierge-style virtual care: $0 per visit by message, call or video'+(mo?'. MyPopPro quotes it at $'+h(mo)+' a month, individual or family':'')+'.</p></div>'
      +'<button type="button" class="v2-btn navy" data-quote="1">Use with client</button></div>'
      +'<div class="v2-grid2 v2-g2eq">'
      +'<div class="v2-card"><h3>Send to your client</h3>'
        +sendRow('Your Amaze sign-up link',sign,mine?'':'This is Amaze’s general page. <b>Add your own link in Setup → Carrier links</b> so the client signs up under you.')
        +sendRow('Get the app — iPhone or Android',AMZ_DL,'One link: it opens the App Store or Google Play on their phone.')
        +sendRow('Your Amaze client page',page,page?'':'None yet. Add yours in Setup → Carrier links.')
        +'<div class="v2-row" style="margin-top:12px"><button type="button" class="v2-btn navy" data-copy="'+h(txt)+'">Copy a text for the client</button><button type="button" class="v2-btn" data-setup="1">Setup → Carrier links</button></div></div>'
      +'<div class="v2-card"><h3>Brochures</h3><div class="v2-acts">'+act(docUrl('overview'),'📄','What Amaze includes')+act(docUrl('setup'),'📲','App setup steps')+act(docUrl('welcome'),'📘','Member welcome kit')+'</div>'
        +'<p class="v2-acc-src" style="margin-top:10px">These already go out with MyPopPro’s Amaze emails and texts. They’re here to look at or send on their own.</p></div>'
      +'<div class="v2-card"><h3>The app</h3><div class="v2-acts">'+act(AMZ_DL,'📱','Download — iPhone or Android')+act(AMZ_IOS,'','App Store listing')+act(AMZ_APP,'🔑','Member sign-in (web)')+'</div></div>'
      +'<div class="v2-card"><h3>Member services</h3>'
        +'<div class="v2-hr"><strong>Login help and questions</strong><p>'+link('tel:7205775251','720-577-5251')+' · from the member welcome kit</p></div>'
        +'<div class="v2-hr"><strong>Account questions</strong><p>'+link('mailto:Account.Admin@amazehealth.com','Account.Admin@amazehealth.com')+' · '+link('tel:8668262934','(866) 826-2934')+' · from the app setup sheet</p></div></div>'
      +'</div><div class="v2-src">Source: Amaze’s own member documents in MyPopPro (overview, setup sheet, welcome kit). The App Store listing was checked on 11 Dec 2026.</div>'
      +'<div class="v2-note gi-flag">⚠️ Two numbers: the member welcome kit gives 720-577-5251 for login help; our Health Hub says 720-577-5251 is the number hidden behind their welcome page’s link and to use 720-575-6614.</div>'
      +'<div class="v2-card"><h2 style="margin-bottom:14px">How to</h2>'+howBody('amaze','How to')+'</div>'+infoCard('amaze'); }
  /* Jesse, 11 Dec: a new agent sees only ManhattanLife, Bright Life and Triad-Cigna, in that order, everywhere in the Hub.
     Those three lead for everyone. The SB/A MEC page has no card for a new agent; the ManhattanLife page links to it. */
  var MAIN=['manhattan-life','bright-life','cigna-triad'];
  function canSee(id){ return !isNew()||MAIN.indexOf(id)>=0; }
  function mainFirst(L,id){ id=id||function(x){ return x.id; }; var rk=function(x){ var i=MAIN.indexOf(id(x)); return i<0?9:i; };
    return L.filter(function(x){ return canSee(id(x)); }).map(function(x,i){ return [x,i]; }).sort(function(a,b){ return rk(a[0])-rk(b[0])||a[1]-b[1]; }).map(function(x){ return x[0]; }); }
  window.v2CanSee=canSee;
  function allCarriers(){ return ((window.HUB||{}).carriers||[]).concat((window.CARRIER_EXTRA||[]).map(function(x){ return {id:x.id,name:x.name,abbr:x.abbr,blurb:x.blurb,extra:1}; })).concat([{id:'amaze',name:'Amaze',abbr:'AZ',native:1}]); }

  /* ===== Commissions (Jesse, 11 Dec): our own copy of the commission schedule, the Hub's carriers only
     (tool/commission-data.js, built by tools/build-commissions.py). Agent-only. Tap a level's heading and it stays
     highlighted for that carrier on this computer; Amerus works out your pay from your percentage. ===== */
  var HH={EE:'Individual',ESP:'+ spouse',ECH:'+ children',FAM:'Family'};
  function lvlGet(){ try{ return JSON.parse(localStorage.getItem('pp_comm_lvl')||'{}'); }catch(e){ return {}; } }
  function th(cid,i,lab){ var on=lvlGet()[cid]===i; return '<th class="cm-l'+(on?' on':'')+'" data-col="'+i+'"><button type="button" data-lvl="'+h(cid)+':'+i+'" title="Mark this as your level">'+h(lab).replace(/ · (.*)$/,'<small>$1</small>')+(on?' ✓':'')+'</button></th>'; }
  function td(cid,i,v){ return '<td class="cm-v'+(lvlGet()[cid]===i?' on':'')+'">'+h(v||'—')+'</td>'; }
  function commML(C){ var D=C.data, L=D.levels;
    return D.sections.map(function(S,si){ return '<details class="v2-acc"'+(si===0?' open':'')+'><summary><span class="v2-acc-t">'+h(S.title)+'</span><span class="v2-acc-m">'+S.rows.length+' rows</span></summary><div class="v2-acc-b"><div class="cm-scroll"><table class="cm-t"><thead><tr><th rowspan="2" class="cm-p">Product</th><th colspan="'+L.length+'" class="cm-grp">First year</th><th rowspan="2" class="cm-per">Renewals</th><th colspan="'+L.length+'" class="cm-grp">Renewal pay</th></tr><tr>'
      +L.map(function(l,i){ return th(C.id,i,l); }).join('')+L.map(function(l,i){ return th(C.id,i,l); }).join('')+'</tr></thead><tbody>'
      +S.rows.map(function(r){ var per=r.renew.map(function(x){ return h(x[0]); }).join('<br>');
        return '<tr><td class="cm-p"><b>'+h(r.product).replace(/\n/g,'<br>')+'</b>'+(r.where?'<small>'+h(r.where)+'</small>':'')+'</td>'+L.map(function(l,i){ return td(C.id,i,r.fy[i]); }).join('')+'<td class="cm-per">'+per+'</td>'
          +L.map(function(l,i){ return '<td class="cm-v'+(lvlGet()[C.id]===i?' on':'')+'">'+r.renew.map(function(x){ return h((x[1]||[])[i]||'—'); }).join('<br>')+'</td>'; }).join('')+'</tr>'; }).join('')
      +'</tbody></table></div>'+S.notes.map(function(n){ return '<p class="v2-acc-src">'+h(n)+'</p>'; }).join('')+'</div></details>'; }).join('')+D.notes.map(function(n){ return '<p class="v2-acc-src">'+h(n)+'</p>'; }).join(''); }
  function commCHC(C){ var D=C.data, L=D.levels, same=D.rows.every(function(r){ return r.y1.join()===r.y2.join(); }), by=[], seen={};
    D.rows.forEach(function(r){ if(!seen[r.product]){ seen[r.product]=[]; by.push(r.product); } seen[r.product].push(r); });
    return '<p class="v2-acc-src" style="margin:0 0 10px">'+h(D.source)+(same?' · years 2+ pay the same as year 1':'')+'. Dollar amounts are per enrolled policy; percentages are of premium.</p><div class="cm-scroll"><table class="cm-t"><thead><tr><th class="cm-p">Product · household</th>'+L.map(function(l,i){ return th(C.id,i,l.replace('CHC ','')); }).join('')+'</tr></thead><tbody>'
      +by.map(function(p){ return '<tr class="cm-sub"><td colspan="'+(L.length+1)+'">'+h(p)+'</td></tr>'+seen[p].map(function(r){ return '<tr><td class="cm-p">'+h(HH[r.group]||r.group)+'</td>'+L.map(function(l,i){ return td(C.id,i,r.y1[i]); }).join('')+'</tr>'; }).join(''); }).join('')+'</tbody></table></div>'
      +(same?'':'<p class="v2-acc-src">Years 2+ differ: check the carrier’s schedule.</p>'); }
  function commAmst(C){ var D=C.data;
    return '<p class="v2-acc-src" style="margin:0 0 10px">'+h(D.basis)+'.</p><div class="cm-scroll"><table class="cm-t"><thead><tr><th class="cm-p">Plan group</th>'+D.levels.map(function(l,i){ return th(C.id,i,l); }).join('')+'</tr></thead><tbody>'
      +D.rows.map(function(r){ return '<tr><td class="cm-p"><b>'+h(r.plan)+'</b></td>'+D.levels.map(function(l,i){ return td(C.id,i,r.pay[i]); }).join('')+'</tr>'; }).join('')+'</tbody></table></div>'+D.notes.map(function(n){ return '<p class="v2-acc-src">'+h(n)+'</p>'; }).join(''); }
  function money(n){ return '$'+n.toFixed(2).replace(/\.00$/,'').replace(/\B(?=(\d{3})+(?!\d))/g,','); }
  function commAmerus(C){ var D=C.data, r=lvlGet()[C.id]; r=typeof r==='number'?r:3; var pct=parseFloat(D.rates[r])/100;
    return '<div class="cm-rates"><span>Your percentage</span>'+D.rates.map(function(x,i){ return '<button type="button" class="v2-pill'+(i===r?' on':'')+'" data-lvl="'+C.id+':'+i+'">'+h(x)+'</button>'; }).join('')+'</div>'
      +'<div class="cm-scroll"><table class="cm-t"><thead><tr><th class="cm-p">Plan</th>'+D.households.map(function(x){ return '<th>'+h(x)+'</th>'; }).join('')+'</tr></thead><tbody>'
      +D.plans.map(function(p){ return '<tr><td class="cm-p"><b>'+h(p.plan)+'</b></td>'+D.households.map(function(x){ var v=parseFloat(String(p.value[x]||'').replace(/[$,]/g,'')); return '<td class="cm-v on">'+(isNaN(v)?'—':'<b>'+money(v*pct)+'</b><small>of '+money(v)+'</small>')+'</td>'; }).join('')+'</tr>'; }).join('')
      +D.flat.map(function(p){ return '<tr><td class="cm-p"><b>'+h(p)+'</b></td><td colspan="4" class="cm-v">Flat amount per paid month: check your own in the agent portal</td></tr>'; }).join('')+'</tbody></table></div>'
      +D.notes.map(function(n){ return '<p class="v2-acc-src">'+h(n)+'</p>'; }).join(''); }
  function commissions(){ var K=window.COMMISSIONS; if(!K) return '<p class="v2-empty">Loading the commission schedule…</p>'; var CS=mainFirst(K.carriers), NN=K.none.filter(function(n){ return !isNew()||n==='Triad-Cigna'; });
    return '<div class="v2-note v2-bennote"><b>Your pay, by carrier.</b> First find your level (each carrier says where), then read across. Tap a level’s heading and it stays highlighted on this computer. For agents only: never share this screen with a client.</div>'
      +'<div class="v2-fams"><div class="v2-fam"><span class="v2-fam-n">Carriers</span><span class="v2-fam-b">'+CS.map(function(C){ return '<button type="button" class="v2-pill" data-jump="cm-'+C.id+'">'+h(C.name)+'</button>'; }).join('')+'</span></div></div>'
      +CS.map(function(C){ var body=C.kind==='ml'?commML(C):C.kind==='chc'?commCHC(C):C.kind==='amst'?commAmst(C):commAmerus(C);
        return '<div class="v2-card cm-car" id="cm-'+C.id+'"><div class="v2-plan-h" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h2 style="margin:0">'+h(C.name)+(C.via?' <span class="v2-badge">'+h(C.via)+'</span>':'')+'</h2><button type="button" class="v2-btn link" data-hub="carrier/'+h(C.id)+'">Carrier page</button></div>'
          +'<div class="cm-how"><b>Find your level</b><ol>'+C.how.map(function(x){ return '<li>'+h(x)+'</li>'; }).join('')+'</ol>'+(C.portal?chip(C.portal,'Amerus agent portal'):'')+'</div>'+body+'</div>'; }).join('')
      +'<p class="v2-empty">No commission schedule yet for '+h(NN.join(', ').replace(/, ([^,]*)$/,' or $1'))+'.</p>'
      +'<div class="v2-src">'+h(K.source)+'. Confirm against your own contract: the carrier’s schedule is what pays.</div>'; }
  if(!window.__v2lvl){ window.__v2lvl=1; document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lvl]'); if(!b) return; e.preventDefault();
    var p=b.dataset.lvl.split(':'), L=lvlGet(), i=+p[1]; if(L[p[0]]===i&&p[0]!=='amerus') delete L[p[0]]; else L[p[0]]=i; try{ localStorage.setItem('pp_comm_lvl',JSON.stringify(L)); }catch(x){}
    var card=document.getElementById('cm-'+p[0]), y=window.scrollY; if(card){ var w=document.createElement('div'); w.innerHTML=commissions(); var n=w.querySelector('#cm-'+p[0]); if(n){ var op=[].map.call(card.querySelectorAll('details'),function(d){ return d.open; }); card.replaceWith(n); [].forEach.call(n.querySelectorAll('details'),function(d,k){ if(op[k]!=null) d.open=op[k]; }); n.querySelectorAll('[data-hub]').forEach(function(x){ x.onclick=function(ev){ ev.preventDefault(); v2Go('hub',x.dataset.hub); }; }); window.scrollTo(0,y); } } }); }

  var CATS=['Overview','How to','Plans','Requirements','Application questions','Providers & Rx','Claims & care','Contacts & portals','Updates','Training'];

  /* ===== How to + reference sections (tool/carrier-how.js, Jesse, 11 Dec). Each tab shows its own, folded; Overview lists
     them all as quick answers that open the right one. ===== */
  var HOW_SRC={c:'From the carrier’s own documents.',j:'From our own carrier notes. Confirm with the carrier before you rely on it.',a:'From another agent’s client page, 11 Dec 2026. Not checked with the carrier: confirm before you rely on it.',calc:'Worked out from BMI 25. Same rule as the agent guide.'};
  function how(id){ return (window.CARRIER_HOW||{})[id]||[]; }
  function tbl(T){ return '<div class="cm-scroll"><table class="hw-t"><thead><tr>'+T.h.map(function(x){ return '<th>'+h(x)+'</th>'; }).join('')+'</tr></thead><tbody>'+T.r.map(function(r){ return '<tr>'+r.map(function(x,i){ return i?'<td>'+telOrText(x)+'</td>':'<th scope="row">'+h(x)+'</th>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div>'; }
  function ftin(i){ return Math.floor(i/12)+'′'+(i%12)+'″'; }
  function block(x){
    if(x.p) return '<p>'+telOrText(x.p)+'</p>';
    if(x.ul||x.ol){ var t=x.ol?'ol':'ul'; return '<'+t+' class="gi-l">'+(x.ol||x.ul).map(function(y){ return '<li>'+telOrText(y)+'</li>'; }).join('')+'</'+t+'>'; }
    if(x.kv) return '<div class="hw-kv">'+x.kv.map(function(r){ return '<div class="v2-hr"><strong>'+h(r[0])+'</strong><p>'+telOrText(r[1]||'')+(r[2]?(r[1]?' · ':'')+link(r[2],r[2].replace(/^https?:\/\/(www\.)?/,'').split('?')[0].replace(/\/$/,'')):'')+'</p></div>'; }).join('')+'</div>';
    if(x.tb) return tbl(x.tb);
    if(x.go) return '<div class="hw-go">'+x.go.map(function(g){ return act(g[2],g[0],g[1]); }).join('')+'</div>';
    if(x.warn) return '<div class="v2-note gi-flag">⚠️ '+telOrText(x.warn)+'</div>';
    if(x.hub) return '<p><button type="button" class="v2-btn" data-hub="carrier/'+h(x.hub[0])+'">'+h(x.hub[1])+'</button></p>';
    if(x.kids) return '<div class="hw-kids">'+x.kids.map(function(k){ return '<div><h4>'+h(k[0])+'</h4>'+tbl({h:['Height','Weight'],r:k[1]})+'</div>'; }).join('')+'</div>';
    var B=window.BUILD_CHART, M=window.DIABETES_MAX;   /* the charts MyPopPro already checks a client against */
    if(x.build&&B){ var hs=Object.keys(B.M).concat(Object.keys(B.F)).map(Number).filter(function(v,i,a){ return a.indexOf(v)===i; }).sort(function(a,b){ return a-b; });
      return '<p>Outside the range is a decline. MyPopPro checks this for you on the Intake.</p>'+tbl({h:['Height','Men','Women'],r:hs.map(function(i){ var c=function(S){ return S[i]?S[i][0]+'–'+S[i][1]+' lb':'—'; }; return [ftin(i),c(B.M),c(B.F)]; })}); }
    if(x.diab&&M) return '<p>With diabetes, over this weight is a decline.</p>'+tbl({h:['Height','Most they can weigh'],r:Object.keys(M).map(function(i){ return [ftin(+i),M[i]+' lb']; })});
    if(x.bmi){ var r=[]; for(var i=56;i<=78;i++) r.push([ftin(i),Math.floor(25*i*i/703)+' lb']); return '<p>The asthma rule is BMI 25 or under. This is the heaviest they can be at each height.</p>'+tbl({h:['Height','BMI 25 is'],r:r}); }
    return ''; }
  var HOW_OPEN='';   /* the section a quick answer asked for */
  function howBody(id,tab){ var L=how(id).filter(function(x){ return x.tab===tab; }); if(!L.length) return '';
    return '<div class="hw">'+L.map(function(x,i){ var on=HOW_OPEN?HOW_OPEN===x.t:i===0; return '<details class="v2-acc hw-s"'+(on?' open':'')+(HOW_OPEN===x.t?' data-howhit="1"':'')+'><summary><span class="v2-acc-t">'+h(x.t)+'</span><span class="v2-acc-m hw-w '+(x.w==='agent'?'ag':'')+'">'+(x.w==='agent'?'Agents only':'For the client')+'</span></summary><div class="v2-acc-b">'+x.b.map(block).join('')+'<p class="v2-acc-src">'+h(HOW_SRC[x.s]||'')+'</p></div></details>'; }).join('')+'</div>'; }
  function howIndex(id){ var L=how(id); if(!L.length) return ''; return '<div class="v2-card hw-card"><h2>Quick answers</h2><div class="hw-ix">'+L.map(function(x){ return '<button type="button" class="v2-pill" data-howopen="'+h(x.t)+'" data-hub="carrier/'+h(id)+'/'+h(x.tab)+'">'+h(x.t)+'</button>'; }).join('')+'</div></div>'; }
  if(!window.__v2how){ window.__v2how=1; document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-hub]'); if(!b) return; HOW_OPEN=b.dataset.howopen||'';
    if(HOW_OPEN) setTimeout(function(){ var s=document.querySelector('[data-howhit]'); HOW_OPEN=''; if(s) s.scrollIntoView({block:'center'}); },30); },true); }
  function extra(id){ return (window.CARRIER_EXTRA||[]).filter(function(x){ return x.id===id; })[0]; }
  function hubCar(id){ return ((window.HUB||{}).carriers||[]).filter(function(x){ return x.id===id; })[0]; }
  function expNote(c){ return '<div class="v2-newnote"><p><b>MyPopPro doesn’t quote '+h(c.name)+' for new agents</b>, and you’re set up as a new agent. To see its plans and prices, switch to <b>Experienced agent</b> in Setup.</p><p class="v2-newnote-m">Ask your mentor why we focus on certain plans while you’re new.</p><button type="button" class="v2-btn" data-setup="1">Open Setup</button></div>'; }
  /* "Get in": back office, contracting, client login, adding a state, phones, then the carrier's own notes
     (Jesse, 11 Dec, tool/carrier-info.js). Shown at the top of every carrier page that has it. */
  function infoRows(L){ return (L||[]).map(function(x){ return '<div class="v2-hr"><strong>'+h(x[0])+'</strong>'+(x[1]?'<p>'+link(x[1],x[1].replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+'</p>':'')+(x[2]?'<p class="gi-n">'+h(x[2])+'</p>':'')+'</div>'; }).join(''); }
  function telOrText(v){ return h(v).replace(/\b([\w.+-]+@[\w-]+\.[\w.]+)/g,'<a class="v2-a" href="mailto:$1">$1</a>').replace(/(\(?\d{3}\)?[ -]\d{3}-\d{4}|1-\d{3}-\d{3}-\d{4})/g,function(m){ return '<a class="v2-a" href="tel:'+m.replace(/[^0-9]/g,'')+'">'+m+'</a>'; }); }
  function infoCard(id){ var I=(window.CARRIER_INFO||{})[id]; if(!I) return '';
    return '<div class="v2-card gi"><h2>Get in · contracting · phone</h2>'
      +'<div class="v2-grid2 v2-g2eq"><div>'
        +(I.login?'<h3>🔑 Where you log in</h3>'+infoRows(I.login):'')
        +(I.enrollNote?'<p class="gi-n">'+h(I.enrollNote)+'</p>':'')
        +(I.contracting?'<h3>📝 Contracting</h3>'+infoRows(I.contracting):'')
        +(I.client?'<h3>👤 For the client</h3>'+infoRows(I.client):'')
        +(I.support?'<h3>🎫 Support</h3>'+infoRows(I.support):'')
      +'</div><div>'
        +(I.phones?'<h3>☎️ If you get stuck</h3>'+I.phones.map(function(p){ return '<div class="v2-hr"><strong>'+h(p[0])+'</strong><p>'+telOrText(p[1])+'</p></div>'; }).join(''):'')
        +(I.hours?'<p class="gi-n">'+h(I.hours)+'</p>':'')
        +(I.wnNote?'<h3>Writing number</h3><p>'+h(I.wnNote)+'</p>':'')
      +'</div></div>'
      +(I.flags?I.flags.map(function(f){ return '<div class="v2-note gi-flag">⚠️ '+h(f)+'</div>'; }).join(''):'')
      +(I.notes?I.notes.map(function(n){ return '<details class="v2-acc"><summary><span class="v2-acc-t">'+h(n[0])+'</span></summary><div class="v2-acc-b"><ul class="gi-l">'+n[1].map(function(x){ return '<li>'+h(x)+'</li>'; }).join('')+'</ul></div></details>'; }).join(''):'')
      +'<div class="v2-src">From our Health Hub, 11 Dec 2026. '+link(window.HEALTH_HUB_URL||'','Open the Health Hub')+'</div></div>'; }
  function contactView(c){
    return '<h3>Agent access & member portals</h3><div class="v2-grid2 v2-g2eq">'+(c.portalLinks||[]).map(function(x){ return '<div class="v2-card v2-mini"><h3>'+h(x.label)+'</h3><p>Standard carrier destination</p>'+link(x.url,'Open portal')+'</div>'; }).join('')+'</div>'
      +'<h3>Who to contact</h3><div class="v2-grid2 v2-g2eq">'+(c.contacts||[]).map(function(x){ return '<div class="v2-card v2-mini"><h3>'+h(x.purpose||'Carrier contact')+'</h3>'+(x.legacy?'<span class="v2-badge g" style="margin:0">Historical contact · confirm the current route</span>':'')
        +(x.phone?'<p>'+link('tel:'+String(x.phone).replace(/[^+0-9]/g,''),x.phone)+'</p>':'')+(x.email?'<p>'+link('mailto:'+x.email,x.email)+'</p>':'')+(x.hours?'<p>'+h(x.hours)+'</p>':'')+(x.note?'<p>'+h(x.note)+'</p>':'')
        +(x.portal?link(x.portal,x.portalLabel||'Support portal'):'')+(x.srcLink?nested(x.srcLink):'')+'</div>'; }).join('')+'</div>'+(c.supportHub?nested(c.supportHub):''); }

  function carrier(id,tab){ if(!canSee(id)&&id!=='sba-mec') return list('carriers'); if(id==='amaze') return amazePage(); var H=window.HUB, ex=extra(id), c=hubCar(id)||(ex?{id:ex.id,name:ex.name,abbr:ex.abbr,extra:1}:null); if(!c) return list('carriers');
    var own1=c.extra||(c.pending&&how(id).length), hid=(window.CARRIER_EXP||{})[id]&&isNew();   /* own1: the whole page is ours, nothing imported */
    var T=own1?CATS.filter(function(t){ return how(id).some(function(x){ return x.tab===t; })||(t==='Training'&&has((window.CARRIER_TRAINING||{})[id])); }):CATS;
    tab=T.indexOf(tab)>=0?tab:T[0]; var v=null;
    if(tab==='Plans') v=c.plans;
    else if(tab==='Requirements') v={stateAvailability:(H.stateAvailability||{})[id],programRequirements:(H.programRequirements||{})[id],participation:c.participationRequirements,underwriting:c.uwLines,underwritingLinks:c.uwDocs,knockouts:c.knockouts};
    else if(tab==='Application questions') v={note:c.hqNote,questions:c.hq,library:c.healthLibrary};
    else if(tab==='Providers & Rx') v={network:c.networkText,networkLinks:c.networkLinks,networkNotes:c.networkLines,prescriptions:c.rxHelpNote,formulary:c.formularyLinks,rxLinks:c.rxLinks};
    else if(tab==='Claims & care') v={claims:c.serviceCards,care:c.careCards,serviceNotes:c.servicingLines};
    else if(tab==='Contacts & portals') v=1;
    else if(tab==='Updates') v=(H.carrierUpdates||{})[id];
    else if(tab==='Training') v=(window.CARRIER_TRAINING||{})[id];
    var my=mine(id);
    var hw=hid&&tab==='Plans'?expNote(c):howBody(id,tab);
    var body=own1?(tab==='Training'&&has(v)?trainBody(v):'')
      :c.pending?(window.CARRIER_INFO&&window.CARRIER_INFO[id]?'<p class="v2-empty">The plan reference for '+h(c.name)+' is still being sourced. Everything on file is in Get in above.</p>':'<div class="v2-note">'+h(c.pending)+'</div>')
      :tab==='Overview'?'<p>Start a client in MyPopPro to compare plans. This page is the reference when you need the detail.</p><div class="v2-grid3">'+['Plans','Requirements','Contacts & portals'].map(function(t){ return '<div class="v2-card v2-mini"><h3>'+t+'</h3><button type="button" class="v2-btn" data-hub="carrier/'+h(id)+'/'+t+'">Explore</button></div>'; }).join('')+'</div>'
      :tab==='Contacts & portals'?contactView(c)
      :tab==='Plans'?plansView(c)
      :tab==='Updates'?updatesView(v)
      :tab==='Training'?(has(v)?trainBody(v):hw?'':'<p>No videos for '+h(c.name)+' yet.</p><p><button type="button" class="v2-btn" data-hub="hub/training">Open the HealthFirst training</button></p>')
      :tab==='How to'?(hw?'':'<p class="v2-empty">Nothing here yet.</p>')
      :has(v)?nested(v):hw?'':'<p class="v2-empty">Nothing in the supplied reference for this yet.</p>';
    return '<button type="button" class="v2-btn link" data-hub="hub/carriers">← Carrier Hub</button>'
      +'<div class="v2-row" style="justify-content:space-between;align-items:flex-start;margin-top:12px"><div><div class="v2-eyebrow">Carrier reference</div><h1>'+h(c.name)+'</h1><p class="v2-lede">'+h(ex?ex.lede:'The same reference information supports your client journey.')+'</p></div>'
      +'<span class="v2-row">'+((window.COMMISSIONS&&window.COMMISSIONS.carriers.some(function(k){ return k.id===id; }))?'<button type="button" class="v2-btn" data-hub="hub/commissions/'+h(id)+'">Commissions</button>':'')+((window.CARRIER_EXP||{})[id]?'<span class="v2-badge">Not quoted in MyPopPro</span>':'<button type="button" class="v2-btn navy" data-quote="1">Use with client</button>')+'</span></div>'
      +'<div class="'+(ex?'hw-one':'v2-grid2 v2-g2eq')+'">'+(ex?'':'<div class="v2-card"><h3>Your carrier connection</h3>'+(my||'<p class="v2-empty" style="padding:8px 0">No personal link for '+h(c.name)+' in your Setup yet.</p>')+'<p style="margin:12px 0 0"><button type="button" class="v2-btn" data-setup="1">Manage in Setup</button></p></div>')
      +'<div class="v2-card"><h3>Quick access</h3>'+((ex?ex.q:c.portalLinks&&c.portalLinks.length?c.portalLinks.map(function(x){ return [x.label,x.url]; }):(((window.CARRIER_INFO||{})[id]||{}).login||[])).slice(0,3).map(function(x){ return x[1]?'<div class="v2-hr">'+link(x[1],x[0])+'</div>':''; }).join('')||'<p class="v2-empty" style="padding:8px 0">Portal links pending a verified source.</p>')+'</div></div>'
      +(isNew()&&id==='manhattan-life'?'<div class="v2-note v2-bennote"><b>Adding the SB/A MEC Plan?</b> It goes beside ManhattanLife and has its own page. <button type="button" class="v2-btn link" data-hub="carrier/sba-mec">Open the SB/A MEC page →</button></div>':'')
      +howIndex(id)
      +infoCard(id)
      +(window.licGuideFor?licGuideFor(id):'')   /* this carrier's own steps for a new state (Jesse, 11 Dec) */
      +tabs(tab,T.map(function(t){ return [t,t]; }),'carrier/'+id+'/')
      +'<div class="v2-card"><h2 style="margin-bottom:14px">'+h(tab)+'</h2>'+hw+(hw&&body&&tab!=='Overview'?'<h3 class="hw-sep">'+(own1||tab==='Training'?'Videos':'From the imported reference')+'</h3>':'')+body+(own1?'<div class="v2-src">From the carrier’s own documents, our own notes and another agent’s client page. Each section says which.</div>':SRC(id))+'</div>'; }

  window.v2Hub=function(route){ var p=String(route||'hub').split('/');
    if(p[0]==='carrier') return carrier(p[1],p.slice(2).join('/'));
    if(p[1]==='commissions'&&p[2]) setTimeout(function(){ var t=document.getElementById('cm-'+p[2]); if(t) t.scrollIntoView({block:'start'}); },60);
    return list(['carriers','deadlines','commissions','rx','training'].indexOf(p[1])>=0?p[1]:'carriers'); };
})();
