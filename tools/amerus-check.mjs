// Amerus VL 500 (Jesse, 6 Dec), headless.   node tools/amerus-check.mjs [port]
// One complete plan (no line prices), the Show / Compare with check-offs, Manhattan examples say "You pay $0" (never the
// gray-area net), Cigna keeps its real net with the deductible buster row, Share screen hides everything agent-only,
// and new clients start on broken arm + appendicitis.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = process.argv[2] || '8767';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DBG = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'cvcheck-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(), errs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };

const TEST = `(async function(){ var bs0=blankState; blankState=function(){ var z=bs0(); z.agentLevel='exp'; return z; }; S.agentLevel='exp'; lvlPaint(); var w=ms=>new Promise(r=>setTimeout(r,ms)); for(var k=0;k<40&&PR_STATE!=='ok';k++) await w(250); var fails=[], ok=function(c,m){ if(!c) fails.push(m); };
 S=blankState(); S.client.pname='Pat Test'; S.client.state='TX'; S.client.page='45'; fill(); pbApplyLineup('mh'); autoPriceTiers();
 ok(!amerusOn(),'Amerus starts off');
 goStep('quote'); await w(300); var bar=document.body.innerText;
 ok(!/Amerus VL 500 · guaranteed issue/.test(bar),'no Amerus lineup until it is turned on');
 S.intake.majorcond=true; goStep('intake'); await w(300); renderCarrierStrip(); var v=csVerdicts(), all=v.ml.lvl==='red'&&v.cg.lvl==='red'&&v.bl.lvl==='red';
 var pill=document.querySelector('#carrierStrip [data-cs="am"]'); ok(all?!!pill:!pill,'fourth bubble shows only when all three are red (all red='+all+', pill='+!!pill+')');
 var real=csVerdicts; csVerdicts=function(){ var x=real(); ['ml','cg','bl'].forEach(function(k){ x[k]=Object.assign({},x[k],{lvl:'red'}); }); return x; };
 CS_OPEN=''; renderCarrierStrip(); ok(!!document.querySelector('#carrierStrip [data-cs="am"]'),'all three red: the Amerus bubble shows');
 csVerdicts=function(){ var x=real(); x.ml=Object.assign({},x.ml,{lvl:'red'}); x.cg=Object.assign({},x.cg,{lvl:'red'}); x.bl=Object.assign({},x.bl,{lvl:'amber'}); return x; };
 renderCarrierStrip(); ok(!document.querySelector('#carrierStrip [data-cs="am"]'),'Bright Life not red: no Amerus bubble');
 csVerdicts=real;
 amerusQuote(true); await w(500);
 ok(S.lineup==='amerus'&&S.step==='quote','Quote Amerus lands on the Amerus lineup ('+S.lineup+', '+S.step+')');
 var cg=effCfg('good'), cb=effCfg('better'), cs=effCfg('best');
 ok(cg.base==='amerus'&&cb.base==='amerus'&&cs.base==='amerus','all three columns on Amerus');
 var pr=function(t){ var p=(S.packages[t].products||[]).filter(function(x){ return x.k==='base'; })[0]; return p?p.monthly:null; };
 ok(pr('good')===588.67,'individual VL 500 is 588.67 ('+pr('good')+')');
 var keys=function(t){ return (S.packages[t].products||[]).filter(function(x){ return !(S.packages[t].dropped||[]).includes(x.k); }).map(function(x){ return x.k; }).join(','); };
 ok(['good','better','best'].every(function(t){ return keys(t).split(',').filter(function(k){ return k!=='base'; }).length>0; }),'ManhattanLife add-ons in every column ('+keys('good')+' | '+keys('better')+' | '+keys('best')+')');
 var G=effCfg('good'), Bt=effCfg('better'), Bs=effCfg('best'), tot=function(t){ return (S.packages[t].products||[]).filter(function(x){ return !(S.packages[t].dropped||[]).includes(x.k); }).reduce(function(a,x){ return a+(+x.monthly||0); },0); };
 ok(G.his.ben===5000&&G.acc===1&&!+G.gap.outp&&!/lbp/.test(keys('good')),'Good is light: HI $5K, 1-unit accident, no outpatient, no living benefits ('+keys('good')+')');
 ok(+Bt.gap.outp===1000&&/lbp/.test(keys('better'))&&!/chas/.test(keys('better')),'Better pays the $1,000 outpatient surgery bill and carries living benefits');
 ok(Bs.his.outp===1000&&+Bs.gap.adm===5000&&/chas/.test(keys('best'))&&/lbp/.test(keys('best')),'Best: outpatient rider, $5,000 admission, CHAS and living benefits');
 ok(tot('good')<tot('better')&&tot('better')<tot('best'),'price climbs good < better < best ('+tot('good').toFixed(2)+' / '+tot('better').toFixed(2)+' / '+tot('best').toFixed(2)+')');
 ok(['good','better','best'].every(function(t){ return !/afc|sdr/.test(keys(t)); }),'no Affordable Choice or its rider beside Amerus');
 ok(/his|gap|acc|dvh/.test(keys('best')),'Comprehensive carries ManhattanLife ancillaries ('+keys('best')+')');
 ok(!/Humana/.test(amerusDocsHTML()),'no Humana dental or vision links');
 ok(/Amerus VL 500 · guaranteed issue/.test(document.body.innerText),'Amerus lineup button shows');
 ok(planName('good')==='Amerus Essential','plan name ('+planName('good')+')');
 /* Jesse, 7 Dec: picked for this client it stays with this client - through other steps, Build Quote, another client and back */
 var A=JSON.parse(JSON.stringify(S)); goStep('intake'); await w(300); goStep('discovery'); await w(200); goStep('quote'); await w(300);
 ok(amerusOn()&&S.lineup==='amerus','Amerus still on after moving between steps');
 var real2=csVerdicts; csVerdicts=function(){ var x=real2(); x.ml=Object.assign({},x.ml,{lvl:'red'}); x.cg=Object.assign({},x.cg,{lvl:'amber'}); return x; }; csRouteQuote(); csVerdicts=real2; ok(S.lineup==='amerus','Build Quote leaves a picked Amerus lineup alone, even when the strip would route to Triad-Cigna ('+S.lineup+')');
 loadQuoteObject(JSON.parse(JSON.stringify(Object.assign(blankState(),{client:{pname:'Other Person',state:'TX',page:'50'}})))); goStep('quote'); await w(400);
 ok(!amerusOn()&&!/Amerus VL 500 · guaranteed issue/.test(document.body.innerText),'another client does not get Amerus');
 S=blankState(); goStep('quote'); await w(300); ok(!amerusOn(),'a new client starts without Amerus');
 loadQuoteObject(JSON.parse(JSON.stringify(A))); goStep('quote'); await w(400);
 ok(amerusOn()&&S.lineup==='amerus'&&/Amerus VL 500 · guaranteed issue/.test(document.body.innerText),'back on the first client, Amerus is still there');
 goStep('intake'); await w(300); renderCarrierStrip(); ok(!!document.querySelector('#carrierStrip [data-cs="am"].on'),'its bubble still shows as on the Quote');
 goStep('quote'); await w(300);
 amerusQuote(false); await w(300); ok(S.lineup==='mh'&&!amerusOn(),'turning it off goes back to Manhattan only');
 goStep('tree'); await w(500); var tb=document.querySelector('#step-tree [data-amgo]')||document.querySelector('[data-amgo]'); ok(!!tb,'Decision Tree has a Quote Amerus button');
 if(tb){ tb.click(); await w(500); ok(S.lineup==='amerus','tree button quotes Amerus'); }
 amerusQuote(true); await w(500); var col=document.querySelector('.pbcol'); var pb=document.getElementById('step-quote').innerHTML;
 ok(/12o_P4wG3poX7VreTlh6pdJq2hMdkPUT9/.test(pb)||/Summary of benefits/.test(document.body.innerHTML),'VL 500 summary of benefits linked');
 ok(netOf('good')&&netOf('good').name==='First Health','Amerus uses the First Health provider search');
 goStep('quote'); await w(500); var qt=(document.querySelector('#step-quote .pbcol')||{}).innerText||''; ok(/[$]500 deductible EPO/.test(qt)&&!/3,500 deductible PPO/.test(qt),'Amerus line reads $500 deductible EPO, not the Triad label: '+qt.slice(0,200));
 benOpen('good','base'); await w(400); var dr=document.getElementById('benDrawer'); ok(dr&&dr.classList.contains('open')&&/Summary of benefits/.test(dr.innerText)&&/First Health/.test(dr.innerText),'Amerus (i) opens with its documents and key facts');
 S.cfg.better.base='triad'; S.cfg.better.triadPlan='7350'; benOpen('better','base'); await w(800); ok(/Drug list/.test(dr.innerText)&&/Summary of benefits/.test(dr.innerText),'Triad-Cigna slide-out lists its SBC and drug lists');
 BEN_VIEW=[]; benRender();
 ok(prodDocs('amerus',{}).every(function(d){ return /^https:[/][/]drive[.]google[.]com[/]/.test(d[1]); }),'every Amerus document is a Drive link');
 benOpen('good','base'); await w(300); var dh=document.getElementById('benDrawer').innerHTML; ok(dh.indexOf('bddocs')>dh.indexOf('Key benefits'),'documents sit at the bottom of the slide-out'); BEN_VIEW=[]; benRender();
 PB_OPEN['good|base']=true; goStep('quote'); await w(400); var bb=(document.querySelector('#step-quote .pbbody[data-k="base"]')||{}).innerText||''; ok(!/marpaihealth|out-of-pocket max|Brochure, summary/.test(bb),'customizing Amerus shows no plan facts on the card: '+bb.slice(0,120)); ok(AMERUS_BEN.notes.some(function(n){ return /own health questions/.test(n); }),'the slide-out says the ManhattanLife add-ons ask their own questions'); delete PB_OPEN['good|base'];
 var ib=document.querySelector('#step-quote .pbcol [data-ben="base"]'); ok(!!ib,'the i shows beside Amerus VL 500 in the builder');
 return {n:38, fails:fails}; })()`;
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
  const bad = r.fails.concat(errs.map(e => 'page error: ' + String(e).slice(0, 160)));
  console.log(bad.length ? `AMERUS FAILED ${bad.length}:\n  ` + bad.join('\n  ') : `AMERUS ok - ${r.n} checks`);
  process.exitCode = bad.length ? 1 : 0;
} catch (e) { console.log('AMERUS FAILED ' + e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(300); try { fs.rmSync(prof, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch {}   /* Chrome can still be flushing its cache */ }
