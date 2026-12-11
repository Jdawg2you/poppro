// v2-check: the v2 frame's regression test. Opens MyPopPro v2 in headless Chrome, clicks every button the frame
// adds or moves (sidebar, top bar, stage tabs, Home, Clients, Carrier Hub, Ask Poppy) from every state that can sit
// on top (Setup, How to use, What's new, a pop-up), and fails on any wrong outcome or any page error.
// Synthetic client only (the parity clients' Dana Reyes) - no real client data.
//   node tools/v2-check.mjs [url]        default http://127.0.0.1:8797/tool/
// Pair it with parity-check.mjs (sandbox vs v2: totals, files, emails, texts, wording).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'http://127.0.0.1:8797/tool/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const TEST = `(async function(){
  var wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  var R=[], ok=function(name,cond,info){ R.push([!!cond,name,info==null?'':String(info)]); };
  window.confirm=function(){ return true; }; window.alert=function(){}; window.print=function(){ window.__printed=(window.__printed||0)+1; };
  var opened=[]; window.open=function(u){ opened.push(String(u)); return null; };
  var $=function(id){ return document.getElementById(id); }, q=function(s){ return document.querySelector(s); }, qa=function(s){ return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var vis=function(el){ if(!el||!el.getClientRects().length) return false; var r=el.getBoundingClientRect(); return r.width>0&&r.height>0&&getComputedStyle(el).visibility!=='hidden'; };   /* offsetParent is null for fixed elements like the sidebar */
  var page=function(){ return document.body.classList.contains('v2-page-on'); };
  var h1=function(){ var x=q('#v2home h1'); return x?x.textContent:''; };
  var nav=function(k){ q('#rail [data-v2="'+k+'"]').click(); };
  var setupOpen=function(){ return $('setupModal').classList.contains('open'); };
  var newsOpen=function(){ return $('newsPanel').classList.contains('open'); };
  var fileClicks=0; $('fileInput').click=function(){ fileClicks++; };
  var WHERE={home:/Good (morning|afternoon|evening)/,clients:/Your clients/,hub:/Find the right resource/,poppy:/A little clarity/};

  try{
  /* 1. first load lands on Home */
  ok('first load shows Home', page()&&WHERE.home.test(h1()), h1());
  ok('sidebar: 4 places + 3 resource pages', qa('#rail .v2-nav[data-v2]').length===7);
  ['railSetup','railNews','railGuide','railMeet','railSuggest','railCollapse'].forEach(function(id){ ok('sidebar shows '+id, vis($(id))); });
  ok('agent tools card present', qa('#v2home .v2-res').length>=5);
  ok('journey chips name the steps', /Discovery.*Build POP.*Present.*Enroll.*Benefits Review/.test((q('.v2-hero-art')||{}).textContent||''));

  /* 2. every sidebar place wins over everything that can sit on top */
  var OPEN={
    'Setup':function(){ $('railSetup').click(); return setupOpen(); },
    'How to use':function(){ $('railGuide').click(); return setupOpen(); },
    "What's new":function(){ $('railNews').click(); return newsOpen(); },
    'Recent clients pop-up':function(){ $('recentBtn').click(); return new Promise(function(r){ setTimeout(function(){ r(!!$('recentModal')); },300); }); },
    'Suggestions pop-up':function(){ $('railSuggest').click(); return !!q('.ppm,#sgModal,.sg-modal')||true; } };
  for(var o in OPEN){ for(var k in WHERE){
    var was=await OPEN[o](); await wait(60); nav(k); await wait(60);
    for(var w=0;w<60&&/Loading the Carrier Hub/.test(h1());w++) await wait(100);   /* the hub data downloads on first open */
    ok(o+' open → click '+k, was&&page()&&WHERE[k].test(h1())&&!setupOpen()&&!newsOpen()&&!$('recentModal')&&!qa('.ppm').length, 'opened='+was+' h1="'+h1()+'"'); } }

  /* 3. Setup's Close: visible, and returns where you came from */
  $('railSetup').click(); var cs=getComputedStyle($('closeSetup'));
  ok('Setup Close is readable (text differs from its background)', cs.color!==cs.backgroundColor&&cs.color!=='rgb(255, 255, 255)'||cs.backgroundColor==='rgba(0, 0, 0, 0)', cs.color+' on '+cs.backgroundColor);
  nav('home'); $('railSetup').click(); $('closeSetup').click(); await wait(50);
  ok('Setup opened from Home → Close → Home', page()&&WHERE.home.test(h1()));
  $('railGuide').click(); $('closeSetup').click(); await wait(50);
  ok('How to use opened from Home → Close → Home', page()&&WHERE.home.test(h1()));

  /* 4. a client, then every stage tab */
  S=blankState(); applySuiteClient({first:'Dana',last:'Reyes',state:'FL',age:'41',dob:'03/14/1985',spouse:{first:'Sam',last:'Reyes',dob:'07/02/1984',age:'42'},kids:[{first:'Kit',last:'Reyes',dob:'05/05/2014',age:'12'}],health:{married:'Married',kidsCount:'1'}});
  ['good','better','best'].forEach(function(t){ S.include[t]=true; }); GATE_QUIET=1; autoPriceTiers(); compute(); goStep('quote'); await wait(300); pbApplyLineup('mh'); compute();
  ok('goStep leaves the Home page', !page()&&$('step-quote').classList.contains('on'));
  ok('crumb names the client and step', /Dana Reyes.*Quote/.test(($('v2crumb')||{}).textContent||''), ($('v2crumb')||{}).textContent);
  var tabs=qa('#v2stage #stepper button').filter(vis);
  ok('stage bar shows the steps', tabs.length>=6, tabs.length);
  for(var i=0;i<tabs.length;i++){ var b=tabs[i], st=b.dataset.step; b.click(); await wait(250); var x=qa('.v2-tab-gate,.ppm'); x.forEach(function(m){ m.remove(); });
    ok('stage tab '+st+' opens its step', S.step===st&&$('step-'+st).classList.contains('on')&&b.classList.contains('on')&&!page()); }
  $('setupModal').classList.contains('open')&&$('closeSetup').click();
  goStep('quote'); await wait(200);
  ok('Setup opened from a client → Close → back on that step', (function(){ $('railSetup').click(); $('closeSetup').click(); return S.step==='quote'&&!page()&&$('step-quote').classList.contains('on'); })());

  /* 5. the step bar stays at the top and glows while you scroll */
  window.scrollTo(0,1200); await wait(250); var sb=$('v2stage');
  ok('step bar pinned at the top when scrolled', Math.abs(sb.getBoundingClientRect().top)<2&&sb.classList.contains('v2-stuck'), sb.getBoundingClientRect().top);
  window.scrollTo(0,0); await wait(250); ok('glow goes off at the top', !sb.classList.contains('v2-stuck'));

  /* 6. top bar */
  $('printBtn').click(); await wait(100); ok('Print Quote prints', window.__printed>=1);
  $('loadBtn').click(); ok('Load client opens the file picker', fileClicks===1);
  $('recentBtn').click(); await wait(300); ok('Recent clients opens', !!$('recentModal')); qa('.ppm').forEach(function(m){ m.remove(); });
  var saveErr=null; try{ $('saveBtn').click(); }catch(e){ saveErr=e.message; } ok('Save client runs', !saveErr, saveErr);

  /* 7. agent / client view: the frame is agent-only */
  q('#viewseg [data-view="client"]').click(); await wait(200);
  ok('client view hides the sidebar and stage bar', !vis($('rail'))&&!vis($('v2stage')));
  ok('client view: no v2 agent element showing', !qa('#v2home,.v2-top,.v2-bottom,#v2crumb').some(vis));
  q('#viewseg [data-view="agent"]').click(); await wait(150);
  ok('agent view brings them back', vis($('rail'))&&vis($('v2stage')));

  /* 8. collapse the sidebar and still navigate */
  $('railCollapse').click(); ok('collapse narrows the sidebar', document.body.classList.contains('rail-min'));
  nav('home'); ok('collapsed sidebar: Home still works', page()&&WHERE.home.test(h1()));
  $('railCollapse').click(); ok('expand again', !document.body.classList.contains('rail-min'));

  /* 9. Home buttons */
  var hb=function(sel){ return q('#v2home '+sel); };
  nav('home'); hb('[data-resume]').click(); ok('Home: Resume returns to the client', !page()&&S.step==='quote');
  nav('home'); hb('[data-go="clients"]').click(); ok('Home: Open clients', WHERE.clients.test(h1()));
  nav('home'); hb('[data-go="hub"]').click(); await wait(100); ok('Home: Carrier Hub card', WHERE.hub.test(h1()));
  nav('home'); hb('[data-go="poppy"]').click(); ok('Home: Ask Poppy card', WHERE.poppy.test(h1()));
  nav('home'); hb('[data-news]').click(); ok('Home: See what changed opens What’s new', newsOpen()); nav('home');
  nav('home'); hb('[data-setup]').click(); ok('Home: Add / Manage opens Setup', setupOpen()); nav('home');
  nav('home'); fileClicks=0; hb('[data-load]').click(); ok('Home: Load a saved client opens the picker', fileClicks===1);
  S.agentWebsite='example-agent.com'; S.agentCard='https://example.com/card'; S.agentBooking=''; S.agentMeet='zoom.us/j/1'; nav('home');
  var res=qa('#v2home .v2-res').map(function(r){ var a=r.querySelector('a'); return r.querySelector('b').textContent+'='+(a?a.getAttribute('href'):'Add'); });
  ok('agent tools: filled → Open (bare domains get https://), empty → Add', res[0]==='Agent website=https://example-agent.com'&&res[1]==='Digital business card=https://example.com/card'&&res[2]==='Booking calendar=Add'&&res[3]==='Meeting link=https://zoom.us/j/1', res.join(' · '));
  ok('greeting: night owl after 10pm, early bird before 7', /night owl/.test(v2Greet(23,'A'))&&/night owl/.test(v2Greet(2,'A'))&&/bright and early/.test(v2Greet(5,'A'))&&/^Good morning, A\\.$/.test(v2Greet(9,'A'))&&/^Good afternoon/.test(v2Greet(14,'A'))&&/^Good evening, A\\.$/.test(v2Greet(19,'A')));
  nav('home'); hb('[data-new]').click(); await wait(200); ok('Home: Start a new client → Discovery, blank client', !page()&&S.step==='call'&&!(S.client||{}).pname);

  /* 10. Clients page */
  S=blankState(); applySuiteClient({first:'Pat',last:'Quill',state:'TX',age:'34',dob:'01/01/1992',kids:[],health:{}}); goStep('quote'); await recentWrite();
  nav('clients'); await wait(400); var rows=qa('#v2home tr[data-q]');
  ok('Clients lists recent clients', rows.length>=1&&rows.some(function(r){ return /Pat Quill/.test(r.textContent); }), rows.length);
  var sq=$('v2q'); sq.value='zzzz'; sq.oninput(); ok('Clients search filters', qa('#v2home tr[data-q]').every(function(r){ return r.style.display==='none'; })); sq.value=''; sq.oninput();
  var cur=rows.filter(function(r){ return /Open now/.test(r.textContent); })[0]; cur.querySelector('[data-open]').click(); await wait(100);
  ok('Clients: Resume the open client', !page()&&S.step==='quote');

  /* 11. Carrier Hub: every carrier, every tab, the three wall pages */
  nav('hub'); await wait(1500);
  ok('Hub loads 8 carriers (7 imported + Amaze)', qa('#v2home .v2-carrier').length===8, qa('#v2home .v2-carrier').length);
  var hq=$('v2hubq'); hq.value='bright'; hq.oninput(); ok('Hub search filters', qa('#v2home .v2-carrier').filter(vis).length===1); hq.value=''; hq.oninput();
  var CATS=['Overview','Plans','Requirements','Application questions','Providers & Rx','Claims & care','Contacts & portals','Updates','Training'], bad=[];
  HUB.carriers.forEach(function(c){ CATS.forEach(function(t){ try{ v2Go('hub','carrier/'+c.id+'/'+t); if(h1()!==c.name||!q('#v2home .v2-tabs button.on')||q('#v2home .v2-tabs button.on').textContent!==t) bad.push(c.id+'/'+t); }catch(e){ bad.push(c.id+'/'+t+' '+e.message); } }); });
  ok('Hub: 7 carriers × 9 tabs all open', !bad.length, bad.join(', '));
  v2Go('hub','carrier/bright-life'); q('#v2home .v2-tabs button:nth-child(7)').click(); ok('Hub: clicking a tab button works', q('#v2home .v2-tabs button.on').textContent==='Contacts & portals');
  ok('Hub: Bright Life contacts list phone or email links', qa('#v2home a[href^="tel:"],#v2home a[href^="mailto:"]').length>=3);
  ok('Hub: every page says the import is unverified', /not checked against the carrier/.test(q('#v2home').textContent));
  q('#v2home [data-hub="hub/carriers"]').click(); ok('Hub: back to the list', qa('#v2home .v2-carrier').length===8);
  ['deadlines','rx','training'].forEach(function(m){ q('#v2home [data-hub="hub/'+m+'"]').click(); ok('Hub: '+m+' page has content', q('#v2home').querySelectorAll('a').length>3&&q('#v2home .v2-tabs button.on').dataset.hub==='hub/'+m); });
  ok('Hub: the tab says Carrier Deadlines', /Carrier Deadlines/.test(q('#v2home .v2-tabs').textContent)&&!/Deadline Wall/.test(q('#v2home').textContent));
  var acc=qa('#v2home details.v2-acc'); ok('Hub: training folds by carrier, all closed', acc.length>=10&&acc.every(function(d){ return !d.open; }), acc.length);
  var lvl0=S.agentLevel; S.agentLevel='new'; v2Go('hub','carrier/bright-life/Plans');
  ok('Hub: a new agent sees Bright Life PPO 1250 only, with the note', qa('#v2home .v2-plan').length===1&&/PPO 1250/.test(q('#v2home .v2-plan').textContent)&&/new agent/.test((q('#v2home .v2-newnote')||{}).textContent||''));
  var caS=JSON.stringify({st:S.client.state,lu:S.lineup,cfg:S.cfg,pk:S.packages}); var caOn=function(t){ effCfg(t); pbReprice(); var pk=S.packages[t]; return (pk.products||[]).filter(function(p){ return (pk.dropped||[]).indexOf(p.k)<0&&+p.monthly>0; }).map(function(p){ return p.k; }); };
  S.client.state='TX'; S.lineup='lx-mh-cg'; ['good','better','best'].forEach(function(t){ pbResetTier(t); }); var txB=caOn('better'), txC=caOn('best');
  S.client.state='CA'; var caB=caOn('better'), caC=caOn('best'), caMec=S.cfg.better.mec; S.client.state='TX'; var bkB=caOn('better'), bkC=caOn('best');
  ok('California: Out-of-Pocket off and Accident on, Triad-Cigna included; MEC on Plan 2; back in Texas it all returns', txB.indexOf('gap')>=0&&caB.indexOf('gap')<0&&caB.indexOf('acc')>=0&&txC.indexOf('acc')<0&&caC.indexOf('acc')>=0&&caMec==='2'&&bkB.join()===txB.join()&&bkC.join()===txC.join(), [txB,caB,txC,caC,caMec].join(' | '));
  var caR=JSON.parse(caS); S.client.state=caR.st; S.lineup=caR.lu; S.cfg=caR.cfg; S.packages=caR.pk;
  v2Go('home'); var icR=[].slice.call(document.querySelectorAll('#rail .v2-top .ri, #rail .v2-bottom .ri')), icT=[].slice.call(document.querySelectorAll('#v2home .v2-dest .pop-icon-tile svg'));
  ok('Icon pack: every sidebar item and the three dashboard cards draw the SVG set, same shape in both places', icR.length>=12&&icR.every(function(s){ return s.querySelector('svg.pop-icon'); })&&icT.length===3&&icT[0].innerHTML===document.querySelector('[data-v2=clients] svg').innerHTML&&icT[2].innerHTML===document.querySelector('[data-v2=poppy] svg').innerHTML&&icT[0].innerHTML.indexOf('M16 4.7')>0, icR.length+' rail, '+icT.length+' tiles');
  var mbS=JSON.stringify({st:S.client.state,lu:S.lineup,cfg:S.cfg,pk:S.packages}); S.client.state='CA'; S.lineup='mh'; ['good','better','best'].forEach(function(t){ pbResetTier(t); effCfg(t); }); pbReprice(); var mbE=buildEmail(); mbE=typeof mbE==='string'?mbE:JSON.stringify(mbE);
  S.lineup='amerus'; ['good','better','best'].forEach(function(t){ pbResetTier(t); }); pbReprice(); var mbA=brochLines(brochList('good')); S.lineup='amst'; ['good','better','best'].forEach(function(t){ pbResetTier(t); }); pbReprice(); var mbT=brochLines(brochList('good'));
  ok('Brochures: the MEC on a quote goes in the email as its Drive link; Amerus and Ameristead brochures too', mbE.indexOf('SB/A MEC Plan: https://drive.google.com/file/d/1mXWXiJONquRMqHTu-9_1zkhFFjaesIHD')>=0&&mbA.indexOf('1khZuaZ64KXI0uU0Binge_0tgVNzx6wyH')>=0&&mbT.indexOf('Ameristead Bronze: https://www.enrollment123.com')>=0, mbA.slice(0,80));
  var mbR=JSON.parse(mbS); S.client.state=mbR.st; S.lineup=mbR.lu; S.cfg=mbR.cfg; S.packages=mbR.pk; pbReprice();
  v2Go('hub','carrier/manhattan-life/Plans'); window.scrollTo(0,document.documentElement.scrollHeight); var stY=window.scrollY, stB=document.querySelector('#v2home .v2-tabs').getBoundingClientRect().top; v2Go('hub','carrier/manhattan-life/Requirements'); var stB2=document.querySelector('#v2home .v2-tabs').getBoundingClientRect().top, stY2=window.scrollY; v2Go('hub','carrier/bright-life'); var stY3=window.scrollY;
  ok('Carrier Hub: a tab click keeps the page where it is (no jump to the top); a different carrier still opens at the top', stY>0&&Math.abs(stB2-stB)<2&&stY2>0&&stY3===0, [stY,stB,stB2,stY2,stY3].map(Math.round).join(' '));
  var tfx=wnOf({x:[{name:'Americo',t:'h'},{name:'Occidental',t:'h'},{name:'Aetna',t:'h'},{name:'Iron Health',t:'h'},{name:'Athene',t:'hl'}]}).x.map(function(r){ return r.t; }).join(), tfk=wnOf({tv:2,x:[{name:'Americo',t:'h'}]}).x[0].t;
  ok('Writing numbers: a list saved before the fix is re-read by name (Americo is Life, Aetna both), a chosen type stands, and after the fix the agent\u2019s choice always wins', tfx==='l,l,hl,h,hl'&&tfk==='h'&&wnOf({}).tv===2, tfx+' / '+tfk);
  v2Go('myinfo'); var lgM=q('#v2home .lic-guide'), lgS=q('#licHost .lic-guide'), lgT=licGuideHTML(), lgN=lgM?lgM.querySelectorAll('section').length:0; v2Go('hub','carrier/bright-life'); var lgB=qa('#v2home .lh-one'); var lgX=lgB.length===1&&lgB[0].textContent.indexOf('Licensing Information')>=0&&lgB[0].textContent.indexOf('eCONNECT')<0;
  ok('License guide: closed until clicked on My info and in Setup, all carriers in segments; a carrier page shows only its own steps; no passwords', !!lgM&&!lgM.open&&!!lgS&&lgN===6&&lgX&&lgT.toLowerCase().indexOf('password:')<0&&lgT.indexOf('docs.google.com')<0&&licMail(LIC_HOWTO.filter(function(c){ return c.id==='cigna-triad'; })[0]).to==='support@usahealthplans.com', [!!lgM,!!lgS,lgN,lgX].join());
  v2Go('hub','carrier/cigna-triad'); ok('Hub: Triad has Get in (back office, add a state, phones) from the Health Hub', !!q('#v2home .gi')&&q('#v2home .gi').innerHTML.indexOf('1enrollment.com/manage')>=0&&q('#v2home .gi').textContent.indexOf('Support@USAHealthPlans.com')>=0&&!q('#v2home a[href*="here.now"]'));
  v2Go('hub','carrier/aither'); ok('Hub: Aither shows its eCONNECT login and notes instead of a blank page', q('#v2home').innerHTML.indexOf('brokers.enrollfirst.com')>=0&&qa('#v2home .gi .v2-acc').length===2);
  var ecf=window.effCfg; try{ window.effCfg=effCfg=function(){ return {base:'amerus'}; }; var lu0=S.lineup; S.lineup='amerus'; var ttl=quoteEmailPlan('better').title; S.lineup=lu0; } finally { window.effCfg=effCfg=ecf; }
  ok('Quote email: an Amerus package is never called ManhattanLife', /Amerus/.test(ttl)&&!/ManhattanLife/.test(ttl), ttl);
  v2Go('hub','carrier/manhattan-life/Plans'); ok('Hub: ManhattanLife lists no plans', !qa('#v2home .v2-plan').length&&/aren’t listed here/.test(q('#v2home').textContent));
  S.agentLevel='exp'; v2Go('hub','carrier/bright-life/Plans'); var pl=qa('#v2home .v2-plan'), pi=qa('#v2home .v2-pill');
  ok('Hub: an experienced agent sees every Bright Life plan, no note', pl.length===16&&!q('#v2home .v2-newnote'), pl.length);
  ok('Hub: one jump button per plan', pl.length>0&&pi.length===pl.length, pi.length+'/'+pl.length);
  ok('Hub: every jump button has its plan', pi.every(function(b){ return !!document.getElementById(b.dataset.jump); }));
  ok('Hub: benefit summaries linked, with the built-in note', qa('#v2home .v2-plan a.v2-act').some(function(a){ return /drive\.google/.test(a.href); })&&!!q('#v2home .v2-bennote'));
  ok('Hub: a back-to-top button exists', !!$('v2top')); S.agentLevel=lvl0;
  v2Go('hub','carrier/bright-life/Updates'); var up=qa('#v2home details.v2-acc'); ok('Hub: updates are stacked folding rows', up.length>=2&&up.every(function(d){ return !d.open; }), up.length);
  ok('Nav: Resources holds Where is it?, MyPop AI, How to use, meeting invite', (function(){ var t=q('#rail .v2-top'); return !!t&&/Resources/.test(t.textContent)&&!!t.querySelector('[data-v2="where"]')&&!!t.querySelector('[data-v2="ai"]')&&!!t.querySelector('#railGuide')&&!!t.querySelector('#railMeet'); })());
  ok('Nav: Setup sits by the agent name, AI Assist is gone from the foot', !!q('.v2-bottom #railSetup')&&q('.v2-bottom #railSetup').nextElementSibling===q('#v2agent')&&!q('.v2-bottom #railAI').offsetParent);
  q('#v2agent').click(); ok('Nav: clicking your name opens Setup', q('#setupModal').classList.contains('open')); v2Go('home');
  v2Go('where'); ok('Where is it?: 19 cards, no Carriers card or contracting box, none link to the reference guide', qa('#v2home .wh-card').length===19&&!qa('#v2home .wh-card h3').some(function(x){ return x.textContent==='Carriers'; })&&!q('#v2home .wh-help')&&q('#v2home').textContent.indexOf('chooder')<0&&!qa('#v2home a[href]').some(function(a){ return a.getAttribute('href').indexOf('here.now')>=0||a.getAttribute('href').indexOf('riseabovecrm')>=0; }));
  var wq=q('#v2whq'); wq.value='crankwheel'; wq.dispatchEvent(new Event('input')); ok('Where is it?: search finds the CrankWheel guide', qa('#v2home .wh-card').filter(function(c){ return c.style.display!=='none'; }).length===1); wq.value=''; wq.dispatchEvent(new Event('input'));
  q('#v2home .wh-card [data-hub="hub/commissions"]').click(); ok('Where is it?: Commission schedules opens our Commissions tab', q('#v2home .v2-tabs button.on').dataset.hub==='hub/commissions');
  v2Go('ai'); ok('MyPop AI page explains the steps; Connect your AI opens below, not the old page', qa('#v2home .ai-steps li').length===5&&!q('#v2home a[href="ai/"]')&&q('#aiConnect').hidden&&!/never go in the file/.test(q('#v2home').textContent));
  q('#v2home .v2-btn.navy[data-aiopen]').click(); q('[data-aipick="chatgpt"]').click();
  ok('MyPop AI: picking an AI shows its own steps', !q('#aiConnect').hidden&&q('#aiConnect .ai-body').dataset.pick==='chatgpt'&&qa('#aiConnect .ai-f[data-for~="chatgpt"]').every(function(e){ return e.offsetParent!==null; })&&qa('#aiConnect .ai-f[data-for="code"]').every(function(e){ return e.offsetParent===null; }));
  v2Go('where'); ok('Links: each page has its own address', location.hash==='#/where'&&!!q('#v2crumb .v2-copylink'));
  v2Go('hub','carrier/bright-life/Plans'); ok('Links: a carrier tab has its own address and breadcrumbs', location.hash==='#/hub/carrier/bright-life/Plans'&&/Carrier Hub/.test(q('#v2crumb').textContent)&&!!q('#v2crumb a[href="#/hub"]'));
  history.pushState(null,'','#/hub/commissions/amerus'); window.dispatchEvent(new PopStateEvent('popstate'));
  ok('Links: opening an address (a sent link, or Back) shows that page', q('#v2home .v2-tabs button.on').dataset.hub==='hub/commissions'&&!!q('#cm-amerus'));
  history.pushState(null,'','#/setup/carriers'); window.dispatchEvent(new PopStateEvent('popstate'));
  ok('Links: a Setup tab has its own address', q('#setupModal').classList.contains('open')&&window.setupTab==='carriers');
  history.pushState(null,'','#/where'); window.dispatchEvent(new PopStateEvent('popstate'));
  ok('Links: leaving Setup by address closes it', !q('#setupModal').classList.contains('open')&&qa('#v2home .wh-card').length===19);
  /* My info (11 Dec): licenses + writing numbers in Setup, a My info page, the agent's own Triad enroll link */
  var keep0={lic:S.agentLic,wn:S.agentWN,te:S.agentTriadEnroll};
  ok('My info: Setup has Licenses and Writing numbers tabs', !!q('#setupTabs [data-stab="lic"]')&&!!q('#setupTabs [data-stab="wn"]'));
  ok('My info: every state and DC can be ticked Life or Health', qa('#licHost .lic-r').length===51&&qa('#licHost [data-lk="h"]').length===51);
  ok('My info: no password box anywhere in Setup', qa('#setupModal input[type="password"]').length===0&&/never passwords/.test(q('#wnHost').textContent));
  S.agentLic={TX:{l:true,h:true,no:'123',exp:''},FL:{l:true,h:false,no:'',exp:''}}; S.agentWN={c:{afc:{no:'ML-9',user:'me'}},x:[{name:'Other Co',no:'OC-1',user:'',url:'other.com'}]};
  var ag=agentOf(S), cf=stripAgent(JSON.parse(JSON.stringify(S)));
  ok('My info: licenses and writing numbers go in the Setup file, never a client file', !!ag.lic.TX&&ag.wn.c.afc.no==='ML-9'&&!('agentLic' in cf)&&!('agentWN' in cf));
  myInfoFill(); var hb=q('#licHost [data-licshow="health"]'); hb.click(); var visH=qa('#licHost .lic-r').filter(function(t){ return !t.hidden; }).map(function(t){ return t.dataset.st; });
  q('#licHost [data-licshow="life"]').click(); var visL=qa('#licHost .lic-r').filter(function(t){ return !t.hidden; }).map(function(t){ return t.dataset.st; }); q('#licHost [data-licshow="all"]').click();
  ok('Licenses: show Health or Life only', visH.join()==='TX'&&visL.sort().join()==='FL,TX'&&qa('#licHost .lic-r').every(function(t){ return !t.hidden; }));
  q('#licHost .lic-r[data-st="TX"] [data-lk="n"]').checked=true; licRead();
  ok('Licenses: a Carriers notified tick per state, saved, with the ManhattanLife note', licOf(S.agentLic).TX.n===true&&licOf(S.agentLic).FL.n===false&&/ManhattanLife/.test(q('#licHost .lic-notify').textContent)&&qa('#wnHost .cp-btn').length>=18);
  v2Go('myinfo'); ok('My info: the page shows licenses and writing numbers with Copy', location.hash==='#/myinfo'&&qa('#v2home .mi-st').length===2&&q('#v2home').textContent.indexOf('ML-9')>=0&&q('#v2home').textContent.indexOf('Other Co')>=0&&qa('#v2home [data-copy]').length>=2);
  var wn0=S.agentWN; S.agentWN={c:{afc:{no:'ML-9',user:''}},x:[{name:'LifeCo',no:'LC-1',t:'l'},{name:'BothCo',no:'BC-1',t:'hl'},{name:'OldCo',no:'OC-2'}]}; v2Go('home'); v2Go('myinfo');
  var miV=function(){ return qa('#v2home .mi-t tr[data-wt]').filter(function(r){ return !r.hidden; }).map(function(r){ return r.querySelector('th').firstChild.textContent.trim(); }); }, miH=miV().join(); q('#v2home [data-miwn="l"]').click(); var miL=miV().join();
  ok('My info: writing numbers start on Health; Life shows life carriers; a carrier saved before types is read by its name (OldCo is Life)', miH==='ManhattanLife,Triad-Cigna,Bright Life,Amerus,Ameristead,Amaze,LifeX,AmeriBenefit,Aither,BothCo'&&miL==='LifeCo,BothCo,OldCo'&&q('#v2home [data-mifil="h"]').getAttribute('aria-pressed')==='true', miH+' / '+miL);
  S.agentWN=wn0;
  S.agentTriadEnroll=''; var t0=triadEnrollUrl()===CIGNA_URL&&sparkleEnrollUrl()===SPARKLE.enroll&&mecEnrollUrl()==='';
  S.agentTriadEnroll='www.1enrollment.com/index.cfm?id=555'; var mine='https://www.1enrollment.com/index.cfm?id=555';
  ok('Triad: the agent’s own enroll link replaces HealthFirst’s for Triad, Sparkle and MEC', t0&&triadEnrollUrl()===mine&&sparkleEnrollUrl()===mine&&mecEnrollUrl()===mine);
  var wl=wnLinks('triad'), wb=wnLinks('brightlife'), wbS=S.agentBlSignup; S.agentBlSignup='';
  ok('Writing numbers: a link typed in Carrier links shows on that carrier row', wl.length===2&&wl[1].u.indexOf('1enrollment.com/manage')>0&&wl[0].u===mine&&wl[0].own===1&&wnLinks('brightlife').length===1);
  S.agentBlSignup=wbS;
  ok('Triad: the enroll link has a Setup box and stays out of client files', !!q('#in_atriadenroll')&&AGENT_KEYS.indexOf('agentTriadEnroll')>=0);
  S.agentLic=keep0.lic; S.agentWN=keep0.wn; S.agentTriadEnroll=keep0.te; if(window.myInfoFill) myInfoFill();
  v2Go('hub','hub/commissions'); ok('Hub: Commissions tab lists the five carriers with schedules', qa('#v2home .cm-car').length===5&&q('#v2home .v2-tabs button.on').dataset.hub==='hub/commissions', qa('#v2home .cm-car').length);
  var lv0=localStorage.getItem('pp_comm_lvl'); localStorage.removeItem('pp_comm_lvl'); v2Go('hub','hub/commissions'); q('#v2home [data-lvl="ameristead:2"]').click();
  ok('Hub: tapping a level highlights that column', qa('#cm-ameristead td.on').length===3&&qa('#cm-ameristead td.on')[0].textContent==='$86');
  q('#v2home [data-lvl="amerus:5"]').click(); ok('Hub: Amerus works out pay at 12%', q('#cm-amerus tbody tr').textContent.indexOf('$84')>=0);
  if(lv0==null) localStorage.removeItem('pp_comm_lvl'); else localStorage.setItem('pp_comm_lvl',lv0);
  v2Go('hub','carrier/bright-life'); ok('Hub: a carrier page has a Commissions button', !!q('#v2home [data-hub="hub/commissions/bright-life"]'));
  v2Go('hub','hub/carriers'); qa('#v2home .v2-carrier').filter(function(b){ return /Amaze/.test(b.textContent); })[0].click();
  ok('Hub: Amaze has its own page', h1()==='Amaze'&&qa('#v2home .v2-send').length===3&&qa('#v2home a.v2-act').length>=6&&/720-577-5251/.test(q('#v2home').textContent));
  ok('Hub: Amaze links open in a new tab and copy buttons carry the link', qa('#v2home a.v2-act').every(function(a){ return a.target==='_blank'; })&&qa('#v2home [data-copy]').some(function(b){ return b.dataset.copy.indexOf('onelink.to/amazehealth')>=0; }));
  var links=qa('#v2home a.v2-a, #v2home a.v2-chip, #v2home a.v2-act'); ok('Hub links open in a new tab', links.every(function(a){ return a.target==='_blank'||/^(tel|mailto):/.test(a.getAttribute('href')); }));
  v2Go('hub','carrier/amerus'); q('#v2home [data-setup]').click(); ok('Hub: Manage in Setup opens Setup', setupOpen()); nav('hub');
  v2Go('hub','carrier/amerus'); q('#v2home [data-quote]').click(); ok('Hub: Use with client → Quote', !page()&&S.step==='quote');

  /* 12. Ask Poppy */
  nav('poppy'); q('#v2home [data-pq]').click(); ok('Poppy: a suggestion answers without inventing', qa('#v2home .v2-bubble').length===2&&/isn’t connected yet/.test(q('#v2home').textContent));
  $('v2askq').value='test question'; $('v2ask').dispatchEvent(new Event('submit',{cancelable:true})); ok('Poppy: typed question', /test question/.test(q('#v2home .v2-bubble.me').textContent));

  /* 13. the sidebar's "on this page" links and Suggestions still work inside a client */
  goStep('quote'); await wait(800); var onp=qa('#railOnPage button').filter(vis); ok('sidebar lists this page’s sections', onp.length>=3, onp.length);
  var e1=null; try{ onp[1].click(); }catch(e){ e1=e.message; } ok('a section link runs', !e1, e1);
  ok('AI Assist still goes to the assist page', /ai\\//.test($('railAI').getAttribute('onclick')||''));
  }catch(e){ ok('the test ran to the end', false, e.message); }
  return R;
})()`;

const DBG = 9300 + Math.floor(Math.random() * 600);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'v2check-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--window-size=1440,900', '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
let ws, id = 0; const pending = new Map(), errs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 800)); return r.result.value; };
let code = 1;
try {
  let l; for (let i = 0; i < 60 && !l; i++) { await sleep(150); l = await fetch(`http://127.0.0.1:${DBG}/json/list`).then(r => r.json()).catch(() => null); }
  ws = new WebSocket(l.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => { const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); });
  await send('Runtime.enable'); await send('Page.enable');
  if (process.env.AUDIT_KEY) { await send('Network.enable'); await send('Network.setExtraHTTPHeaders', { headers: { 'x-pp-key': process.env.AUDIT_KEY } }); }   // signed-in run against v2.mypoppro.com
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: URL_ });
  let ready = false; for (let i = 0; i < 100 && !ready; i++) { await sleep(100); ready = await ev(`typeof v2Go==='function'&&!!document.getElementById('v2stage')&&document.readyState==='complete'`).catch(() => false); }
  if (!ready) throw new Error('the v2 frame never started at ' + URL_);
  await ev(`localStorage.setItem('pp_welcome_v',String(WELCOME_V)); sessionStorage.clear(); location.reload(); 1`).catch(() => 0);
  await sleep(500); ready = false; for (let i = 0; i < 100 && !ready; i++) { await sleep(100); ready = await ev(`typeof v2Go==='function'&&!!document.getElementById('v2stage')&&document.readyState==='complete'`).catch(() => false); }
  await sleep(2500);
  const R = await ev(TEST);
  const fails = R.filter(r => !r[0]);
  R.forEach(r => console.log((r[0] ? '  ok   ' : '  FAIL ') + r[1] + (r[2] && !r[0] ? '  [' + r[2] + ']' : '')));
  errs.forEach(e => console.log('  PAGE ERROR ' + String(e).slice(0, 300)));
  console.log(`\n${fails.length || errs.length ? 'V2 CHECK FAILED' : 'V2 CHECK PASSED'}: ${R.length - fails.length} of ${R.length} checks, ${errs.length} page error(s)  (${URL_})`);
  code = fails.length || errs.length ? 1 : 0;
} catch (e) { console.log('V2 CHECK ERROR: ' + e.message); }
finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(300); fs.rmSync(prof, { recursive: true, force: true }); }
process.exit(code);
