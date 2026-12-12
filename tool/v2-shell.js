/* MyPopPro v2 - the connected-workspace frame (v2.mypoppro.com, branch `connected`).
   Rearranges the existing tool into the new layout and adds Home, Clients, Carrier Hub and Ask Poppy.
   It only MOVES existing elements (their handlers come with them) and calls the tool's own functions:
   goStep, recentOpen, recentLoad, openSetup, openNews, ppAll. No client data is created or changed here. */
(function(){
  function el(id){ return document.getElementById(id); }
  function h(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var PAGE=null, HUBR='hub', SETUP_FROM=null;   /* 'home' | 'clients' | 'hub' | 'poppy' | null (working on a client) */
  var NAMES={home:'Home',clients:'Clients',hub:'Carrier Hub',poppy:'Ask Poppy',where:'Where is it?',tools:'Agent tools',myinfo:'My info',ai:'MyPop AssIst'};
  var STEPS={call:'Discovery',intake:'Intake',tree:'Decision Tree',quote:'Quote',present:'Present',enroll:'Enroll',review:'Benefits Review'};

  function agentName(){ var S=window.S||{}; return String(((S.client||{}).agent)||'').trim(); }
  function clientName(){ var C=(window.S||{}).client||{}; return [C.pname,C.sname].map(function(x){ return String(x||'').trim(); }).filter(Boolean).join(' & '); }

  function build(){
    var rail=el('rail'), strip=el('clientStrip'), stepper=el('stepper'), bar=document.querySelector('.brandbar');
    if(!rail||!strip||!stepper||!bar||el('v2stage')) return false;

    /* the stage bar: the steps leave the sidebar and sit under the client, as tabs */
    var stage=document.createElement('div'); stage.id='v2stage'; stage.className='noprint';
    strip.parentNode.insertBefore(stage,strip.nextSibling); stage.appendChild(stepper);
    stage.addEventListener('click',function(e){   /* same as the sidebar did: a step click closes Setup */
      if(e.target.closest('#stepper button')&&el('setupModal').classList.contains('open')){ SETUP_FROM=null; try{ setupMode(''); readAgent(); localStorage.setItem('pp_welcome_v',WELCOME_V); }catch(x){} el('setupModal').classList.remove('open'); }
    },true);

    /* the sidebar: brand, the four places, then this client's sections, then the agent's tools at the foot */
    var top=document.createElement('div'); top.className='v2-top hidein-client';
    top.innerHTML='<div class="v2-brand">MyPop<em>PRO</em></div><div class="v2-sub">Your workspace</div>'
      +['home:home:Home','clients:clients:Clients','hub:carrier-hub:Carrier Hub','poppy:ask-poppy:Ask Poppy'].map(function(x){ var p=x.split(':');
        return '<button type="button" class="rail-x v2-nav" data-v2="'+p[0]+'" title="'+p[2]+'"><span class="ri">'+popIcon(p[1],'pop-nav-icon')+'</span><span class="rl">'+p[2]+'</span></button>'; }).join('');
    /* Resources (Jesse, 11 Dec): Where is it?, MyPop AI, How to use, Copy meeting invite */
    top.innerHTML+='<div class="v2-label">Resources</div>'
      +['where:search:Where is it?','tools:agent-tools:Agent tools','myinfo:my-info:My info','ai:mypop-ai:MyPop AssIst'].map(function(x){ var p=x.split(':');
        return '<button type="button" class="rail-x v2-nav v2-res-nav" data-v2="'+p[0]+'" title="'+p[2]+'"><span class="ri">'+popIcon(p[1],'pop-nav-icon')+'</span><span class="rl">'+p[2]+'</span></button>'; }).join('');
    rail.insertBefore(top,rail.firstChild);
    top.querySelectorAll('[data-v2]').forEach(function(b){ b.onclick=function(){ v2Go(b.dataset.v2); }; });
    ['railGuide','railMeet'].forEach(function(id){ var b=el(id); if(b){ b.classList.add('v2-res-nav'); top.appendChild(b); } });

    var foot=document.createElement('div'); foot.className='v2-bottom hidein-client';
    ['railNews','railSuggest','railCollapse','railAI','railSetup'].forEach(function(id){ var b=el(id); if(b) foot.appendChild(b); });
    var ag=document.createElement('button'); ag.type='button'; ag.className='v2-agent'; ag.id='v2agent'; ag.title='Setup & connections'; ag.onclick=function(){ openSetup('setup'); }; foot.appendChild(ag);
    rail.appendChild(foot);
    var rl=function(id,t){ var b=el(id), s=b&&b.querySelector('.rl'); if(s) s.textContent=t; };
    var ri=function(id,t){ var b=el(id), s=b&&b.querySelector('.ri'); if(s) s.textContent=t; };
    rl('railSetup','Setup & connections'); rl('railGuide','How to use MyPopPro'); rl('railAI','MyPop AssIst');
    /* the icon pack (Jesse, 11 Dec): the older rail buttons get the same SVG set as the sidebar above */
    [['railGuide','how-to'],['railMeet','meeting-invite'],['railNews','whats-new'],['railSuggest','suggestions'],['railSetup','setup-connections'],['railCollapse','collapse-nav'],['railAI','mypop-ai']]
      .forEach(function(x){ var b=el(x[0]), s=b&&b.querySelector('.ri'); if(s) s.innerHTML=popIcon(x[1],'pop-nav-icon'); });

    /* the top bar: where you are on the left */
    var crumb=document.createElement('div'); crumb.className='v2-crumb'; crumb.id='v2crumb'; bar.insertBefore(crumb,bar.firstChild);

    /* the pages */
    var home=document.createElement('section'); home.id='v2home'; home.className='noprint hidein-client';
    bar.parentNode.insertBefore(home,bar.nextSibling);
    return true;
  }

  function sync(){
    var strip=el('clientStrip');
    document.body.classList.toggle('v2-strip',!!strip&&strip.style.display!=='none');
    document.body.classList.toggle('v2-page-on',!!PAGE);
    document.querySelectorAll('#rail .v2-nav').forEach(function(b){ b.classList.toggle('v2-on',PAGE?b.dataset.v2===PAGE:b.dataset.v2==='clients'); });
    var S=window.S||{}, c=el('v2crumb');
    if(c){ var cr=crumbs(), key=JSON.stringify(cr); if(c.dataset.k!==key){ c.dataset.k=key;
      c.innerHTML='<span class="v2-path" title="'+h(cr.map(function(x){ return x[0]; }).join(' / ').replace('⌂','MyPopPro'))+'">'+cr.map(function(x,i){ return (i?'<span class="v2-cs">/</span>':'')+(x[1]&&i<cr.length-1?'<a href="'+hashOf(x[1])+'"'+(x[0]==='⌂'?' class="v2-crhome" aria-label="Home">'+popIcon('home'):'>'+h(x[0]))+'</a>':'<b>'+(x[0]==='⌂'?'<span class="v2-crhome" aria-label="Home">'+popIcon('home')+'</span>':h(x[0]))+'</b>'); }).join('')+'</span>'
        +'<button type="button" class="v2-copylink" title="Copy a link to this page, to send to another agent">'+popIcon('link')+' Link</button>';
      c.querySelector('.v2-copylink').onclick=function(){ var u=location.origin+location.pathname+hashOf(curRoute()), b=this;
        var done=function(){ b.textContent='✓ Copied'; setTimeout(function(){ b.innerHTML=popIcon('link')+' Link'; },1800); };
        if(navigator.clipboard) navigator.clipboard.writeText(u).then(done,function(){ prompt('Copy this link',u); }); else prompt('Copy this link',u); }; } }
    mark();
    var a=agentName(), ag=el('v2agent');
    if(ag) ag.innerHTML=!a?'<i>?</i><div>Add your name<small>Setup & connections</small></div>':'<i>'+h(a.split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase())+'</i><div>'+h(a)+'<small>'+h(S.agency&&S.agency!=='HealthFirst'?S.agency:'MyPopPro agent')+'</small></div>';
  }

  /* ---------- pages ---------- */
  /* Home (or any sidebar place) always wins: close whatever sits on top - Setup, How to use, What's new, a pop-up */
  function closeOverlays(){
    var sm=el('setupModal'); if(sm&&sm.classList.contains('open')){ try{ setupMode(''); readAgent(); localStorage.setItem('pp_welcome_v',WELCOME_V); }catch(x){} sm.classList.remove('open'); }
    SETUP_FROM=null;
    if(el('newsPanel')&&el('newsPanel').classList.contains('open')&&window.closeNews) closeNews();
    document.querySelectorAll('.ppm').forEach(function(m){ m.remove(); });
  }
  function v2Go(p,sub){
    closeOverlays();
    /* Jesse, 11 Dec: a tab or Explore click inside the same carrier (or between the Carrier Hub sections) must not throw
       him back to the top. Keep the tab bar where it sits on screen and let the new content open below it; if the bar
       was scrolled off the top (an Explore card further down), bring it to just under the top bar. A new page - another
       carrier, Home, Clients - still starts at the top. */
    var fam=function(r){ r=String(r||'').split('/'); return r[0]==='carrier'?'carrier/'+r[1]:r[0]==='hub'&&r[1]!=='commissions'?'hub':String(r.join('/')); };
    var keep=p==='hub'&&PAGE==='hub'&&fam(sub||'hub')===fam(HUBR), tb=keep&&document.querySelector('#v2home .v2-tabs'), was=tb?tb.getBoundingClientRect().top:null;
    if(p==='hub') HUBR=sub||'hub';
    PAGE=p; render(); sync();
    var nb=keep&&document.querySelector('#v2home .v2-tabs');
    if(nb){ var bar=document.querySelector('.v2-crumb'), head=bar?Math.max(0,bar.parentNode.getBoundingClientRect().bottom):0, at=(was!=null&&was>=head)?was:head+8;
      window.scrollTo(0,Math.max(0,window.scrollY+nb.getBoundingClientRect().top-at)); }
    else window.scrollTo(0,0);
    try{ sessionStorage.setItem('v2_seen','1'); }catch(e){}
  }
  window.v2Go=v2Go;
  function leave(){ if(PAGE){ PAGE=null; sync(); } }
  window.v2Leave=leave;

  /* their own clock: this runs on the agent's computer, so getHours() is their local time */
  function greet(hr,a){ var n=a?', '+a:'';
    if(hr>=22||hr<4) return 'Good evening'+n+', night owl 🙂';
    if(hr<7) return 'Good morning'+n+'. You’re up bright and early ☀️';
    if(hr<12) return 'Good morning'+n+'.';
    if(hr<17) return 'Good afternoon'+n+'.';
    return 'Good evening'+n+'.'; }
  window.v2Greet=greet;
  function resumeBtn(cls){ var n=clientName(), S=window.S||{}; if(!n) return '';
    return '<button type="button" class="v2-btn '+cls+'" data-resume="1">Resume '+h(n)+' · '+h(STEPS[S.step]||'Quote')+'</button>'; }

  function clientRows(L,max){ var S=window.S||{};
    if(!L.length) return '<p class="v2-empty">No clients yet. Anyone you work on shows up here, newest first.</p>';
    return '<table class="v2-tbl"><thead><tr><th>Client</th><th>Step</th><th>Last worked on</th><th>Saved to a file</th><th></th></tr></thead><tbody>'
      +L.slice(0,max).map(function(r){ var cur=r.cid===S.cid;
        return '<tr'+(cur?' class="cur"':'')+' data-q="'+h((r.name+' '+r.state).toLowerCase())+'"><td><b>'+h(r.name)+(cur?' <span class="v2-badge gr">Open now</span>':'')+'</b><small>'+h(r.state||'')+'</small></td>'
          +'<td><span class="v2-badge">'+h(STEPS[r.step]||'Quote')+'</span></td>'
          +'<td>'+h(window.ppWhen?ppWhen(new Date(r.at).toISOString()):'')+'</td>'
          +'<td>'+(r.fileAt?h(window.ppWhen?ppWhen(r.fileAt):''):'<span class="v2-badge g">Not yet</span>')+'</td>'
          +'<td style="text-align:right"><button type="button" class="v2-btn link" data-open="'+h(r.cid)+'">Resume</button></td></tr>'; }).join('')+'</tbody></table>';
  }

  function tools(){ var S=window.S||{};
    var T=[['Agent website',S.agentWebsite],['Digital business card',S.agentCard],['Booking calendar',S.agentBooking],['Meeting link',S.agentMeet]];
    return T.map(function(t){ var u=String(t[1]||'').trim(), ok=!!u&&!/\s/.test(u); if(ok&&!/^https?:\/\//i.test(u)) u='https://'+u.replace(/^\/+/,'');
      return '<div class="v2-res"><div><b>'+h(t[0])+'</b><small>'+(ok?'Set in Setup':'Not added yet')+'</small></div>'
        +(ok?'<a class="v2-btn" href="'+h(u)+'" target="_blank" rel="noopener">Open</a>':'<button type="button" class="v2-btn" data-setup="1">Add</button>')+'</div>'; }).join(''); }

  /* ===== Where is it? (Jesse, 11 Dec): our own copy of the resource finder, every link to our pages or straight to
     the outside tool, never to another team's guide. Two links are waiting on Jesse: fill WHERE_LINK. ===== */
  var WHERE_LINK={bundleVillage:'https://www.bundlevillage.com', bvDiscord:''};
  function wlnk(x){ var c='v2-act';
    if(x.hub) return '<button type="button" class="'+c+'" data-hub="'+h(x.hub)+'">'+h(x.l)+'</button>';
    if(x.go) return '<button type="button" class="'+c+'" data-go="'+h(x.go)+'">'+h(x.l)+'</button>';
    if(x.newc) return '<button type="button" class="'+c+'" data-new="1">'+h(x.l)+'</button>';
    if(x.url===''||x.url==null) return '<span class="v2-act off" title="The link isn’t in MyPopPro yet">'+h(x.l)+' · link coming</span>';
    return '<a class="'+c+'" href="'+h(x.url)+'" target="_blank" rel="noopener">'+h(x.l)+' ↗</a>'; }
  function wguide(t,steps){ return '<details class="v2-acc wh-g"><summary><span class="v2-acc-t">'+h(t)+'</span></summary><div class="v2-acc-b"><ol>'+steps.map(function(x){ return '<li>'+x+'</li>'; }).join('')+'</ol></div></details>'; }
  function wtable(hd,rows,wide){ return '<details class="v2-acc wh-g"'+(wide?'':'')+'><summary><span class="v2-acc-t">Show the list ('+rows.length+')</span></summary><div class="v2-acc-b wh-tw"><table class="wh-t"><thead><tr>'+hd.map(function(x){ return '<th>'+h(x)+'</th>'; }).join('')+'</tr></thead><tbody>'+rows.map(function(r){ return '<tr>'+r.map(function(c){ return '<td>'+c+'</td>'; }).join('')+'</tr>'; }).join('')+'</tbody></table></div></details>'; }
  function whereCards(){ return [
    {t:'Carrier Hub', d:'Choose a carrier for brochures, underwriting, health questions, doctor networks and prescription tools. Deadlines, commissions, prescription help and training are there too.', a:[{l:'Open the Carrier Hub',hub:'hub'},{l:'Carrier deadlines',hub:'hub/deadlines'}]},
    {t:'Quoting: MyPopPro', d:'Start a client and MyPopPro walks you through it: discovery, the quote, plans side by side, and the package you present.', a:[{l:'Open your clients',go:'clients'},{l:'Start a new client',newc:1}]},
    {t:'Health questions', d:'Each carrier’s health and underwriting questions are on that carrier’s page: open the carrier, then Plans. Ask them on the call and note the answers in the client’s file.', a:[{l:'Open Carriers',hub:'hub/carriers'}]},
    {t:'Contracting Tracker', d:'Your private copy in Google Drive for carrier statuses, writing numbers and portal links. The Personal Info Tracker tab holds your licensing details and document links. It’s also in Setup → Carrier links. Keep passwords in Chrome, not in the sheet.', a:[{l:'Make my tracker copy',url:'https://docs.google.com/spreadsheets/d/15s1SKbUNd2H5m-PIh7nd2Vy2OlKRVVykNoRRJ_ECfb4/copy'},{l:'Open my Google Drive',url:'https://drive.google.com/drive/my-drive'}]},
    {t:'Commission schedules', d:'What each carrier pays at your level, and where to find your level.', a:[{l:'Open Commissions',hub:'hub/commissions'}]},
    {t:'Leads', d:'NextLevel Ad Manager runs Facebook and Instagram ads for health and life in your own ad account. Their team builds and watches the ads; you follow up with the leads.', a:[{l:'Explore NextLevel Ad Manager',url:'https://nextlevelcrm.io/ad-manager/'}]},
    {t:'Bundle Village & CRM', d:'Your CRM for client notes, calls and follow-ups, through Bundle Village.', a:[{l:'Open Bundle Village',url:WHERE_LINK.bundleVillage}]},
    {t:'Discovery through Benefits Review', d:'Use the scripting already in MyPopPro. Open a client and read it as you go: discovery, the quote, the presentation, enrollment and the Benefits Review.', a:[{l:'Start a new client',newc:1},{l:'Open your clients',go:'clients'}]},
    {t:'Discord and Live Dials', d:'Team updates and questions happen in the Bundle Village Discord. Live Dials invitations arrive by email: open the calendar event to join.', a:[{l:'Join the Bundle Village Discord',url:WHERE_LINK.bvDiscord},{l:'Open Google Calendar',url:'https://calendar.google.com/'}]},
    {t:'Licensing and training', d:'Training is in the Carrier Hub. Use NIPR for state requirements, to check your licenses and to add a line of authority.', a:[{l:'Training',hub:'hub/training'},{l:'Find your state’s requirements',url:'https://nipr.com/licensing-center/state-requirements'},{l:'Check your licenses',url:'https://nipr.com/licensing/verify-existing-licenses'},{l:'Add a line of authority',url:'https://licensehub.app.nipr.com/identify-licensee/individual'}]},
    {t:'Marketplace comparisons', d:'On the pitch call, show the Marketplace results first, then the private plan. Walk through the client’s priorities before you give the private price.', a:[{l:'Public Marketplace plans (HealthSherpa)',url:'https://www.healthsherpa.com/individuals'},{l:'HealthSherpa agent account (optional)',url:'https://www.healthsherpa.com/agents/new'}]},
    {t:'Screen sharing', d:'Show the client only the MyPopPro tab while you talk.', a:[],
      x:wguide('Share your screen in Google Meet',['Start or join the meeting from Google Calendar or meet.google.com.','Click <b>Share screen</b> at the bottom of the call.','Choose <b>A tab</b> and pick the MyPopPro tab: the client sees only that, not your other windows.','Click <b>Stop sharing</b> when you’re done.'])
       +wguide('Share your screen with CrankWheel',['Add the CrankWheel extension to Chrome and sign in.','Open the MyPopPro tab, click the CrankWheel icon and share that tab.','Send the client the viewer link by text or email. They open it in any browser; nothing to install.','Stop sharing from the CrankWheel bar.'])},
    /* Jesse, 11 Dec: links and resources from his Health Hub (tool/carrier-info.js) - every card searchable */
    {t:'Doctor, dentist and eye doctor lookups', w:1, d:'“Is my doctor in it?” Search by the network the plan uses, which is often not the name on the card. Always ring the office and confirm.', a:[], x:wtable(['Network','Used by','Where to look'],(window.PROVIDER_LOOKUPS||[]).map(function(r){ return window.agentExp&&agentExp()||!r[4]?r:r[4]==='hide'?null:[r[0],r[4][0],r[2],r[4][1]]; }).filter(Boolean).map(function(r){ return [h(r[0]),h(r[1]||''),'<a href="'+h(r[2])+'" target="_blank" rel="noopener">'+h(r[2].replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+'</a>'+(r[3]?'<div class="wh-n">'+h(r[3])+'</div>':'')]; }),1)},
    {t:'Client savings: labs, imaging, pharmacy', w:1, d:'The ancillary services where clients actually save money, with the codes they need.', a:[], x:wtable(['Partner','Phone & link','Code'],(window.CLIENT_SAVINGS||[]).map(function(r){ var S=window.S||{};
        if(r[2]==='DRX'){ var u=String(S.agentDrxLink||'').trim()||'https://bit.ly/4wf5B7V', cd=String(S.agentDrxCode||'').trim()||'4-MEM-26-6'; if(!/^https?:/i.test(u)) u='https://'+u; return [h(r[0]),'<a href="'+h(u)+'" target="_blank" rel="noopener">Explore DirectionRx</a>',h(cd)+' (30% off every price)']; }
        return [h(r[0]),h(r[1])+(r[2]?' · <a href="'+h(r[2])+'" target="_blank" rel="noopener">'+h(r[2].replace(/^https?:\/\/(www\.)?/,''))+'</a>':''),h(r[3]||'—')]; }),1)
      +'<p class="wh-n"><b>Labs is the biggest avoidable loss.</b> A Comprehensive Wellness Profile is about $97 through DirectLabs against $500+ retail. Get the order, call DirectLabs first and let them schedule it; clients who just go where the doctor sends them get EOBs over $1,000. ⚠️ DirectLabs has no facilities in every state: the fallback through LabCorp is LifeExtension.com, 1-800-208-3444.</p>'},
    {t:'MDsave: what a procedure actually costs', d:'Outside resource. Search a procedure and a place and it shows real upfront prices at named local providers: MRI, CT, colonoscopy, mammogram, sleep study, physical therapy, lab work, surgery.', a:[{l:'mdsave.com',url:'https://www.mdsave.com'},{l:'Just look up a price: FAIR Health',url:'https://www.fairhealthconsumer.org'}],
      x:'<details class="v2-acc wh-g"><summary><span class="v2-acc-t">When to use it, and what to say</span></summary><div class="v2-acc-b"><p>Reach for it when a client asks “what does this cost?” and you don’t want to guess. Clients often overestimate these prices, and a real price on screen stops a panic.</p><p>⚠️ It is a marketplace, not a price list: the client buys the procedure up front and takes a voucher to the appointment. It’s a purchase, not a quote. For a look-up with nothing to buy, use fairhealthconsumer.org.</p><p>Their own figures (theirs, not ours): about 50% average saving; MRI without contrast $612 against a $900 national average; CT without contrast $355 against $434. Prices are all-inclusive, with a refund if the client never has the procedure. (844) 256-7696, Mon–Fri 7am–5pm CT. Owned by Tendo.</p></div></details>'},
    {t:'Final expense and more agent tools', d:'Final expense pricing and finding, and the rest of the free Optimum agent tools.', a:[{l:'Optimum Agent Tools',url:'https://tools.ffloptimum.com/'}]},
    {t:'Training: the HealthFirst Selling System', d:'Kyle Lichlyter’s selling system. Chapter 10 holds the post-close emails.', a:[{l:'Open the Selling System',url:'https://training.healthfirstquotes.com/4hy9uiT'}]},
  ]; }
  function wherePage(){ var C=whereCards();
    return '<div class="v2-eyebrow">Resources</div><h1>Where is it?</h1><p class="v2-lede">Everything you reach for, in one place. Check a plan against the carrier’s current guide before you present it.</p>'
      +'<div class="wh-wrap"><div><input type="search" class="v2-search" id="v2whq" placeholder="Find a tool or resource" aria-label="Find a tool or resource"><div class="wh-grid">'
      +C.map(function(c){ return '<div class="v2-card wh-card'+(c.w?' wh-wide':'')+'" data-search="'+h((c.t+' '+c.d+' '+c.a.map(function(x){ return x.l; }).join(' ')+' '+String(c.x||'').replace(/<[^>]+>/g,' ')).toLowerCase())+'"><h3>'+h(c.t)+'</h3><p>'+h(c.d)+'</p><div class="wh-acts">'+c.a.map(wlnk).join('')+'</div>'+(c.x||'')+'</div>'; }).join('')
      +'</div><p class="v2-empty" id="v2whnone" style="display:none">Nothing matches. Try another word.</p></div>'
      +'</div>'; }
  /* MyPop AI (Jesse, 11 Dec): the old AI Assist page (tool/ai/) folded in here in the v2 look. "Connect your AI" opens a
     section below: pick Claude, ChatGPT or Claude Code and its steps show. The prompt still comes from ai/prompt.txt (the
     prompt itself checks mypoppro.com/tool/ai/ for its version, so that page stays). The pick is remembered (mpp_ai_pick,
     the same key the old page used). */
  var AI_OPEN=false;
  function aiPage(){
    var pk=''; try{ pk=localStorage.getItem('mpp_ai_pick')||''; }catch(e){} if(!/^(claude|chatgpt|code)$/.test(pk)) pk='';
    var F=function(ps,html){ return '<div class="ai-f" data-for="'+ps+'">'+html+'</div>'; };
    var st=function(n,t,body){ return '<div class="ai-st"><span class="ai-n">'+n+'</span><div><h3>'+t+'</h3>'+body+'</div></div>'; };
    var pickB=function(p,t,d){ return '<button type="button" class="ai-pk" data-aipick="'+p+'" aria-pressed="'+(pk===p)+'"><b>'+t+'</b><span>'+d+'</span></button>'; };
    var copyStep=st(1,'Copy the prompt','<p>This block of instructions teaches the AI how to build a MyPopPro file. It’s the same prompt for Claude and ChatGPT.</p>'
      +'<p class="v2-row"><button type="button" class="v2-btn gold" id="aiCopy">📋 Copy the prompt</button><span class="ai-ver" id="aiVer"></span></p>'
      +'<details class="ai-see"><summary>See what you’re copying</summary><pre id="aiPrompt">Loading…</pre></details>');
    var setup='<div class="v2-card ai-connect" id="aiConnect"'+(AI_OPEN?'':' hidden')+'><h2>Connect your AI of choice</h2><p class="v2-lede" style="margin:0 0 12px">Which AI do you use? Pick one and the setup for it appears below.</p>'
      +'<div class="ai-pks" role="group" aria-label="Which AI do you use">'
      +pickB('claude','Claude','claude.ai, the phone app, or the Claude app for Mac or Windows')
      +pickB('chatgpt','ChatGPT','chatgpt.com, the phone app, or the desktop app')
      +pickB('code','Claude Code','on a Mac, for people who use the Code tab or the terminal')+'</div>'
      +'<div class="ai-body" data-pick="'+pk+'">'
      +'<p class="ai-none">Pick one above and the steps for it appear here.</p>'
      +F('claude chatgpt',copyStep)
      +F('claude',st(2,'Paste it into a new Claude conversation','<p>Open <b>claude.ai</b> or the Claude app, start a <b>new</b> conversation, paste the prompt, and send it. Claude replies in two lines to say it’s ready.</p><p class="ai-m">Doing this a lot? Make a Claude <b>Project</b> and paste the prompt into its instructions. Every conversation in that Project will already know what to do.</p>'))
      +F('chatgpt',st(2,'Paste it into a new ChatGPT chat','<p>Open <b>chatgpt.com</b> or the ChatGPT app, start a <b>new</b> chat, paste the prompt, and send it. ChatGPT replies in two lines to say it’s ready.</p><p class="ai-m">Doing this a lot? Make a ChatGPT <b>Project</b> and paste the prompt into its instructions. Every chat in that Project will already know what to do.</p>'))
      +F('claude chatgpt',st(3,'Paste your transcript and say “build POP Pro”','<p>Paste the whole call. The AI reads all of it, builds the file, then tells you in plain words what it left blank and why.</p>'))
      +F('claude chatgpt',st(4,'Download the file','<p>You get a file named like <code>POP_Pro_First_Last_2026-11-21.json</code>. Download it.</p>'+'<p class="ai-m ai-f" data-for="chatgpt">If ChatGPT shows you a block of code instead of a file, reply “give me that as a downloadable file.”</p>'))
      +F('claude chatgpt',st(5,'Load it into MyPopPro','<p><b>Load client</b> → pick the file. Your intake is filled in.</p><button type="button" class="v2-btn" data-load="1">Load a client file</button>'))
      +F('code',st(1,'Get the build-poppro kit','<p>You install the <b>build-poppro</b> kit once. After that, “build POP Pro” works in any Claude Code session, and you never copy a prompt.</p>'))
      +F('code',st(2,'Install it','<p>Ask Claude Code: “install this kit as my build-poppro skill” and give it the folder. Or put it in place yourself:</p><pre>cp -R poppro-json-kit ~/.claude/skills/build-poppro</pre>'))
      +F('code',st(3,'Paste your transcript and say “build POP Pro”','<p>Claude Code builds the file. Before it hands the file over, it runs a checker that loads the file into MyPopPro and fails it if anything is wrong. Only this route has the checker.</p>'))
      +F('code',st(4,'Load it into MyPopPro','<p><b>Load client</b> → pick the file. Your intake is filled in.</p><button type="button" class="v2-btn" data-load="1">Load a client file</button>'))
      +F('claude chatgpt code','<div class="ai-two"><div class="ai-yes"><h3>✓ Fills in, from what was said</h3><ul><li>Names, state, ZIP, dates of birth and ages</li><li>Address, phone and email, if they came up</li><li>Who is on the quote, and the kids</li><li>Income, medications and conditions they told you</li><li>What they pay today, if they said</li><li>A brief at the top of the intake with every open item</li></ul></div>'
        +'<div class="ai-no"><h3>✗ Leaves blank on purpose</h3><ul><li>Anything nobody asked. Blank means “not asked”, never “no”</li><li><b>Tobacco, if nobody asked.</b> MyPopPro can only store yes or no, so an unasked tobacco question shows as “no”. The brief flags it as <b>NEVER ASKED</b>: ask before you quote</li><li>A medication it can’t spell. It flags it in the brief instead</li><li>Anything it would have to guess</li></ul></div></div>'
        +'<p><b>Before you quote from it:</b> read the brief at the top of the intake, confirm every medication and condition with the client, and check the state. A number the AI worked out itself is marked <b>MODELLED</b>. Never read a modelled number to a client as a quote.</p>')
      +F('claude chatgpt','<h3 class="ai-h">Keeping it current</h3><p>When MyPopPro adds a field, the prompt here gets updated. Your copy has its version stamped at the top. The first time you build a file in a conversation, the AI checks for a newer version and tells you in one line if yours is older. Copying the prompt again <b>is</b> the update; an older one still works, it may just miss the newest fields.</p><p class="ai-m" id="aiVerLine"></p>')
      +F('code','<h3 class="ai-h">Keeping it current</h3><p>When MyPopPro adds a field, the kit is updated. Copy it over your old one, using the same command.</p>')
      +'</div></div>';
    return '<div class="v2-eyebrow">Resources</div><h1>MyPop <span class="ai-hi">A</span>ss<span class="ai-hi">I</span>st <small class="ai-sub">(with a little help from your favorite AI)</small></h1><p class="v2-lede">Turn a recorded discovery call into a MyPopPro client file, in the AI you already use.</p>'
      +'<div class="v2-card"><h2>How it works</h2><ol class="ai-steps">'
      +'<li><b>Record the discovery call.</b> Use what you already record with: your phone, Zoom or your CRM. You need the transcript (the words), not the audio.</li>'
      +'<li><b>Copy the MyPop AssIst prompt.</b> One block of instructions that teaches Claude or ChatGPT how to build a MyPopPro file. <button type="button" class="v2-btn link" data-aiopen="1">Get the prompt and set it up ↓</button></li>'
      +'<li><b>Paste it into a new conversation,</b> then paste the transcript and say “build POP Pro”.</li>'
      +'<li><b>Download the file it makes</b> and open it in MyPopPro with <b>Load a client file</b>.</li>'
      +'<li><b>Check the brief at the top of the intake.</b> Blank means “not asked”, never “no”. Ask anything it flags before you quote.</li></ol>'
      +'<div class="v2-row" style="margin-top:14px"><button type="button" class="v2-btn navy" data-aiopen="1" aria-expanded="'+AI_OPEN+'">Connect your AI of choice '+(AI_OPEN?'▴':'▾')+'</button><button type="button" class="v2-btn" data-load="1">Load a client file</button></div></div>'
      +setup
      +'<div class="v2-card"><h3>Mind the personal information</h3><p>A client file is personal information. Keep it on your computer and in MyPopPro; don’t email or post it. Use your own AI account and delete the conversation when you’re done with it.</p></div>'; }
  var AI_TXT='';
  function aiWire(box){ var c=box.querySelector('#aiConnect'); if(!c) return;
    box.querySelectorAll('[data-aiopen]').forEach(function(b){ b.onclick=function(){ var open=b.dataset.aiopen==='1'&&b.classList.contains('navy')?!AI_OPEN:true; AI_OPEN=open; c.hidden=!open;
      var nb=box.querySelector('.v2-btn.navy[data-aiopen]'); if(nb){ nb.innerHTML='Connect your AI of choice '+(open?'▴':'▾'); nb.setAttribute('aria-expanded',open); }
      if(open) c.scrollIntoView({behavior:'smooth',block:'start'}); }; });
    var body=c.querySelector('.ai-body');
    c.querySelectorAll('[data-aipick]').forEach(function(b){ b.onclick=function(){ var p=b.dataset.aipick; body.dataset.pick=p; try{ localStorage.setItem('mpp_ai_pick',p); }catch(e){}
      c.querySelectorAll('[data-aipick]').forEach(function(x){ x.setAttribute('aria-pressed',x===b); }); }; });
    var pre=c.querySelector('#aiPrompt'), ver=c.querySelector('#aiVer'), vl=c.querySelector('#aiVerLine');
    var showTxt=function(){ if(pre) pre.textContent=AI_TXT; };
    if(AI_TXT) showTxt(); else fetch('ai/prompt.txt',{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.text(); }).then(function(t){ AI_TXT=t; showTxt(); }).catch(function(){ if(pre) pre.textContent='Couldn’t load the prompt. Refresh the page.'; });
    fetch('ai/version.json',{cache:'no-store'}).then(function(r){ return r.json(); }).then(function(v){ if(ver) ver.textContent='Version '+v.promptVersion; if(vl) vl.textContent='This prompt: version '+v.promptVersion+', for the MyPopPro release of '+v.toolRelease+'.'; }).catch(function(){});
    var cb=c.querySelector('#aiCopy'); if(cb) cb.onclick=function(){ if(!AI_TXT) return; var where=body.dataset.pick==='chatgpt'?'ChatGPT':'Claude';
      var done=function(){ cb.textContent='✓ Copied — now paste it into '+where; setTimeout(function(){ cb.textContent='📋 Copy the prompt'; },4000); };
      var fb=function(){ var a=document.createElement('textarea'); a.value=AI_TXT; a.style.position='fixed'; a.style.opacity='0'; document.body.appendChild(a); a.select(); try{ document.execCommand('copy'); done(); }catch(e){ cb.textContent='Couldn’t copy — open “See what you’re copying” and copy it from there'; } a.remove(); };
      if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(AI_TXT).then(done,fb); else fb(); }; }

  /* My info (Jesse, 11 Dec): the agent's own details at a glance - licenses by state, writing numbers with Copy, the
     portal for each carrier. Read from Setup (S.agentLic, S.agentWN); edited there. Never in a client file. */
  function myInfoPage(){ var S=window.S||{}, C=S.client||{};
    var L=window.licOf?licOf(S.agentLic):{}, W=window.wnOf?wnOf(S.agentWN):{c:{},x:[]}, ST=window.US_STATES||[];
    var cp=function(v,lab){ return v?'<button type="button" class="v2-btn link mi-cp" data-copy="'+h(v)+'" title="Copy '+h(lab)+'">Copy</button>':''; };
    var edit=function(t,lab){ return '<button type="button" class="v2-btn" data-stab="'+t+'">'+lab+'</button>'; };
    var row=function(k,v){ return '<div class="mi-kv"><span>'+k+'</span><b>'+(v?h(v):'<i>not set</i>')+'</b>'+cp(v,k)+'</div>'; };
    var you='<div class="v2-card"><div class="v2-head"><h2>You</h2>'+edit('identity','Edit')+'</div>'
      +row('Name',C.agent)+row('Agency',S.agency)+row('NPN',S.agentNPN)+row('Phone',S.agentPhone)+row('Email',S.agentEmail)+'</div>';
    var today=new Date(); today.setHours(0,0,0,0);
    var mine=ST.filter(function(s){ var r=L[s[0]]; return r&&(r.l||r.h); }), nl=0, nh=0, soon=[], unn=[];
    var chips=mine.map(function(s){ var r=L[s[0]]; if(r.l) nl++; if(r.h) nh++; var flag='';
      if(r.exp){ var d=Math.round((new Date(r.exp+'T00:00:00')-today)/864e5); if(d<0){ flag='<em class="mi-bad">expired</em>'; soon.push(s[1]+' expired'); } else if(d<=60){ flag='<em class="mi-warn">'+d+' day'+(d===1?'':'s')+'</em>'; soon.push(s[1]+' in '+d+' day'+(d===1?'':'s')); } }
      if(r.h&&!r.n) unn.push(s[0]);   /* Jesse, 11 Dec: only health licenses need the carriers told */
      /* Jesse, 11 Dec: click a state and it gives you the state and its license number, copied */
      return '<button type="button" class="mi-st" data-lic="'+(r.l?'l':'')+(r.h?'h':'')+'"'+(r.h?'':' hidden')+(r.no?' data-copy="'+h(r.no)+'"':'')+' title="'+h(s[1])+(r.no?' · license #'+h(r.no)+' · click to copy':'')+(r.exp?' · expires '+h(r.exp):'')+'"><b>'+s[0]+'</b>'+(r.l?'<span class="mi-l">Life</span>':'')+(r.h?'<span class="mi-h">Health</span>':'')+flag+'<small>'+h(s[1])+(r.no?' · #'+h(r.no):'')+'</small></button>'; }).join('');
    var lic='<div class="v2-card"><div class="v2-head"><h2>State licenses</h2>'+edit('lic',mine.length?'Edit licenses':'Add your licenses')+'</div>'
      +(mine.length?'<p class="mi-sum">Life in <b>'+nl+'</b> state'+(nl===1?'':'s')+' · Health in <b>'+nh+'</b></p>'
        +(soon.length?'<div class="mi-alert">Renew soon: '+h(soon.join(', '))+'</div>':'')
        +(unn.length?'<div class="mi-notify"><b>Health carriers not told yet: '+h(unn.join(', '))+'.</b> Every health carrier needs to hear about a new health license: contact each one’s agent support or contracting team, then tick <b>Notified</b> in Setup. '+(window.agentExp&&agentExp()?'ManhattanLife and Amerus check your license themselves, so they don’t need telling.':'ManhattanLife checks your license itself, so it doesn’t need telling.')+'</div>':'')
        +'<div class="mi-fil" role="group" aria-label="Show"><button type="button" data-mifil="h" aria-pressed="true">Health</button><button type="button" data-mifil="l" aria-pressed="false">Life</button><button type="button" data-mifil="" aria-pressed="false">All</button><span>Click a state to copy its license number.</span></div>'
        +'<div class="mi-sts">'+chips+'</div>'
        :'<p class="v2-empty">No licenses yet. Tick your states in Setup and they show here, with a warning 60 days before one expires.</p>')+(window.licGuideHTML?licGuideHTML():'')+'</div>';
    var rows=(window.wnCarriers?wnCarriers():[]).filter(function(c){ return !window.carrierOn||carrierOn(c.base); }).map(function(c){ var r=W.c[c.base]||{}; return {t:'h',name:c.name,no:r.no,user:r.user,links:window.wnLinks?wnLinks(c.base):[]}; })
      .concat(W.x.filter(function(r){ return String(r.name||r.no).trim(); }).map(function(r){ var u=String(r.url||'').trim(); if(u&&!/^https?:\/\//i.test(u)) u='https://'+u; return {t:r.t||'h',name:r.name||'Other carrier',no:r.no,user:r.user,links:u?[{l:'Portal',t:'Portal',u:u}]:[]}; }));
    /* Jesse, 11 Dec: writing numbers sort by kind, Health first */
    var kind=function(t){ return (t.indexOf('h')>=0?'<span class="mi-h">Health</span>':'')+(t.indexOf('l')>=0?'<span class="mi-l">Life</span>':''); };
    var have=rows.filter(function(r){ return r.no||r.user; }).length;
    var wn='<div class="v2-card"><div class="v2-head"><h2>Writing numbers</h2>'+edit('wn',have?'Edit writing numbers':'Add your writing numbers')+'</div>'
      +'<div class="mi-fil" role="group" aria-label="Show"><button type="button" data-miwn="h" aria-pressed="true">Health</button><button type="button" data-miwn="l" aria-pressed="false">Life</button><button type="button" data-miwn="" aria-pressed="false">All</button><span>Click a number or username to copy it.</span></div>'
      +'<table class="mi-t"><thead><tr><th>Carrier</th><th>Writing number</th><th>Portal username</th><th></th></tr></thead><tbody>'
      +rows.map(function(r){ return '<tr data-wt="'+h(r.t)+'"'+(r.t.indexOf('h')<0?' hidden':'')+(r.no||r.user?'':' class="mi-empty"')+'><th>'+h(r.name)+' <small class="mi-kind">'+kind(r.t)+'</small></th><td>'+(r.no?'<button type="button" class="mi-val" data-copy="'+h(r.no)+'" title="Click to copy"><b>'+h(r.no)+'</b></button> '+cp(r.no,'writing number'):'<i>—</i>')+'</td><td>'+(r.user?'<button type="button" class="mi-val" data-copy="'+h(r.user)+'" title="Click to copy">'+h(r.user)+'</button> '+cp(r.user,'username'):'<i>—</i>')+'</td><td class="mi-links">'+r.links.map(function(x){ return '<a href="'+h(x.u)+'" target="_blank" rel="noopener" title="'+h(x.t||'')+'">'+h(x.l)+' ↗</a>'; }).join('')+'</td></tr>'; }).join('')
      +'</tbody></table><p class="mi-note">Passwords don’t go in MyPopPro. Your browser’s password manager keeps them and fills them in on each portal.</p></div>';
    return '<div class="v2-eyebrow">Resources</div><h1>My info</h1><p class="v2-lede">Your licenses and writing numbers, ready to copy onto an application.</p>'
      +you+lic+wn
      +'<div class="v2-card mi-keep"><div><h3>Kept on this computer</h3><p>All of this lives in this browser and in your Setup file. It never goes in a client file and is never sent to MyPopPro’s server. Save your Setup after a change so a new computer gets it back.</p></div><button type="button" class="v2-btn navy" data-savesetup="1">Save my Setup</button></div>'; }

  /* ===== Links to a page, and a back button that retraces your path (Jesse, 11 Dec). Every place has its own
     address after the #: #/where, #/hub/commissions/amerus, #/hub/carrier/bright-life/Plans, #/setup/carriers,
     #/client/quote. Each move adds a history entry; Back and Forward replay them; a link opens that page. ===== */
  var ROUTING=false, ROUTER_ON=false;
  function setupOpen(){ var sm=el('setupModal'); return !!sm&&sm.classList.contains('open'); }
  function curRoute(){ var S=window.S||{};
    if(setupOpen()){ var card=document.querySelector('#setupModal .wl-card'); if(card&&card.classList.contains('mode-guide')) return 'guide'; return 'setup'+(window.setupTab?'/'+window.setupTab:''); }
    if(PAGE==='hub') return HUBR.indexOf('carrier/')===0?'hub/'+HUBR:HUBR;
    if(PAGE) return PAGE;
    return 'client/'+(S.step||'quote'); }
  function hashOf(r){ return '#/'+String(r).split('/').map(encodeURIComponent).join('/'); }
  function mark(){ if(!ROUTER_ON||ROUTING) return; var hs=hashOf(curRoute()); if(location.hash!==hs) history.pushState(null,'',hs); }
  function route(hs){ var p=String(hs||'').replace(/^#\/?/,'').split('/').filter(Boolean).map(function(x){ try{ return decodeURIComponent(x); }catch(e){ return x; } });
    if(!p.length) return false; ROUTING=true;
    try{
      if(p[0]==='setup'||p[0]==='guide'){ if(p[0]==='guide') openSetup('guide'); else { if(!setupOpen()) openSetup('setup'); else if(window.setupMode) setupMode('setup'); if(p[1]&&window.setupTabGo) setupTabGo(p[1]); } }
      else if(p[0]==='client'){ closeOverlays(); goStep(STEPS[p[1]]?p[1]:((window.S||{}).step||'quote')); }
      else if(p[0]==='hub') v2Go('hub',p.length<2?'hub':p[1]==='carrier'?p.slice(1).join('/'):'hub/'+p.slice(1).join('/'));
      else if(NAMES[p[0]]) v2Go(p[0]);
      else return false;
    } finally { ROUTING=false; }
    sync(); return true; }
  function onNav(){ if(location.hash&&location.hash!==hashOf(curRoute())) route(location.hash); }
  window.addEventListener('popstate',onNav); window.addEventListener('hashchange',onNav);
  var HUBTAB={carriers:'Carriers',deadlines:'Carrier Deadlines',commissions:'Commissions',rx:'Rx Help',training:'Training'};
  function crumbs(){ var S=window.S||{}, r=curRoute().split('/'), out=[['⌂','home']];
    if(r[0]==='setup'||r[0]==='guide'){ out.push([r[0]==='guide'?'How to use MyPopPro':'Setup & connections','setup']); if(r[1]){ var T=(window.SETUP_TABS||[]).filter(function(t){ return t[0]===r[1]; })[0]; out.push([T?T[1]:r[1],null]); } return out; }
    if(r[0]==='client'){ out.push(['Clients','clients'],[(clientName()||'New client')+' · '+(STEPS[S.step]||''),null]); return out; }
    if(r[0]==='hub'){ out.push(['Carrier Hub','hub']);
      if(r[1]==='carrier'){ var c=((window.HUB||{}).carriers||[]).filter(function(x){ return x.id===r[2]; })[0]||(window.CARRIER_EXTRA||[]).filter(function(x){ return x.id===r[2]; })[0]; out.push([c?c.name:(r[2]==='amaze'?'Amaze':r[2]),'hub/carrier/'+r[2]]); if(r[3]) out.push([r.slice(3).join('/'),null]); }
      else if(r[1]){ out.push([HUBTAB[r[1]]||r[1],'hub/'+r[1]]); if(r[1]==='commissions'&&r[2]){ var k=((window.COMMISSIONS||{}).carriers||[]).filter(function(x){ return x.id===r[2]; })[0]; if(k) out.push([k.name,null]); } }
      return out; }
    out.push([NAMES[r[0]]||r[0],null]); return out; }

  /* ---------- Agent tools (Jesse, 11 Dec): cards that open the tool in its own window, so nobody leaves MyPopPro ---------- */
  function toolsPage(){ var T=window.AGENT_TOOLS||[];
    return '<div class="v2-eyebrow">Resources</div><h1>Agent tools</h1><p class="v2-lede">Each one opens in its own small window. Your client stays open here.</p><div class="v2-grid3 at-grid">'
      +T.map(function(t){ return '<a class="v2-card v2-dest at-card" href="'+h(t.u)+'" target="_blank" rel="noopener" data-tool="'+h(t.k)+'"><span class="at-ico" aria-hidden="true">'+t.i+'</span><h3>'+h(t.n)+'</h3><p>'+h(t.d)+'</p><small class="at-when">'+h(t.when)+'</small><strong>Open in a new window ↗</strong></a>'; }).join('')
      +'</div><p class="v2-acc-src">These are separate tools from the agency site. Nothing about your client is sent to them.</p>'; }
  /* each tool opens in its own small window on the right of the screen (Jesse, 11 Dec: a popup, not a side panel).
     If the browser blocks popups the link simply opens a tab. */
  function toolOpen(k){ var t=(window.AGENT_TOOLS||[]).filter(function(x){ return x.k===k; })[0]; if(!t) return null;
    var W=Math.min(520,screen.availWidth-40), H=Math.min(860,screen.availHeight-60), L=(screen.availLeft||0)+screen.availWidth-W-20, T=(screen.availTop||0)+30;
    var w=window.open(t.u,'mypop_'+k,'popup=yes,width='+W+',height='+H+',left='+L+',top='+T+',resizable=yes,scrollbars=yes'); if(w){ try{ w.focus(); }catch(e){} } return w; }
  window.v2Tool=toolOpen;
  window.v2Redraw=function(){ if(PAGE) render(); };   /* New / Experienced changed in Setup: the page behind follows */

  function render(){
    var box=el('v2home'); if(!box) return; var S=window.S||{}, out='';
    if(PAGE==='home'){
      var a=agentName().split(/\s+/)[0], g=greet(new Date().getHours(),a);
      var news=(window.NEWS||[])[0];
      out='<div class="v2-eyebrow">Your day, in one place</div><h1>'+h(g)+'</h1><p class="v2-lede">Pick up a conversation. Build the next package. Find what you need.</p>'
        +'<div class="v2-hero"><div class="v2-hero-copy"><div class="v2-eyebrow">Every client. Every step.</div><h2>Make the next conversation your best one.</h2>'
        +'<p>Your guided workspace, from the first hello to a confident Benefits Review.</p>'
        +'<div class="v2-row"><button type="button" class="v2-btn gold" data-new="1">Start a new client</button><button type="button" class="v2-btn ghostw" data-load="1">Load a saved client</button>'+resumeBtn('ghostw')+'</div></div>'
        +'<div class="v2-hero-art" aria-hidden="true"><small>The client journey</small><b>Compare. Layer. Protect.</b><span>Discovery</span><span class="g">Build POP</span><span class="w">Present</span><span>Enroll</span><span class="g">Benefits Review</span></div></div>'
        +'<div class="v2-grid3">'
        +'<button type="button" class="v2-card v2-dest" data-go="clients"><span class="v2-ico pop-icon-tile pop-icon-tile--clients">'+popIcon('clients')+'</span><h3>Your clients</h3><p>Start, resume and follow through, every client on this computer.</p><strong>Open clients</strong></button>'
        +'<button type="button" class="v2-card v2-dest" data-go="hub"><span class="v2-ico pop-icon-tile pop-icon-tile--carrier-hub">'+popIcon('carrier-hub')+'</span><h3>Carrier Hub <span class="v2-badge g">Coming next</span></h3><p>Contacts, requirements, service and training for every carrier, from one source.</p><strong>See what’s planned</strong></button>'
        +'<button type="button" class="v2-card v2-dest" data-go="poppy"><span class="v2-ico pop-icon-tile pop-icon-tile--ask-poppy">'+popIcon('ask-poppy')+'</span><h3>Ask Poppy <span class="v2-badge">Planned</span></h3><p>Answers about carriers and plans, with the source beside each one.</p><strong>See what’s planned</strong></button></div>'
        +'<div class="v2-grid2"><div class="v2-card"><div class="v2-head"><h2>Pick up where you left off</h2><button type="button" class="v2-btn link" data-go="clients">View all clients</button></div><div id="v2recent"><p class="v2-empty">Loading…</p></div></div>'
        +'<div class="v2-card"><div class="v2-eyebrow">Your agent tools</div><h2 style="margin-bottom:6px">Ready when you are</h2>'+tools()
        +'<div class="v2-res"><div><b>Free agent website, card & calendar</b><small>The suite’s agent offer</small></div><a class="v2-btn" href="https://goatleads.com/registration/new?affiliate_id=66c4aa379e0123651ad2f0e6" target="_blank" rel="noopener">Get it</a></div>'
        +'<p style="margin:14px 0 0"><button type="button" class="v2-btn link" data-setup="1">Manage tools & connections</button></p></div></div>'
        +(news?'<div class="v2-card v2-news"><div><div class="v2-eyebrow">What’s new</div><h3>'+h(news.t)+'</h3><p style="margin:6px 0 0;color:var(--muted)">'+h(news.d)+'</p></div><button type="button" class="v2-btn" data-news="1">See what changed</button></div>':'');
    } else if(PAGE==='clients'){
      out='<div class="v2-row" style="justify-content:space-between;align-items:flex-start"><div><div class="v2-eyebrow">Clients</div><h1>Your clients</h1><p class="v2-lede">Everyone you’ve worked on in this browser, newest first. Their saved files are separate and safe.</p></div>'
        +'<div class="v2-row"><button type="button" class="v2-btn" data-load="1">Load a client file</button><button type="button" class="v2-btn navy" data-new="1">New client</button></div></div>'
        +'<div class="v2-card"><input type="search" class="v2-search" id="v2q" placeholder="Search by name or state" aria-label="Search clients"><div id="v2recent"><p class="v2-empty">Loading…</p></div></div>'
        +'<p style="color:var(--muted);font-size:13.5px">Kept in this browser only, the last 20. A different computer or a cleared browser won’t have them, so still save the file at the big steps.</p>';
    } else if(PAGE==='hub'){
      if(!window.HUB||!window.v2Hub){ out='<div class="v2-eyebrow">Carrier Hub</div><h1>Loading the Carrier Hub…</h1>'; hubLoad(); }
      else out=v2Hub(HUBR);
    } else if(PAGE==='where'){ out=wherePage();
    } else if(PAGE==='tools'){ out=toolsPage();
    } else if(PAGE==='myinfo'){ out=myInfoPage();
    } else if(PAGE==='ai'){ out=aiPage();
    } else if(PAGE==='poppy'){
      out='<div class="v2-eyebrow">Ask Poppy</div><h1>A little clarity, right when you need it.</h1><p class="v2-lede">Search the shared carrier knowledge with sources beside the answer.</p>'
        +'<div class="v2-poppy"><div class="v2-orb">✦</div><h2>What can I help you find?</h2><p class="v2-lede" style="margin-top:6px">A preview of how it will work. No AI is connected yet.</p>'
        +'<div class="v2-row" style="justify-content:center"><button type="button" class="v2-btn" data-pq="Bright Life contacts">Bright Life contacts</button><button type="button" class="v2-btn" data-pq="Where is my enrollment link?">Where is my enrollment link?</button><button type="button" class="v2-btn" data-pq="How do I present?">How do I present?</button></div>'
        +'<form class="v2-row v2-ask" id="v2ask"><input id="v2askq" placeholder="Ask about a carrier or your workflow" aria-label="Ask Poppy"><button type="submit" class="v2-btn navy">Ask Poppy</button></form><div id="v2conv"></div>'
        +'<div class="v2-src">When it’s built: answers cite the carrier record and its date, it pairs with the assistant you use in Discord, and nothing about a client is sent to it without you choosing to.</div></div>';
    }
    box.innerHTML='<div class="v2p">'+out+'</div>';
    box.querySelectorAll('[data-go]').forEach(function(b){ b.onclick=function(){ v2Go(b.dataset.go); }; });
    box.querySelectorAll('[data-new]').forEach(function(b){ b.onclick=function(){ el('newBtn').click(); }; });
    box.querySelectorAll('[data-tool]').forEach(function(b){ b.onclick=function(e){ if(e.metaKey||e.ctrlKey) return; if(toolOpen(b.dataset.tool)) e.preventDefault(); }; });
    box.querySelectorAll('[data-load]').forEach(function(b){ b.onclick=function(){ el('loadBtn').click(); }; });
    box.querySelectorAll('[data-setup]').forEach(function(b){ b.onclick=function(){ openSetup('setup'); }; });
    box.querySelectorAll('[data-stab]').forEach(function(b){ b.onclick=function(){ openSetup('setup'); if(window.setupTabGo) setupTabGo(b.dataset.stab); sync(); }; });
    box.querySelectorAll('[data-savesetup]').forEach(function(b){ b.onclick=function(){ if(window.saveSetup) saveSetup(); }; });
    box.querySelectorAll('[data-copy]').forEach(function(b){ b.onclick=function(){ var v=b.dataset.copy, was=b.innerHTML, done=function(){ var sm=b.querySelector('small'); if(b.classList.contains('mi-cp')) b.textContent='✓ Copied'; else if(sm) sm.textContent='✓ Copied license #'+v; else b.innerHTML='<b>✓ Copied</b>'; b.classList.add('mi-ok'); setTimeout(function(){ b.innerHTML=was; b.classList.remove('mi-ok'); },1600); };
      if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(v).then(done,function(){ prompt('Copy:',v); }); else prompt('Copy:',v); }; });
    box.querySelectorAll('[data-news]').forEach(function(b){ b.onclick=function(){ if(window.openNews) openNews(); }; });
    box.querySelectorAll('[data-hub]').forEach(function(b){ b.onclick=function(e){ e.preventDefault(); v2Go('hub',b.dataset.hub); }; });
    box.querySelectorAll('[data-quote]').forEach(function(b){ b.onclick=function(){ goStep('quote'); }; });
    aiWire(box);
    box.querySelectorAll('[data-mifil]').forEach(function(b){ b.onclick=function(){ var f=b.dataset.mifil; b.parentNode.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed',x===b); });
      box.querySelectorAll('.mi-st[data-lic]').forEach(function(c){ c.hidden=!!f&&c.dataset.lic.indexOf(f)<0; }); }; });
    box.querySelectorAll('[data-miwn]').forEach(function(b){ b.onclick=function(){ var f=b.dataset.miwn; b.parentNode.querySelectorAll('button').forEach(function(x){ x.setAttribute('aria-pressed',x===b); });
      box.querySelectorAll('.mi-t tr[data-wt]').forEach(function(r){ r.hidden=!!f&&r.dataset.wt.indexOf(f)<0; }); }; });
    var wq=el('v2whq'); if(wq) wq.oninput=function(){ var v=wq.value.trim().toLowerCase(), n=0; box.querySelectorAll('.wh-card').forEach(function(c){ var on=!v||c.dataset.search.indexOf(v)>=0; c.style.display=on?'':'none'; if(on) n++; }); el('v2whnone').style.display=n?'none':''; };
    var hq=el('v2hubq'); if(hq) hq.oninput=function(){ var v=hq.value.trim().toLowerCase(); box.querySelectorAll('[data-search]').forEach(function(c){ c.style.display=!v||c.dataset.search.indexOf(v)>=0?'':'none'; }); };
    var ask=function(q){ var c=el('v2conv'); if(!c) return; c.innerHTML='<div class="v2-bubble me">'+h(q)+'</div><div class="v2-bubble"><b>Here’s where to look.</b><p>Poppy isn’t connected yet, so it won’t make up an answer. For carrier contacts and portals, open the carrier in the Carrier Hub; your own enrollment links are in Setup & connections.</p><div class="v2-row"><button type="button" class="v2-btn link" data-hub="hub">Open the Carrier Hub</button><button type="button" class="v2-btn link" data-setup="1">Setup & connections</button></div></div>';
      c.querySelectorAll('[data-hub]').forEach(function(b){ b.onclick=function(){ v2Go('hub',b.dataset.hub); }; }); c.querySelectorAll('[data-setup]').forEach(function(b){ b.onclick=function(){ openSetup('setup'); }; }); };
    box.querySelectorAll('[data-pq]').forEach(function(b){ b.onclick=function(){ ask(b.dataset.pq); }; });
    var af=el('v2ask'); if(af) af.onsubmit=function(e){ e.preventDefault(); var q=el('v2askq').value.trim(); if(q) ask(q); };
    box.querySelectorAll('[data-resume]').forEach(function(b){ b.onclick=function(){ goStep((window.S||{}).step||'quote'); }; });
    var rc=el('v2recent');
    if(rc&&window.ppAll){ var full=PAGE==='clients';
      Promise.resolve(window.recentWrite?recentWrite():null).then(function(){ return ppAll('clients'); }).then(function(L){ L.sort(function(a,b){ return b.at-a.at; });
        rc.innerHTML=clientRows(L,full?99:5);
        rc.querySelectorAll('[data-open]').forEach(function(b){ b.onclick=function(){ var cid=b.dataset.open; if(cid===(window.S||{}).cid) goStep((window.S||{}).step||'quote'); else { leave(); recentLoad(cid); } }; });
        var q=el('v2q'); if(q) q.oninput=function(){ var v=q.value.trim().toLowerCase(); rc.querySelectorAll('tr[data-q]').forEach(function(r){ r.style.display=!v||r.dataset.q.indexOf(v)>=0?'':'none'; }); };
      }).catch(function(){ rc.innerHTML='<p class="v2-empty">Couldn’t read the client list in this browser.</p>'; });
    }
  }

  var HUB_LOADING=false;
  function hubLoad(){ if(HUB_LOADING) return; HUB_LOADING=true; var n=0, done=function(){ if(++n===3&&PAGE==='hub'){ render(); sync(); } };
    ['hub-data.js','commission-data.js','v2-hub.js'].forEach(function(f){ var sc=document.createElement('script'); sc.src=f; sc.onload=done; sc.onerror=function(){ HUB_LOADING=false; var b=el('v2home'); if(b&&PAGE==='hub') b.innerHTML='<div class="v2p"><h1>The Carrier Hub didn’t load</h1><p class="v2-lede">Check your connection and click Carrier Hub again.</p></div>'; }; document.body.appendChild(sc); }); }
  function start(){
    if(!build()) return;
    /* every step change leaves the page view and refreshes the bar */
    if(typeof window.goStep==='function'&&!window.goStep._v2){ var g=window.goStep; window.goStep=function(){ PAGE=null; var r=g.apply(this,arguments); sync(); return r; }; window.goStep._v2=1; }
    if(typeof window.openSetup==='function'&&!window.openSetup._v2){ var os=window.openSetup; window.openSetup=function(){ var from=PAGE; var r=os.apply(this,arguments); SETUP_FROM=from; sync(); return r; }; window.openSetup._v2=1; }
    var g2=window.goStep; window.goStep=function(){ var back=SETUP_FROM, sm=el('setupModal'); var r=g2.apply(this,arguments); if(back&&sm&&!sm.classList.contains('open')){ SETUP_FROM=null; v2Go(back); } return r; }; window.goStep._v2=1;
    if(typeof window.setupTabGo==='function'&&!window.setupTabGo._v2){ var stg=window.setupTabGo; window.setupTabGo=function(){ var r=stg.apply(this,arguments); sync(); return r; }; window.setupTabGo._v2=1; }
    if(typeof window.closeSetup==='function'&&!window.closeSetup._v2){ var cs=window.closeSetup; window.closeSetup=function(){ var r=cs.apply(this,arguments); sync(); return r; }; window.closeSetup._v2=1; }
    var seen=null; try{ seen=sessionStorage.getItem('v2_seen'); }catch(e){}
    var linked=location.hash&&route(location.hash);
    if(!linked){ if(!seen&&window.innerWidth>=1000) v2Go('home'); else sync(); }
    ROUTER_ON=true; history.replaceState(null,'',hashOf(curRoute())); sync();
    setInterval(sync,4000);
    var stuck=function(){ var st=el('v2stage'); if(!st) return; var on=!PAGE&&window.innerWidth>=1000&&window.scrollY>20&&st.getBoundingClientRect().top<=0.5; st.classList.toggle('v2-stuck',on); };
    window.addEventListener('scroll',stuck,{passive:true}); window.addEventListener('resize',stuck);   /* the client's name and the agent chip follow edits made anywhere */
  }
  if(document.readyState==='complete') setTimeout(start,0); else window.addEventListener('load',function(){ setTimeout(start,0); });
})();
/* back to the top (Jesse, 11 Dec): a round button bottom-right on the workspace pages once you've scrolled down */
(function(){ var b=document.createElement('button'); b.type='button'; b.id='v2top'; b.title='Back to the top'; b.setAttribute('aria-label','Back to the top'); b.textContent='↑';
  b.onclick=function(){ window.scrollTo({top:0,behavior:'smooth'}); }; document.body.appendChild(b);
  var paint=function(){ b.classList.toggle('on',document.body.classList.contains('v2-page-on')&&window.scrollY>400); };
  window.addEventListener('scroll',paint,{passive:true}); setInterval(paint,800); })();
