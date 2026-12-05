// The two example cards on the Quote step, driven in headless Chrome against a local preview.
//   node tools/event-check.mjs [port]     (default 8766)
// Checks: both cards carry identical controls; every scenario in both cards renders a table for three
// Manhattan packages with payouts Essential <= Complete <= Comprehensive; an add-on raises the bill and the
// payout and keeps the scenario; the Bill Saver master drives both cards and a Client View card toggle
// changes only that card; an old save (big/reg) loads with the same "you pay" figures the old engine gave.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PORT = process.argv[2] || '8766';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DBG = 9300 + Math.floor(Math.random() * 500);
const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'evcheck-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=' + DBG, '--user-data-dir=' + prof, 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws, id = 0; const pending = new Map(), errs = [];
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 500)); return r.result.value; };

const TEST = `(async function(){
  var fails=[], ok=function(c,m){ if(!c) fails.push(m); }, wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  window.confirm=function(){ return true; }; window.alert=function(){};
  S=blankState(); applySuiteClient({first:'Ev',last:'Check',state:'TX',age:'45',dob:'01/01/1981',kids:[],health:{}});
  ['good','better','best'].forEach(function(t){ S.include[t]=true; }); autoPriceTiers(); compute(); goStep('quote'); await wait(600);
  ok(evIncluded().length===3, 'three packages priced (' + evIncluded().length + ')');

  /* identical controls */
  var ctl=function(i){ return Array.prototype.map.call(document.querySelectorAll('#ev'+i+'_editor [data-f]'),function(e){ return e.dataset.f; }).sort().join(','); };
  ok(ctl(0)&&ctl(0)===ctl(1), 'both cards carry the same controls');
  ok(document.querySelectorAll('#ev0_editor [data-f=preset] option').length===14&&document.querySelectorAll('#ev1_editor [data-f=preset] option').length===14, 'both dropdowns: 13 scenarios + Custom');
  /* Specified Disease Rider against ManhattanLife's own example (AFC7010-BR_1025 p.3): $127,000 charges, $25,000
     deductible, $250,000 max -> base plan + rider pay $102,000 and the insured pays the $25,000 deductible */
  (function(){ var A={daily:2000,adm:1000,er:0,amb:0}, r=evEvent(evScn('sdcancer'),{afc:A,sdr:{max:250000,ded:25000}});
    ok(r.bill===127000&&Math.round(r.pays)===102000&&Math.round(r.owe0-r.pays)===25000,'SDR: brochure example pays $102,000, insured owes the $25,000 deductible ('+r.pays+')');
    var n=evEvent(evScn('sdcancer'),{afc:A}); ok(!n.parts.some(function(q){ return q.sdr; }),'SDR: nothing paid without the rider');
    var h=evEvent(evScn('heart'),{afc:A,sdr:{max:250000,ded:50000}}); ok(!h.parts.some(function(q){ return q.sdr; })&&/under the [$]50,000 deductible/.test(h.sdrNote),'SDR: a bill under the deductible pays nothing and says why');
    var cap=evEvent(evScn('sdcancer'),{afc:A,sdr:{max:50000,ded:25000}}); ok(cap.parts.filter(function(q){ return q.sdr; })[0].v===50000,'SDR: capped at the calendar-year max'); })();

  /* every scenario in both cards */
  var n=0;
  for(var i=0;i<2;i++) for(var k=0;k<EV_SCENARIOS.length;k++){ var id=EV_SCENARIOS[k].id; evApplyPreset(i,id); await wait(30);
    var out=document.getElementById('evOut'+i), tab=out&&out.querySelector('.evtab');
    ok(tab&&/You pay/.test(out.innerText), 'card '+(i+1)+' '+id+' renders a table');
    var p=['good','better','best'].map(function(t){ return evEvent(S.ev[i],evTierPack(t)).pays; });
    ok(p[0]<=p[1]+0.01&&p[1]<=p[2]+0.01, 'card '+(i+1)+' '+id+' pays step up: '+p.join(' / '));
    ok(S.ev[i].preset===id, 'card '+(i+1)+' keeps scenario '+id); n++; }

  /* "This year" in two lines with the math (team call, 3 Nov): the monthly saving row, then each side's year worked out,
     and Ahead/Behind = anchor year - package year, which must equal the old single figure
     12 x (anchor premium - package premium) + (anchor's share of the event - package net). */
  var B0=anchorBase(), A0=evAnchor(); ok(!!B0&&!!A0, 'an anchor is priced, so the year rows can be checked');
  var money=function(t){ var m=String(t).match(/-?\\$[\\d,]+(\\.\\d+)?/g)||[]; return m.map(function(x){ return +x.replace(/[$,]/g,''); }); };
  for(var j=0;j<2&&B0&&A0;j++){ evApplyPreset(0,['hosp','urgent'][j]); await wait(30);
    var tb=document.querySelector('#evOut0 .evtab'), cells=Array.prototype.slice.call(tb.querySelectorAll('.c'));
    var mi=cells.findIndex(function(c){ return /^Monthly premium savings/.test(c.innerText); }), yi=cells.findIndex(function(c){ return /^This year, with this event/.test(c.innerText); });
    ok(mi>=0&&yi>mi, ['hosp','urgent'][j]+': both rows present (monthly '+mi+', year '+yi+')');
    var aOwe=evAnchorOweEv(S.ev[0],A0), aYr=B0.prem*12+aOwe, cols=evIncluded();
    ok(/= \\$/.test(cells[yi+1].innerText)&&Math.abs(money(cells[yi+1].querySelector('b').innerText)[0]-Math.round(aYr))<=1, ['hosp','urgent'][j]+': anchor year shown = 12 x premium + their share ('+Math.round(aYr)+'): '+cells[yi+1].innerText.replace(/\\s+/g,' '));
    cols.forEach(function(T,ci){ var t=T[0], o=evTierPack(t), r=evEvent(S.ev[0],Object.assign({},o,{negotPct:negApplies(0,evScnBill(S.ev[0]).total)?S.negot.pct:0}));
      var old=(B0.prem-pkgPremMo(t))*12+(aOwe-r.net), cell=cells[yi+2+ci], em=(cell.querySelector('em')||{}).innerText||'';
      var shown=money(em)[0]*(/^Behind/.test(em)?-1:1);
      ok(/^(Ahead|Behind) /.test(em)&&Math.abs(shown-Math.round(old))<=1, ['hosp','urgent'][j]+' '+t+': '+em+' equals the old single figure '+Math.round(old));
      var mc=cells[mi+2+ci].innerText, d=B0.prem-pkgPremMo(t);
      ok((d>=0?/^Saves/:/^Costs/).test(mc)&&Math.abs(money(mc)[0]-Math.abs(Math.round(d*100)/100))<0.01, ['hosp','urgent'][j]+' '+t+': monthly saving '+mc.replace(/\\s+/g,' ')+' vs '+d.toFixed(2)); }); }
  /* every column explains true cost, on the Quote and in Client View */
  renderBuilder(); await wait(60);
  ok(document.querySelectorAll('#sec_builder .tcn').length===evIncluded().length, 'Quote: a true-cost line under every column ('+document.querySelectorAll('#sec_builder .tcn').length+')');
  setView('client'); buildPrintout(); await wait(60);
  ok(document.querySelectorAll('#printout .po-save .tcn').length===evIncluded().length&&document.querySelectorAll('#printout .evyr').length>0, 'Client View: true-cost line under every column and the year rows ('+document.querySelectorAll('#printout .po-save .tcn').length+')');
  setView('agent'); await wait(30);

  /* an add-on raises the bill and the payout and keeps the scenario */
  evApplyPreset(1,'urgent'); await wait(30);
  var b0=evScnBill(S.ev[1]).total, p0=evEvent(S.ev[1],evTierPack('best')).pays, inp=document.querySelector('#ev1_editor [data-f="add.visit.n"]');
  inp.value='2'; inp.dispatchEvent(new Event('input',{bubbles:true})); await wait(60);
  var b1=evScnBill(S.ev[1]).total, p1=evEvent(S.ev[1],evTierPack('best')).pays;
  ok(b1===b0+250&&p1>p0&&S.ev[1].preset==='urgent', 'add-on: +2 doctor visits adds $250 and visit benefits, scenario kept ('+b0+'->'+b1+', '+p0+'->'+p1+', '+S.ev[1].preset+')');
  ok(/2 doctor visits at \\$125/.test(document.getElementById('evOut1').innerText), 'the card describes the add-on');

  /* Bill Saver: one master, per-card on Client View */
  evApplyPreset(0,'hosp'); evApplyPreset(1,'heart'); await wait(30);
  $('neg_pct').value='40'; $('neg_pct').dispatchEvent(new Event('input')); $('neg_on').checked=true; $('neg_on').dispatchEvent(new Event('change')); await wait(60);
  var bill=function(i){ return evScnBill(S.ev[i]).total; };
  ok(negApplies(0,bill(0))&&negApplies(1,bill(1)), 'master on: Bill Saver applies to both cards');
  setView('client'); buildPrintout(); await wait(60);
  var btn=document.querySelector('#printout [data-negtog="1"]'); ok(!!btn&&!!document.querySelector('#printout [data-negtog="0"]'), 'Client View shows an On/Off button on each card');
  if(btn){ btn.click(); await wait(60); }
  ok(negApplies(0,bill(0))&&!negApplies(1,bill(1)), 'Client View toggle on card 2 turns off card 2 only');
  setView('agent'); await wait(30);
  ok(negApplies(0,bill(0))&&negApplies(1,bill(1)), 'back to setup: both cards follow the master again');
  /* a card under the minimum has no Client View button (it would change nothing) */
  evApplyPreset(1,'urgent'); setView('client'); buildPrintout(); await wait(60);
  ok(!document.querySelector('#printout [data-negtog="1"]')&&!!document.querySelector('#printout [data-negtog="0"]'), 'no Bill Saver button on a card under the minimum');
  setView('agent'); evApplyPreset(1,'heart'); await wait(30);
  $('neg_on').checked=false; $('neg_on').dispatchEvent(new Event('change')); await wait(30);
  ok(!negApplies(0,bill(0))&&!negApplies(1,bill(1)), 'master off: neither card');
  $('neg_on').checked=true; $('neg_on').dispatchEvent(new Event('change')); await wait(30);
  ok(negApplies(0,bill(0))&&negApplies(1,bill(1)), 'master back on resets the per-card choices: both cards');
  ok(blankState().negot.pct===40&&blankState().negot.on===true, 'a new case starts with Medical Bill Saver on, at 40%');
  /* whatever % the agent types is the % the client sees, and the bill follows it */
  $('neg_pct').value='35'; $('neg_pct').dispatchEvent(new Event('input')); await wait(60);
  setView('client'); buildPrintout(); await wait(60);
  var g=(document.querySelector('#printout .po-event .evneg:not(.off)')||{}).innerText||'', exp=Math.round(evScnBill(S.ev[0]).total*0.65*100)/100;
  ok(/illustrated here at 35%/.test(g)&&/assumes a 35% reduction/.test(g)&&!/40%/.test(g), 'client green line uses the typed 35%: '+g.slice(0,140).replace(/\\s+/g,' '));
  ok(/35% average reduction/.test(document.querySelector('#printout .po-event').innerText)&&evEvent(S.ev[0],Object.assign({},evTierPack('best'),{negotPct:S.negot.pct})).negotiated===exp, 'bill after Bill Saver = 65% of the bill at 35% ('+exp+')');
  setView('agent'); $('neg_pct').value='40'; $('neg_pct').dispatchEvent(new Event('input')); await wait(30);

  /* a quote with nothing in either card still prints */
  var keepEv=JSON.stringify(S.ev); S.ev=[evScn(''),evScn('')]; var perr=null; try{ setView('client'); buildPrintout(); }catch(e){ perr=e.message; } setView('agent');
  ok(!perr&&!document.querySelector('#printout .po-event'), 'empty examples: the printout builds without them'+(perr?' ('+perr+')':''));
  S.ev=JSON.parse(keepEv);
  /* an old save keeps its numbers */
  var raw={client:{pname:'Old Save',state:'TX',page:'45',age:'45'},intake:{who:{app:true}},
    big:{desc:'Hospital stay — national average',charge:69847,disc:41809,days:5,er:1,amb:0,acc:0,dx:'',preset:'hosp',src:'x'},
    reg:{desc:'Outpatient knee surgery',type:'osurg',count:1,charge:7595,acc:0,preset:'knee',src:'y'},
    negot:{on:true,onEvery:false,pct:40,min:2500}};
  var oldNet=['good','better','best'].map(function(t){ var o=evTierPack(t); return [
     evMajor({bal:28038,days:5,er:1,amb:0,acc:0,dx:'',afc:o.afc,his:o.his,gap:o.gap,accU:o.accU,chas:o.chas,major:o.major,negotPct:40}).net,
     evEveryday({type:'osurg',charge:7595,count:1,afc:o.afc,hisOutp:o.hisOutp,gapOutp:o.gapOutp,acc:0,accU:o.accU,gapEa:o.gap&&o.gap.ea,major:o.major,negotPct:40}).net]; });
  var keepPk=JSON.stringify(S.packages), keepCfg=JSON.stringify(S.cfg);
  S=deepMerge(blankState(),raw); migrateEvents(raw); S.packages=JSON.parse(keepPk); S.cfg=JSON.parse(keepCfg); S.client.state='TX'; S.client.page='45';
  ok(!('big' in S)&&!('reg' in S)&&S.ev.length===2, 'old save converted to two cards');
  ok(S.negot.on===true&&S.negot.cards[0]!==false&&S.negot.cards[1]!==false, 'old save: Bill Saver on for both cards (the master runs both)');
  var newNet=['good','better','best'].map(function(t){ var o=evTierPack(t); return [0,1].map(function(i){ return evEvent(S.ev[i],Object.assign({},o,{negotPct:negApplies(i,evScnBill(S.ev[i]).total)?S.negot.pct:0})).net; }); });
  var same=oldNet.every(function(r,ti){ return Math.abs(r[0]-newNet[ti][0])<0.01&&Math.abs(r[1]-newNet[ti][1])<0.01; });
  ok(same, 'old save: same "you pay" per package as before '+JSON.stringify(oldNet)+' vs '+JSON.stringify(newNet));
  return {n:n, fails:fails};
})()`;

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
  console.log(bad.length ? `EVENTS UI FAILED ${bad.length}:\n  ` + bad.join('\n  ') : `EVENTS UI ok scenarios=${r.n} (13 per card)`);
  process.exitCode = bad.length ? 1 : 0;
} catch (e) { console.log('EVENTS UI FAILED ' + e.message); process.exitCode = 1; }
finally { try { ws && ws.close(); } catch {} chrome.kill(); await sleep(300); fs.rmSync(prof, { recursive: true, force: true }); }
