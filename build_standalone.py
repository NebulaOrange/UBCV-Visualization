import json,base64,re
from pathlib import Path
def read(p):return Path(p).read_text()
def inline(page,css,js):
 h=read(page+'.html')
 h=re.sub('<link rel="stylesheet"[^>]*>',lambda m:'<style>'+read('src/'+css+'.css')+'</style>',h)
 h=re.sub('<script type="importmap">.*?</script>','',h,flags=re.S)
 code=read('src/'+js+'.js').replace("import * as THREE from 'three';","const THREE=await import(URL.createObjectURL(new Blob([atob('"+base64.b64encode(Path('src/three.js').read_bytes()).decode()+"')],{type:'text/javascript'})));")
 code=code.replace("fetch('./data/'+name+'.json')","snapshot(name)").replace("fetch('data/'+n+'.json')","snapshot(n)").replace('location.search','location.hash.slice(6)').replace('walk.html','#walk')
 h=h.replace('walk.html','#walk').replace('./index.html','#atlas')
 return re.sub('<script type="module".*?</script>',lambda m:'<script type="module">try{'+code+'}catch(e){document.body.innerText=e.message+" · Return to the atlas using Back."}</script>',h,flags=re.S)
a=inline('index','atlas','atlas')
w=inline('walk','style','main')
# Recreate the chosen document on hash navigation.
snap='{structures:'+read('data/structures.json')+',surfaces:'+read('data/surfaces.json')+',land:'+read('data/land.json')+'}'
out='<!doctype html><meta charset="utf-8"><script>window.snapshot=n=>({json:()=>data[n]});const data='+snap+';window.onhashchange=()=>location.reload();document.write(location.hash.startsWith("#walk")?'+json.dumps(w).replace('</','<\\/')+':'+json.dumps(a).replace('</','<\\/')+')</script>'
Path('../UBC-Campus-Tour-v0.6.html').write_text(out)
