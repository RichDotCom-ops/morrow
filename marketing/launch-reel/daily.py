#!/usr/bin/env python3
"""Daily reel agent with NO AI calls: pick the least recently used scenario, build the reel,
commit it to v/, and post it to Instagram with the Graph API if IG_ACCESS_TOKEN is set.
Env: IG_ACCESS_TOKEN, IG_USER_ID (default 17841437674402716), IG_GRAPH_HOST (default graph.facebook.com),
DRY_RUN=1 (build only: no commit, no post)."""
import json,os,sys,subprocess,datetime,time,urllib.request,urllib.parse,urllib.error,zoneinfo
HERE=os.path.dirname(os.path.abspath(__file__));REPO=os.path.abspath(os.path.join(HERE,'..','..'))
TZ=zoneinfo.ZoneInfo('America/Kentucky/Louisville');today=datetime.datetime.now(TZ).date().isoformat()
DRY=os.environ.get('DRY_RUN')=='1'
status_path=os.path.join(HERE,'status.json')
def save_status(**k):
    st={'date':today,'time_utc':datetime.datetime.utcnow().isoformat(timespec='seconds')+'Z',**k}
    json.dump(st,open(status_path,'w'),indent=1);print(json.dumps(st))
def git(*a):subprocess.run(['git',*a],cwd=REPO,check=True)
# 1 pick scenario
sc=json.load(open(os.path.join(HERE,'scenarios.json')))
used_path=os.path.join(HERE,'configs','used.txt')
used=[l.split(' ',1) for l in open(used_path).read().splitlines() if ' ' in l]
if any(d==today for d,_ in used) and not DRY:save_status(state='skipped',note='a reel was already made today');sys.exit(0)
last={}
for d,t in used:last[t.strip()]=d
pool=[('doc',s) for s in sc['doc']]+[('sketch',s) for s in sc['sketch']]
kind,s=min(pool,key=lambda ks:(last.get(ks[1]['title'],''),ks[1]['title']))
# 2 config from the layout template
cfg=json.load(open(os.path.join(HERE,'configs','owners.json' if kind=='doc' else 'sketch.json')))
for k in ['title','open','line1','line2','end']:cfg[k]=s[k]
for seg,l in zip(cfg['segments'],s['labels']):seg['label']=l
if kind=='doc':cfg['steps'][0]['text']=s['notes']
else:
    st=[x for x in cfg['steps'] if x.get('do')=='sticky']
    for x,t in zip(st,s['stickies']):x['text']=t
for x in cfg['steps']:x.pop('full',None)
cfg_path='/tmp/today_cfg.json';json.dump(cfg,open(cfg_path,'w'))
out='/tmp/reel.mp4'
subprocess.run(['python3',os.path.join(HERE,'make_reel.py'),cfg_path,out],check=True)
if DRY:save_status(state='dry_run',title=s['title']);sys.exit(0)
# 3 publish file
name=f'reel-{today}.mp4';subprocess.run(['cp',out,os.path.join(REPO,'v',name)],check=True)
open(used_path,'a').write(f"{today} {s['title']}\n")
url=f'https://raw.githubusercontent.com/RichDotCom-ops/morrow/main/v/{name}'
save_status(state='built',title=s['title'],video_url=url)
git('add',f'v/{name}',used_path,status_path)
git('-c','user.name=Marrow reel bot','-c','user.email=noreply@marrow.team','commit','-qm',f'Daily reel {today}: {s["title"]}')
git('push','-q','origin','HEAD:main')
for _ in range(12):
    time.sleep(10)
    try:
        if urllib.request.urlopen(urllib.request.Request(url,method='HEAD')).status==200:break
    except Exception:pass
# 4 post to Instagram (no AI): create container, wait, publish
tok=os.environ.get('IG_ACCESS_TOKEN')
if not tok:save_status(state='built_not_posted',title=s['title'],video_url=url,note='IG_ACCESS_TOKEN secret is not set');sys.exit(0)
host=os.environ.get('IG_GRAPH_HOST') or 'graph.facebook.com';uid=os.environ.get('IG_USER_ID') or '17841437674402716'
def call(path,data=None,fields=None):
    if data is None:
        req=f'https://{host}/v21.0/{path}?'+urllib.parse.urlencode({'fields':fields or 'id','access_token':tok})
    else:
        req=urllib.request.Request(f'https://{host}/v21.0/{path}',data=urllib.parse.urlencode({**data,'access_token':tok}).encode())
    try:return json.load(urllib.request.urlopen(req,timeout=60))
    except urllib.error.HTTPError as e:raise RuntimeError(e.read().decode()[:500])
err=None
for attempt in range(2):
    try:
        c=call(f'{uid}/media',{'media_type':'REELS','video_url':url,'caption':s['caption'],'share_to_feed':'true','thumb_offset':'8600'})
        code=None
        for _ in range(40):
            time.sleep(15);code=call(c['id'],fields='status_code').get('status_code')
            if code in('FINISHED','ERROR','EXPIRED'):break
        if code!='FINISHED':raise RuntimeError(f'container status {code}')
        pub=call(f'{uid}/media_publish',{'creation_id':c['id']})
        save_status(state='posted',title=s['title'],video_url=url,media_id=pub.get('id'));err=None;break
    except Exception as e:err=str(e);time.sleep(30)
if err:save_status(state='post_failed',title=s['title'],video_url=url,error=err)
git('add',status_path);git('-c','user.name=Marrow reel bot','-c','user.email=noreply@marrow.team','commit','-qm',f'Reel status {today}');git('push','-q','origin','HEAD:main')
if err:sys.exit(1)
