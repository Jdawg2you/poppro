/* MyPopPro v2 - the connected-workspace frame (v2.mypoppro.com, branch `connected`).
   Rearranges the existing tool into the new layout and adds Home, Clients, Carrier Hub and Ask Poppy.
   It only MOVES existing elements (their handlers come with them) and calls the tool's own functions:
   goStep, recentOpen, recentLoad, openSetup, openNews, ppAll. No client data is created or changed here. */
(function(){
  function el(id){ return document.getElementById(id); }
  function h(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  var PAGE=null, HUBR='hub', SETUP_FROM=null;   /* 'home' | 'clients' | 'hub' | 'poppy' | null (working on a client) */
  var NAMES={home:'Home',clients:'Clients',hub:'Carrier Hub',poppy:'Ask Poppy'};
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
      +['home:⌂:Home','clients:◎:Clients','hub:▦:Carrier Hub','poppy:✦:Ask Poppy'].map(function(x){ var p=x.split(':');
        return '<button type="button" class="rail-x v2-nav" data-v2="'+p[0]+'" title="'+p[2]+'"><span class="ri">'+p[1]+'</span><span class="rl">'+p[2]+'</span></button>'; }).join('');
    rail.insertBefore(top,rail.firstChild);
    top.querySelectorAll('[data-v2]').forEach(function(b){ b.onclick=function(){ v2Go(b.dataset.v2); }; });

    var foot=document.createElement('div'); foot.className='v2-bottom hidein-client';
    ['railSetup','railNews','railGuide','railMeet','railAI','railSuggest','railCollapse'].forEach(function(id){ var b=el(id); if(b) foot.appendChild(b); });
    var ag=document.createElement('div'); ag.className='v2-agent'; ag.id='v2agent'; foot.appendChild(ag);
    rail.appendChild(foot);
    var rl=function(id,t){ var b=el(id), s=b&&b.querySelector('.rl'); if(s) s.textContent=t; };
    rl('railSetup','Setup & connections'); rl('railGuide','How to use');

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
    if(c) c.innerHTML=PAGE?'MyPopPro / <b>'+h(NAMES[PAGE])+'</b>':'MyPopPro / Clients / <b>'+h(clientName()||'New client')+'</b> · '+h(STEPS[S.step]||'');
    var a=agentName(), ag=el('v2agent');
    if(ag) ag.innerHTML=a?'<i>'+h(a.split(/\s+/).map(function(w){ return w[0]; }).slice(0,2).join('').toUpperCase())+'</i><div>'+h(a)+'<small>'+h(S.agency&&S.agency!=='HealthFirst'?S.agency:'MyPopPro agent')+'</small></div>':'';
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
    if(p==='hub') HUBR=sub||'hub';
    PAGE=p; render(); sync(); window.scrollTo(0,0);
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
        +'<button type="button" class="v2-card v2-dest" data-go="clients"><span class="v2-ico gr">◎</span><h3>Your clients</h3><p>Start, resume and follow through, every client on this computer.</p><strong>Open clients</strong></button>'
        +'<button type="button" class="v2-card v2-dest" data-go="hub"><span class="v2-ico g">▦</span><h3>Carrier Hub <span class="v2-badge g">Coming next</span></h3><p>Contacts, requirements, service and training for every carrier, from one source.</p><strong>See what’s planned</strong></button>'
        +'<button type="button" class="v2-card v2-dest" data-go="poppy"><span class="v2-ico">✦</span><h3>Ask Poppy <span class="v2-badge">Planned</span></h3><p>Answers about carriers and plans, with the source beside each one.</p><strong>See what’s planned</strong></button></div>'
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
    box.querySelectorAll('[data-load]').forEach(function(b){ b.onclick=function(){ el('loadBtn').click(); }; });
    box.querySelectorAll('[data-setup]').forEach(function(b){ b.onclick=function(){ openSetup('setup'); }; });
    box.querySelectorAll('[data-news]').forEach(function(b){ b.onclick=function(){ if(window.openNews) openNews(); }; });
    box.querySelectorAll('[data-hub]').forEach(function(b){ b.onclick=function(e){ e.preventDefault(); v2Go('hub',b.dataset.hub); }; });
    box.querySelectorAll('[data-quote]').forEach(function(b){ b.onclick=function(){ goStep('quote'); }; });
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
  function hubLoad(){ if(HUB_LOADING) return; HUB_LOADING=true; var n=0, done=function(){ if(++n===3&&PAGE==='hub') render(); };
    ['hub-data.js','commission-data.js','v2-hub.js'].forEach(function(f){ var sc=document.createElement('script'); sc.src=f; sc.onload=done; sc.onerror=function(){ HUB_LOADING=false; var b=el('v2home'); if(b&&PAGE==='hub') b.innerHTML='<div class="v2p"><h1>The Carrier Hub didn’t load</h1><p class="v2-lede">Check your connection and click Carrier Hub again.</p></div>'; }; document.body.appendChild(sc); }); }
  function start(){
    if(!build()) return;
    /* every step change leaves the page view and refreshes the bar */
    if(typeof window.goStep==='function'&&!window.goStep._v2){ var g=window.goStep; window.goStep=function(){ PAGE=null; var r=g.apply(this,arguments); sync(); return r; }; window.goStep._v2=1; }
    if(typeof window.openSetup==='function'&&!window.openSetup._v2){ var os=window.openSetup; window.openSetup=function(){ var from=PAGE; var r=os.apply(this,arguments); SETUP_FROM=from; sync(); return r; }; window.openSetup._v2=1; }
    var g2=window.goStep; window.goStep=function(){ var back=SETUP_FROM, sm=el('setupModal'); var r=g2.apply(this,arguments); if(back&&sm&&!sm.classList.contains('open')){ SETUP_FROM=null; v2Go(back); } return r; }; window.goStep._v2=1;
    var seen=null; try{ seen=sessionStorage.getItem('v2_seen'); }catch(e){}
    if(!seen&&window.innerWidth>=1000) v2Go('home'); else sync();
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
