#!/usr/bin/env python3
"""Validate scenarios.json so the daily no-AI agent never breaks. Prints OK or the problems."""
import json,os,sys
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'scenarios.json');sc=json.load(open(p));bad=[];titles=set()
for kind in ('doc','sketch'):
    for s in sc[kind]:
        t=s.get('title','?')
        need=['title','open','line1','line2','labels','end','caption']+(['notes'] if kind=='doc' else ['stickies'])
        bad+=[f'{t}: missing {k}' for k in need if k not in s]
        if t in titles:bad.append(f'{t}: duplicate title')
        titles.add(t)
        if len(s.get('open',[]))!=2 or any(len(w)>8 for w in s.get('open',[])):bad.append(f'{t}: open must be 2 words/phrases of max 8 characters')
        if len(s.get('labels',[]))!=3:bad.append(f'{t}: needs 3 labels')
        if any(len(x)>28 for x in [s.get('line1',''),s.get('line2','')]):bad.append(f'{t}: line1/line2 max 28 characters')
        if kind=='doc':
            L=s.get('notes','').split('\n')
            if len(L)!=4 or not L[0].startswith('Decision: ') or not all(l.startswith('Action: @') for l in L[1:]):bad.append(f'{t}: notes = 1 "Decision: " line + 3 "Action: @Name" lines')
            bad+=[f'{t}: note line over 45 characters: {l}' for l in L if len(l)>45]
        else:
            if len(s.get('stickies',[]))!=3 or any(len(x)>11 for x in s.get('stickies',[])):bad.append(f'{t}: 3 stickies of max 11 characters')
        if 'marrow.team' not in s.get('caption','') or s.get('caption','').count('#')!=5:bad.append(f'{t}: caption needs marrow.team and exactly 5 hashtags')
print('OK',len(sc['doc']),'doc',len(sc['sketch']),'sketch') if not bad else print('\n'.join(bad));sys.exit(1 if bad else 0)
