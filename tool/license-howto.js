/* MyPopPro v2 - how to add a new state license with each carrier (Jesse, 11 Dec 2026). Agent-only.
   Source: the Google Doc "How to Upload Add States" he sent, an agent's own working notes, joined with tool/carrier-info.js
   (his Health Hub). NOT carrier verified. The doc also holds people's logins, passwords and writing numbers: none of it is
   here, the doc is never linked from the tool, and its SureLC link (keyed to one agency, gaId) is replaced by the plain site.
   Read by: Setup > licenses, My info > State licenses (all carriers, segmented) and each Carrier Hub page (its own steps).
   Shape: id = Carrier Hub id when it has a page; t = h | l | hl; way = auto | email | call | upload | none;
   steps, email, links [label,url], flag (sources disagree), wn = writing-number base, re = match an added carrier's name. */
window.LIC_WAYS=[['auto','Nothing to send','These pull your license themselves.'],
  ['upload','Upload it yourself','Log in and add the license to your own profile.'],
  ['email','Email them','Subject: your name and NPN. Body: your writing number, and ask them to add the new states.'],
  ['call','Call them','Speak with Contracting. Have your writing number ready.'],
  ['none','Not on file yet','Ask their agent support.']];
window.LIC_HOWTO=[
 {id:'manhattan-life',name:'ManhattanLife',t:'h',way:'auto',steps:['ManhattanLife checks your license itself on every new license.'],
  flag:'One note in the Health Hub says to email marketingmail@manhattanlife.com for a new state. Two other notes say it isn’t needed. If a state doesn’t show up, use that email.'},
 {id:'amerus',name:'Amerus Summit / NBBA',t:'h',way:'auto',steps:['Amerus pulls your license itself.']},
 {id:'unitedhealthcare',name:'UnitedHealthcare',t:'h',way:'auto',steps:['UnitedHealthcare pulls your license itself.'],flag:'The same notes also list UnitedHealthcare under “email them”, with no address. Check that the state shows before you write business.'},
 {name:'Mutual of Omaha',t:'hl',way:'auto',steps:['Mutual of Omaha pulls your license itself. It also reads SureLC, so keep your licenses current there.','If a state is missing, email contracting.'],email:'contractsandappointments@mutualofomaha.com',re:/mutual of omaha/i},
 {id:'bright-life',name:'Bright Life',t:'h',way:'upload',steps:['Log in to the back office.','Open My Account → Your Account → Licensing Information.','Use the tab for your resident license, or the tab for non-resident licenses.'],links:[['Bright Life back office','https://www.mvpbackoffice.com']]},
 {id:'aither',name:'Enrollment First (Aither)',t:'h',way:'upload',steps:['Log in to eCONNECT.','Open My Account (profile menu, top right) → Licences → Upload New.'],links:[['eCONNECT','https://brokers.enrollfirst.com']]},
 {name:'LifeX',t:'h',way:'upload',steps:['Log in to the 1Enrollment back office with your LifeX login.','Click your agent ID number (in blue).','Scroll down to Licenses and choose Add license.','Choose Health & Life and fill in the required fields.','Attach the state license.'],links:[['1Enrollment back office','https://www.1enrollment.com/manage/']]},
 {id:'iron-health',name:'Iron Health',t:'h',way:'upload',steps:['Log in to the 1Enrollment back office with your Iron Health login. It is the same site as LifeX, with a different login.','Click your agent ID number (in blue).','Scroll down to Licenses and choose Add license.','Choose Health & Life and fill in the required fields.','Attach the state license.'],links:[['1Enrollment back office','https://www.1enrollment.com/manage/']]},
 {id:'choice-health-options',name:'Choice Health Options (CHO)',t:'h',way:'upload',steps:['Log in, then open Manage → Licenses and upload the license.','If it refuses because of a duplicate NPN, email support.'],email:'support@choicehealthoptions.com',links:[['CHO rep login','https://reps.enrollible.com/login']]},
 {name:'Aetna',t:'hl',way:'upload',steps:['Log in and open My Business → Agent Management.','Select the state, then Request.','It won’t go through if your upline isn’t appointed in that state.'],links:[['Aetna Senior Products','https://www.aetnaseniorproducts.com']]},
 {name:'SureLC (several life carriers at once)',t:'l',way:'upload',steps:['Upload the license to your SureLC profile.','Listed as reading it: American Amicable, Americo, Corebridge, Mutual of Omaha, Transamerica, Ladder and F&G.','American Amicable and Corebridge also want a call, and Transamerica and F&G an email. See each one below.'],links:[['SureLC','https://surelc.surancebay.com/']]},
 {id:'cigna-triad',name:'USA Health · Triad-Cigna',t:'h',way:'email',steps:['Email USA Health support with the new states.'],email:'support@usahealthplans.com',wn:'triad'},
 {name:'Philadelphia American (PALIC)',t:'h',way:'email',steps:['Ask for the “U65 Market appointment request” form, fill it in, and email it back.','Under-65 contracting questions: palagentcontracting@neweralife.com.','Annuity and Medicare Supplement: agentcontracting@neweralife.com.'],email:'palicadditionalstate@neweralife.com',links:[['PALIC agent portal','https://apps.neweralife.com/agentportal/account/login']],re:/palic|philadelphia american/i},
 {name:'America’s Choice Health Plans',t:'h',way:'email',steps:['Send a PDF of the new license to KMG Support, who update your appointments.','If you’re contracted through CHC, copy contracting@chcquotes.com so they update your file.'],email:'support@kmgservices.com',re:/america.?s choice/i},
 {name:'Transamerica',t:'l',way:'email',steps:['Email contracting with the new states, and keep SureLC current.'],email:'TLP-CRcontractadmin@transamerica.com',re:/transamerica/i},
 {name:'F&G (Fidelity & Guaranty)',t:'l',way:'email',steps:['Always email new states and your CE certificates.'],email:'contracting.support@fglife.com',re:/f\s?&\s?g|fidelity & guaranty/i,flag:'The notes list F&G under SureLC, and also say F&G does not pull from SureLC. Send the email either way.'},
 {name:'American Amicable',t:'l',way:'call',steps:['Call and speak with Contracting. Keep SureLC current too.'],phone:'800-736-7311',re:/american.?amicable|amam/i},
 {name:'Corebridge',t:'l',way:'call',steps:['Call and speak with Contracting. Keep SureLC current too.'],phone:'877-399-7747',re:/corebridge|\baig\b/i},
 {id:'ameristead',name:'Ameristead',t:'h',way:'none',steps:[]},
 {id:'ameribenefit',name:'AmeriBenefit',t:'h',way:'none',steps:[]}];
/* getting the license itself, before anyone can be told about it */
window.LIC_COPY=[['Print or download it','Most states: Sircon → Licensing → State information → print, then pick the state. There is a fee.',[['NIPR: how to print','https://nipr.com/help/print-your-license'],['Sircon','https://platform.sircon.com/']]],
 ['Florida, non-resident','You must be fingerprinted by IdentoGO for Florida. Prints taken for another state can’t be used.',[['IdentoGO Florida','https://fl.state.identogo.com/']]],
 ['Georgia','Georgia needs an affidavit.',[]],
 ['Michigan','Allow 5 days. Michigan mails the license; you can’t download it, but you can verify it on the state site.',[]],
 ['Washington','Not on Sircon. It comes from Washington’s own insurance site.',[]]];
(function(){
  function h(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function kind(t){ return (t.indexOf('h')>=0?'<span class="lh-k h">Health</span>':'')+(t.indexOf('l')>=0?'<span class="lh-k l">Life</span>':''); }
  /* the email, written from Setup: name, NPN, that carrier's writing number, and the states not marked Notified */
  window.licMail=function(c){ var S=window.S||{}, W=window.wnOf?wnOf(S.agentWN):{c:{},x:[]}, L=window.licOf?licOf(S.agentLic):{}, no='';
    if(c.wn) no=(W.c[c.wn]||{}).no||''; else if(c.re){ var r=W.x.filter(function(x){ return c.re.test(x.name); })[0]; no=r?r.no:''; }
    var st=Object.keys(L).filter(function(k){ var r=L[k]; return r&&!r.n&&((c.t.indexOf('h')>=0&&r.h)||(c.t.indexOf('l')>=0&&r.l)); }).sort();
    var nm=String((S.client||{}).agent||'').trim()||'[your name]', npn=String(S.agentNPN||'').trim()||'[your NPN]';
    return {to:c.email,subject:nm+' · NPN '+npn,body:'Hello,\n\nPlease add these state licenses to my contract: '+(st.length?st.join(', '):'[states]')+'.\n\nName: '+nm+'\nNPN: '+npn+'\nWriting number: '+(no||'[your writing number]')+'\n\nThe licenses are attached. Please let me know when each state is active.\n\nThank you,\n'+nm}; };
  function body(c,i){ var way=window.LIC_WAYS.filter(function(w){ return w[0]===c.way; })[0];
    return (c.steps.length>1?'<ol>'+c.steps.map(function(s){ return '<li>'+h(s)+'</li>'; }).join('')+'</ol>':'<p>'+h(c.steps[0]||way[2])+'</p>')
      +(c.phone?'<p><b>Contracting:</b> <a href="tel:'+c.phone.replace(/\D/g,'')+'">'+h(c.phone)+'</a></p>':'')
      +(c.email?'<p><b>Email:</b> <a href="mailto:'+h(c.email)+'">'+h(c.email)+'</a></p>':'')
      +((c.links||[]).length||(c.way==='email')?'<p class="lh-b">'+(c.way==='email'?'<button type="button" data-lhmail="'+i+'">Write the email</button>':'')+(c.links||[]).map(function(l){ return '<a href="'+h(l[1])+'" target="_blank" rel="noopener">'+h(l[0])+' ↗</a>'; }).join('')+'</p>':'')
      +(c.flag?'<p class="lh-f">⚠️ '+h(c.flag)+'</p>':''); }
  var SRC='<p class="lh-s">From an agent’s working notes and the Health Hub, 11 Dec 2026. Not checked with the carriers. Logins stay in your browser’s password manager.</p>';
  window.licGuideHTML=function(){ return '<details class="lic-guide"><summary>How to add a new state with each carrier</summary><div class="lh">'
    +window.LIC_WAYS.map(function(w){ var L=window.LIC_HOWTO.map(function(c,i){ return [c,i]; }).filter(function(x){ return x[0].way===w[0]; }).sort(function(a,b){ return (a[0].t.indexOf('h')<0)-(b[0].t.indexOf('h')<0)||a[1]-b[1]; });
      var hid=function(c){ return c.t.indexOf('h')>=0&&c.t!=='hl'&&['manhattan-life','bright-life','cigna-triad'].indexOf(c.id)<0; }, nv=L.filter(function(x){ return !hid(x[0]); }).length;   /* new agents: our three health carriers, plus the life ones */
      return '<section data-way="'+w[0]+'"'+(nv?'':' class="x-exp"')+'><h4>'+h(w[1])+' <small><span class="x-exp">'+L.length+'</span><span class="x-new">'+nv+'</span></small></h4><p class="lh-w">'+h(w[2])+'</p>'
        +L.map(function(x){ var c=x[0]; return c.way==='none'?'<div class="lh-n">'+h(c.name)+kind(c.t)+'</div>':'<details class="lh-c'+(hid(c)?' x-exp':'')+'"><summary>'+h(c.name)+kind(c.t)+'</summary><div>'+body(c,x[1])+'</div></details>'; }).join('')+'</section>'; }).join('')
    +'<section data-way="copy"><h4>Getting the license itself</h4><p class="lh-w">Carriers want a copy of the state license.</p>'+window.LIC_COPY.map(function(x){ return '<details class="lh-c"><summary>'+h(x[0])+'</summary><div><p>'+h(x[1])+'</p>'+(x[2].length?'<p class="lh-b">'+x[2].map(function(l){ return '<a href="'+h(l[1])+'" target="_blank" rel="noopener">'+h(l[0])+' ↗</a>'; }).join('')+'</p>':'')+'</div></details>'; }).join('')+'</section>'
    +SRC+'</div></details>'; };
  window.licGuideFor=function(id){ var i=-1; window.LIC_HOWTO.forEach(function(c,n){ if(c.id===id) i=n; }); if(i<0) return ''; var c=window.LIC_HOWTO[i], w=window.LIC_WAYS.filter(function(x){ return x[0]===c.way; })[0];
    return '<div class="v2-card lh lh-one"><h2>Adding a state license</h2><p class="lh-way">'+h(w[1])+'</p>'+body(c,i)+(c.way==='none'?'':SRC)+'</div>'; };
  document.addEventListener('click',function(e){ var b=e.target.closest&&e.target.closest('[data-lhmail]'); if(!b) return; e.preventDefault(); var m=licMail(window.LIC_HOWTO[+b.dataset.lhmail]);
    location.href='mailto:'+m.to+'?subject='+encodeURIComponent(m.subject)+'&body='+encodeURIComponent(m.body); });
})();
