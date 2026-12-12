// Benefits Review (sandbox), headless.   node tools/review-check.mjs [port]  (default 8767)
// The step after Enroll: the carrier panel saves into the client file and never defaults the draft date; the script is
// Health ZONE's copy unchanged; agent-only notes hidden; the prescription sentence is the true one (gain / partial /
// neither); dental and tier-below screens only when they apply; the four on-call ticks persist; the resource page
// comes from Setup unless the client has their own.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = process.argv[2] || '8767';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DBG = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'revcheck-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(), errs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };

const TEST = `(async function(){ var bs0=blankState; blankState=function(){ var z=bs0(); z.agentLevel='exp'; return z; }; S.agentLevel='exp'; lvlPaint(); var w=ms=>new Promise(r=>setTimeout(r,ms)); await w(1200); window.confirm=()=>true; var fails=[], nOk=0, ok=function(c,m){ nOk++; if(!c) fails.push(m); };
 var sm=document.getElementById('setupModal'); if(sm) sm.classList.remove('open');
 S=blankState(); applySuiteClient({first:'Pat',last:'Review',state:'TX',age:'45',dob:'01/01/1981',kids:[],health:{}});
 S.intake.medList=[{name:'Lipitor (Atorvastatin)',disc:12,cur:40,forP:true},{name:'Metformin',disc:9,cur:15,forP:true}];
 S.client.agent='Jesse Stamm'; S.agency='Optimum Health'; S.agentBenefits='optimumprotects.com/manhattanlife';
 ['good','better','best'].forEach(function(t){ S.include[t]=true; }); autoPriceTiers(); compute(); S.chosen={tier:'better'}; S.recommended='best'; compute();
 ok(Array.prototype.map.call(document.querySelectorAll('#stepper button'),function(b){ return b.dataset.step; }).pop()==='review','Benefits Review is step 6');
 ok(!!document.querySelector('#step-enroll .rv-next'),'Enroll links on to the Benefits Review');
 goStep('review'); await w(1800);
 var fr=document.getElementById('rvFrame'), d=fr&&fr.contentDocument; ok(d&&d.body&&d.body.dataset.rvp==='1','the script loads and is paged');
 if(!d||!d.body) return {n:0,fails:fails};
 var set=function(id,v){ var e=document.getElementById(id); e.value=v; e.dispatchEvent(new Event('change')); };
 set('rv_eff','2026-11-01'); set('rv_prem','$412.50'); await w(100);
 var T=reviewTokens('better'); ok(T['policy.draft_date']==='','draft date is never defaulted to the effective date: '+T['policy.draft_date']);
 ok(/Draft date is empty/.test(document.getElementById('rv_warn').textContent),'an empty draft date is flagged');
 set('rv_draft','2026-11-03'); ok(!document.querySelector('[data-care="pharm"]')&&!!document.querySelector('[data-care="dent"]')===reviewDental(),'care card: no pharmacy box (they choose by medication); a dentist box only when the plan has dental (23 Oct)'); ok(reviewTokens('better')['client.pharmacy']==='pharmacy','no pharmacy chosen: the script says "the pharmacy", never a sample name'); S.review.pharmacy='Walgreens'; await w(100); T=reviewTokens('better');
 ok(T['policy.effective_date']==='November 1, 2026'&&T['policy.draft_date']==='November 3, 2026'&&T['policy.premium']==='$412.50','policy figures fill: '+[T['policy.effective_date'],T['policy.draft_date'],T['policy.premium']].join(' / '));
 ok(/Custom draft date/.test(document.getElementById('rv_warn').textContent),'a custom draft date says so');
 ok(T['review.month']==='November','review month defaults to the effective month: '+T['review.month']);
 var saved=JSON.parse(localStorage.getItem('hf_pop_last')||'{}').review||{}; ok(saved.eff==='2026-11-01'&&saved.draft==='2026-11-03'&&saved.prem===412.5,'the panel saves into the client file');
 ok(T['plan.rx_per_day']==='$50'&&T['plan.rx_annual_max']==='$750'&&+T['plan.visits']>0,'plan figures read from the tier: '+[T['plan.rx_per_day'],T['plan.rx_annual_max'],T['plan.visits']].join(' / '));
 ok(T['tier.elected']==='Complete'&&T['tier.recommended']==='Comprehensive','tiers named');
 /* prescriptions: the true sentence only */
 ok(T['client.rx_gain']==='$29.00'&&!T['client.rx_short'],'under the daily benefit: a real gain ($21 of fills vs $50): '+T['client.rx_gain']);
 var keep=S.intake.medList; S.intake.medList=[{name:'Eliquis',disc:48,forP:true},{name:'Metformin',disc:9,forP:true}]; var T2=reviewTokens('better'), X2=reviewRx('better');
 ok(X2.math==='partial'&&!T2['client.rx_gain']&&T2['client.rx_short']==='$7.00','over the daily benefit: never a gain, the shortfall instead');
 S.intake.medList=[{name:'Eliquis',forP:true}]; ok(reviewRx('better').math==='','an unpriced med list serves neither sentence');
 S.intake.medList=[{name:'Eliquis',disc:41,forP:true},{name:'Metformin',disc:9,forP:true}]; ok(reviewRx('better').math==='wash','fills of exactly the daily benefit serve the wash sentence');
 S.intake.medList=keep;
 var pages=reviewPages('better').map(function(p){ return p.t; });
 ok(pages.indexOf('Dental')<0,'no dental screen when no dental was elected'); ok(pages.indexOf('If they elected below')>=0,'tier-below screen when they took less than recommended');
 S.chosen={tier:'best'}; ok(reviewPages('best').map(function(p){ return p.t; }).indexOf('If they elected below')<0,'no tier-below screen when they took the recommendation'); S.chosen={tier:'better'};
 var ag=S.agency; S.agency='HealthFirst'; reviewWire(d,'better'); ok(Array.prototype.every.call(d.querySelectorAll('[data-needs="agent.agency"]'),function(x){ return x.classList.contains('pp-off'); })&&d.querySelectorAll('[data-needs="agent.agency"]').length===2,'no agency: both agency phrases drop out'); S.agency=ag;
 reviewWire(d,'better');
 ok(Array.prototype.every.call(d.querySelectorAll('[data-needs="agent.agency"]'),function(x){ return !x.classList.contains('pp-off'); }),'agency set: its phrases show');
 var vis=function(sel){ var e=d.querySelector(sel); return !!e&&!e.classList.contains('pp-off'); };
 ok(!vis('[data-rx-math="partial"]')&&vis('[data-rx-math="gain"]'),'gain branch shown, partial hidden');
 ok(!vis('[data-rx-math="wash"]'),'wash hidden when it is a gain');
 ok(Array.prototype.every.call(d.querySelectorAll('[data-author="note"]'),function(x){ return x.classList.contains('pp-off'); })&&!vis('p.sub0'),'agent-only notes and the build line are hidden');
 var a=d.querySelectorAll('.btnrow a'); ok(a.length===5&&a[0].href.indexOf('clients.manhattanlife.com')>0&&a[4].href==='https://optimumprotects.com/manhattanlife','buttons are real links; the resource page is the Setup link: '+(a[4]&&a[4].href));
 set('rv_link','client-own.example/page'); await w(50); reviewWire(d,'better'); ok(d.querySelectorAll('.btnrow a')[4].href==='https://client-own.example/page','a client-specific page overrides the Setup link'); set('rv_link','');
 /* the four ticks */
 var pg=pages.indexOf('ManhattanLife portal — do this live'); reviewGo(pg); await w(100); var tk=d.querySelector('.rv-tick[data-tick="portal"]'); ok(tk&&tk.style.display!=='none','the portal tick sits on the portal screen');
 tk.querySelector('input').click(); await w(50); ok(!!(JSON.parse(localStorage.getItem('hf_pop_last')).review.ticks||{}).portal,'a tick is saved with the client');
 ok(/1 of 7/.test(document.getElementById('rvTicks').textContent),'the rail counts it (seven: Rx Valet, then Direction Rx for every member, 23 Oct)');
 ok(['ecg','upload','cg'].every(function(k){ return !!d.querySelector('.rv-tick[data-tick="'+k+'"]'); }),'all four registration screens carry a tick');
 /* each registration: open / text / copy, and the one the script is on is boxed (Jesse, 16 Oct) */
 S.intake.phone='(555) 010-2030'; reviewRail(); var rows=document.querySelectorAll('#rvTicks .rv-row');
 ok(rows.length===7&&Array.prototype.every.call(rows,function(r){ return r.querySelectorAll('.rv-acts a').length===3&&r.querySelector('a[href^="sms:+15550102030?&body="]')&&r.querySelector('[data-copy]'); }),'every registration has open, text (to +1 number) and copy');
 ok(decodeURIComponent(document.querySelector('#rvTicks [data-row="cg"] a[href^="sms:"]').getAttribute('href')).indexOf('mypoppro.com/tool/careguide.vcf')>0,'CareGuide text carries the contact-card link');
 var cur=function(t){ reviewGo(pages.indexOf(t)); var c=document.querySelector('#rvTicks .rv-row.cur'); return c?c.dataset.row:''; };
 ok(cur('Telehealth — do this live')==='ecg'&&cur('CareGuide — bills over $2,500')==='cg'&&cur('Dates and draft')==='','the row being talked about is boxed, and only then');
 /* recommended vs elected: locked when they happen (Jesse, 16 Oct) */
 S.rec=null; S.elected=null; S.decl={}; S.chosen={tier:'best'}; presentOpen(); await w(300);
 ok(S.rec&&S.rec.tier==='best'&&S.rec.products.length>2,'Present locks the recommendation with its products');
 S.chosen={tier:'better'}; presentOpen(); await w(200); ok(S.rec.tier==='better'&&S.rec.lineup===(S.lineup||'mh')&&/Complete/.test(S.rec.name),'the recommendation is the plan last presented, not the highest column (Jesse, 9 Nov)');
 S.chosen={tier:'best'}; presentOpen(); await w(200); ok(S.rec.tier==='best','presenting Comprehensive again makes it the record');
 window.celebrate=function(){}; goStep('enroll'); await w(300); ok(!S.elected&&/Confirm what they’re enrolling in/.test(document.getElementById('enGate').innerText),'opening Enroll alone locks nothing - it asks (Jesse, 9 Nov)');
 document.querySelector('#enGate [data-eg="edit"]').click(); await w(400); var bsl=document.querySelector('#enEditBody [data-act="actbase"]'); bsl.value=(S.lineup||'mh')+'|better'; bsl.dispatchEvent(new Event('change')); await w(400);
 document.querySelector('#enEdit [data-pe="go"]').click(); await w(400); ok(S.elected&&S.elected.tier==='better'&&S.rec.tier==='best','Comprehensive presented, Complete enrolled with plan edits');
 var g=recGap(); ok(g[0]&&g[0].kind==='below'&&g.some(function(x){ return x.kind==='declined'||x.kind==='lowered'; }),'Enroll lists the gap: package and products ('+g.length+')');
 ok(document.querySelectorAll('#enDiff [data-gk]').length===g.length,'one acknowledgment line per gap');
 var cb=document.querySelector('#enDiff [data-gk="tier"]'); cb.click(); ok(!!(JSON.parse(localStorage.getItem('hf_pop_last')).decl.tier||{}).ack,'an acknowledgment is saved with the client');
 S.recommended='better'; ok(reviewBelow('better')===true,'the Benefits Review reads the locked recommendation, not the tool\u2019s REC');
 S.chosen={tier:'best',lineup:S.lineup||'mh'}; goStep('enroll'); await w(200); document.querySelector('#enGate [data-eg="as"]').click(); await w(300); ok(recGap().length===0&&/exactly what you presented/.test(document.getElementById('enDiff').textContent),'no gap when they take the recommendation');
 S.rec=null; renderRecGap(); ok(/No recommendation on record/.test(document.getElementById('enDiff').textContent),'never presented: says so, offers the tool\u2019s REC');
 S.chosen={tier:'better'}; S.recommended='best';
 /* Direction Rx block inside screen 7: only for a weight-loss GLP-1, with the agent's code */
 S.agentDrxCode='OPT35'; S.agentDrxLink='bit.ly/x'; S.intake.glp1={p:{on:'Yes',for:'Weight loss',drug:'Zepbound'},s:{}}; reviewWire(d,'better');
 var dsay=[].filter.call(d.querySelectorAll('.say'),function(e){ return /Direction Rx/.test(e.textContent)&&!e.closest('.pp-off,.pp-prodoff')&&!e.closest('[data-author="note"]'); }); ok(dsay.length===1&&/remember you telling me/.test(dsay[0].textContent)&&!/[0-9]+%/.test(dsay[0].textContent),'Benefits Review: one Direction Rx offer - the GLP-1 version for a GLP-1 client, no percentage, code in the recap email (23 Oct)');
 var oneOf=function(){ var T=reviewTokens('better'); return (T['client.on_glp1']==='1')!==(T['client.no_glp1']==='1'); }; ok(oneOf(),'exactly one Direction Rx version is switched on (GLP-1)');
 S.intake.glp1={}; reviewWire(d,'better'); ok(oneOf()&&reviewTokens('better')['client.no_glp1']==='1','exactly one Direction Rx version is switched on (no GLP-1)'); var dsay2=[].filter.call(d.querySelectorAll('.say'),function(e){ return /Direction Rx/.test(e.textContent)&&!e.closest('.pp-off,.pp-prodoff')&&!e.closest('[data-author="note"]'); }); ok(dsay2.length===1&&/weight loss/.test(dsay2[0].textContent),'no GLP-1: the Direction Rx offer still shows - it is for every member (23 Oct)');
 /* setup asks for the benefits page */
 S.agentBenefits=''; ok(agentSetupMissing().indexOf('benefits page')<0&&reviewLink().indexOf('healthfirstquotes.netlify.app')>=0,'a blank benefits page uses HealthFirst’s page and is not counted missing (Jesse, 7 Nov)');
  /* What they actually have (Jesse, 17 Oct): a copy of their plan, edited off the approval; quote and recommendation untouched */
 S.chosen={tier:'better'}; S.rec=pkSnap('best'); S.rec.by='presented'; S.elected=pkSnap('better'); delete S.actual; reviewState().appr='chg'; renderReview(); await w(1500);
 var host=document.getElementById('rvActual'), col=host&&host.querySelector('.pbcol.actual');
 ok(!!col&&actualOn(),'the What-they-have card is on the review, seeded from their choice');
 ok(Math.abs(tierTotals('actual').mo-tierTotals('better').mo)<0.01,'seeded at the chosen plan price');
 var betterBefore=JSON.stringify(S.packages.better.products), recBefore=JSON.stringify(S.rec), elBefore=JSON.stringify(S.elected);
 var rmAcc=col.querySelector('[data-act="rm"][data-k="acc"]'); ok(!!rmAcc,'the card has the builder controls (✕ on Accident)'); if(rmAcc) rmAcc.click(); await w(300);
 ok(!(S.packages.actual.products||[]).some(function(p){ return p.k==='acc'; }),'✕ removes Accident from what they have');
 ok(JSON.stringify(S.packages.better.products)===betterBefore&&JSON.stringify(S.rec)===recBefore&&JSON.stringify(S.elected)===elBefore,'the quote, the recommendation and the Enroll choice are untouched');
 ok(/Changed since Enroll:.*Accident/.test(host.textContent),'the card lists the difference from what they chose');
 var G=gapOf(S.rec,actualSnap()); ok(G.some(function(g){ return g.key==='p:acc'; }),'the gap against the recommendation names Accident');
 ok(/accident/i.test(reviewTokens('better')['gap.missing']),'gap.missing token: '+reviewTokens('better')['gap.missing']);
 S.actual.tier='best'; ok(reviewBelow('best'),'same plan name but a product missing still opens the below-recommendation page');
 S.rec=actualSnap(); S.rec.by='presented'; ok(!reviewBelow('best'),'matching the recommendation skips it');
 set('rv_prem','$1.00'); await w(100); ok(/Confirm the premium/.test(document.getElementById('rv_warn').textContent),'a typed premium that does not match the plan asks to confirm it');
 var saved2=JSON.parse(localStorage.getItem('hf_pop_last')||'{}'); ok(saved2.actual&&saved2.packages&&saved2.packages.actual,'what they have is saved with the client');
  R=reviewState(); R.prem=0; renderReview(); await w(1200); ok(document.getElementById('rv_prem').value===fmtMoney2(reviewPremTool())&&reviewTokens('best')['policy.premium']===fmt2(reviewPremTool()),'a blank premium fills from the plan: '+document.getElementById('rv_prem').value);
 window.scrollTo(0,600); var y0=window.scrollY, rb=document.querySelector('#rvActual [data-act="rm"]'); if(rb) rb.click(); await w(300); ok(Math.abs(window.scrollY-y0)<5,'editing the plan keeps the page where it is ('+y0+' -> '+window.scrollY+')');
 ok(document.getElementById('rv_prem').value===fmtMoney2(reviewPremTool()),'the filled premium follows the plan: '+document.getElementById('rv_prem').value+' vs '+fmtMoney2(reviewPremTool())+' appr='+reviewState().appr+' prem='+reviewState().prem);
  /* family history: cancer / heart cover or living benefits left out is flagged (Jesse, 17 Oct) */
 S.rec=pkSnap('best'); S.rec.by='presented'; S.intake.famcancer=true; var GH=gapOf(S.rec,actualSnap());
 ok(GH.some(function(g){ return g.key==='p:chas'&&/Family history of cancer/.test(g.hist||''); }),'cancer cover left out with a family history of cancer is flagged');
 ok(GH.filter(function(g){ return g.hist; }).every(function(g){ return /^[pl]:(chas|lbp|lbs)$|^lb$/.test(g.key); }),'only cancer/heart cover and living benefits carry the flag');
 renderActual(); ok(!!document.querySelector('#rvActual tbody.grp.h'),'the review card shows the flag in gold');
 S.intake.famcancer=false; ok(!gapOf(S.rec,actualSnap()).some(function(g){ return g.hist; }),'no family history: no flag');
  /* side by side: recommended vs what they have, products then events (Jesse, 17 Oct) */
 S.rec=pkSnap('best'); S.rec.by='presented'; actualSeed('better'); await benLoadSafe('afc'); var CX=cmpRows();
 ok(CX&&CX.own&&CX.ev.length===6,'the comparison prices the recommendation from its own saved settings, six events');
 var ev=function(id){ return CX.ev.filter(function(e){ return e.id===id; })[0]||{}; };
 ok(ev('hosp').r-ev('hosp').a>=1,'a hospital stay shows the difference: '+ev('hosp').r+' vs '+ev('hosp').a);
 ok(Math.abs(ev('urgent').r-ev('urgent').a)<1,'urgent care is the same on both');
 ok(!S.cfg.__rec&&!S.packages.__rec,'the comparison leaves nothing behind in the client file');
 renderActual(); ok(!!document.querySelector('#rvActual table.rv-cmp'),'the table sits beside the card');
  /* whose living benefits, and the benefits row by row */
 S.client.pname='Pat Review'; ok(prodName({k:'lbp'})==='Living benefits — primary (Pat)'&&/spouse/.test(prodName({k:'lbs'})),'living benefits say whose: '+prodName({k:'lbp'}));
 var hb=cmpBen('his',{his:{ben:5000,outp:500,amb:1}}); ok(hb[0][0]==='Day 1, per stay'&&hb[2][1]==='$150'&&hb[3][1]==='$200'&&hb[0][1]==='$5,000'&&hb[1][1]==='$500','hospital indemnity breaks into rows: '+JSON.stringify(hb));
 var ab=cmpBen('afc',{afc:'Elite'}); ok(ab.length===6&&ab[0][1]==='Elite'&&ab.some(function(x){ return /Doctor/.test(x[0]); }),'Affordable Choice lists its benefits from the brochure ('+ab.length+' rows)');
 renderActual(); var ghs=Array.prototype.map.call(document.querySelectorAll('#rvActual .rv-cmp tr.gh th'),function(x){ return x.textContent; }); ok(ghs.some(function(t){ return /Hospital Indemnity/.test(t); })&&document.querySelectorAll('#rvActual .rv-cmp tr.sub.d').length>0,'the table is grouped by product with changed rows marked');
  ok(cmpDir('$10,000','$5,000','Per hospital stay')==='dn'&&cmpDir('$500','$1,500','Outpatient surgery')==='up'&&cmpDir('Elite Plus','Elite','Plan')==='dn'&&cmpDir('$500','none','x')==='dn'&&cmpDir('Americo','Mutual of Omaha','Carrier')==='','less is red, more is green, a different carrier is neither');
  S.rec=null; renderActual(); ok(!!document.getElementById('rvRecSet')&&/What they chose/.test((document.querySelector('#rvActual table.rv-cmp')||{}).textContent||''),'no recommendation on record: compares with what they chose and offers to record one');
 document.getElementById('rvRecPick').value='best'; document.getElementById('rvRecSet').click(); await w(300); ok(S.rec&&S.rec.tier==='best'&&/Benefits Review/.test(S.rec.by)&&!!document.querySelector('#rvActual table.rv-cmp'),'recording it brings up the side-by-side');
  /* setup folds away after page 1 (Jesse, 17 Oct) */
 reviewGo(0); var cf=document.querySelector('#reviewHost .rv-conf'); ok(cf&&!cf.classList.contains('min'),'page 1: the setup is open');
 reviewGo(1); ok(cf.classList.contains('min')&&/Setup/.test(document.getElementById('rvConfBar').textContent),'page 2: the setup folds to one line');
 document.getElementById('rvConfBar').click(); ok(!cf.classList.contains('min'),'the caret opens it again'); reviewGo(2); ok(cf.classList.contains('min'),'moving on folds it again'); reviewGo(0);
  /* the review: the plan opens only when approved with a change */
 reviewState().appr='as'; RV_ACT_OPEN=false; renderActual(); ok(!!document.querySelector('#rvActual .rv-actmin')&&!document.querySelector('#rvActual .pbcol.actual'),'approved as applied: the plan is one line, not the card');
 reviewState().appr='chg'; renderActual(); ok(!!document.querySelector('#rvActual .pbcol.actual'),'approved with a change: the card opens');
 /* the end of Present: as presented, or with plan edits (Jesse, 17 Oct) */
 S.chosen={tier:'better'}; S.rec=pkSnap('best'); S.rec.by='presented'; delete S.actual; goStep('present'); await w(2500);
 var nav=presentNav(); presentGo(nav[nav.length-1]); await w(300);
 var eb=document.querySelector('#prNav [data-go="edits"]'), ab=document.querySelector('#prNav [data-go="enroll"]'); ok(!!eb&&!!ab&&/as presented/.test(ab.textContent),'the last screen offers as presented and with plan edits');
 window.celebrate=function(){};
 var elj=function(){ var e=S.elected; return e?JSON.stringify([e.tier,e.products,e.monthly]):''; }, el9=elj(); eb.click(); await w(600); var pc=document.querySelector('#enEditBody .pbcol.actual'); ok(S.step==='enroll'&&!!pc&&/enrolling in/i.test(pc.textContent)&&!!document.querySelector('#enEditBody table.rv-cmp')&&elj()===el9,'with plan edits: Enroll opens the edit card and the side-by-side on top, nothing enrolled yet (Jesse, 9 Nov: one place to edit)');
 var betterQ=JSON.stringify(S.packages.better.products); var rx=pc.querySelector('[data-act="rm"][data-k="acc"]'); if(rx) rx.click(); await w(300);
 ok(JSON.stringify(S.packages.better.products)===betterQ,'editing never touches the quote');
 ok(document.querySelectorAll('#enEdit [data-pe="go"]').length===2&&document.querySelectorAll('#enEdit [data-pe="cancel"]').length===2,'both buttons sit above and below the edit section');
 document.querySelector('#enEdit [data-pe="go"]').click(); await w(500);
 ok(S.step==='enroll'&&S.actual.how==='edited'&&!S.elected.products.some(function(p){ return p.k==='acc'; }),'enroll with edits: Enroll records the edited plan');
 var es=document.getElementById('enrollSummary').textContent; ok(!/24-Hour Accident/.test(es)&&/with plan edits/.test(es)&&es.indexOf(fmt2(reviewPremTool()))>=0,'the Enroll summary is the plan they are actually enrolling in (premium '+fmt2(reviewPremTool())+')');
 ok(enrolledTier()==='actual'&&TIER_NAME.actual==='Complete','the email, follow-ups and wrap-up read the enrolled plan');
 goStep('present'); await w(2500); nav=presentNav(); presentGo(nav[nav.length-1]); await w(300); document.querySelector('#prNav [data-go="enroll"]').click(); await w(500);
 ok(S.step==='enroll'&&S.actual.how==='presented'&&S.elected.products.some(function(p){ return p.k==='acc'; }),'enroll as presented: the plan as presented, edits gone');
 /* Need to make edits? on top of Enroll, then Cancel puts it back as it was */
 document.querySelector('#enGate [data-eg="edit"]').click(); await w(400);
 var px=document.querySelector('#enEditBody [data-act="rm"][data-k="acc"]'); if(px) px.click(); await w(300);
 document.querySelector('#enEdit [data-pe="cancel"]').click(); await w(500);
 ok(S.step==='enroll'&&S.actual.how==='presented'&&S.elected.products.some(function(p){ return p.k==='acc'; })&&Math.abs(tierTotals('actual').mo-S.elected.monthly)<0.01&&!document.getElementById('enEdit'),'cancel edits keeps the enrollment as it was');
 /* switching the BASE plan (Jesse, 9 Nov): Cigna from a Manhattan presentation - enrolled, and the gap page always lists it */
 document.querySelector('#enGate [data-eg="edit"]').click(); await w(400);
 var bsel=document.querySelector('#enEditBody [data-act="actbase"]'); ok(!!bsel&&bsel.querySelectorAll('optgroup').length>=3&&!!bsel.querySelector('option[value="lx-mh-cg|best"]'),'the plan picker groups every base plan');
 bsel.value='lx-mh-cg|best'; bsel.dispatchEvent(new Event('change')); await w(500); document.querySelector('#enEdit [data-pe="go"]').click(); await w(500);
 ok(planBase(S.elected.cfg)==='triad'&&chosenTier()==='best'&&S.chosen.lineup==='lx-mh-cg'&&recGap().some(function(g){ return /^base:/.test(g.key); })&&/different plan from the one you presented/.test(document.getElementById('enDiff').innerText),'a different base plan enrolls and always needs the acknowledgment');
 pbApplyLineup('mh'); S.chosen={tier:'better',lineup:'mh'};
  /* section 11 says what they did (Jesse, 17 Oct) */
 S.chosen={tier:'better'}; S.client.sname='Kristal Stamm'; S.rec=pkSnap('best'); S.rec.by='presented'; actualSeed('best'); S.cfg.actual.afc='Elite'; priceTier('actual');
 var g1=gapSpoken(S.rec,actualSnap()); ok(g1.kind==='same'&&/Affordable Choice level/.test(g1.lowered),'same plan, a level lowered: '+JSON.stringify(g1));
 actualSeed('good'); var g2=gapSpoken(S.rec,actualSnap()); ok(g2.kind==='lower'&&!g2.added,'a lower plan as quoted: '+g2.kind);
 S.cfg.actual.his.ben=10000; S.cfg.actual.his.outp=1500; priceTier('actual'); var g3=gapSpoken(S.rec,actualSnap()); ok(g3.kind==='lowerplus'&&/hospital indemnity/.test(g3.added),'a lower plan with coverage added on top: '+JSON.stringify(g3));
 actualSeed('best'); (S.packages.actual.dropped=S.packages.actual.dropped||[]).push('lbs','lbp'); priceTier('actual'); ok(/living benefits/.test(gapSpoken(S.rec,actualSnap()).missing)&&gapSpokenName('lbp',['lbp','lbs'])==='living benefits for both of you'&&gapSpokenName('lbs',['lbp','lbs'])===''&&gapSpokenName('lbs',['lbs'])==='Kristal’s living benefits','living benefits say whose ("for both of you", "Kristal’s")');
 S.chosen={tier:'better'}; actualSeed('better'); goStep('review'); await w(1800); var rv=document.getElementById('rvFrame').contentDocument; reviewWire(rv,'better');
 var s11=Array.prototype.filter.call(rv.querySelectorAll('[data-tier="below"]'),function(x){ return x.dataset.ppEd; }); ok(s11.length===3&&/speed dial/.test(s11[2].textContent)&&!/own family/.test(rv.body.textContent)&&/When we first spoke/.test(s11[0].textContent),'section 11 is the softer version on screen');
 ok(s11.every(function(x){ return x.dataset.rv!=null; }),'the new lines stay on their own page');
  /* Enroll's plan picker: another level loads that package as built on the Quote (Jesse, 17 Oct; on Enroll since 9 Nov) */
 S.chosen={tier:'better',lineup:'mh'}; delete S.actual; goStep('present'); await w(2500); var nv=presentNav(); presentGo(nv[nv.length-1]); await w(300); document.querySelector('#prNav [data-go="edits"]').click(); await w(500);
 var sel=document.querySelector('#enEditBody [data-act="actbase"]'); sel.value='mh|good'; sel.dispatchEvent(new Event('change')); await w(300);
 ok(S.actual.from==='good'&&Math.abs(tierTotals('actual').mo-tierTotals('good').mo)<0.01&&/Essential/.test(document.querySelector('#enEditBody .pbcol.actual select').selectedOptions[0].textContent),'picking Essential loads the Essential package from the Quote');
 document.querySelector('#enEdit [data-pe="go"]').click(); await w(500); ok(S.step==='enroll'&&chosenTier()==='good'&&enrolledTier()==='actual','enrolling from it makes Essential their plan');
  /* Close: re-send the digital business card (Jesse, 17 Oct) */
 var rvd=document.getElementById('rvFrame').contentDocument; S.agentCard='mycard.example/jesse'; reviewWire(rvd,'better');
 var cbx=rvd.querySelector('.pp-cardbox'); ok(!!rvd.querySelector('.pp-cardsay')&&cbx&&cbx.textContent.indexOf('https:'+'//mycard.example/jesse')>=0&&!!cbx.querySelector('.pp-copy')&&!!cbx.querySelector('.pp-sms'),'the Close re-sends the business card: line, link, Copy and Text them');
 S.agentCard=''; reviewWire(rvd,'better'); ok(!!rvd.querySelector('.pp-cardbox .pp-setup')&&rvd.querySelectorAll('.pp-cardbox').length===1,'no card in Setup: a (set up) link instead, and the box is not duplicated');
  /* care card link (Jesse, 18 Oct): agent from Setup, people, dental, and only doctors ticked in network, in their slots */
 S.client.agent='Jesse Stamm'; S.agentPhone='(443) 895-1832'; S.intake.docs1='Dr. Lopez'; S.intake.docs1who='me'; S.intake.docs1net=true;
 S.intake.docs2='Dr. Kim'; S.intake.docs2who='sp'; S.intake.docs2net=false; S.intake.docs3='Lake Nona Pediatrics'; S.intake.docs3who='kid'; S.intake.docs3net=true;
 var cd=careCardData(); ok(/^[a-z0-9]{6,}$/.test(cd.i)&&careCardData().i===cd.i&&cd.a==='Jesse Stamm'&&cd.p==='4438951832'&&cd.md==='Dr. Lopez'&&cd.kd==='Lake Nona Pediatrics'&&!cd.sd&&cd.n>=1,'the care card carries the agent, people and only in-network doctors: '+JSON.stringify(cd));
 var lk=careCardLink(); ok((lk.indexOf('http:'+'//sandbox.mypoppro.com/tool/card/#c=')===0||lk.indexOf('https:'+'//mypoppro.com/tool/card/#c=')===0)&&lk.indexOf('Lopez')<0,'the details ride after the # (encoded), not in the address the server sees');
 renderReview(); await w(800); ok(/Care card sent/.test(document.getElementById('rvTicks').textContent),'the rail offers the care card (open, text, copy)');
  /* screen 9 talks about the care card (Jesse, 18 Oct) */
 var rv9=document.getElementById('rvFrame').contentDocument; reviewWire(rv9,'better'); var cc=rv9.querySelectorAll('.pp-carecard');
 ok(cc.length===2&&/Client Care Card/.test(cc[0].textContent)&&/Care card sent/.test(cc[1].textContent)&&cc[0].dataset.rv!=null,'screen 9 has the care card line and the agent cue, on its own page');
 ok(reviewTokens('better')['card.doctor']==='Dr. Lopez and Lake Nona Pediatrics','the line names only the in-network doctors: '+reviewTokens('better')['card.doctor']);
  S.intake.who={app:true,spouse:true,kids:true}; S.client.sage='45'; S.intake.kids=[{n:'A',age:'19'},{n:'B',age:'12'}]; ok(careCardData().n===3,'cards count adults: primary + spouse + the 19-year-old, not the 12-year-old ('+careCardData().n+')');
  /* "lowered" is only said when a level was lowered (gut check, 18 Oct) */
 S.rec=pkSnap('best'); S.rec.by='presented'; actualSeed('best'); (S.packages.actual.dropped=S.packages.actual.dropped||[]).push('chas'); priceTier('actual'); S.chosen={tier:'best'};
 var rvx=document.getElementById('rvFrame').contentDocument; reviewWire(rvx,'best'); var sm11=rvx.querySelector('[data-gap="same"]'), c11=sm11.cloneNode(true); c11.querySelectorAll('.pp-off').forEach(function(e){ e.remove(); });
 ok(/left out/.test(c11.textContent)&&!/lowered/.test(c11.textContent),'only a product left out: section 11 does not say levels were lowered ('+c11.textContent.replace(/\s+/g,' ').trim()+')');
  /* gut-check fixes (18 Oct) */
 S.chosen={tier:'better'}; delete S.elected; actualSeed('better'); S.actual.how='presented'; S.elected=actualSnap(); S.elected.locked=1; electedLock(); var el0=JSON.stringify(S.elected.products);
 (S.packages.actual.dropped=S.packages.actual.dropped||[]).push('acc'); priceTier('actual'); goStep('enroll'); await w(300);
 ok(JSON.stringify(S.elected.products)===el0,'carrier edits on the review never rewrite what they chose at Enroll');
 S.chosen={tier:'good'}; renderReview(); await w(600); ok(S.actual.from==='good'&&reviewT()==='actual','a card from a package they are no longer on starts again from the chosen plan');
 S.intake.famcancerP=false; S.intake.famheartP=true; S.intake.famRel={cancerP:['Dad'],heartP:['Mom']}; ok(!/dad/i.test(famRelPhrase())&&/mom/.test(famRelPhrase()),'unticked condition: its Mom/Dad picks drop out ('+famRelPhrase()+')');
 S.chosen={tier:'better'}; renderReview(); await w(1500); var pg9=reviewPages('better').map(function(p){ return p.sc; }), ci=pg9.indexOf('close'); reviewGo(ci); S.rec=pkSnap('better'); reviewGo(ci,true);
 ok((reviewPages('better')[reviewState().pg]||{}).sc==='close','the review stays on the same screen when an optional page disappears');
 var R0=S.rec; S.rec=null; S.recommended='best'; actualSeed('good'); ok(!!reviewTokens('good')['gap.kind'],'older files without a saved recommendation still get the section 11 wording'); S.rec=R0;
  /* pocket reminder on the care card (Jesse, 18 Oct) */
 S.chosen={tier:'better'}; S.rec=pkSnap('best'); S.rec.by='presented'; actualSeed('better'); (S.packages.actual.dropped=S.packages.actual.dropped||[]).push('lbp','lbs'); priceTier('actual'); reviewState().month='November';
 var ccd=careCardData(); ok(ccd.g&&ccd.g.indexOf('lb')>=0&&ccd.rm==='November','the care card carries what is not on the plan yet and the review month: '+JSON.stringify({g:ccd.g,lw:ccd.lw,rm:ccd.rm}));
  /* Direction Rx defaults: ManhattanLife's tracking link and the shared member code (Kyle, 5 Aug; via Health ZONE 18 Oct) */
 var kL=S.agentDrxLink, kC=S.agentDrxCode; S.agentDrxLink=''; S.agentDrxCode=''; ok(drxLink()==='https:'+'//bit.ly/4wf5B7V'&&drxCode()==='4-MEM-26-6','blank Setup: the tracking link and the member code are used');
 S.agentDrxCode='OPT35'; ok(drxCode()==='OPT35','an agent’s own code still wins'); S.agentDrxLink=kL; S.agentDrxCode=kC;
 ok(/30% off/.test(document.getElementById('setupModal').textContent)&&!/35% off/.test(document.getElementById('setupModal').textContent),'Setup says 30%, not 35%');
  /* Review only what they bought (Jesse, 23 Oct): data-product filter on three plan shapes */
 (function(){ var tt=reviewT(), pk=S.packages[tt], orig=JSON.parse(JSON.stringify(pk.products)), fr=document.getElementById('rvFrame');
  var shape=function(keys){ pk.products=orig.map(function(p){ return Object.assign({},p,{monthly:keys.indexOf(p.k)>=0?(+p.monthly||10):0}); }); if(keys.indexOf('dvh')>=0&&!pk.products.some(function(p){ return p.k==='dvh'; })) pk.products.push({k:'dvh',monthly:30,name:'DVH'}); };
  var sc=function(){ return reviewPages(tt).map(function(p){ return p.sc||''; }); }, off=function(sel){ var e=fr.contentDocument.querySelector(sel); return !e||e.classList.contains('pp-prodoff'); };
  shape(['afc','dvh']); var a=sc(); ok(a.indexOf('careguide')>=0&&a.indexOf('dental')>=0&&!off('span[data-product="afc"]')&&reviewTicks().some(function(x){ return x.k==='cg'; }),'products: Affordable Choice + Dental review everything they hold');
  shape(['his']); var b=sc(); ok(b.indexOf('careguide')<0&&b.indexOf('dental')<0&&b.indexOf('telehealth')>=0&&b.indexOf('rx')>=0&&off('span[data-product="afc"]')&&!off('[data-product="afc his acc gap"]')&&!reviewTicks().some(function(x){ return x.k==='cg'; }),'products: Hospital Indemnity only - CareGuide and dental screens skipped, visit counts gone, out-of-network warning kept, telehealth and Rx stay ('+b.join(',')+')');
  shape(['dvh']); var c=sc(); ok(c.indexOf('dental')>=0&&c.indexOf('careguide')<0&&off('[data-product="afc his acc gap"]'),'products: Dental only - dental kept, CareGuide skipped, the fixed-dollar warning dropped');
  pk.products=orig; reviewPages(tt); })();
  /* RxEDO is gone from everything the agent says and the client sees (Jesse, 18 Oct) */
 var rvR=document.getElementById('rvFrame').contentDocument; reviewWire(rvR,'better'); var spoken=Array.prototype.map.call(rvR.querySelectorAll('.say'),function(x){ return x.textContent; }).join(' ');
 ok(!/RxEDO/i.test(spoken)&&/EasyCare2go/.test(spoken),'no RxEDO in anything spoken on the Benefits Review; the prescriptions screen names EasyCare2go');
 ok(reviewTokens('better')['plan.has_afc']==='1','plan.has_afc is set when the plan includes Affordable Choice');
 ok(!AFC_PARTNERS.some(function(p){ return /rxedo/i.test(p.name+p.desc+(p.bullets||[]).join(' ')); })&&/Rx Valet — prescription discount card/.test(afcPartnerLines())&&RXVALET_URL.indexOf('manhattanlife.easycare2go.com/login')>=0,'partner benefits: no RxEDO, and no prescription claim on EasyCare2go — prescriptions are Rx Valet (22 Oct)');
  /* Rx Valet is for every client (22 Oct): no Affordable Choice still hears it; the $50-a-day blocks still follow the AFC figure */
 S.chosen={tier:'better'}; actualSeed('better'); (S.packages.actual.dropped=S.packages.actual.dropped||[]).push('afc'); priceTier('actual');
 var rvA=document.getElementById('rvFrame').contentDocument; reviewWire(rvA,'better');
 var rxv=[].filter.call(rvA.querySelectorAll('.say,.warn,.tip,p,div'),function(e){ return /Rx Valet/.test(e.textContent)&&!e.closest('.pp-off')&&!e.querySelector('div'); });
 var perDay=[].slice.call(rvA.querySelectorAll('[data-needs="plan.rx_per_day"]'));
 ok(rxv.length>0&&!rxv.some(function(e){ return e.closest('[data-needs="plan.has_afc"]'); }),'no Affordable Choice: Rx Valet still shows, ungated');
 reviewPages('better'); var RP=reviewProducts('better'), dlOn=!!(RP.afc||RP.chas||RP.his||RP.hhc), giOn=!!(RP.afc||RP.chas||RP.his||RP.acc);   /* Ancillary-PGBR 1126: no Green Imaging on Home Health Care */
 var vis=function(re){ return [].some.call(rvA.querySelectorAll('[data-product]'),function(e){ return re.test(e.textContent)&&!e.classList.contains('pp-prodoff')&&!(e.parentElement&&e.parentElement.closest('.pp-prodoff')); }); };
 ok(vis(/DirectLabs/)===dlOn&&vis(/Green Imaging/)===giOn,'labs/imaging follow the ManhattanLife chart, not Affordable Choice alone (plan: '+Object.keys(RP).join(',')+'; DirectLabs '+dlOn+', Green Imaging '+giOn+')');
 ok(!reviewTokens('better')['plan.rx_per_day']&&perDay.length===3&&perDay.every(function(e){ return e.classList.contains('pp-off'); }),'…while the three $50-a-day blocks are hidden (rx_per_day='+JSON.stringify(reviewTokens('better')['plan.rx_per_day'])+', blocks='+perDay.length+', off='+perDay.filter(function(e){ return e.classList.contains('pp-off'); }).length+', has_afc='+JSON.stringify(reviewTokens('better')['plan.has_afc'])+')');
 actualSeed('better'); reviewWire(rvA,'better'); ok(perDay.every(function(e){ return !e.classList.contains('pp-off'); }),'with Affordable Choice the $50-a-day blocks show');
  /* prescriptions are never in the premium; they sit under the total with the Rx benefit taken off (Jesse, 19 Oct) */
 await benLoadSafe('afc'); var keepM=S.intake.medList; var m0=tierTotals('better').mo;
 S.intake.medList=[{name:'Eliquis',disc:300,forP:true}]; compute(); await w(200);
 var R1=rxPlan('better'); ok(Math.abs(tierTotals('better').mo-m0)<0.01,'adding a $300/mo prescription leaves the Monthly premium unchanged');
 ok(R1.afc&&R1.yr===3600&&R1.covered===R1.cap&&R1.pay===3600-R1.cap,'over the annual max: they pay the difference ('+JSON.stringify(R1)+')');
 ok(tierTrue('better').extra>=R1.payMo-0.01,'true cost still counts what prescriptions cost them after the benefit');
 S.intake.medList=[{name:'A',disc:4,forP:true},{name:'B',disc:11,forP:true}]; compute(); var R15=rxPlan('better'); ok(R15.yr===180&&R15.pay===0,'$4 + $11 a month = $180 a year, under the max: fully covered');
 S.intake.medList=[{name:'Metformin',disc:9,forP:true}]; compute(); await w(200); ok(rxPlan('better').pay===0&&/Covered by the plan/.test(rxLineHTML('better')),'cheap prescriptions: covered by the Rx benefit');
 S.intake.medList=keepM; compute();
  /* staying current: a step change checks the publish time; nothing happens when it hasn't changed */
 ok(typeof ppUpdateCheck==='function'&&PP_VER.at>0,'the update check knows this copy’s publish time');
 PP_VER.last=0; var before=location.href; ppUpdateCheck(); await w(1500); ok(location.href===before,'no newer version: no reload');
  /* underwriting watch (Jesse, 20 Oct): pregnancy -> "Consider a non-ManhattanLife plan"; over build -> red box */
 S=blankState(); applySuiteClient({first:'Preg',last:'Test',state:'FL',age:'30',dob:'01/01/1996',kids:[],health:{pregnant:'Yes'}}); goStep('intake'); await w(400);
 var mn=document.getElementById('matNote'); ok(document.getElementById('in_maternity_p').checked&&mn&&mn.style.display!=='none'&&/ManhattanLife unlikely for this household/.test(mn.textContent)&&/All household applicants will be declined/.test(mn.textContent),'pregnant on the call: Needs maternity ticked and "Consider a non-ManhattanLife plan" shows');
 document.getElementById('in_maternity_p').checked=false; document.getElementById('in_maternity_p').dispatchEvent(new Event('change')); await w(100); ok(mn.style.display==='none','unticked: the line goes');
 var ps=document.getElementById('in_psex'); ps.value=ps.options[1].value; ps.dispatchEvent(new Event('change')); var ph=document.getElementById('in_pheight'); ph.value=ph.options[Math.floor(ph.options.length/2)].value; ph.dispatchEvent(new Event('change'));
 var pw=document.getElementById('in_pweight'); pw.value='480'; pw.dispatchEvent(new Event('input')); await w(150);
 var uw=document.getElementById('uwWatch'); ok(uw.style.display!=='none'&&/build chart/.test(uw.textContent),'over the build chart: the red underwriting box shows under Anything else ('+uw.textContent.slice(0,90)+')');
 pw.value='150'; pw.dispatchEvent(new Event('input')); await w(150); ok(uw.style.display==='none','within build: no box');
 /* ManhattanLife medication check (sandbox, 21 Oct): drug -> what's it for -> red / check with underwriting */
 S.intake.conds=[]; S.intake.medList=[{name:'Copaxone',forP:true},{name:'Prednisone',forP:true},{name:'Insulin glargine (Lantus)',forP:true},{name:'Atorvastatin (Lipitor)',forP:true}]; renderMeds(); await w(150);
 var af=document.getElementById('afcFlags'); ok(af&&af.querySelectorAll('.afcflag.ask').length===3,'three listed drugs ask what they are for, atorvastatin does not ('+(af?af.querySelectorAll('.afcflag').length:'none')+')');
 ok(/decline list when it’s for <b>Parkinson’s, multiple sclerosis/.test(af.innerHTML),'Copaxone asks about Parkinson’s / MS / ALS / epilepsy');
 ok(document.querySelectorAll('#medList .mname.afcwarn').length===3,'the three med boxes go amber');
 af.querySelector('[data-afc="0"][data-v="y"]').click(); await w(150);
 ok(af.querySelector('.afcflag.bad')&&/don’t submit to ManhattanLife/.test(af.textContent),'Yes: red, don’t submit');
 ok((S.intake.conds||[]).some(function(c){ return c.name==="Parkinson's / MS / ALS / epilepsy"; }),'Yes adds the condition to the Intake');
 ok(document.querySelectorAll('#medList .mname.afcbad').length===1,'Copaxone box goes red');
 document.getElementById('afcFlags').querySelector('[data-afc="1"][data-v="n"]').click(); await w(150); af=document.getElementById('afcFlags');
 ok(/Prednisone<\\/b> is on ManhattanLife’s decline list when it’s for ongoing treatment/.test(af.innerHTML)&&/check with underwriting/.test(af.textContent)&&/short steroid burst/.test(af.textContent),'No: amber, check with underwriting, with the short-course note');
 af.querySelector('[data-afc="2"][data-v="g"]').click(); await w(150); af=document.getElementById('afcFlags');
 ok(/gestational diabetes — ManhattanLife postpones/.test(af.textContent),'Insulin: gestational only gets the postpone rule');
 S.intake.medList.push({name:'Enbrel',forP:true}); S.intake.conds.push({name:'Rheumatoid arthritis',forP:true}); renderMeds(); await w(150); af=document.getElementById('afcFlags');
 ok(af.innerHTML.indexOf('Enbrel</b> for rheumatoid arthritis (on the Intake)')>=0,'a listed condition already on the Intake answers it');
 goStep('intake'); await w(150);
 document.querySelector('[data-afcinfo]').click(); await w(150); var dr=document.getElementById('uwDrawer'); ok(dr.classList.contains('open')&&[].filter.call(dr.querySelectorAll('.uwrow .tag'),function(t){ return t.textContent==='Medication'; }).length===71,'ⓘ opens the full list of 71');
 ok(dr.querySelectorAll('.uwrow.hit').length>=3,'the client’s drugs sit at the top, highlighted');
 var us=document.getElementById('uwSearch'); us.value='restless'; us.dispatchEvent(new Event('input')); await w(50); ok(dr.querySelectorAll('.uwrow').length===2,'search finds Requip and Mirapex by "restless"');
 us.value='zzzz'; us.dispatchEvent(new Event('input')); await w(50); ok(/Not on ManhattanLife’s list/.test(dr.textContent),'no match says not on the list');
 dr.querySelector('[data-uwx]').click(); await w(50); ok(!dr.classList.contains('open'),'× closes it');
 S.intake.medList=[]; S.intake.conds=[]; renderMeds(); await w(100);
 /* ManhattanLife condition check (sandbox, 21 Oct) */
 S.intake.medList=[]; S.intake.conds=[{name:'Heart attack',forP:true},{name:'High blood pressure',forP:true},{name:'COPD',forP:true},{name:'Depression',forP:true},{name:'Crohn’s disease',forP:true}]; renderMeds(); await w(150);
 var cf=document.getElementById('afcCondFlags'); ok(cf&&cf.querySelectorAll('.afcflag.ask').length===4,'four listed conditions ask their question, depression does not ('+(cf?cf.querySelectorAll('.afcflag').length:'none')+')');
 ok(/more than one heart attack, or the first one before age 45/.test(cf.textContent),'heart attack asks the guide’s own qualifier');
 cf.querySelector('[data-afcc="0"][data-v="n"]').click(); await w(120); cf=document.getElementById('afcCondFlags');
 ok(/coronary artery disease, angina, a stent/.test(cf.textContent)&&/check with underwriting/.test(cf.textContent),'one heart attack after 45: amber, names what still declines');
 cf.querySelector('[data-afcc="1"][data-v="y"]').click(); await w(120); cf=document.getElementById('afcCondFlags');
 ok(/✓/.test(cf.textContent)&&/Meets the high-blood-pressure rule/.test(cf.textContent),'blood pressure within the rule: green');
 cf.querySelector('[data-afcc="2"][data-v="y"]').click(); await w(120); cf=document.getElementById('afcCondFlags');
 ok(cf.querySelector('.afcflag.bad')&&/COPD/.test(cf.querySelector('.afcflag.bad').textContent),'COPD in the last 5 years: red');
 ok(/Crohn’s disease — ManhattanLife: Diagnosed or treated in the last 5 years/.test(cf.textContent),'a typed condition matches the guide by name');
 ok(document.querySelectorAll('#condList .cname.afcbad').length===1,'the COPD row turns red');
  goStep('intake'); await w(120);
 document.querySelector('[data-afcinfo]').click(); await w(150); var us2=document.getElementById('uwSearch'); us2.value='heart attack'; us2.dispatchEvent(new Event('input')); await w(50);
 ok(document.getElementById('uwDrawer').textContent.indexOf('Heart Attack/STEMI/NSTEMI')>=0,'the ⓘ list searches conditions too');
 document.querySelector('#uwDrawer [data-uwx]').click(); await w(50);
 S.intake.conds=[]; renderMeds(); await w(80);
 /* Jesse, 21 Oct: conditions unticked in the call come out of "Anything else I should know" too; typed notes stay */
 S.intake.routeNote='Prefers mornings';
 applySuiteClient({conds:[{name:'Lupus'}],condLines:{primary:['Lupus (2023)']},health:{}},true);
 ok(S.intake.routeNote.indexOf('PRIMARY: Lupus (2023)')>=0&&/Prefers mornings/.test(S.intake.routeNote),'a ticked condition writes its line');
 applySuiteClient({conds:[],condLines:{primary:[]},health:{}},true);
 ok(!/From the discovery call|PRIMARY:/.test(S.intake.routeNote)&&S.intake.routeNote==='Prefers mornings','unticking the last one takes the block out and keeps what was typed: '+JSON.stringify(S.intake.routeNote));
 S.intake.routeNote=''; S.intake.conds=[];
 S.intake.diabetic=false; S.intake.majorcond=true; S.intake.byCall={};
 applySuiteClient({conds:[{name:'Diabetes'}],health:{}},true); ok(S.intake.diabetic===true,'Diabetes in the call ticks Diabetic');
 applySuiteClient({conds:[],health:{}},true); ok(S.intake.diabetic===false&&S.intake.majorcond===true,'taken off in the call unticks it; a box ticked by hand stays');
 S.intake.majorcond=false; S.intake.conds=[];
 (function(){ var keep=JSON.parse(JSON.stringify(S.cfg||{})); S.client.state=S.client.state||'FL'; S.client.page=S.client.page||40; effCfg('better').his={ben:2000,amb:1,outp:1500}; autoPriceTiers();
   var p=(S.packages.better.products||[]).filter(function(x){ return x.k==='his'; })[0];
   ok(p&&p.name.indexOf('HI Select $2,000 + Outpatient $1,500')>=0,'the exported HI Select name follows the benefit chosen: '+(p&&p.name)); S.cfg=keep; autoPriceTiers(); })();
 /* Jesse, 21 Oct: care a doctor recommended, not done yet - from the call, flagged with ManhattanLife's rule */
 S.intake.pendP=''; S.intake.pendS='';
 applySuiteClient({health:{pendingCare:'Surgery or procedure recommended',pendingWhat:'knee replacement'}},true); goStep('intake'); await w(150);
 var pn=document.getElementById('pendNote'); ok(document.getElementById('in_pend_p').value==='Surgery or procedure recommended'&&pn.style.display!=='none'&&/knee replacement/.test(pn.textContent)&&/uninsurable/.test(pn.textContent)&&document.querySelector('.pendwrap').classList.contains('bad'),'a recommended surgery from the call: the Intake box is set and it flags red with what it is');
 ok((S.intake.notes||'').indexOf('Recommended, not done yet (applicant): Surgery or procedure recommended — knee replacement')>=0,'…and it is in the notes');
 var ps=document.getElementById('in_pend_p'); ps.value='Tests or results pending'; ps.dispatchEvent(new Event('change')); await w(80);
 ok(document.querySelector('.pendwrap').classList.contains('warn')&&/postpones/.test(pn.textContent),'tests pending: amber, postponed');
 ok(/connect with your mentor/.test(pn.textContent)&&!!pn.querySelector('b.mentornote'),'the mentor note shows, in bold');
 ps.value='No'; ps.dispatchEvent(new Event('change')); await w(80); ok(pn.style.display==='none','No: nothing shows');
 S.intake.pendP=''; S.intake.notes='';
 /* Enrollment text (Jesse, 22 Oct): recap + card, with real blank lines between paragraphs */
 await (async function(){ var keep=JSON.parse(JSON.stringify(S)); try{
   S=blankState(); S.client.pname='Joel Richardson'; S.client.agent='Jesse Stamm'; S.client.state='TX'; S.client.zip='77095'; S.client.page='57'; S.intake.phone='(281) 409-8523'; S.agentCard='https://myagentisverified.com/BusinessCard/jessestamm';
   fill(); recommendBundles(); autoPriceTiers(); chooseTier('better'); await w(50);
   var tx=enrollTextPlain('better'), paras=tx.split(String.fromCharCode(10,10));
   ok(/^Hi Joel, it’s Jesse\./.test(tx)&&tx.indexOf('✅ Affordable Choice (your core health plan)')>=0&&tx.indexOf('BusinessCard/jessestamm')>=0&&/Your new coverage!/.test(tx),'the enrollment text: greeting, ✅ recap, the email’s subject, the card link');
   ok(paras.length>=5&&paras.every(function(x){ return x.trim().length; }),'paragraphs are separated by a blank line ('+paras.length+')');
   goStep('enroll'); await w(400); var bs=document.querySelectorAll('[data-entext]'); ok(bs.length===2&&/Text client recap/.test(bs[0].textContent)&&/Copy client recap to text/.test(bs[1].textContent),'Enroll has the two recap buttons ('+bs.length+')');
   var ee=enrollEmail(); ok(ee.body.indexOf('Rx Valet')>=0&&ee.body.indexOf('myrxvalet.com')<0&&ee.body.indexOf('EasyCare2go login (Group ID mlins2023)')>=0,'the enrollment email names Rx Valet for prescriptions; EasyCare2go no longer claims Rx');
   ok(tx.indexOf('💊 Plus Rx Valet prescription discounts, in your EasyCare2go login (Group ID mlins2023)')>=0&&tx.indexOf('myrxvalet')<0,'the recap text lists Rx Valet');
   ok(AFC_PARTNERS.some(function(p){ return p.name==='Rx Valet'; })&&/Rx Valet/.test(renderAfcPartnersHTML(false)||'Rx Valet'),'Rx Valet is a card in the partner benefits panel');
   ok(REVIEW_TICKS.some(function(x){ return x.k==='rxv'&&/manhattanlife.easycare2go.com.login/.test(x.sms('Joel'))&&!/myrxvalet/.test(x.sms('Joel')); }),'the Benefits Review checklist can text Rx Valet');
   var wrap=textFromHTML(postTextHTML('better')); ok(wrap.split(String.fromCharCode(10,10)).length>=4,'the wrap-up text copies with its blank lines too');
 }catch(e){ fails.push('enrollment text block threw: '+e.message); } S=keep; fill(); })();
 /* Triad flow (sandbox, Jesse 22 Oct): a Cigna PPO package gets its own Present, Enroll and Benefits Review */
 await (async function(){ var keep=JSON.parse(JSON.stringify(S)), errs=[], onErr=function(e){ errs.push(e.message); }; window.addEventListener('error',onErr); try{
   S=blankState(); S.client.pname='Tara Test'; S.client.state='TX'; S.client.zip='77095'; S.client.page='45'; S.intake.email='tara@example.com'; S.intake.docs1='Dr. Patel'; S.intake.medList=[{name:'Lisinopril',forP:true}];
   fill(); recommendBundles(); autoPriceTiers(); var c=effCfg('best'); c.base='triad'; c.triadPlan='2500'; c.his={ben:3000,amb:1,outp:1000}; autoPriceTiers(); chooseTier('best'); await benLoadSafe('triad'); await w(50); ok(!document.getElementById('nmhModal').classList.contains('open'),'choosing the Cigna package doesn’t pop the old “present it in your own words” note');
   ok(triadFlowOn('best')&&popIsMajor('best'),'a Cigna base on the sandbox turns the Triad flow on');
   presentOpen(); await w(200); var ph=document.getElementById('presentHost').textContent;
   /* 24 Nov: the warm-up (open, where we are, their reason, the anchor) now comes first - read the whole script */
   var allPr=ph; for(var k=0;k<25;k++){ var nx0=document.querySelector('#presentHost .trd-nav .next'); if(!nx0) break; nx0.click(); await w(40); allPr+=document.getElementById('presentHost').textContent; } S.triad.prpg=0; renderPresent(); await w(40);
   ok(/^1\. Open/.test((document.querySelector('#presentHost .trd-chips button')||{}).textContent||'')&&/Their reason/.test(allPr),'Cigna opens with the warm-up: Open, then their reason');
   ok(/Triad-Cigna 2500/.test(ph)&&/Cigna is the network/.test(allPr)&&!document.getElementById('prFrame'),'Present shows the Triad presentation, not the ManhattanLife script');
   ok(triadDedNum('best')===2500&&String(triadVal('best',/^Calendar-year deductible/)).indexOf('$2,500/individual')===0,'…with the 2500 plan’s own deductible from the SBC');
   /* 19 Nov: Amaze rides with every Cigna package and has its own page before the busters - walk to the busters page by name */
   var sawAmaze=false; for(var i=0;i<20;i++){ var cur=document.getElementById('presentHost').textContent; if(/Everyday care — Amaze/.test(cur)&&/we include Amaze/.test(cur)&&/1,100 medications/.test(cur)) sawAmaze=true; if(/what we call a deductible buster/.test(cur)) break; var nx=document.querySelector('#presentHost .trd-nav .next'); if(nx) nx.click(); await w(60); }
   ok(sawAmaze,'a Cigna package presents Amaze on its own Everyday care page');
   /* 24 Nov (Jesse): page names, the price overview, the deductible buster */
   var chips=Array.prototype.map.call(document.querySelectorAll('#presentHost .trd-chips button'),function(b){ return b.textContent.replace(/^\\d+\\.\\s*/,''); });
   ok(chips.indexOf('Your deductible buster')>0&&chips.indexOf('Price overview')>chips.indexOf('Your deductible buster')&&chips.indexOf('The price, honestly')<0,'Cigna: deductible buster, then Price overview (not "The price, honestly"): '+chips.join(' | '));
   ok(/From day one you have/.test(allPr)&&!/copayment\\/visit/.test(allPr),'Cigna: "From day one you have", copays read cleanly');
   ph=document.getElementById('presentHost').textContent; ok(/HI Select|Hospital Indemnity/.test(ph)&&/enough to cover the whole/.test(ph),'the deductible-buster page explains HI Select against the deductible: '+ph.slice(ph.indexOf('busters'),ph.indexOf('busters')+90));
   goStep('enroll'); await w(200); var eb=document.getElementById('enTriad');
   ok(eb&&eb.style.display!=='none'&&/EIN/.test(eb.textContent)&&/by [A-Z][a-z]+ 15/.test(eb.textContent)&&/signed by [A-Z][a-z]+ 25/.test(eb.textContent)&&document.getElementById('enScriptEnd').style.display==='none','Enroll shows the Triad steps (EIN, by the 15th, by the 25th) and hides the ManhattanLife wrap-up');
   var rate=eb&&eb.querySelector('[data-trdf="rate"]'); if(!rate){ fails.push('DIAG enroll: chosen='+chosenTier()+' on='+triadFlowOn(chosenTier())+' display='+(eb&&eb.style.display)+' html='+(eb?eb.innerHTML.length:'none')+' step='+S.step); rate=document.createElement('input'); }
   rate.value=String(Math.round(triadPremium('best')+250)); rate.dispatchEvent(new Event('input')); await w(50);
   ok((document.getElementById('trdRateNote')||{textContent:''}).textContent.indexOf('Outside the ±$100 range')>=0,'an approved rate outside the range warns before they sign');
   goStep('review'); await w(200); var rv=document.getElementById('reviewHost').textContent;
   ok(/Your card/.test(rv)&&/Precertification/.test(rv)&&!/This Benefits Review is the ManhattanLife call/.test(rv),'Benefits Review runs the Triad review');
   S.triad.rate=''; ok(triadWideRange('best')&&/further on the 2500 plan/.test(triadRateNote()),'the 2500 plan’s rate range says it can move further');
   ok(/Minimum Essential Coverage/.test(allPr),'Present says it is Minimum Essential Coverage');
   var chipsT=[].map.call(document.querySelectorAll('#presentHost .trd-chips button'),function(b){ return b.textContent; }).join('|'); ok(prLbMo('best')>0||!/Living benefits/.test(chipsT),'no living benefits page when the package has none (Jesse, 24 Nov)');
   anchorSetTo('aca'); renderPresent(); var c1=document.querySelector('#presentHost .trd-chips').textContent; ok(/Anchor: (the marketplace|what they pay today)/.test(c1),'the Cigna script has an anchor step: '+c1.slice(0,120));
   var em=triadEmail('best'); ok(/Triad-Cigna PPO 2500/.test(em.body)&&em.body.indexOf('186pV59ok')<0&&em.body.indexOf('1HT8SuqRo1UFiaMYcZRMpD')>=0&&/precertified/.test(em.body)&&/844-257-1955/.test(em.body)&&/Securest Benefits/.test(em.body)&&em.to==='tara@example.com','the email carries the 2500 plan summary link, the formulary and precertification');
   /* Jesse, 7 Dec: the review and email are built from his Triad page, sent as the agent's own, and say what the plan will send them */
   S.client.agent='Sam Agent'; S.agency='Agent Co'; S.agentPhone='555-0100'; S.agentEmail='sam@example.com'; S.agentTriadBen=''; S.triad.eff='01/01/2027'; S.triad.member='TRD123';
   em=triadEmail('best'); var tx=triadText('best');
   ok(/I’ve got your back/.test(em.body)&&/WHAT YOU’LL HEAR FROM THE PLAN/.test(em.body)&&/no password/.test(em.body)&&/tara@example.com/.test(em.body)&&!/Acuity/.test(em.body),'Triad email: from the agent, says Securest will be in touch and how to sign in (no password, their enrollment email)');
   ok(/50% less/.test(em.body)&&/\\$2,500/.test(em.body)&&/coupons stop working/.test(em.body)&&/covered from day one/.test(em.body)&&/Friday, January 1, 2027/.test(em.body)&&/TRD123/.test(em.body),'Triad email: the one rule, coupons, pre-existing day one, the start date and member ID');
   ok(/Sam Agent\\nAgent Co\\n555-0100\\nsam@example.com$/.test(em.body)&&em.body.indexOf('443-895-1832')<0&&em.body.indexOf('optimumprotects.com/triadcigna')<0&&!/HOW TO USE YOUR PLAN/.test(em.body),'Triad email: signed from the agent’s Setup; none of Jesse’s numbers or pages, and no page link without one in Setup');
   S.agentTriadBen='agentsite.com/triad'; ok(/HOW TO USE YOUR PLAN[^\\n]*\\nhttps:\\/\\/agentsite.com\\/triad/.test(triadEmail('best').body),'Triad email: the agent’s own page goes in when Setup has one');
   ok(/Your Triad-Cigna plan starts January 1 — how to use it/.test(em.su)&&/Sam/.test(tx)&&/approved/.test(tx)&&/January 1/.test(tx)&&/approved first/.test(tx),'Triad subject and text carry the start date: '+em.su+' | '+tx);
   S.triad.eff='12/01/2026'; ok(/Acuity, 1-888-932-4365/.test(triadEmail('best').body)&&!/Securest/.test(triadEmail('best').body),'Triad: a December 2026 start still names Acuity (Securest from 1 Jan 2027)'); S.triad.eff='01/01/2027';
   S.triad.rvpg=0; renderReview(); await w(100); var rvAll='', nchip=document.querySelectorAll('#reviewHost .trd-chips button').length; for(var q=0;q<nchip;q++){ S.triad.rvpg=q; renderReview(); await w(30); rvAll+=document.getElementById('reviewHost').textContent; }
   ok(nchip===10&&/Cigna is the network, not the insurer/.test(rvAll)&&/no password/.test(rvAll)&&/have you got the approval yet/.test(rvAll)&&/do you take the Cigna PPO network/.test(rvAll)&&/Send it in writing/.test(rvAll)&&!!document.getElementById('trdText'),'Triad review: ten screens from the page, ending in the email and the text ('+nchip+')');
   ok(/Hospital Indemnity|HI Select/.test(rvAll)&&/only when they file/.test(rvAll),'Triad review: the busters and how they claim');

   /* Jesse, 7 Dec: the same confirmation panel as ManhattanLife's on top - it locks reality into the file */
   S.review={}; S.triad.signed='12/20/2026'; S.triad.eff='01/01/2027'; S.triad.member='TRD123'; renderReview(); await w(150);
   ok(!!document.getElementById('rv_appr')&&!!document.getElementById('rv_member')&&S.review.eff==='2027-01-01'&&S.review.member==='TRD123'&&S.review.appr==='as','Triad review: the confirmation panel is on top, filled from Enroll (approved, effective date, member ID)');
   var setv=function(id,v){ var el=document.getElementById(id); el.value=v; el.dispatchEvent(new Event('change')); };
   setv('rv_prem','612.40'); await w(60); setv('rv_draft','2027-01-05'); await w(60); setv('rv_member','TRD999'); await w(80);
   ok(S.review.prem===612.4&&S.review.draft==='2027-01-05'&&S.triad.member==='TRD999'&&JSON.parse(JSON.stringify(S)).review.prem===612.4,'Triad review: premium, draft date and member ID lock into the client file (and Enroll sees the member ID)');
   ok(/Your monthly premium is .612.40, drafted on January 5, 2027/.test(triadEmail('best').body)&&/TRD999/.test(triadEmail('best').body),'Triad email carries the locked-in premium, draft date and member ID');
   var am=approvedMsgs(), ap=document.getElementById('rvApproved');
   ok(ap&&ap.style.display!=='none'&&/Triad-Cigna/.test(am.body)&&!/ManhattanLife has approved/.test(am.body)&&/Securest/.test(am.body)&&/612.40/.test(am.body)&&/Sam Agent/.test(am.body)&&/approved/.test(am.sms),'Triad: the approval text and email, from the agent, about Triad-Cigna (not ManhattanLife)');
   ok(actualOn()&&S.actual.from==='best'&&(document.getElementById('rvActual')||{}).innerHTML.length>0,'Triad: what they actually have is seeded and shown');
   S.agentTriadBen=''; S.review.link=''; renderReview(); await w(100);
   ok(/no Triad-Cigna page yet/.test(document.getElementById('reviewHost').textContent)&&!/HOW TO USE YOUR PLAN/.test(triadEmail('best').body),'no Triad page of their own and no shared one: the panel says so');
   TRIAD_BEN_DEFAULT='https://shared.example.com/triad'; ok(/HOW TO USE YOUR PLAN[^]*shared.example.com.triad/.test(triadEmail('best').body),'the shared Triad page fills in when the agent has none'); TRIAD_BEN_DEFAULT='';
   }catch(e){ fails.push('Triad block threw: '+e.message); }
   window.removeEventListener('error',onErr); ok(!errs.length,'no errors walking the Triad flow: '+errs.join(' | '));
   S=keep; fill(); })();
 /* Bright Life Benefits Review (Jesse, 7 Dec): built from his Bright Life page, the agent's own email and text */
 await (async function(){ var keep=JSON.parse(JSON.stringify(S)), errs=[], onErr=function(e){ errs.push(e.message); }; window.addEventListener('error',onErr); try{
   S=blankState(); S.client.pname='Bree Test'; S.client.state='TX'; S.client.zip='77095'; S.client.page='45'; S.intake.email='bree@example.com'; S.intake.phone='555-0199';
   S.client.agent='Sam Agent'; S.agency='Agent Co'; S.agentPhone='555-0100'; S.agentEmail='sam@example.com';
   fill(); recommendBundles(); autoPriceTiers(); var c=effCfg('best'); c.base='brightlife'; c.blPlan='PPO 1250'; c.his={ben:3000,amb:1,outp:0}; autoPriceTiers(); chooseTier('best'); await w(80);
   ok(blFlowOn('best')&&!triadFlowOn('best'),'a Bright Life base turns the Bright Life review on');
   var d=new Date(); d.setDate(d.getDate()+40); var fut=(d.getMonth()+1)+'/'+d.getDate()+'/'+d.getFullYear(); S.triad.bl_eff=fut; S.triad.bl_member='BL555';
   goStep('review'); await w(200); var rv=document.getElementById('reviewHost').textContent;
   ok(!/This Benefits Review is the ManhattanLife call/.test(rv)&&/The job keeps it/.test(rv)&&/can still decline/.test(rv),'Benefits Review runs the Bright Life review, and warns it isn’t final yet');
   S.review={}; S.triad.bl_accepted='12/05/2026'; S.triad.bl_eff=fut; renderReview(); await w(150);
   ok(!!document.getElementById('rv_member')&&S.review.member==='BL555'&&S.review.appr==='as'&&!!S.review.eff,'Bright Life review: the confirmation panel on top, filled from Enroll');
   document.getElementById('rv_draft').value='2027-01-15'; document.getElementById('rv_draft').dispatchEvent(new Event('change')); await w(80);
   /* Jesse, 7 Dec (01/01/0020): a date box changes on every year digit - a half-typed year is never saved and the panel is never redrawn under the agent */
   var effEl=document.getElementById('rv_eff'), seen=[]; ['0002-01-01','0020-01-01','0202-01-01','2027-01-01'].forEach(function(v){ effEl.value=v; effEl.dispatchEvent(new Event('input')); effEl.dispatchEvent(new Event('change')); seen.push(S.review.eff); }); await w(80);
   ok(document.getElementById('rv_eff')===effEl&&S.review.eff==='2027-01-01'&&seen.slice(0,3).every(function(x){ return !/^0/.test(x||''); })&&S.triad.bl_eff==='1/1/2027','typing a year digit by digit: no 0002/0020 saved, the same box stays, Enroll gets 1/1/2027 ('+seen.join(',')+')');
   var keepR=JSON.parse(JSON.stringify(S.review)), keepB=S.triad.bl_eff; S.review.eff='0020-01-01'; S.review.draft='0002-12-08'; S.triad.bl_eff='1/1/0020'; renderReview(); await w(80);
   ok(S.review.eff===''&&S.review.draft===''&&document.getElementById('rv_eff').value==='','a file saved with a half-typed date opens blank, not 1920 or 0020'); S.review=keepR; S.triad.bl_eff=keepB; renderReview(); await w(80);
   var am=approvedMsgs(); ok(/Bright Life has accepted/.test(am.body)&&/Wellness Hub/.test(am.body)&&/can still review/.test(am.body)&&/drafted on January 15, 2027/.test(am.body)&&/Bright Life accepted you/.test(am.sms),'Bright Life: the acceptance text and email, with the draft date and the not-final note');
   ok(/no Bright Life page yet/.test(document.getElementById('reviewHost').textContent),'no Bright Life page: the panel says so');
   ok(!/Custom draft date/.test(document.getElementById('rv_warn').textContent),'Bright Life: drafting on the 15th is not flagged as a custom draft date');
   var all='', n=document.querySelectorAll('#reviewHost .trd-chips button').length; for(var q=0;q<n;q++){ S.triad.blrvpg=q; renderReview(); await w(30); all+=document.getElementById('reviewHost').textContent; }
   ok(n===12&&/within 3 days of your start date/.test(all)&&/Sleep studies/.test(all)&&/Wellness Associate/.test(all)&&/\\$40 an hour/.test(all)&&/15th/.test(all)&&/Health Risk Assessment/.test(all)&&/940-548-3362/.test(all)&&/elective surgery has a 90-day waiting period/.test(all)&&/generics only/.test(all)&&/preventive or diagnostic/.test(all)&&!!document.getElementById('trdText'),'Bright Life review: twelve screens, first-3-days and the approval list included, from the page ('+n+')');
   var em=blEmail('best'), tx=blText('best');
   ok(/YOUR FIRST 3 DAYS/.test(em.body)&&/I-9 and W-4/.test(em.body)&&/Sleep studies/.test(em.body)&&/by 50% or deny/.test(em.body)&&!/enrollfirst|mvpbackoffice|reps.enrollible|quoting-plaform|recruiter-support/.test(em.body),'Bright Life email: first 3 days, the approval list, no agent-only links');
   ok(em.to==='bree@example.com'&&/I’ve got your back/.test(em.body)&&/WHAT YOU’LL HEAR FROM BRIGHT LIFE/.test(em.body)&&/Employee Wellness Hub login, the day before you start/.test(em.body)&&/10–14 days/.test(em.body)&&/can still review an enrollment/.test(em.body),'Bright Life email: from the agent, says what Bright Life will send, and that it isn’t final yet');
   ok(/employeewellnesshub.app\\/login/.test(em.body)&&/Marpai/.test(em.body)&&/844-500-8729/.test(em.body)&&/90-day waiting period/.test(em.body)&&/generics only/.test(em.body)&&em.body.indexOf('1VtGNyRsbswC0oJdndeLECNq7T5LuyFbi')>=0&&em.body.indexOf('1zruCZ9hyPuyehopdAlwAvhEZxYxe_oY9')>=0&&/Support Hub/.test(em.body),'Bright Life email: Hub, Marpai, the rule, the PPO 1250 wait, its summary and the generics list, the Support Hub');
   ok(/Sam Agent\\nAgent Co\\n555-0100\\nsam@example.com$/.test(em.body)&&em.body.indexOf('443-895-1832')<0&&em.body.indexOf('optimumprotects.com/brightlife')<0,'Bright Life email: signed from the agent’s Setup, none of Jesse’s numbers or pages');
   ok(/the day you’re admitted/.test(em.body)&&!/they’re/.test(em.body),'Bright Life email: the buster lines speak to the client (you’re, not they’re)');
   ok(/Welcome to Bright Life — your plan starts /.test(em.su)&&/Sam/.test(tx)&&/Welcome to Bright Life/.test(tx)&&/940-548-3362/.test(tx),'Bright Life subject and text: '+em.su+' | '+tx);
   var p=new Date(); p.setDate(p.getDate()-1); S.triad.bl_eff=(p.getMonth()+1)+'/'+p.getDate()+'/'+p.getFullYear(); ok(!/can still review/.test(blEmail('best').body),'past the 3-day line, the email drops the not-final note');
   c.blPlan='MM 5300'; autoPriceTiers(); em=blEmail('best'); ok(!/90-day waiting/.test(em.body)&&!/generics only/.test(em.body)&&em.body.indexOf('1Vaz5x6HkSRL-SwTGVSPKAhcyF87BJr0n')>=0&&em.body.indexOf('1kdb3DWCDzN7xQ6Bxq_MH4_pH6lbhn8SX')>=0,'MM 5300: no 90-day wait, no generics-only, the Major Medical drug list and its own summary');
   }catch(e){ fails.push('Bright Life block threw: '+e.message); }
   window.removeEventListener('error',onErr); ok(!errs.length,'no errors walking the Bright Life review: '+errs.join(' | '));
   S=keep; fill(); })();
 /* Amerus Benefits Review (Jesse, 9 Dec): built from his Amerus page, the agent's own email and text, his page never linked */
 await (async function(){ var keep=JSON.parse(JSON.stringify(S)), errs=[], onErr=function(e){ errs.push(e.message); }; window.addEventListener('error',onErr); try{
   S=blankState(); S.client.pname='Andy Test'; S.client.state='TX'; S.client.zip='77095'; S.client.page='45'; S.intake.email='andy@example.com'; S.intake.phone='555-0199';
   S.client.agent='Sam Agent'; S.agency='Agent Co'; S.agentPhone='555-0100'; S.agentEmail='sam@example.com';
   fill(); recommendBundles(); autoPriceTiers(); var c=effCfg('best'); c.base='amerus'; c.his={ben:5000,amb:1,outp:0}; autoPriceTiers(); chooseTier('best'); await w(80);
   ok(amFlowOn('best')&&!blFlowOn('best')&&!triadFlowOn('best')&&reviewKind('best')==='am','an Amerus base turns the Amerus review on');
   goStep('review'); await w(200); var rv=document.getElementById('reviewHost').textContent;
   ok(!/This Benefits Review is the ManhattanLife call/.test(rv)&&/Before you dial/.test(rv)&&!!document.getElementById('rv_member')&&/no Amerus page yet/.test(rv),'Benefits Review runs the Amerus review, with the panel on top and no Amerus page yet');
   var effEl=document.getElementById('rv_eff'); effEl.value='2027-01-01'; effEl.dispatchEvent(new Event('change')); document.getElementById('rv_member').value='AM777'; document.getElementById('rv_member').dispatchEvent(new Event('change'));
   document.getElementById('rv_appr').value='as'; document.getElementById('rv_appr').dispatchEvent(new Event('change')); await w(80);
   ok(S.review.eff==='2027-01-01'&&S.review.member==='AM777'&&S.review.appr==='as','Amerus panel: approval, date and member ID saved with the client');
   var all='', n=document.querySelectorAll('#reviewHost .trd-chips button').length; for(var q=0;q<n;q++){ S.triad.amrvpg=q; renderReview(); await w(30); all+=document.getElementById('reviewHost').textContent; }
   ok(n===12&&/844-694-7200/.test(all)&&/844-573-5540/.test(all)&&/denied outright/.test(all)&&/48 hours/.test(all)&&/180 days/.test(all)&&/First Health network/.test(all)&&/Verus/.test(all)&&/16 visits combined/.test(all)&&/Bariatric surgery/.test(all)&&/Hospital Indemnity/.test(all)&&!!document.getElementById('trdText'),'Amerus review: twelve screens from the page ('+n+')');
   ok(/Do they have Amaze as an add-on/.test(all)&&/W-9/.test(all)&&!/AMAZE —/.test(amEmail('best').body),'Amerus review: asks about Amaze and the W-9; no Amaze section without Amaze');
   var em=amEmail('best'), tx=amText('best');
   ok(!/enrollfirst|mvpbackoffice|reps.enrollible|quoting-plaform|recruiter-support/.test(em.body),'Amerus email: no agent-only links');
   ok(/at least 48 hours before your draft day/.test(reviewEmail().body),'ManhattanLife email: how to change the payment date or bank account');
   ok(em.to==='andy@example.com'&&/I’ve got your back/.test(em.body)&&/START HERE/.test(em.body)&&/GET IT APPROVED FIRST/.test(em.body)&&/AM777/.test(em.body)&&/\\$10,600/.test(em.body)&&/verus-rx.com/.test(em.body)&&/Bariatric/.test(em.body)&&/WHAT PAYS YOU/.test(em.body),'Amerus email: from the agent, the four first things, the rule, the money, Rx, limits, not covered, the extras');
   ok(/Sam Agent\\nAgent Co\\n555-0100\\nsam@example.com$/.test(em.body)&&em.body.indexOf('443-895-1832')<0&&em.body.indexOf('optimumprotects.com/amerus')<0&&!/HOW TO USE YOUR PLAN/.test(em.body),'Amerus email: signed from the agent’s Setup, none of Jesse’s numbers or pages, no page line while Setup is blank');
   ok(/the day you’re admitted/.test(em.body)&&!/they’re/.test(em.body),'Amerus email: the buster lines speak to the client');
   ok(/Your Amerus plan — starts January 1 — how to use it/.test(em.su)&&/Sam/.test(tx)&&/Amerus plan starts January 1/.test(tx)&&/844-694-7200/.test(tx),'Amerus subject and text: '+em.su+' | '+tx);
   var am=approvedMsgs(); ok(/Amerus Premier VL 500 plan on the First Health network is approved/.test(am.body)&&/844-573-5540/.test(am.body)&&/your Amerus plan is approved/.test(am.sms)&&am.subject==='You’re approved — your Amerus plan','Amerus: the approval text and email');
   S.agentAmerusBen='https://agent.example.com/amerus'; ok(/HOW TO USE YOUR PLAN[^]*agent.example.com.amerus/.test(amEmail('best').body)&&/agent.example.com.amerus/.test(approvedMsgs().sms),'the agent’s Amerus page from Setup goes in the email and the text'); S.agentAmerusBen='';
   AMERUS_BEN_DEFAULT='https://shared.example.com/amerus'; ok(/shared.example.com.amerus/.test(amEmail('best').body),'the shared Amerus page fills in when the agent has none'); AMERUS_BEN_DEFAULT='';
   var f=document.getElementById('in_aamerusben'); ok(!!f,'Setup has the Amerus benefits page box');
   if(f){ f.value='https://mine.example.com/amerus'; f.dispatchEvent(new Event('input',{bubbles:true})); await w(60); ok(S.agentAmerusBen==='https://mine.example.com/amerus','the Setup box saves the Amerus page ('+S.agentAmerusBen+')'); }
   }catch(e){ fails.push('Amerus block threw: '+e.message); }
   window.removeEventListener('error',onErr); ok(!errs.length,'no errors walking the Amerus review: '+errs.join(' | '));
   S=keep; fill(); })();
 /* Jesse, 21 Oct (Joel Richardson): a file with lb / review stored as JSON text blanked the Quote */
 (function(){ var keep=JSON.parse(JSON.stringify(S)); S=blankState(); S.client.state='TX'; S.client.page='57'; S.lb='{"p": {"carrier": "moo", "face": "", "term": ""}, "s": {"carrier": "", "face": "", "term": ""}}'; S.review='{}'; S.follow='{}';
   var err=''; try{ fill(); compute(); }catch(e){ err=e.message; }
   ok(!err&&typeof S.lb==='object'&&typeof S.review==='object','a file with objects saved as text loads and prices ('+(err||'ok')+')'); S=keep; fill(); })();
 /* Joel Richardson, 21 Oct: a file from outside MyPopPro - products set to null, no event cards, objects as text - must load and step through */
 await (async function(){ var keep=JSON.parse(JSON.stringify(S)), errs=[], onErr=function(e){ errs.push(e.message); }; window.addEventListener('error',onErr);
   var F=JSON.parse(JSON.stringify(blankState())); F.client.pname='Joel Test'; F.client.state='TX'; F.client.zip='77095'; F.client.date='07/07/1969'; F.client.page='57';
   ['good','better','best'].forEach(function(t,i){ F.cfg=F.cfg||{}; F.cfg[t]={afc:i?'ElitePlus':'Elite',sdr:null,his:{ben:10000,amb:1,outp:i?1000:0},acc:i?2:0,gap:null,dvh:i===2?{max:'3000',ded:'0'}:null,hhc:null,chas:i===2?{cancer:35000,hs:35000}:null,lb:null,base:'afc'}; });
   F.ev=[]; F.lb='{"p": {"carrier": "moo", "face": "", "term": ""}}'; F.review='{}'; F.cfgVersion='B-core4-v2';
   try{ loadQuoteObject(F); }catch(e){ errs.push('load: '+e.message); }
   for(const st of ['intake','quote','present','enroll','review','quote']){ try{ goStep(st); fill(); compute(); }catch(e){ errs.push(st+': '+e.message); } await w(150); }
   var bt=Math.round(pkMonthly(S.packages.best)); window.removeEventListener('error',onErr);
   ok(!errs.length&&bt>0&&(S.ev||[]).length===2,'a file with empty products, no event cards and text objects loads and steps through every page (best $'+bt+'; '+(errs.join(' | ')||'no errors')+')');
   S=keep; fill(); })();
 /* Jesse, 21 Oct: a date of birth from the call with no age priced nothing */
 (function(){ var keep=JSON.parse(JSON.stringify(S)); S=blankState(); applySuiteClient({first:'Deb',last:'Test',dob:'05/10/1966',state:'OH',zip:'43215',health:{}},true); fill();
   ok(+S.client.page>=59&&ratingAge()>=59,'a DOB from the call fills the age ('+S.client.page+')');
   S=blankState(); S.client.state='OH'; goStep('quote'); renderBuilder(); var bh=document.getElementById('sec_builder');
   ok(/No plans yet — the client’s age or date of birth is missing/.test(bh.textContent)&&!!document.getElementById('bhToIntake'),'with no age, Quote says so plainly with a button to the Intake');
   S=keep; fill(); })();
 /* Jesse, 21 Oct: deleted on the Intake stays deleted while the call still has it; deleted in the call clears it */
 S.intake.medList=[]; S.intake.conds=[]; S.intake.callDismissed={};
 applySuiteClient({meds:['Plaquenil'],conds:[{name:'Lupus'}],health:{}},true); renderMeds(); await w(80);
 document.querySelector('#medList .medrow .del').click(); await w(60); document.querySelector('#condList [data-ci]').click(); await w(60);
 applySuiteClient({meds:['Plaquenil'],conds:[{name:'Lupus'}],health:{}},true);
 ok(!S.intake.medList.length&&!S.intake.conds.length,'deleted on the Intake, the call does not push them back: '+JSON.stringify({m:S.intake.medList.length,c:S.intake.conds.length}));
 applySuiteClient({meds:[],conds:[],health:{}},true); ok(!Object.keys(S.intake.callDismissed||{}).length,'taken off in the call too: the dismissal is forgotten');
 applySuiteClient({meds:['Plaquenil'],conds:[{name:'Lupus'}],health:{}},true); ok(S.intake.medList.length===1&&S.intake.conds.length===1,'said again in the call: back on the Intake');
 S.intake.medList=[]; S.intake.conds=[]; S.intake.callDismissed={};
 S.intake.medList=[{name:'Eliquis',forP:true}]; S.intake.medSkip=['Eliquis|Blood clots / DVT']; renderMeds(); await w(80);
 S.intake.medList=[]; renderMeds(); await w(80); ok((S.intake.medSkip||[]).length===0,'a medication taken off forgets its No answers ('+JSON.stringify(S.intake.medSkip)+')');
 /* Jesse, 21 Oct: taking a medication or condition off in Discovery takes it off here; Intake-typed ones stay */
 S.intake.medList=[{name:'Atorvastatin (Lipitor)',forP:true}]; S.intake.conds=[{name:'High cholesterol',forP:true}];
 applySuiteClient({meds:['Plaquenil','Copaxone'],conds:[{name:'Lupus'}],health:{}},true); renderMeds(); await w(150);
 ok(S.intake.medList.length===3&&S.intake.conds.some(function(c){ return c.name==='Lupus'; }),'the call adds Plaquenil, Copaxone and Lupus');
 document.getElementById('afcFlags').querySelector('[data-v="y"]').click(); await w(150);
 ok(S.intake.conds.some(function(c){ return c.fromAfc; }),'Yes on Copaxone adds its condition');
 applySuiteClient({meds:['Plaquenil'],conds:[],health:{}},true); renderMeds(); await w(150);
 ok(!S.intake.medList.some(function(m){ return /copaxone/i.test(m.name); }),'Copaxone taken off in the call comes off here');
 ok(!S.intake.conds.some(function(c){ return c.fromAfc; }),'…and the condition its Yes added goes with it');
 ok(!S.intake.conds.some(function(c){ return c.name==='Lupus'; }),'Lupus taken off in the call comes off here');
 ok(S.intake.medList.some(function(m){ return /atorvastatin/i.test(m.name); })&&S.intake.conds.some(function(c){ return c.name==='High cholesterol'; }),'Intake-typed medication and condition stay');
 S.intake.medList=[]; S.intake.conds=[]; renderMeds(); await w(100);
 var mhn=document.getElementById('mentNote'), mhc=document.getElementById('in_mental_s'); ok(mhn&&mhn.style.display==='none','mental health unticked: no line');
 mhc.checked=true; mhc.dispatchEvent(new Event('change')); await w(150); ok(mhn.style.display!=='none'&&/Serious mental-health conditions may decline; general depression is typically okay/.test(mhn.textContent)&&mhc.closest('.ps-ctrl').classList.contains('on'),'mental health ticked: turns red with the one line');
 mhc.checked=false; mhc.dispatchEvent(new Event('change')); await w(150); ok(mhn.style.display==='none','mental health unticked again: line gone');
 /* Right-fit path (sandbox, 20 Oct): follows the decision tree from what the Intake knows */
 var rfBase=JSON.parse(JSON.stringify(S)); var rf=function(mod){ S=JSON.parse(JSON.stringify(rfBase)); S.client.state='FL'; S.client.page=40; Object.assign(S.intake,{maternityP:false,maternityS:false,maternity:false,pregNowP:false,pregNowS:false,keepaca:'',diabetic:false,majorcond:false,mental:false,surg2yr:false,budget:0,budgetComfort:0}); S.aca.prem=0; S.aca.subsidy=0; S.rightFit={}; ['in_pbuild','in_sbuild'].forEach(function(i){ document.getElementById(i).classList.remove('bad'); }); mod(); return rightFitPath(rightFitFacts()); };
 ok(rf(function(){})==='pop','right-fit: nothing on file → ManhattanLife POP');
 ok(rf(function(){ S.intake.pregNowS=true; })==='aca','right-fit: pregnancy → ACA (household decline)');
 ok(rf(function(){ document.getElementById('in_pbuild').classList.add('bad'); })==='gi','right-fit: over build → exception path');
 ok(rf(function(){ S.packages.good={products:[{k:'afc',monthly:200}],lb:0}; S.intake.budget=50; })==='budget','right-fit: Essential over budget → BrightLife');
 ok(rf(function(){ S.rightFit.mm=true; })==='triad','right-fit: wants major medical → Triad');
 ok(rf(function(){ S.aca.prem=900; S.aca.subsidy=880; })==='aca','right-fit: subsidy covers most of it → ACA');
 S=JSON.parse(JSON.stringify(rfBase)); S.intake.pregNowP=true; goStep('quote'); compute(); await w(200); var rfe=document.getElementById('rightFit');
 ok(rfe&&/Coverage Decision Tree/.test(rfe.textContent)&&!!rfe.querySelector('a'),'Quote carries a link to the Coverage Decision Tree in place of the old right-fit panel: '+(rfe?rfe.textContent.slice(0,80):'none'));
 goStep('tree'); await w(200); var dth=document.getElementById('dtHost'), dtt=dth?dth.textContent:'';
 ok(/The big picture/.test(dtt)&&/Right fit for this client/.test(dtt)&&dtt.indexOf('Talk to your manager')>=0&&/Virtual Basic/.test(dtt)&&dtt.indexOf('$99.00')>=0&&/not an underwriting decision/.test(dtt)&&!!document.getElementById('dtGo'),'Decision tree step renders the big picture, one recommendation, Virtual Basic at $99, manager/mentor and the disclaimer');
 ok(!!dth.querySelector('.dtf-node.x')&&/pregnan/i.test(dth.querySelector('.dtf-node.x').textContent),'pregnant now: Manhattan is crossed out with its reason on the tree');
 S=JSON.parse(JSON.stringify(rfBase));
 return {n:nOk, fails:fails}; })()`;
try {
  let l; for (let i = 0; i < 60 && !l; i++) { await sleep(150); l = await fetch(`http://127.0.0.1:${DBG}/json/list`).then(r => r.json()).catch(() => null); }
  ws = new WebSocket(l.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  ws.addEventListener('message', m => { const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
    if (d.method === 'Runtime.exceptionThrown') errs.push((d.params.exceptionDetails.exception || {}).description || d.params.exceptionDetails.text); });
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/tool/` }); await sleep(4000);
  const r = await ev(TEST);
  /* the script is Health ZONE's file, unchanged */
  const SRC = '/Users/jessestamm/Documents/Claude/Projects/Health Insurance/_training/benefits-review/Benefits_Review_Script.html';
  if (fs.existsSync(SRC) && fs.readFileSync(SRC, 'utf8') !== fs.readFileSync(new URL('../tool/benefits-review.html', import.meta.url), 'utf8')) r.fails.push('tool/benefits-review.html differs from Health ZONE\'s source');
  const bad = r.fails.concat(errs.map(e => 'page error: ' + String(e).slice(0, 160)));
  console.log(bad.length ? `REVIEW FAILED ${bad.length}:\n  ` + bad.join('\n  ') : `REVIEW ok - ${r.n} checks`);
  process.exitCode = bad.length ? 1 : 0;
} catch (e) { console.log('REVIEW FAILED ' + e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(300); fs.rmSync(prof, { recursive: true, force: true }); }
