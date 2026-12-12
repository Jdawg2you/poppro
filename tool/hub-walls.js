/* Carrier Hub - the Carrier Deadlines table and the Training tab (Jesse, 11 Dec). Agent-only.
   Deadlines: one row a carrier, the date first, the detail behind the row. Dates are the ones on each carrier's own page
   (carrier-how.js) and the imported reference; where two sources disagree the earlier date shows and the row says so.
   Training: the HealthFirst training first, then only the carrier videos Jesse kept. Nothing else from the import. */
(function(){
  /* {id, n:name, by, sub, groups:[[heading, [[label, value]]]], rows:[[label, value]], note} */
  window.DEADLINE_WALL=[
    {id:'sba-mec',n:'SB/A MEC Plans',by:'15th',sub:'Client signs by the 25th',rows:[['Application in','By the 15th'],['Client signs','By the 25th'],['First payment','The 27th of the month before it starts, or the next business day']]},
    {id:'cigna-triad',n:'Triad-Cigna',by:'15th',sub:'Client signs by the 25th',rows:[['Before you apply','They need an EIN'],['Application in','By the 15th'],['Client signs','By the 25th'],['First payment','Around the 27th of the month before it starts']]},
    {id:'iron-health',n:'Iron Health',by:'By plan',rows:[['PSM Thrive','18th'],['MaxGuard and Livelihood','23rd'],['Payments','Draft on the 20th']]},
    {id:'amerus',n:'Amerus',by:'19th',sub:'All medical plans',rows:[['Enroll by','The 19th'],['W-9','Signed and returned within 30 days of enrolling']],note:'The imported reference says the 20th. Our own notes say midnight on the 19th, so use the 19th.'},
    {id:'ameribenefit',n:'AmeriBenefit',by:'20th',rows:[['Submit by','The 20th'],['First payment','Due the same day, or by the 15th for a post-dated start']],note:'The carrier’s FAQ gives no time or time zone. Don’t leave it to the last evening.'},
    {id:'ameristead',n:'Ameristead',by:'20th',sub:'11:59 pm Eastern',rows:[['Client e-signatures','All done by the cutoff. Late signatures miss the next 1st, even if you applied earlier.'],['Enrolling from the 17th on','They’re charged right away']]},
    {id:'bright-life',n:'Bright Life',by:'20th',sub:'With every signature done',rows:[['Application and signatures','Finished by the end of the 20th'],['First premium','The 25th of the month before it starts'],['After that','The 15th of every month']],note:'The start still depends on approval.'},
    {id:'choice-health-options',n:'Choice Health Options',by:'21st',rows:[['Apply by','The 21st'],['First payment','Between the 21st and the 1st'],['After that','About the 30th of every month']]},
    {id:'aither',n:'Aither',by:'By partner type',sub:'Enrollment First',groups:[['January 1, 2027 start',[['Current partners, open enrollment','Dec 23, 2026']]],['New limited partners',[['30-day month','23rd'],['31-day month','24th']]]],note:'New partners have a seven-day wait, which is why the date moves with the month.'},
    {id:'manhattan-life',n:'ManhattanLife',by:'Week 3',sub:'Our target, not a carrier cutoff',rows:[['Why week 3','It leaves about a week for underwriting. The carrier’s guide gives no monthly cutoff.'],['Start date','Set by the issued policy. Never promise a next-day start.'],['Dates they can’t pick','The 29th, 30th or 31st'],['End of 2026','December 29 is the last day they process new business'],['Employer list bill','Everything in 14 days before the group’s start date']],newRows:[['With the SB/A MEC Plan','MEC application in by the 15th, signed by the 25th']]},
    {id:'unitedhealthcare',n:'UnitedHealthcare',by:'No monthly cutoff on file',rows:[['Guaranteed-issue plans','Can start the day after the application']],note:'From another agent’s notes. Check the start date on the application.'}
  ];
  /* carriers in the source table that have no page in our Hub */
  window.DEADLINE_OTHER=[['Enroll Prime','By plan','AFI, BMI and the Anthem plans: the 20th. ACUSA and Vault Pro: the last day of the month.'],['LifeX','22nd','Application and signatures done'],['Med Mutual','Week 3','A target. The earliest start is 7 days after signing.'],['Philadelphia American','Week 3','A target. Enhanced Accident sold alone: received by the 15th.'],['XGB','15th','The employer’s application']];
  var CHC='https://www.chcvideo.com/', V='?wix-vod-video-id=';
  window.HF_TRAINING={n:'The HealthFirst Selling System',u:'https://training.healthfirstquotes.com/4hy9uiT',d:'This is the training. Start here and work through it in order. Kyle Lichlyter’s selling system, on HealthFirst University.',m:'You’ll sign in, or sign up with your email the first time. Chapter 10 has the post-close emails.'};
  window.CARRIER_TRAINING={
    'manhattan-life':{resources:[{label:'Affordable Choice Enhanced overview · 1 min 40 sec',url:'https://vimeo.com/754874760'},{label:'Product training library on Vimeo (password)',url:'https://vimeo.com/showcase/manhattanlife-training'},{label:'How to access the Vimeo library',url:'https://resources.manhattanlife.com/manhattanlife-knowledge-base/are-product-training-videos-available-to-view'}],
      sessions:[{date:'2026-05-01',title:'The Affordable Choice and EasyCare2go: a pharmacy walkthrough',links:[{label:'Watch · 8.5 min',url:'https://vimeo.com/1188460480/b69b4994a8'}]}]},
    'bright-life':{resources:[{label:'CHC video library',url:CHC+'bl'}],
      sessions:[{date:'2026-11-03',title:'Bright Life Health & Wellness Webinar',links:[{label:'Watch · 58 min',url:CHC+'bl'+V+'c3793f4af3434e6a89ad24729c7f7171&wix-vod-comp-id=comp-mtd3w5yy'}]},{date:'2026-10-29',title:'Bright Life Health & Wellness Webinar',links:[{label:'Watch · 60 min',url:CHC+'bl'+V+'1ccc8259d718498b8e4e8ade6f9c8891&wix-vod-comp-id=comp-mtd3w5yy'}]}]},
    'ameribenefit':{resources:[{label:'CHC video library',url:CHC+'ameribenefit'}],
      sessions:[{date:'2026-11-02',title:'AmeriBenefit Plan Webinar',links:[{label:'Watch · 62 min',url:CHC+'ameribenefit'+V+'8ade674789d342ebb3e3e35fbc2ac0ee&wix-vod-comp-id=comp-m3t94b5u5'}]},{date:'2026-10-28',title:'AmeriBenefit Plan Webinar',links:[{label:'Watch · 62 min',url:CHC+'ameribenefit'+V+'ce252827ea8a452aa993cc918d4c5c72&wix-vod-comp-id=comp-m3t94b5u5'}]},{date:'2026-10-26',title:'AmeriBenefit Plan Webinar',links:[{label:'Watch · 54 min',url:CHC+'ameribenefit'+V+'9f80fe454f8a4d8ca11dbe10d399d07a&wix-vod-comp-id=comp-m3t94b5u5'}]}]}
  };
  /* brands seen on the calendar itself, 11 Dec */
  window.CHC_CALENDAR={u:'https://www.chcagents.com/event-list',brands:['AmeriBenefit','Ameristead','Bright Life','Enroll Prime','LifeX','Med Mutual','Vault Pro','XGB']};
})();
