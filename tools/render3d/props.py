"""Gathers toys that are already on the shelves into small sheets of their own, so the map and the portrait frames need one file each:
app/scenes/tNN.webp (the toys beside the track in world NN, four to a row, 256 px) and app/avatar/crests.webp (twenty frame crests, 150 px).
  python props.py"""
import json, os, subprocess
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(HERE, '..', '..', 'app')
worlds = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./worlds.js').WORLDS))"], cwd=APP))
where = {t[0]:(q['id'], i) for q in json.load(open(f'{APP}/toys/shelves.json')) for i, t in enumerate(q['items'])}; sheets = {}
def toy(name):
    shelf, i = where[name]; sh = sheets.get(shelf) or sheets.setdefault(shelf, Image.open(f'{APP}/toys/{shelf}.webp').convert('RGBA')); return sh.crop((i%4*320, i//4*320, i%4*320+320, i//4*320+320))
size = 0
for w in worlds:
    names = [t for t in dict.fromkeys(w['toys'] or []) if t in where]
    if not names: continue
    sh = Image.new('RGBA', (1024, 256*-(-len(names)//4)))
    for i, t in enumerate(names): sh.paste(toy(t).resize((256, 256), Image.LANCZOS), (i%4*256, i//4*256))
    f = f'{APP}/scenes/t{w["id"][1:]}.webp'; os.makedirs(os.path.dirname(f), exist_ok=True); sh.save(f, quality=84, method=6, alpha_quality=88); size += os.path.getsize(f)
sh = Image.new('RGBA', (750, 600))
for i, w in enumerate(worlds): sh.paste(toy(w['crest']).resize((150, 150), Image.LANCZOS), (i%5*150, i//5*150))
sh.save(f'{APP}/avatar/crests.webp', quality=88, method=6, alpha_quality=90); print(f'{size/1e6:.2f} MB of toys beside the track, crests {os.path.getsize(f"{APP}/avatar/crests.webp")//1024} kB')
