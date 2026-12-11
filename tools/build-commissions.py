#!/usr/bin/env python3
"""Builds tool/commission-data.js (the Carrier Hub's Commissions page) from the CSV exports in tools/commissions-src/.
Source: the RAS Current Agent Commission Schedule Google Sheet (Jesse, 11 Dec 2026), only the carriers in the Hub:
ManhattanLife, Ameristead, Amerus, Bright Life and AmeriBenefit (both via Compass/CHC). Re-export a tab as CSV
(File > Download > CSV) into tools/commissions-src/ and rerun: python3 tools/build-commissions.py"""
import csv, json, os, re, datetime
SRC=os.path.join(os.path.dirname(__file__),'commissions-src'); OUT=os.path.join(os.path.dirname(__file__),'..','tool','commission-data.js')
def rows(k): return [[c.strip() for c in r] for r in csv.reader(open(os.path.join(SRC,k+'.csv'),encoding='utf-8'))]
def cells(r): return [c for c in r if c]
SKIP=re.compile(r'^(Back to Start here|Open the .* sheet|Level 7 product guide|NBBA Resources|Calculator)',re.I)

def ml():
    R=rows('ml'); secs=[]; cur=None; notes=[]; last=None
    for r in R:
        c=cells(r)
        if not c or SKIP.match(c[0]): continue
        if c[0] in ('Product',) or c[0].startswith('Level 8'): continue
        if len(r)>3 and r[3].startswith('Level 8'): continue
        if len(c)==1:
            t=c[0]
            if len(t)<40 and not t.endswith('.'): cur={'title':t,'rows':[],'notes':[]}; secs.append(cur)
            elif cur is not None and secs: (cur['notes'] if not t.startswith('Source:') else notes).append(t)
            else: notes.append(t)
            continue
        if cur is None: continue
        prod, where = r[1], re.sub(r'see row \d+','see the note below',r[2]); fy=r[3:7]; per=r[8] if len(r)>8 else ''; ren=r[9:13] if len(r)>12 else []
        if prod: last={'product':prod,'where':where,'fy':fy,'renew':[[per,ren]]}; cur['rows'].append(last)
        elif last and per: last['renew'].append([per,ren])
    secs=[x for x in secs if x['rows']]   # the sheet's own title row isn't a table
    return {'levels':['Level 8 · Producer','Level 7 · Producer','Level 6 · GA','Level 5 · MGA'],'sections':secs,'notes':notes}

def amst():
    R=rows('amst'); out=[]; levels=None; notes=[]
    for r in R:
        c=cells(r)
        if not c or SKIP.match(c[0]): continue
        if c[0]=='Plan group': levels=c[1:]; continue
        if levels and len(c)==len(levels)+1: out.append({'plan':c[0],'pay':c[1:]}); continue
        if len(c)==1 and levels: notes.append(c[0])
    return {'levels':levels,'rows':out,'notes':notes,'basis':'Same dollar amount for every household'}

def amerus():
    R=rows('amerus'); vals={}; order=[]; flat=[]; notes=[]
    for r in R:
        c=cells(r)
        if len(r)>3 and r[1] and r[2] in ('Individual','Individual + spouse','Individual + children','Family'):
            if r[3].startswith('$'):
                if r[1] not in vals: vals[r[1]]={}; order.append(r[1])
                vals[r[1]][r[2]]=r[3]
            elif r[3]=='Flat rate' and r[1] not in flat: flat.append(r[1])
    for r in R:
        c=cells(r)
        if len(c)==1 and ('flat amount' in c[0] or 'portal plan names' in c[0] or c[0].startswith('Source checked')) and 'row 75' not in c[0]: notes.append(c[0])
    return {'households':['Individual','Individual + spouse','Individual + children','Family'],'rates':['7%','8%','9%','10%','11%','12%'],
            'plans':[{'plan':p,'value':vals[p]} for p in order],'flat':flat,'notes':notes}

def chc(k):
    R=rows(k); out=[]; head=''
    for r in R:
        c=cells(r)
        if len(r)>2 and r[1] and r[1].startswith('Compass'): head=r[1]
        if len(r)>15 and r[2] and r[3] and (r[5].startswith('$') or r[5].endswith('%')):
            out.append({'group':r[2],'product':r[3],'y1':r[5:10],'y2':r[11:16]})
    for r in R:
        if len(r)>1 and r[1].startswith('Compass'): head=r[1]
    return {'levels':['CHC Level 1','CHC Level 2','CHC Level 3','CHC Level 4','CHC Level 5'],'rows':out,'source':head}

D={'source':'RAS Current Agent Commission Schedule (Google Sheet), copied into MyPopPro '+datetime.date.today().isoformat(),
   'carriers':[
    {'id':'manhattan-life','name':'ManhattanLife','kind':'ml','how':['Your level is in the footer of the commission schedule attached to your EasyAppoint (EZ) contracting email, or in your signed paperwork.','Match that level to the product and state below.'],'data':ml()},
    {'id':'bright-life','name':'Bright Life','kind':'chc','via':'Compass / CHC','how':['Your CHC level is in the contracting confirmation for Bright Life. Not there? Ask your manager.','Find the product and household, then read across to your level.'],'data':chc('bl')},
    {'id':'ameristead','name':'Ameristead','kind':'amst','how':['Search your contracting email for “Complete your Ameristead contracting”. The number after KMG- in your passcode is the level you started at.','If your contract has changed since, confirm your current level with your manager.'],'data':amst()},
    {'id':'amerus','name':'Amerus','kind':'amerus','how':['Sign in to the Amerus agent portal: your commission percentage is on the dashboard. Blank, or your agency pays you? Confirm it with your manager.','Your pay is the plan’s commissionable value times your percentage.'],'portal':'https://businessbenefitalliance.com/login','data':amerus()},
    {'id':'ameribenefit','name':'AmeriBenefit','kind':'chc','via':'Compass / CHC','how':['Your CHC level is in the contracting confirmation for AmeriBenefit. Not there? Ask your manager.','Find the product and household, then read across to your level.'],'data':chc('ab')}],
   'none':['Cigna Triad','Aither','Amaze']}
open(OUT,'w',encoding='utf-8').write('/* GENERATED by tools/build-commissions.py - do not edit by hand. Agent-only: the Carrier Hub never shows on the client screen. */\nwindow.COMMISSIONS='+json.dumps(D,ensure_ascii=False,separators=(',',':'))+';\n')
print('wrote',OUT); print({c['id']:(len(c['data'].get('rows',[]) or c['data'].get('sections',[]) or c['data'].get('plans',[]))) for c in D['carriers']})
