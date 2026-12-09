# Real DW stories per category (dailywire.com/topic/<t>, __NEXT_DATA__ initialPage.items) -> public/fc/cat/<cat>/*.webp
# and src/ideas-data.json. Pictures come from imgix in the crops the CMS serves: 16:9 and 1:1 (faces).
import json, re, subprocess, sys, os, urllib.request
SRC = sys.argv[1]
CATS = {'faith': ['faith', 'religion', 'christianity', 'church'], 'economy': ['economy', 'finance'], 'sports': ['sports'], 'lifestyle': ['lifestyle', 'food', 'health']}
out = {}
for cat, topics in CATS.items():
    os.makedirs(f'public/fc/cat/{cat}', exist_ok=True)
    arts, eps, shorts, seen = [], [], [], set()
    for t in topics:
        h = open(os.path.join(SRC, t + '.html')).read()
        d = json.loads(re.search(r'<script id="__NEXT_DATA__" type="application/json">(.*?)</script>', h, re.S).group(1))
        for x in d['props']['pageProps'].get('initialPage', {}).get('items', []):
            if x.get('title') in seen or not (x.get('media') or {}).get('src'): continue
            seen.add(x.get('title'))
            by = x.get('byline') or {}
            it = {'id': str(x.get('id'))[:12].replace('-', ''), 't': x['title'].strip(), 'by': by.get('name') or '', 'dek': x.get('dek') or '', 'kind': x.get('kind'),
                  'mins': x.get('readTime'), 'dur': x.get('durationLabel'), 'img': x['media']['src'], 'op': x.get('isOpinion')}
            (arts if it['kind'] == 'article' else eps if it['kind'] == 'episode' else shorts).append(it)
    keep = arts[:24] + eps[:8] + shorts[:12]
    for it in keep:
        base = it['img'].split('?')[0]
        crops = [('', '16:9', 1280)] if it['kind'] != 'short' else [('', '9:16', 720)]
        if it['kind'] == 'article': crops.append(('-sq', '1:1', 800))
        for suf, ar, w in crops:
            dst = f"public/fc/cat/{cat}/{it['id']}{suf}.webp"
            if os.path.exists(dst): continue
            url = f"{base}?ar={ar}&fit=crop&crop=faces&w={w}&auto=format&fm=jpg&q=82"
            tmp = f"/tmp/ideas-{cat}-{it['id']}{suf}.jpg"
            try:
                urllib.request.urlretrieve(url, tmp)
                subprocess.run(['cwebp', '-quiet', '-q', '82', tmp, '-o', dst], check=True)
            except Exception as e:
                print('fail', cat, it['id'], e)
    out[cat] = {'articles': arts[:24], 'episodes': eps[:8], 'shorts': shorts[:12]}
    print(cat, len(arts[:24]), 'articles', len(eps[:8]), 'episodes', len(shorts[:12]), 'shorts')
json.dump(out, open('src/ideas-data.json', 'w'), ensure_ascii=False, indent=1)
