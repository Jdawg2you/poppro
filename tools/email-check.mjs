// The Quote's "Send the quote" email, headless.   node tools/email-check.mjs [port]  (default 8767)
// Jesse, 24 Nov: the email is about the plan that was PRESENTED - its name, each piece, its price and the same comparison
// that plan's script speaks - never the generic "Healthcare Package of Protection" / "the Complete plan" buckets.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = process.argv[2] || '8767';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DBG = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'mailcheck-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(), errs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };

const TEST = `(async function(){ var bs0=blankState; blankState=function(){ var z=bs0(); z.agentLevel='exp'; return z; }; S.agentLevel='exp'; lvlPaint(); var w=ms=>new Promise(r=>setTimeout(r,ms)); await w(1200); window.confirm=()=>true; var fails=[], n=0, ok=function(c,m){ n++; if(!c) fails.push(m); };
 var sm=document.getElementById('setupModal'); if(sm) sm.classList.remove('open');
 var mk=async function(lineup,tier){ S=blankState(); applySuiteClient({first:'Pat',last:'Test',state:'TX',age:'45',dob:'01/01/1981',kids:[],health:{}}); S.intake.email='pat@example.com'; S.client.agent='Jesse Stamm'; S.agency='Optimum Health';
   goStep('quote'); await w(400); var b=document.querySelector('[data-lineup="'+lineup+'"]'); if(b) b.click(); await w(600); presentThis(tier); await w(1500); return buildEmail(); };
 var txt=function(h){ var d=document.createElement('div'); d.innerHTML=h; return d.textContent; };
 var generic=function(m){ return /Healthcare Package of Protection|the (Essential|Complete|Comprehensive) plan|plan we shared/.test(m.subject+m.body); };
 /* Manhattan */
 var m=await mk('mh','better');
 ok(/ManhattanLife Complete package/.test(m.subject)&&/what we covered in your ManhattanLife Complete package/.test(m.body)&&!/As promised/.test(m.body)&&!generic(m),'Manhattan: names the presented package: '+m.subject);
 ok(/What’s in your Package of Protection/.test(m.body)&&/Affordable Choice \\w+ — covers your basic medical and wellness/.test(m.body)&&/Hospital Indemnity Select — /.test(m.body)&&/All together, your Package of Protection is \\$/.test(m.body)&&!/without the living benefits/.test(m.body),'Manhattan: lists each piece and the total');
 ok(/First Health network/.test(m.body),'Manhattan: First Health network link');
 var lbOn=pkMonthly(S.packages.better)>0&&prLbMo('better')>0; ok(lbOn?/Living benefits — /.test(m.body):!/Living benefits/.test(m.body),'Manhattan: living benefits only when they are in it');
 /* Cigna, with a current plan anchor: the saving equals the script's price page */
 m=await mk('lx-mh-cg','best'); var C=curIn(); C.prem=1200; C.ded=6000; anchorSetTo('cur'); m=buildEmail();
 ok(/Triad-Cigna package/.test(m.subject)&&!generic(m)&&/Triad-Cigna PPO \\d+ — /.test(m.body)&&/Amaze —/.test(m.body),'Cigna: named, with its pieces: '+m.subject);
 ok(!/Rx Valet/.test(m.body),'Cigna: no Rx Valet');
 ok(!/Living benefits/.test(m.body),'Cigna: no living benefits when none were sold');
 var sc=txt(prVsAnchor('best',false,false)).match(/\\$([\\d,.]+) a month back/), em=m.body.match(/about \\$([\\d,]+) a month less/);
 ok(sc&&em&&Math.round(+sc[1].replace(/,/g,''))===+em[1].replace(/,/g,''),'Cigna: the email saving is the script\\'s figure: '+(em&&em[1])+' vs '+(sc&&sc[1]));
 ok(/Cigna PPO network/.test(m.body),'Cigna: Cigna network link');
 /* Cigna more than the anchor: no saving claimed, as the script */
 C.prem=300; m=buildEmail(); ok(!/less|save/.test(m.body.split('WHAT’S IN IT')[1]),'Cigna above the anchor: no saving claimed');
 /* Bright Life */
 m=await mk('lx-mh-cg','good'); ok(/Your Bright Life package/.test(m.subject)&&!generic(m)&&/Bright Life PPO \\d+ — /.test(m.body),'Bright Life: named: '+m.subject);
 /* ACA + protection: they KEEP the marketplace plan - never "you wouldn't carry its deductible"; no First Health link */
 m=await mk('aca','better'); ok(/ACA \\+ deductible buster package/.test(m.subject)&&!generic(m),'ACA: named: '+m.subject);
 ok(!/wouldn’t (have|be carrying)/.test(m.body)&&!/First Health/.test(m.body),'ACA: no "skip the deductible" claim and no First Health link');
 ok(/apply for it yourself/.test(m.body),'ACA: says they apply for the marketplace plan themselves');
 /* Virtual Basic: side by side, never a saving; Amaze brochure named; no network link */
 m=await mk('vb','better'); var A=acaIn(); A.prem=900; A.ov=Object.assign({},A.ov,{prem:true}); m=buildEmail();
 ok(/Virtual Basic A/.test(m.subject)&&!generic(m),'Virtual Basic: named: '+m.subject);
 ok(!/less|save you/.test(m.body)&&!/First Health/.test(m.body)&&!/• Health plan:/.test(m.body)&&/• Amaze — everyday care:/.test(m.body),'Virtual Basic: no saving claim, no network link, Amaze brochure named');
 ok(!/Rx Valet/.test(m.body),'Virtual Basic: no Rx Valet');
 /* living benefits: term says through what age, IUL says permanent; one total, with them in it */
 m=await mk('mh','better'); var lp=S.packages.better.products.filter(function(x){ return x.k==='lbp'; })[0];
 if(lp){ S.cfg.better.lb.p.carrier='moo'; lp.monthly=20; var e=buildEmail().body; ok(e.indexOf('of protection (through age '+(+S.client.page+20)+')')>0,'term: through age (their age + 20): '+(e.match(/Living benefits — .*/)||[''])[0]);
   ok(e.indexOf('All together, your Package of Protection is '+fmt2(pkMonthly(S.packages.better))+' a month')>0,'the total includes the living benefits');
   S.cfg.better.lb.p.carrier='iule'; e=buildEmail().body; ok(/of permanent protection/.test(e)&&!/through age/.test(e),'IUL: permanent protection'); } else ok(false,'Manhattan Complete carries living benefits to test');
 /* 24 Nov: names, and the Bright Life presentation */
 m=await mk('lx-mh-cg','good'); ok(/Bright Life/.test(presentBtnLabel())&&!/Essential|Complete|Comprehensive/.test(presentBtnLabel()),'Bright Life: Present button has no tier word: '+presentBtnLabel());
 S.intake.docs1='Dr. Smith (primary)'; S.intake.docs1net=true; S.intake.medList=[{name:'Metformin',forP:true}];
 var bl=blPresentHTML('good'), bp=[]; var d0=document.createElement('div'); d0.innerHTML=bl; var allBl=''; S.triad=S.triad||{};
 for(var k=0;k<20;k++){ S.triad.blprpg=k; d0.innerHTML=blPresentHTML('good'); allBl+=d0.textContent; }
 ok(/Dr Smith/.test(allBl)&&/your medications \\(Metformin\\)/.test(allBl),'recap names their doctors and medications');
 ok(/group of one/.test(allBl)&&!/before they bring you on/.test(allBl),'What it is: the group language, and no "before they bring you on" line');
 ok(/Price overview/.test(allBl)&&!/The price, honestly/.test(allBl)&&/What happens next/.test(allBl)&&/what we call a/.test(allBl),'Bright Life: deductible buster, Price overview, What happens next');
 ok(/And I already found Dr Smith/.test(allBl),'Your doctors: the ManhattanLife "already found" line for an in-network doctor');
 m=await mk('mh','better'); ok(/Present <i>ManhattanLife Complete<\\/i>/.test(presentBtnLabel()),'Manhattan: Present ManhattanLife Complete');
 return {n:n, fails:fails}; })()`;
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
  console.log(bad.length ? `EMAIL FAILED ${bad.length}:\n  ` + bad.join('\n  ') : `EMAIL ok - ${r.n} checks`);
  process.exitCode = bad.length ? 1 : 0;
} catch (e) { console.log('EMAIL FAILED ' + e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(300); fs.rmSync(prof, { recursive: true, force: true }); }
