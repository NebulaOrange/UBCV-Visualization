const $=id=>document.getElementById(id), map=$('map'), c=map.getContext('2d');
const eras=['Before 1950','1950–1979','1980–1999','2000–2009','2010–2023','Undated'];
const uses=['Academic / R&D','Housing','Athletics','Services','Other uses','Unmatched'];
const eraColors=['#ba5941','#ed9753','#e5c363','#47a999','#517eb5','#a5aaa9'];
let colors=eraColors;
let buildings,ground,selected,mode='era',names=true,year=2023,timer,drag,hits=[],cx=0,cy=0,k=1;
const narrow=()=>innerWidth<=900;
function prepare({properties:p,geometry:g}){
  const path=new Path2D(),points=[];
  for(const poly of g.type==='Polygon'?[g.coordinates]:g.coordinates){
    for(const ring of poly){
      ring.forEach(([lon,lat],i)=>{
        const x=(lon+123.252)*72650,y=(49.266-lat)*111320;
        if(!i)path.moveTo(x,y);else path.lineTo(x,y);
        points.push([x,y]);
      });
      path.closePath();
    }
  }
  const bounds=[0,1].map(i=>{const a=points.map(pt=>pt[i]);return [Math.min(...a),Math.max(...a)]});
  const [[l,r],[t,b]]=bounds;
  const date=p.YEAR_BL,u=p.ubcDetails?.BLDG_USAGE;
  return {p,path,l,r,t,b,x:(l+r)/2,y:(t+b)/2,name:p.NAME||p.BLDG_CODE||'Unnamed structure',date,u,
    era:!date?5:date<1950?0:date<1980?1:date<2000?2:date<2010?3:4,
    usage:!u?5:/Academic|Research/.test(u)?0:/Housing/.test(u)?1:u==='Athletics'?2:u==='Services'?3:4};
}
function active(b){return b.date?b.date<=year:year===2023}
function swatch(i){return '<i style="background:'+colors[i]+'"></i>'}
function focusX(){return innerWidth/2+(narrow()?0:168)}
function focusY(){return (innerHeight-125)/2}
function draw(){
  const w=innerWidth,h=innerHeight,d=devicePixelRatio,tx=focusX()-cx*k,ty=focusY()-cy*k;
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);
  c.save();c.translate(tx,ty);c.scale(k,k);
  const visible=o=>o.r*k+tx>=0&&o.l*k+tx<w&&o.b*k+ty>=0&&o.t*k+ty<h+100;
  for(const s of ground.filter(visible)){
    c.fillStyle=/Road|Parking|Driveway/.test(s.p.LSHARD_TYP)?'#c0c9bf':'#fffdf2';
    c.fill(s.path,'evenodd');
  }
  const list=buildings.filter(visible),labels=[];
  hits=[];
  if(selected){
    c.beginPath();c.arc(selected.x,selected.y,150,0,2*Math.PI);
    c.fillStyle='#faffcf55';c.fill();c.strokeStyle='#114944';c.setLineDash([5/k,4/k]);c.lineWidth=1.5/k;c.stroke();c.setLineDash([]);
  }
  for(const b of list){
    c.fillStyle=active(b)?'#42544936':'#a5b7a737';
    c.save();if(active(b))c.translate(4,5);c.fill(b.path,'evenodd');c.restore();
  }
  for(const b of list.filter(active)){
    const z=Math.min(65,(b.p.BLDGHEIGHT||10)*.57*k);
    c.save();c.fillStyle=colors[b[mode]];
    for(let i=0;i<z;i+=1.5){
      c.fill(b.path,'evenodd');c.fillStyle='#102e4260';c.fill(b.path,'evenodd');
      c.translate(0,-1.5/k);c.fillStyle=colors[b[mode]];
    }
    c.fill(b.path,'evenodd');c.strokeStyle=b===selected?'#102f32':'#fff9e6';c.lineWidth=(b===selected?4:1)/k;c.stroke(b.path);
    hits.push([b,c.getTransform()]);c.restore();
    if(b===selected||names&&b.p.NAME&&(k>2||/Koerner Library|Barber Learning|AMS Nest|Old Auditorium|Clock Tower$|Beaty Biodiversity|Aquatic Centre|Woodward Library|Earth Sciences Building|Buchanan - A|Life Sciences Centre|Chan Centre|Museum of Anthropology|Sauder School|Brock Hall$/.test(b.name))){
      labels.push({b,x:b.x*k+tx,y:b.y*k+ty-z});
    }
  }
  c.restore();
  const occupied=[],seen=new Set();
  for(const {b,x,y} of labels.sort((a,b)=>Number(b.b===selected)-Number(a.b===selected))){
    const title=b.name.replace('Walter C. ','').replace('Irving K. ','');
    c.font='bold 12px Arial';const width=c.measureText(title).width+18;
    if(seen.has(title)||occupied.some(o=>Math.abs(o.y-y)<36&&Math.abs(o.x-x)<(width+o.width)/2+10))continue;
    occupied.push({x,y,width});seen.add(title);
    c.beginPath();c.roundRect(x-width/2,y-13,width,25,6);
    c.fillStyle=b===selected?'#103a39':'#fffef8ef';c.fill();
    c.fillStyle=b===selected?'white':'#163836';c.textAlign='center';c.fillText(title,x,y+4);
    hits.push([b,null,x,y,width]);
  }
  const metres=[10,20,50,100,200,500].find(n=>n*k>=55)||500;
  $('scale').textContent=metres+' m';$('scale').style.width=metres*k+'px';
}
function hit(x,y){
  for(let i=hits.length-1;i>=0;i--){
    const [b,m,l,t,w]=hits[i];
    if(!m){if(Math.abs(x-l)<w/2&&Math.abs(y-t)<13)return b;continue}
    const pt=new DOMPoint(x*devicePixelRatio,y*devicePixelRatio).matrixTransform(m.inverse());
    if(pt.x>=b.l&&pt.x<=b.r&&pt.y>=b.t&&pt.y<=b.b&&c.isPointInPath(b.path,pt.x*devicePixelRatio,pt.y*devicePixelRatio,'evenodd'))return b;
  }
}
const intro=$('feature').innerHTML;
function refresh(){
  $('year').value=year;$('date').textContent=year;
  $('count').textContent=buildings.filter(active).length+' structures'+(year===2023?' incl. 5 undated':'')+' · Faded footprints are outside the filter';
  [...$('bars').children].forEach((e,i)=>e.style.opacity=i+1911>year?.16:1);
  $('feature').innerHTML=intro;$('walk').href='walk.html';
  document.getElementById('walk').firstChild.textContent=selected?'Visit in 3D ':'Start campus tour ';
  if(selected){
    const b=selected,near=buildings.filter(a=>a!==b&&active(a)&&Math.hypot(a.x-b.x,a.y-b.y)<=150);
    $('feature').innerHTML='<small></small><h2></h2><p></p>';
    $('feature').children[0].textContent=(b.date||'Undated')+'  /  '+(b.p.BLDGHEIGHT?b.p.BLDGHEIGHT.toFixed(1)+' m':'Height unknown')+'  /  '+(b.u||'Use unknown');
    $('feature').children[1].textContent=b.name;
    $('feature').children[2].textContent=(!active(b)?'Outside year filter. ':'')+near.length+' other structures within 150 m. '+near.filter(a=>a[mode]===b[mode]&&b[mode]!==5).length+' share its '+(mode==='era'?'era':'use group')+'.';
    $('walk').href='walk.html?id='+b.p.VBST_UID;
  }
  draw();
}
function select(b,zoom=false){
  selected=b;
  if(b&&(zoom||narrow())){cx=b.x;cy=b.y;k=1.65}
  if(b&&narrow()){fold(false);document.querySelector('aside').scrollTop=999;}
  refresh();
}
function theme(m){
  mode=m;colors=m==='era'?eraColors:['#467eae','#c77855','#9a75ae','#d3a643','#429886','#a5aaa9'];
  for(const id of ['era','usage'])$(id).classList.toggle('on',id===m);
  $('legend').innerHTML=(m==='era'?eras:uses).map((s,i)=>'<div>'+swatch(i)+s+'</div>').join('');
  refresh();
}
function resize(){map.width=innerWidth*devicePixelRatio;map.height=innerHeight*devicePixelRatio;draw()}
function zoom(f,x=focusX(),y=focusY()){
  const next=Math.min(6,Math.max(.14,k*f));
  cx+=(x-focusX())*(1/k-1/next);cy+=(y-focusY())*(1/k-1/next);k=next;draw();
}
function fold(closed){document.querySelector('aside').classList.toggle('closed',closed);$('fold').textContent=closed?'+':'−'}
function pause(){clearInterval(timer);timer=null;$('play').textContent='▶︎'}
async function init(){
  [buildings,ground]=await Promise.all(['structures','surfaces'].map(async n=>(await (await fetch('data/'+n+'.json')).json()).map(prepare)));
  buildings.sort((a,b)=>a.y-b.y);
  const counts=Array.from({length:113},(_,i)=>buildings.filter(b=>b.date===1911+i).length);
  counts.forEach((n,i)=>{
    const bar=document.createElement('div');bar.title=(i+1911)+' · '+n+' structures';
    bar.style.height=n/Math.max(...counts)*100+'%';bar.style.background=colors[[1950,1980,2000,2010,3000].findIndex(v=>i+1911<v)];
    $('bars').append(bar);
  });
  $('year').oninput=e=>{pause();year=+e.target.value;refresh()};
  $('play').onclick=()=>{
    if(timer)return pause();
    if(year===2023)year=1911;
    $('play').textContent='Ⅱ';refresh();
    timer=setInterval(()=>{year++;refresh();if(year===2023)pause()},160);
  };
  $('search').oninput=e=>{
    const q=e.target.value.trim().toLowerCase(),box=$('results');box.replaceChildren();
    if(!q)return;
    const found=buildings.filter(b=>(b.name+' '+(b.p.BLDG_CODE||'')).toLowerCase().includes(q));
    if(!found.length)box.textContent='No matches';
    for(const b of found.slice(0,30)){
      const btn=document.createElement('button');btn.textContent=b.name+' · '+(b.date||'Undated')+' · '+b.p.VBST_UID.slice(4);
      btn.onclick=()=>{box.replaceChildren();$('search').value='';pause();year=Math.max(year,b.date||2023);select(b,true)};
      box.append(btn);
    }
  };
  $('search').onkeydown=e=>{if(e.key==='Enter')$('results').firstElementChild?.click()};
  $('fold').onclick=()=>fold(!document.querySelector('aside').classList.contains('closed'));
  $('plus').onclick=()=>zoom(1.4);$('minus').onclick=()=>zoom(1/1.4);
  $('reset').onclick=()=>{cx=cy=0;k=1;select(null)};
  $('labels').onclick=()=>{names=!names;draw()};
  for(const id of ['era','usage'])$(id).onclick=()=>theme(id);
  map.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.001),e.clientX,e.clientY)};
  map.onpointerdown=e=>{map.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx,cy};$('tip').style.display='none'};
  map.onpointermove=e=>{
    const x=e.clientX,y=e.clientY;
    if(drag){cx=drag.cx+(drag.x-x)/k;cy=drag.cy+(drag.y-y)/k;draw();return}
    const b=hit(x,y),tip=$('tip');map.style.cursor=b?'pointer':'grab';
    tip.style.display=b?'block':'none';
    if(b){tip.textContent=b.name+' · '+(b.date||'Undated');tip.style.left=Math.min(innerWidth-tip.offsetWidth-8,x+14)+'px';tip.style.top=y+15+'px'}
  };
  map.onpointerleave=()=>$('tip').style.display='none';
  map.onpointercancel=()=>drag=null;
  map.onpointerup=e=>{if(drag&&Math.hypot(drag.x-e.clientX,drag.y-e.clientY)<5)select(hit(e.clientX,e.clientY));drag=null};
  window.onresize=resize;fold(narrow());resize();theme('era');
}
init().catch(e=>{$('count').textContent='Open via a local server or GitHub Pages. '+e.message;console.error(e)});
