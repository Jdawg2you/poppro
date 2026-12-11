/* MyPopPro v2 - carrier "Get in" details and agent resources, from Jesse, 11 Dec 2026 (pasted from his Health Hub:
   claude.ai/artifact/NQR2r4KgNPZUFbqB91KzLU). Agent-only: never on a client screen, never in a client email.
   Keys match the Carrier Hub ids (tool/hub-data.js). Where two of his sources disagree, both are shown and flagged
   (the design package: "flag missing or conflicting information"), never settled here.
   Shape: login / contracting / client: [label, url, note]; addState: {how, email|url}; phones: [label, value];
   hours; notes: [[heading, [lines]]]; flags: [conflict notes]. */
window.HEALTH_HUB_URL='https://claude.ai/artifact/NQR2r4KgNPZUFbqB91KzLU';
window.CARRIER_INFO={
 'manhattan-life':{name:'ManhattanLife',
  login:[['Agent portal (producer)','https://producer.manhattanlife.com/life/account/login.aspx?AsAgent','Life and annuity producer portal'],
         ['Agent back office, health business','https://agent.manhattanlife.com',''],
         ['Writing portal (ARC)','https://direct.manhattanlife.com','Your own product links']],
  contracting:[['Contracting portal','https://easyappoint.manhattanlife.com/','Agency login: get your agents contracted']],
  client:[['Client login','https://clients.manhattanlife.com/#/','Where to send a client']],
  addState:{how:'Email marketing mail. Not ACES: ACES handles contracting and licensing generally, but a new state goes to marketing mail.',email:'marketingmail@manhattanlife.com'},
  phones:[['Agent & client services','888-441-0770'],['Contracting / licensing','800-369-3600 · ACES@ManhattanLife.com'],['Underwriting','afcunderwriting@ManhattanLife.com (email only)'],
          ['Commissions','713-821-6555'],['Marketing & product support','713-821-6514'],['Premium / billing','fax 713-821-6442 · premium@manhattanlife.com'],
          ['New business fax, health','713-481-8216'],['Main office','10777 Northwest Freeway, Suite 600, Houston, TX 77092'],
          ['Telehealth & pharmacy','Rx Valet via EasyCare2go SSO: one login, every ML client']],
  hours:'Mon–Thu 8–5, Fri 8–2 CST. Friday afternoon is closed.',
  flags:['Two notes on new licenses: “ManhattanLife checks your license status for you on every new license” and “to add a state, email marketingmail@manhattanlife.com”. Ask Jesse which applies before you skip the email.',
         'The imported Carrier Hub lists 1-800-877-7792 for agent support; this list says 888-441-0770 for agent & client services.']},

 'cigna-triad':{name:'USA Health · Triad-Cigna',
  login:[['View your clients (1Enrollment back office)','https://www.1enrollment.com/manage/index.cfm','The same address for every agent; your own login']],
  enrollNote:'Enrollment is your own link: Setup → Carrier links → Your enroll links.',
  addState:{how:'Email USA Health support.',email:'Support@USAHealthPlans.com'},
  phones:[['Brokers','314-256-9596'],['Support','Support@USAHealthPlans.com']],
  notes:[['Underwriting & knockouts',['❌ Ever had: permanently uninsurable (no lookback softens these)','❌ Treated in the last two years: typically uninsurable','❌ See the two lookup tables before quoting: conditions AND medications',
      '✅ Diabetes: insulin alone is NOT a decline','✅ No pre-existing condition limitation once approved: a disclosed condition that clears underwriting is covered. Alex: if the plan approves someone, “they’re obligated to pay”',
      '✅ A diagnosed but untreated cancer has got through: stage-zero CLL, asymptomatic, found in blood work (on the plan a year). Everywhere else auto-flagged it as cancer','✅ Pregnancy: planning yes, currently pregnant no']],
    ['Deadlines & timing',['15th: submit','25th: client signature deadline','🔴 Two different cutoffs on one carrier; do not conflate them','Last week of Nov: renewal email lands; do not call clients to re-enrol before it','⚠️ Draft day unresolved: the 20th on file, the 27th in the 9 Nov call notes']]]},

 'bright-life':{name:'Bright Life',
  login:[['Back office (all agents)','https://www.mvpbackoffice.com','']],
  contracting:[['Contracting','https://contract.mvpbackoffice.com/home/landing','Use this path: it carries nobody’s name. An older link with another agent’s name in it is in circulation; ignore it.'],
               ['Certification and recertification','https://networkpros-recruitmenthub.com','Access code Recruiter · programme line 1-844-500-8729']],
  support:[['Support ticket: product questions','https://support.everon.tech/support/bright-life','The fastest route; use it first. Enter the email you contacted them from and it sends a 6-digit code. The plain /login page on that domain is the staff sign-in and will not let an agent in.'],
           ['Support ticket: contracting, hierarchy, back office','https://support.everon.tech/support/recruiter-support','']],
  addState:{how:'Add it yourself inside the management portal. No email needed.',url:'https://www.mvpbackoffice.com'},
  phones:[['If you get stuck','800-838-0007 · certification 844-500-8729 · 866-890-3741 · 636-215-1158'],['Dedicated agent support','David Whitlock, 636-215-1158'],['Training','Tuesday and Thursday, 9:00am central, on Zoom']],
  notes:[['Underwriting & knockouts',['❌ Coverage can be declined up to 3 days before the effective date: “approved” is not final','✅ Type 2 diabetes with insulin is accepted; type 1 is not',
      '🔴 Bright Life is the answer to a ManhattanLife health knockout: that is its role on the ladder.','🔴 GLP-1: Not Covered, stated explicitly on the PPO brochure, in network and out.','⚠️ “$0 Copay” on brand-name drugs is not what it looks like: both brochures show $0 and it does not mean free.']]]},

 'amerus':{name:'Amerus Summit / NBBA',
  login:[['Quoting and member site','https://quoting-plaform.vercel.app/dashboard','The misspelling is correct: “plaform”, no second t. Fixing the typo breaks the link. The plan cards only appear once you are signed in.']],
  contracting:[['Contracting form','https://quoting-plaform.vercel.app/contracting?npn=18250891','Four steps: contracting, direct deposit, W-9, review & sign. The npn= at the end is the upline it contracts you under.']],
  phones:[['Agent support','agentsupport@businessbenefitalliance.com'],['Billing','888-952-6247']],
  notes:[['At a glance',['🔑 Never derive a commissionable value from the premium. It is not a formula: read the carrier’s sheet','✅ Commission rate: the 16% claim resolves and is right (⚠️ one field source says both 15% and 16%)',
      '🔴 NBBA is a paid membership: the client pays it, $24.95/month plus $99 up front, on top of premium. This is not in the decision tree','⚠️ Who qualifies: a US-registered business with under 49 employees','🔑 One chassis, different gap sizes: pay more premium, get a bigger gap, keep less exposure']],
    ['Underwriting & knockouts',['🔴 Not covered at all: dialysis · transplants · infertility · sleep studies · bariatric surgery','🔴 Tight limits on VL1500: labs, X-ray and imaging 3 a year each · 3 outpatient surgeries · 2 ICU',
      '🔴 Specialty drugs $200 per prescription, and specialty drugs with a gross cost over $2,500 are treated differently again','🔴 Resolve generic→brand before searching the formulary, and note hydroxyurea / HYDREA is absent from it, the very drug that bars an AFC application']]]},

 'aither':{name:'Enrollment First (Aither)',
  login:[['Broker back office: eCONNECT','https://brokers.enrollfirst.com','Dashboard, Book of Business, Network, Recruiting, Reports, Products, Resources. My Account (profile menu, top right) holds Licences, E&O and W9 with Upload New, plus your commission statements.']],
  client:[['Where the client goes','','ID cards and plan documents live only in the Rolling Strong app, Insurance Hub, from the effective date.'],
          ['Provider search: Pro and Max','https://www.firsthealthlbp.com','First Health, an Aetna subsidiary. 🔴 Hospitals appear in the search but are not covered on these plans.'],
          ['Provider search: Bronze','https://providersearch.multiplan.com','MultiPlan, now called Claretiv: pick PHCS Practitioner & Ancillary.'],
          ['Dental and vision member site','https://www.brightbenefits.com/member','Bright Benefits: BrightSmile dental, BrightVision powered by Davis Vision.'],
          ['GLP-1 programme','https://glp.enrollfirst.com','Third party, not part of the plan.'],
          ['Training webinars','https://www.gotostage.com/channel/d2b7fa99d6864b5c9f45a1e85ba8a3cf','Named in the approval email.']],
  wnNote:'No writing number: what credits you is the quote email sent from your own portal, or your personal members.enrollfirst.com enrolment link under Resources → Enrollment Links.',
  addState:{how:'Upload it in eCONNECT: My Account → Licences → Upload New.',url:'https://brokers.enrollfirst.com'},
  phones:[['Broker support','866-951-8404 (M–F 8:00–5:30 EST) · brokersupport@enrollfirst.com'],['Client finishing an enrolment','866-816-6786, Member Service, M–F 8–7 EST'],
          ['Client cancelling, changing details, billing, ID cards, claims','866-524-5591, Member Account Support, M–F 8–7 EST. You cannot do any of this for them'],
          ['Commissions','commissions@enrollfirst.com'],['Group sales','sales@enrollfirst.com · 866-951-8414 (⚠️ the portal FAQ says 866-951-8418; settle it with Broker Support before sending a group). Group quotes are built by their sales team, not by you.'],
          ['Groups 50+, PEOs, associations','Brittney Honeycutt · bhoneycutt@enrollfirst.com · 865-684-1028'],['Trucking groups','Dan Pruitt · dpruitt@enrollfirst.com · 865-243-3900'],
          ['App problems','techsupport@rollingstrong.com'],['Entity','Enrollment First, Inc., 237 Gore Road, Knoxville TN 37919'],
          ['Telemedicine: how the client switches it on','RelyMD, patient.relymd.app · 855-879-4332. They must pick Find benefit sponsor and type “Enrollment First, Inc - Medical”. The primary must activate before any dependent can use it; dependents 18+ need their own account. Providers see children aged 2 and up'],
          ['GLP-1 programme','glp.nawp.us: $0 virtual visit then from $199/month all in. Compounded semaglutide via the CareGLP network, not a plan benefit']],
  notes:[['Underwriting & knockouts',['✅ Guaranteed Acceptance: no evidence of insurability','🔴 62 exclusions on the metallic plans, including: radiation and chemotherapy · dialysis · organ and tissue transplantation · biotech and specialty drugs including biologics · NICU · CAR-T and gene therapies · skilled nursing · DME and prosthetics · hospice and long-term care · rehabilitative therapies · chiropractic · sleep-apnoea diagnosis and treatment · adult routine eye care · children’s dental and vision',
      '🔴 It is guaranteed issue precisely because it does not pay for the expensive things. A cancer or renal patient is not protected by this plan.','🔴 Hospital and facility claims are “Copay + Balance Subject to Referenced Based Pricing”: real balance-billing exposure.',
      'Pharmacy: preventive generics $0, non-preventive not covered under the plan; a separate DataRx benefit caps at $750 per person, $1,500 per family a year and is not available in NY, SD, WA.',
      '⚠️ GLP-1s are not covered by the pharmacy benefit, whatever the reason prescribed. The partnership offers them separately from $199/month through a third party: describe it as a discount programme beside the insurance. Specialty drugs are not covered at all. On the accident plan, treatment outside the United States or Canada is excluded, along with professional or semi-professional sport and a named list of adventure sports.']],
    ['Deadlines & timing',['Enrol by the 23rd in a 30-day month, the 24th in a 31-day month, for the 1st of the next month','Effective date is the 1st after a 7-day waiting period','🔴 Client must sign the joinder in the app within 30 days of the effective date or coverage is at risk','Commission statements post on the 25th']]],
  flags:['GLP-1 address: the guide prints glp.enrollfirst.com; the client-facing flyer says glp.nawp.us.','Group sales: 866-951-8414 on the contact sheet, 866-951-8418 in the portal FAQ.']},

 'amaze':{name:'Amaze Health',
  login:[['Request your free courtesy account','https://learn.amazehealth.com/amaze-courtesy-account-request-1/','Free for you as an agent: use it yourself so you can describe it honestly. Company HealthFirst · Partner Code T6163TB1.'],
         ['The 30-minute webinar','https://amazehealth.com/welcome','How they explain the platform. Sit it after the account is live.'],
         ['Member login','https://app.amazepbc.com','']],
  phones:[['Member support','(720) 575-6614: login trouble and general questions'],['App support','App.Support@AmazePBC.com']],
  notes:[['Two different things, and only one is free',['Courtesy account (you and your family): free, through the request page above. Fully functional, not a demo.','Concierge TeleHealth + RxValet (clients): $99.99 a month flat, through your own registration link. The platform runs on app.amazepbc.com.',
      'Once your account is live: download the Amaze Health app (the username is in the welcome email; you set the password on first login), then sit the 30-minute webinar.','⚠️ Their welcome page prints 720-575-6614 but the link behind it dials 720-577-5251. Use 720-575-6614.',
      '“Virtual dental and ortho support” is advice, not dental cover. It does not replace DVH.','⚠️ Their savings figures are theirs (ER visits down 40%+, over half of urgent care visits gone): say “Amaze reports” if you say it at all, never as what this client will save.']],
    ['Client flyer',['Page 1, what Amaze is: mypoppro.com/tool/docs/amaze-overview.pdf, the presentation page.','Page 2, setting the account up: mypoppro.com/tool/docs/amaze-setup.pdf, after the sale. ⚠️ Page 2 never goes out alone: send it next to your own Amaze sign-up link or the client dead-ends on step one. English only.']]]}
};

/* Every carrier's back office in one table (Where is it?). Order and wording from Jesse's "every carrier back office" list. */
window.BACK_OFFICES=[
 ['ManhattanLife','manhattan-life',[['Agent back office, health business','https://agent.manhattanlife.com'],['Life & annuity producer portal','https://producer.manhattanlife.com/life/account/login.aspx?AsAgent'],['Contracting (agency login)','https://easyappoint.manhattanlife.com/'],['Your own product links','https://direct.manhattanlife.com'],['Where to send a client','https://clients.manhattanlife.com/#/']]],
 ['USA Health · Triad-Cigna','cigna-triad',[['Write business / view your clients','https://www.1enrollment.com/manage/index.cfm']]],
 ['Bright Life','bright-life',[['Back office','https://www.mvpbackoffice.com'],['Certification and recertification','https://networkpros-recruitmenthub.com'],['Support ticket','https://support.everon.tech/support/bright-life']]],
 ['Amerus Summit / NBBA','amerus',[['Quoting and member site','https://quoting-plaform.vercel.app/dashboard']]],
 ['Enrollment First (Aither)','aither',[['Broker back office: eCONNECT','https://brokers.enrollfirst.com']]],
 ['Amaze Health','amaze',[['Request your courtesy account','https://learn.amazehealth.com/amaze-courtesy-account-request-1/']]],
 ['Iron Health (Detego / PSM)','',[['Write business','https://www.1enrollment.com/manage/index.cfm'],['Suitability form, every application','https://discover.ironhealthbenefits.com/suitability/'],['PSM certificate','https://populationsciencemanagement.com/recruiters/']]],
 ['LifeX','',[['Write business','https://www.1enrollment.com/manage/index.cfm'],['Where the member goes','https://employeewellnesshub.app/login'],['Provider search (PHCS)','https://providersearch.multiplan.com']]],
 ['Philadelphia American (PALIC / New Era)','',[['New Era agent portal','https://apps.neweralife.com/AgentPortal']]],
 ['SB/A MEC Plan','',[]],
 ['UnitedHealthcare (UHOne)','',[]]];

/* Provider and dentist lookups, by network (the network the plan uses is often not the name on the card) */
window.PROVIDER_LOOKUPS=[
 ['First Health','ManhattanLife, Amerus VL First Health','https://www.firsthealthlbp.com/LocateProvider','Always ring the office and confirm: participation changes.'],
 ['First Health via Iron Health / PSM','','https://www.firsthealthlbp.com/LocateProvider','🔑 Access code DETEGO. Read the notice, Continue, then search.'],
 ['PHCS (MultiPlan)','LifeX, Amerus VL PHCS, Bright Life','https://providersearch.multiplan.com','Highlight PHCS first. For PSM RBP pick Practitioner and Ancillary.'],
 ['UnitedHealthcare fixed indemnity','','https://providersearch.multiplan.com','⚠️ It runs on MultiPlan, not a UnitedHealthcare directory.'],
 ['Cigna PPO','Triad, Amerus Ultimate PPO','https://hcpdirectory.cigna.com',''],
 ['Bright Life','','https://provider.brightlifehw.com',''],
 ['Careington','ManhattanLife DVH','https://www.careington.com','DentistSearch.'],
 ['Bento','Sparkle Care dental','https://bento.net/sparkle/','Pick Bento+Cigna or Bento+DenteMax before searching.'],
 ['Delta Dental','','https://www.deltadental.com/member/find-a-dentist',''],
 ['VSP vision','','https://www.vsp.com/eye-doctor','Pairs with Delta Dental.'],
 ['UnitedHealthcare dental','','https://dentalsearch.yourdentalplan.com',''],
 ['Humana LifeX dental & vision','','https://findcare.humana.com','Dentists and eye doctors on one search.']];

/* The ancillary services: where clients actually save money (client codes) */
window.CLIENT_SAVINGS=[
 ['First Health: provider lookup','800-226-5116','https://www.firsthealthlbp.com','FHIND'],
 ['DirectLabs','1-800-908-0000','','R-MLAC (required on phone orders)'],
 ['Green Imaging','1-844-968-4647 · text 713-524-9190','https://greenimaging.net',''],
 ['CareGuide','469-902-2267','https://cgasaves.com',''],
 ['DirectionRx: cash-pay compounded pharmacy (GLP-1s, peptides). The answer when a client wants a drug no plan here covers.','','DRX','DRXCODE'],
 ['EasyCare2Go','1-866-731-3017','','']];
