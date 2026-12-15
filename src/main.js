// Campus Walk • horizontal coordinates in metres east and south of the atlas origin.
import * as THREE from 'three';
const $=id=>document.getElementById(id), T=THREE, V=T.Vector3, PI=Math.PI;
const clamp=(n,l,h)=>Math.min(h,Math.max(l,n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(63,1,.06,900);
let renderer,land,buildings,surfaces,greens,goal,route,choice,inspecting;
const reach=12,walkSpeeds=[1.4,2.5,4,5.5];
let pace=1,lift=0,vertical=0,nearby=null,streetFocus=null;
let sunset=false,first=false,custom=false,seed=472,yaw=0,pitch=.12,speed=0,phase=0;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const me={x:-175,z:-110},keys=new Set(),visited=new Set();
const group=()=>new T.Group(),avatar=group(),sun=new T.DirectionalLight(),skyLight=new T.HemisphereLight();
function canvas(w,h=w){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
function texture(a,wrap=false){
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
  if(wrap)t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
function mesh(geo,mat,parent=scene){
  const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
}
function paint(color){return new T.MeshLambertMaterial({color})}
function resize(){
  renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
}
function terrain(x,z){
  const a=clamp((x+1000)/10,0,299.999),b=clamp((z+1000)/10,0,389.999);
  const i=Math.floor(a)+301*Math.floor(b),u=a%1,v=b%1,h=land.ground;
  return ((h[i]*(1-u)+h[i+1]*u)*(1-v)+(h[i+301]*(1-u)+h[i+302]*u)*v)/10;
}
function shape(rings){
  const path=new Path2D();let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
  for(const ring of rings){
    ring.forEach(([x,z],i)=>{
      if(i)path.lineTo(x,z);else path.moveTo(x,z);
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,z);b=Math.max(b,z);
    });path.closePath();
  }
  return {path,l,r,t,b,x:(l+r)/2,z:(t+b)/2};
}
function record({geometry:g,properties:p}){
  const polygons=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(poly=>poly.map(r=>r.map(([lon,lat])=>[(lon+123.252)*72650,(49.266-lat)*111320])));
  return {...shape(polygons.flat()),polygons,p,name:p.NAME||p.BLDG_CODE||'Unnamed structure',id:p.VBST_UID,h:p.BLDGHEIGHT>1?p.BLDGHEIGHT:9};
}
const near=(s,x,z,d)=>s.r>=x-d&&s.l<=x+d&&s.b>=z-d&&s.t<=z+d;
const test=canvas(1).getContext('2d');
function blocked(x,z){
  return x< -785||x>1910||z< -875||z>2800||buildings.some(s=>near(s,x,z,0)&&test.isPointInPath(s.path,x,z,'evenodd'));
}
function drawBase(c,x,z,d,phone=false){
  c.fillStyle=phone?'#cedfc3':'#8cac60';c.fillRect(x-d,z-d,2*d,2*d);
  for(const s of surfaces){
    if(!near(s,x,z,d))continue;
    const asphalt=/Road|Driveway|Parking/.test(s.p.LSHARD_TYP);
    c.fillStyle=asphalt?(phone?'#b1b9b5':'#73797c'):(phone?'#fffdf4':'#d4cab5');
    c.fill(s.path,'evenodd');c.lineWidth=phone?.15:.38;c.strokeStyle=asphalt?'#e5dfcc':'#b6ad96';c.stroke(s.path);
  }
  for(const s of greens){
    if(!near(s,x,z,d))continue;
    c.fillStyle=s.lawn?(phone?'#c2d8b6':'#87ad5a'):(phone?'#9bbf98':'#547e47');c.fill(s.path,'evenodd');
  }
}
const tiles=new Map();
function groundTile(x,z){
  const a=canvas(1024),c=a.getContext('2d');
  c.scale(5.12,5.12);c.translate(100-x,100-z);drawBase(c,x,z,101);
  const geo=new T.PlaneGeometry(200,200,40,40);geo.rotateX(-PI/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++)p.setY(i,terrain(x+p.getX(i),z+p.getZ(i)));
  geo.computeVertexNormals();
  const mat=new T.MeshLambertMaterial({map:texture(a)});
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 worldUV = vMapUv * 200.;
      vec2 grid = abs(fract(worldUV * vec2(1.,2.))-.5);
      float seam = 1.-smoothstep(.004,.022,min(grid.x,grid.y));
      float grain = fract(sin(dot(floor(worldUV*23.),vec2(12.9898,78.233))) * 43758.5453);
      diffuseColor.rgb *= 0.93 + grain*.14;
      if(diffuseColor.r>diffuseColor.g && diffuseColor.r>.38)
        diffuseColor.rgb *= 1.-seam*.18*(1.-smoothstep(.03,.14,fwidth(worldUV.x)+fwidth(worldUV.y)));
    `);
  };
  const obj=mesh(geo,mat);obj.position.set(x,0,z);obj.castShadow=false;return obj;
}
let cell='';
function stream(){
  const x=Math.round(me.x/200),z=Math.round(me.z/200),id=x+','+z;
  if(id===cell)return;cell=id;
  const want=new Set();
  for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
    const key=i+','+j;want.add(key);
    if(!tiles.has(key))tiles.set(key,groundTile(i*200,j*200));
  }
  for(const [key,m] of tiles)if(!want.has(key)){
    scene.remove(m);m.material.map.dispose();m.material.dispose();m.geometry.dispose();tiles.delete(key);
  }
  for(const s of buildings)s.model.visible=near(s,me.x,me.z,330);
  for(const m of forest)m.visible=dist(m.userData,me)<315;
  renderer.shadowMap.needsUpdate=true;
}
// Repeating facade bays, generated locally. The geometry, heights and positions come from UBC.
function facade(kind){
  const a=canvas(512,256),c=a.getContext('2d');
  c.fillStyle=['#b06d52','#e9dfc7','#8bb0b6','#795243','#b9c1bf','#a7a29b','#4b7275','#a55738','#887d70'][kind];c.fillRect(0,0,512,256);
  if(kind===0||kind===3){
    for(let j=0;j<32;j++)for(let i=-1;i<16;i++){
      c.fillStyle='rgba(65,26,18,'+rand()*.23+')';c.fillRect(i*32+(j%2)*16,j*8,31,7);
    }
  }
  c.fillStyle='#364044';c.fillRect(0,0,512,7);c.fillStyle='#f0e5cf';c.fillRect(0,7,512,6);
  // Two wider bays per repeat. Short segments receive one complete bay.
  if(kind===5||kind===8){
    const step=kind===5?32:128;
    for(let j=0;j<256;j+=step)for(let i=0;i<512;i+=step*2){
      c.fillStyle=kind===5?['#c2b39e','#b0a798','#9c9284'][(i/64+j/32)%3]:
        ['#a59586','#575c59','#c4b3a1','#806f65'][i/256+j/64];
      c.fillRect(i,j,step*2-2,step-2);
    }
  }
  if(kind===7){
    c.fillStyle='#b94328';c.fillRect(0,0,512,20);
    c.fillStyle='#ce935c';for(let i=0;i<512;i+=16)c.fillRect(i,20,9,236);
  }
  for(let j=0;j<2;j++){
    const glass=[2,6,7].includes(kind),w=kind===6?250:glass?220:kind===5?98:145,
      x=j*256+(256-w)/2,y=glass?29:48,h=glass?198:138;
    if(kind===5){c.fillStyle='#e3d6bd';c.fillRect(x-16,y-15,w+32,h+32)}
    c.fillStyle='#394246';c.fillRect(x-6,y-6,w+12,h+12);
    const g=c.createLinearGradient(0,y,0,y+h);
    g.addColorStop(0,'#254152');g.addColorStop(.65,'#79a2b5');g.addColorStop(.67,'#475f65');g.addColorStop(1,'#243c44');
    c.fillStyle=g;c.fillRect(x,y,w,h);
    if(kind===6){c.fillStyle='#a7d4ca80';c.fillRect(x,y,w,h)}
    else if(j===1){c.fillStyle='#efd49e70';c.fillRect(x,y,w,h*.33)}
    c.fillStyle='#243739';c.fillRect(x+w/2,y,5,h);c.fillRect(x,y+42,w,5);
    c.fillStyle='#d9d8cb';c.fillRect(x-8,y+h+4,w+16,5);
    c.fillStyle='#14252855';c.fillRect(x-8,y+h+9,w+16,7);
  }
  return new T.MeshLambertMaterial({map:texture(a,true),side:T.DoubleSide});
}
const walls=[0,1,2,3,4,5,6,7,8].map(facade),roof=paint(0x636c6c),stone=paint(0xdccfb5);
roof.side=T.DoubleSide;
function build(s){
  const g=s.model=group();scene.add(g);
  const n=s.name,year=s.p.YEAR_BL,mat=s.p.ubcDetails?.CONSTR_TYPE||'';
  const kind=/Barber Learning/.test(n)?5:/Koerner Library/.test(n)?6:/AMS Nest/.test(n)?7:
    /Earth Sciences Building/.test(n)?8:/Life Sciences|Aquatic Centre|Beaty Biodiversity/.test(n)?2:
    /Barber|Buchanan|Brock Hall|Auditorium/.test(n)||/brick|masonry/i.test(mat)?0:/wood/i.test(mat)?3:year<1970?1:year>=2000?2:4;
  const base=terrain(s.x,s.z),top=base+s.h,verts=[],uv=[],caps=[];
  const floors=Math.max(1,Math.min(s.p.ubcDetails?.MAX_FLOORS||99,Math.round(s.h/3.65)));
  for(const poly of s.polygons){
    const rings=poly.map(r=>r.slice(0,-1).map(([x,z])=>new T.Vector2(x,z)));
    const flat=rings.flat();
    for(const tri of T.ShapeUtils.triangulateShape(rings[0],rings.slice(1))){
      for(const i of tri)caps.push(flat[i].x,top,flat[i].y);
    }
    for(const r of poly)for(let i=1;i<r.length;i++){
      const [x,z]=r[i-1],[X,Z]=r[i],w=Math.hypot(X-x,Z-z);
      if(w<.01)continue;
      const low=Math.min(base-.4,terrain(x,z)-1,terrain(X,Z)-1);
      const q=Math.max(.5,Math.round(w/7.5*2)/2),v=(low-base)*floors/s.h;
      verts.push(x,low,z,X,low,Z,X,top,Z,x,low,z,X,top,Z,x,top,z);
      uv.push(0,v,q,v,q,floors,0,v,q,floors,0,floors);
    }
  }
  function make(arr,m,uvs){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(arr,3));
    if(uvs)geo.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geo.computeVertexNormals();mesh(geo,m,g);
  }
  make(caps,roof);
  if(s.id==='VBST10460'){
    const pillar=new T.CylinderGeometry(2.12,2.34,s.h+1,32);
    mesh(pillar,stone,g).position.set(s.x,base+(s.h-1)/2,s.z);
    for(let j=0;j<4;j++){
      const y=top-j*.9;
      mesh(new T.CylinderGeometry(2.3,2.3,.42,32),roof,g).position.set(s.x,y,s.z);
    }
    const clock=canvas(256),c=clock.getContext('2d');c.fillStyle='#fff6d9';c.fillRect(0,0,256,256);
    c.translate(128,128);c.fillStyle='#162b30';
    for(let i=0;i<12;i++){c.fillRect(-4,-119,8,23);c.rotate(PI/6)}
    c.rotate(1.1);c.fillRect(-6,-65,12,72);c.rotate(-2.1);c.fillRect(-4,-93,8,98);
    for(let j=0;j<4;j++){
      const a=j*PI/2;
      const face=mesh(new T.CircleGeometry(1.46,32),new T.MeshBasicMaterial({map:texture(clock)}),g);
      face.rotation.y=a;face.position.set(s.x+Math.sin(a)*2.25,top-5,s.z+Math.cos(a)*2.25);
    }
  }else make(verts,s.h<3?stone:walls[kind],uv);
}
const forest=[];
function plant(){
  const chunks=new Map(),dummy=new T.Object3D();
  for(const [x,z,pine,height,width] of land.trees){
    const key=Math.floor(x/90)+','+Math.floor(z/90);
    if(!chunks.has(key))chunks.set(key,[[],[],[]]);
    const parts=chunks.get(key),y=terrain(x,z);
    const h=height>2&&height<42?height:6+rand()*6,r=width>1?Math.min(width/2,h*.48):h*.32;
    parts[0].push([x,y+h*.29,z,h*.019,h*.6,h*.019,0x70503c]);
    if(pine){
      for(let j=0;j<3;j++)parts[1].push([x,y+h*(.42+j*.175),z,r*(1-j*.22),h*.48,r*(1-j*.22),[0x255941,0x24674b,0x467955][j]]);
    }else{
      const palette=[[0x57803a,0x779d40,0x9db94b],[0x3a7244,0x4c8a49,0x80aa4e],[0x5e813c,0x97ae43,0xb8be4a]][Math.floor(rand()*3)];
      for(let j=0;j<4;j++){
        const angle=rand()*6.28;
        parts[2].push([x+Math.sin(angle)*r*.4,y+h*(.56+j*.072),z+Math.cos(angle)*r*.4,r*.77,h*.215,r*.8,palette[Math.floor(j*.7)]]);
      }
    }
  }
  const geos=[new T.CylinderGeometry(.68,1,1,6),new T.ConeGeometry(1,1,8),new T.IcosahedronGeometry(1,0)];
  const mat=new T.MeshLambertMaterial({flatShading:true});
  for(const [key,parts] of chunks)parts.forEach((list,k)=>{
    if(!list.length)return;
    const m=new T.InstancedMesh(geos[k],mat,list.length);
    list.forEach(([x,y,z,w,h,d,col],i)=>{
      dummy.position.set(x,y,z);dummy.rotation.y=rand()*PI;dummy.scale.set(w,h,d);dummy.updateMatrix();
      m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new T.Color(col));
    });
    const [x,z]=key.split(',').map(Number);m.userData={x:x*90+45,z:z*90+45};
    m.castShadow=m.receiveShadow=true;scene.add(m);forest.push(m);
  });
}
const limbs=[],body=group();
function traveller(){
  scene.add(avatar);avatar.add(body);
  function piece(parent,geo,col,x,y,z){
    const m=mesh(geo,paint(col),parent);m.position.set(x,y,z);m.castShadow=false;return m;
  }
  const ball=(p,r,c,x,y,z)=>piece(p,new T.SphereGeometry(r,16,12),c,x,y,z);
  const box=(p,w,h,d,c,x,y,z)=>piece(p,new T.BoxGeometry(w,h,d),c,x,y,z);
  const coat=0xe26a35,denim=0x1f3545,cream=0xffe5bb;
  ball(body,.29,coat,0,1.14,0).scale.set(.9,1.32,.66);
  ball(body,.205,0xb97850,0,1.63,-.02);
  ball(body,.212,0x38251e,0,1.66,.02);
  ball(body,.218,0x164a47,0,1.75,0).scale.y=.73;
  ball(body,.19,0x123f3f,0,1.745,-.16).scale.y=.12;
  box(body,.36,.42,.18,0x274c52,0,1.18,.18);
  box(body,.31,.18,.06,0x437276,0,1.105,.29);
  box(body,.12,.053,.03,cream,0,1.29,.283);
  for(const sign of [-1,1]){
    const hip=group(),arm=group();body.add(hip,arm);hip.position.set(sign*.117,.86,0);arm.position.set(sign*.251,1.36,0);
    piece(hip,new T.CapsuleGeometry(.094,.56,4,10),denim,0,-.35,0);
    box(hip,.185,.13,.29,cream,0,-.775,-.052);
    piece(arm,new T.CapsuleGeometry(.09,.35,4,10),coat,0,-.185,0);
    ball(arm,.078,0xb97850,0,-.455,-.012);
    limbs.push({hip,arm,sign});
  }
  const shadow=canvas(128),ctx=shadow.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64);
  grad.addColorStop(0,'#151a19ae');grad.addColorStop(1,'#151a1900');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128);
  const blob=mesh(new T.PlaneGeometry(1.6,1.35),new T.MeshBasicMaterial({map:texture(shadow),transparent:true,depthWrite:false}),avatar);
  blob.rotation.x=-PI/2;blob.position.y=.045;blob.castShadow=false;
}
const dome=new T.Mesh(new T.SphereGeometry(690,40,24),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{high:{value:new T.Color()},low:{value:new T.Color()},dir:{value:new V()}},
 vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 v;uniform vec3 high,low,dir;
 void main(){vec3 n=normalize(v);float t=pow(max(0.,n.y),.54);
 float glow=max(0.,dot(n,normalize(dir)));
 gl_FragColor=vec4(mix(low,high,t)+vec3(1.,.74,.43)*(pow(glow,28.)*.65+pow(glow,1200.)*4.),1.);
 #include <colorspace_fragment>
 }`
}));
let lastShadow={x:1e6,z:0};
function light(){
  const color=sunset?0xffc292:0xcce4ee;
  scene.fog=new T.Fog(color,65,212);
  const u=dome.material.uniforms;u.high.value.set(sunset?0x6a69ac:0x287dcc);u.low.value.set(color);
  u.dir.value.set(-90,sunset?33:102,64);
  sun.color.set(sunset?0xffad65:0xffedcb);sun.intensity=sunset?3.1:2.15;
  skyLight.color.set(sunset?0xffe1e1:0xe4f4ff);skyLight.groundColor.set(sunset?0x9b879c:0xc7bda5);skyLight.intensity=sunset?1.42:1.92;
  $('light').textContent=sunset?'☾  Sunset':'☀  Afternoon';shadowCentre();
}
function shadowCentre(){
  lastShadow={...me};sun.target.position.set(me.x,terrain(me.x,me.z),me.z);
  sun.position.copy(sun.target.position).add(dome.material.uniforms.dir.value);
  renderer.shadowMap.needsUpdate=true;
}
const stops=[
 ['VBST10460','Look up at the tower, then turn toward the nearby libraries. Which landmark is easiest to use for orientation at ground level?'],
 ['VBST10082','Compare the different parts of this learning centre in the atlas. Its records span 1925 and 2002. What gets lost when an entire complex is assigned one date?'],
 ['VBST10182','Compare this library with the learning centre across Main Mall. Notice how the open space between them shapes the view.'],
 ['VBST10420','Look back at the library. The auditorium and library illustrate two different construction periods within a short walk.'],
 ['VBST10509','The Nest is recorded as a 2015 structure. Compare the size of its footprint with the older structures around the clock tower.'],
 ['VBST10073','Look north along the campus. Notice how the ground slopes toward the older academic core. Compare that impression with the elevation shown on your phone.']
];
let messageTimer;
function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(messageTimer);messageTimer=setTimeout(()=>$('toast').hidden=true,3100)}
function visit(b){
  // Search for a viewpoint with room for the camera. Prefer mapped pedestrian space.
  let best,score=-Infinity;
  const paths=surfaces.filter(s=>near(s,b.x,b.z,170)&&/Pedestrian|Concrete/.test(s.p.LSHARD_TYP));
  for(let r=14;r<180;r+=5)for(let i=0;i<24;i++){
    const a=i*PI/12,dx=Math.sin(a),dz=Math.cos(a),x=b.x+dx*r,z=b.z+dz*r;
    if(blocked(x,z)||blocked(x+dx*5,z+dz*5)||blocked(x-dx*2,z-dz*2))continue;
    const value=(gap(b,{x,z})<=reach?100:0)+(paths.some(p=>test.isPointInPath(p.path,x,z,'evenodd'))?25:0)-r;
    if(value>score){score=value;best={x,z}}
  }
  if(!best){toast('No clear viewpoint found');return}
  lift=vertical=0;Object.assign(me,best);face(b);cell='';shadowCentre();
}
function face(b){yaw=Math.atan2(b.x-me.x,me.z-b.z);pitch=.095}
function objective(b,free){
  miniTime=-1;
  custom=free;goal=b;const idx=route.indexOf(b);
  $('chapter').textContent=custom?'FREE EXPLORATION':visited.size===route.length?'TOUR COMPLETE  /  6 OF 6':'CAMPUS TOUR  /  '+(idx+1)+' OF 6';
  $('stop').textContent=b.name;
  $('progress').innerHTML=route.map(s=>'<i class="'+(visited.has(s)?'done':s===b?'current':'')+'"></i>').join('');
}
function gap(b,p=me){
  if(!near(b,p.x,p.z,30))return Infinity;
  let best=Infinity;
  for(const poly of b.polygons)for(const r of poly)for(let i=1;i<r.length;i++){
    const [x,z]=r[i-1],dx=r[i][0]-x,dz=r[i][1]-z;
    const t=clamp(((p.x-x)*dx+(p.z-z)*dz)/(dx*dx+dz*dz||1),0,1);
    best=Math.min(best,Math.hypot(p.x-x-t*dx,p.z-z-t*dz));
  }
  return best;
}
// A local walking suggestion. Rasterize nearby polygons at one metre and search
// for a low-cost path to an exterior point within inspection range.
const trail=[],beads=new T.InstancedMesh(new T.SphereGeometry(.15,8,6),new T.MeshBasicMaterial({color:0xffc03d}),250);
beads.frustumCulled=false;scene.add(beads);
let plannedAt,plannedFor;
function planWalk(){
  plannedAt={...me};plannedFor=goal;trail.length=0;beads.count=0;
  if(dist(me,goal)>700||gap(goal)<=reach)return;
  const left=Math.floor(Math.min(me.x,goal.l))-90,top=Math.floor(Math.min(me.z,goal.t))-90;
  const w=Math.ceil(Math.max(me.x,goal.r))-left+91,h=Math.ceil(Math.max(me.z,goal.b))-top+91;
  const c=canvas(w,h).getContext('2d',{willReadFrequently:true});
  c.translate(-left,-top);
  const within=s=>near(s,left+w/2,top+h/2,Math.max(w,h)/2);
  function fill(s,cost){
    c.fillStyle='rgb('+cost+',0,0)';c.fill(s.path,'evenodd');
  }
  c.fillStyle='rgb(4,0,0)';c.fillRect(left,top,w,h);
  for(const s of surfaces.filter(within))fill(s,/Pedestrian|Concrete/.test(s.p.LSHARD_TYP)?1:6);
  for(const s of greens.filter(within))fill(s,s.lawn?3:10);
  c.strokeStyle='#ff0000';c.lineWidth=2;
  for(const b of buildings.filter(within)){fill(b,255);c.stroke(b.path)}
  const cost=c.getImageData(0,0,w,h).data;
  const start=Math.floor(me.z-top)*w+Math.floor(me.x-left);
  const best=new Float32Array(w*h).fill(Infinity),parent=new Int32Array(w*h),queue=[];
  function point(i){return {x:i%w+left+.5,z:Math.floor(i/w)+top+.5}}
  function push(i,value){
    let k=queue.length;
    while(k>0){
      const p=(k-1)>>1;if(queue[p][0]<=value)break;
      queue[k]=queue[p];k=p;
    }
    queue[k]=[value,i];
  }
  function pop(){
    const first=queue[0],last=queue.pop();
    if(queue.length){
      let k=0;
      while(2*k+1<queue.length){
        let j=2*k+1;if(j+1<queue.length&&queue[j+1][0]<queue[j][0])j++;
        if(last[0]<=queue[j][0])break;
        queue[k]=queue[j];k=j;
      }
      queue[k]=last;
    }
    return first[1];
  }
  best[start]=0;push(start,0);
  const closed=new Uint8Array(w*h);
  while(queue.length){
    const i=pop();if(closed[i])continue;closed[i]=1;
    const p=point(i);
    if(near(goal,p.x,p.z,10)&&gap(goal,p)<10){
      for(let j=i;j!==start;j=parent[j])trail.push(point(j));
      trail.reverse();break;
    }
    if(i<w||i>=w*(h-1)||i%w===0||i%w===w-1)continue;
    for(const d of [1,-1,w,-w,w+1,w-1,-w+1,-w-1]){
      const j=i+d,v=cost[4*j];if(v>30||closed[j])continue;
      const diag=Math.abs(d)!==1&&Math.abs(d)!==w;
      const price=best[i]+v*(diag?1.414:1);
      if(price>=best[j])continue;
      parent[j]=i;best[j]=price;push(j,price+dist(point(j),goal));
    }
  }
  const obj=new T.Object3D();
  for(let i=2;i<trail.length&&beads.count<250;i+=4){
    const p=trail[i];obj.position.set(p.x,terrain(p.x,p.z)+.14,p.z);
    obj.scale.set(1,.48,1);obj.updateMatrix();beads.setMatrixAt(beads.count++,obj.matrix);
  }
  beads.instanceMatrix.needsUpdate=true;
}

function closestBuilding(){
  let winner=null,limit=reach;
  for(const b of buildings){
    if(!near(b,me.x,me.z,reach))continue;
    const d=gap(b);
    if(d<=limit){winner=b;limit=d}
  }
  // Prefer the tour stop only for practically coincident footprints.
  return gap(goal)<=Math.min(reach,limit+.5)?goal:winner;
}
function inspect(){
  const b=closestBuilding();
  if(!b)return toast('Move within 12 m of a structure to inspect it.');
  if(card.open&&inspecting===b)return finish();
  keys.clear();inspecting=b;
  const idx=route.indexOf(b),before=visited.size;
  if(idx>=0)visited.add(b);
  const complete=visited.size===route.length;
  $('stamp').textContent=complete&&visited.size>before?'ALL SIX STAMPS COLLECTED':idx>=0?'CAMPUS PASSPORT  /  '+visited.size+' OF 6':'FIELD NOTES';
  $('place').textContent=b.name;
  $('facts').textContent=[b.p.YEAR_BL?'Built '+b.p.YEAR_BL:'Year unavailable',b.p.BLDGHEIGHT?b.h.toFixed(1)+' m tall':'',b.p.ubcDetails?.BLDG_USAGE,b.p.BLDG_CODE].filter(Boolean).join('  ·  ');
  $('story').textContent=stops[idx]?.[1]||'Compare the shape of this structure with its neighbours on your phone map. The windows and materials here are illustrative.';
  $('next').textContent=complete?'Keep exploring':b===goal&&!custom?'Guide me to the next stop':'Continue exploring';
  if(!card.open)card.show();
  $('inspectBtn').hidden=true;
}
function finish(auto=false){
  $('card').close();
  const next=route.find(s=>!visited.has(s));
  if(!custom&&inspecting===goal&&next){objective(next,false);if(auto!==true)face(next)}
  else objective(goal,custom);
  inspecting=null;refreshFrames=3;
}
function view(){first=!first;avatar.visible=!first;pitch=first?0:.12;toast(first?'First person':'Third person')}
function walking(dt){
  if(lift>0||vertical>0){lift+=vertical*dt-4.905*dt*dt;vertical-=9.81*dt;if(lift<=0)lift=vertical=0}
  const f=+keys.has('w')-keys.has('s'),r=+keys.has('d')-keys.has('a');
  yaw+=(+keys.has('arrowright')-keys.has('arrowleft'))*dt*1.8;
  pitch=clamp(pitch+(+keys.has('arrowdown')-keys.has('arrowup'))*dt,-1.12,.92);
  const amount=Math.hypot(f,r),run=keys.has('shift');
  speed=T.MathUtils.damp(speed,amount?(run?6.8:walkSpeeds[pace]):0,14,dt);
  if(amount){
    const dx=(f*Math.sin(yaw)+r*Math.cos(yaw))/amount,dz=(-f*Math.cos(yaw)+r*Math.sin(yaw))/amount;
    if(!blocked(me.x+dx*(speed*dt+.35),me.z))me.x+=dx*speed*dt;
    if(!blocked(me.x,me.z+dz*(speed*dt+.35)))me.z+=dz*speed*dt;
    const angle=Math.atan2(-dx,-dz);
    avatar.rotation.y+=Math.atan2(Math.sin(angle-avatar.rotation.y),Math.cos(angle-avatar.rotation.y))*(1-Math.exp(-dt*16));
    phase+=dt*(run?12:5+walkSpeeds[pace]);
  }
  const amp=Math.min(1,speed*.35);
  body.position.y=lift+Math.abs(Math.sin(phase))*.048*amp;body.rotation.x=-.015*speed;
  for(const {hip,arm,sign} of limbs){hip.rotation.x=sign*Math.sin(phase)*.62*amp;arm.rotation.x=-hip.rotation.x*.81}
  const y=terrain(me.x,me.z);avatar.position.set(me.x,y+.015,me.z);
  nearby=closestBuilding();
  if(card.open&&nearby!==inspecting)finish(true);
  if(!plannedAt||plannedFor!==goal||dist(plannedAt,me)>9||(trail.length&&gap(goal)<=reach))planWalk();
  stream();if(dist(lastShadow,me)>24)shadowCentre();
  const dir=new V(Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  const head=new V(me.x,y+1.66+lift,me.z);
  camera.position.copy(head);
  if(!first){
    let back=0;
    for(let d=.25;d<=5.5;d+=.25){
      if(blocked(me.x-dir.x*d,me.z-dir.z*d))break;back=d;
    }
    avatar.visible=back>1;
    camera.position.addScaledVector(dir,-back);
    camera.position.y=Math.max(camera.position.y+back*.21,terrain(camera.position.x,camera.position.z)+.65);
  }
  camera.lookAt(camera.position.clone().add(dir));dome.position.copy(camera.position);
}
// The in-game phone reads the same footprint coordinates and heading as the camera.
let scale=1.45,focus,pan,drag,miniTime=-1;
const phone=$('phone'),card=$('card');
const paused=()=>phone.open;
function mapDraw(small){
  const a=$(small?'mini':'gps'),c=a.getContext('2d'),w=a.width,h=a.height;
  const k=small?1.35:scale,pos=small?me:focus,d=Math.max(w,h)/k;
  c.setTransform(k,0,0,k,w/2-pos.x*k,h/2-pos.z*k);
  drawBase(c,pos.x,pos.z,d,true);
  for(const s of buildings){
    if(!near(s,pos.x,pos.z,d))continue;
    c.fillStyle=s===choice&&!small?'#df7952':s===goal?'#dc9237':'#768e8d';c.fill(s.path,'evenodd');
  }
  if(trail.length&&(small||choice===goal)){
    c.strokeStyle='#ffb433';c.lineWidth=(small?5:8)/k;c.beginPath();c.moveTo(me.x,me.z);
    for(const p of trail)c.lineTo(p.x,p.z);c.stroke();
  }else if(!small){
    c.strokeStyle='#186757';c.lineWidth=3/k;c.setLineDash([6/k,6/k]);c.beginPath();c.moveTo(me.x,me.z);c.lineTo(choice.x,choice.z);c.stroke();c.setLineDash([]);
  }
  c.resetTransform();
  if(!small)roadLabels(c,pos,k,w,h);
  function screen(b){return [(b.x-pos.x)*k+w/2,(b.z-pos.z)*k+h/2]}
  for(const b of route){
    const [x,y]=screen(b);c.fillStyle=visited.has(b)?'#328659':'#183f39';c.beginPath();c.arc(x,y,small?6:10,0,2*PI);c.fill();
    if(!small&&scale>=.8){
      c.font='bold 20px Arial';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#fffcf1';const n=b.name.split(' ').slice(0,3).join(' ');
      c.strokeText(n,x,y-15);c.fillStyle='#143832';c.fillText(n,x,y-15);
    }
  }
  let [x,y]=screen(small?goal:choice);
  if(small){
    const m=Math.min(1,148/(Math.hypot(x-180,y-180)||1));x=180+(x-180)*m;y=180+(y-180)*m;
  }
  c.save();c.translate(x,y);c.rotate(PI/4);c.fillStyle='#ee9d33';c.strokeStyle='#fff';c.lineWidth=4;c.fillRect(-12,-12,24,24);c.strokeRect(-12,-12,24,24);c.restore();
  c.save();c.translate(...screen(me));c.rotate(yaw);c.beginPath();c.moveTo(0,-24);c.lineTo(17,17);c.lineTo(0,10);c.lineTo(-17,17);c.closePath();
  c.fillStyle='#166cea';c.strokeStyle='white';c.lineWidth=5;c.fill();c.stroke();c.restore();
  if(!small){
    const len=[25,50,100,200,500].find(l=>l*k>95)||500;
    c.fillStyle='#153936';c.fillRect(22,h-28,len*k,5);c.font='bold 22px Arial';c.textAlign='left';c.fillText(len+' m',22,h-38);
    $('dest').textContent=choice.name;
    const info=document.createElement('span');info.textContent=Math.round(dist(choice,me))+' m direct  ·  '+(choice.p.YEAR_BL||'Year unknown')+'  ·  '+(choice.p.BLDG_CODE||choice.id);
    $('dest').append(info);
  }
}
function openPhone(){
  if(phone.open){phone.close();return}
  if(card.open)finish(true);
  $('roadName').textContent=$('street').textContent;
  keys.clear();drag=null;$('resume').textContent=visited.size===6?'Restart six-stop tour':'Resume six-stop tour';choice=goal;focus={...me};scale=1.45;
  $('search').value='';$('results').replaceChildren();
  $('where').textContent=(49.266-me.z/111320).toFixed(5)+'° N  '+(123.252-me.x/72650).toFixed(5)+'° W  ·  ~'+Math.round(terrain(me.x,me.z))+' m';
  phone.showModal();mapDraw(false);
}
function choose(b){
  choice=b;$('results').replaceChildren();$('search').value='';
  focus={x:(me.x+b.x)/2,z:(me.z+b.z)/2};scale=clamp(510/(dist(me,b)||1),.13,2.6);mapDraw(false);
}
function controls(){
  $('pace').onclick=()=>{pace=(pace+1)%walkSpeeds.length;$('pace').textContent='Walk · '+walkSpeeds[pace]+' m/s';$('pace').blur()};
  $('inspectBtn').onclick=inspect;
  $('street').onclick=()=>locateRoad(streetFocus);
  $('phoneBtn').onclick=$('radar').onclick=openPhone;
  phone.querySelector('.close').onclick=()=>phone.close();
  card.querySelector('.close').onclick=$('next').onclick=finish;
  card.oncancel=e=>{e.preventDefault();finish()};
  $('guide').onclick=()=>{objective(choice,true);face(choice);phone.close()};
  $('jump').onclick=()=>{objective(choice,true);visit(choice);phone.close()};
  $('resume').onclick=()=>{
    if(visited.size===6)visited.clear();
    objective(route.find(b=>!visited.has(b)),false);face(goal);phone.close();
  };
  $('search').oninput=e=>{
    const q=e.target.value.trim().toLowerCase(),box=$('results');box.replaceChildren();if(!q)return;
    const matches=buildings.filter(b=>(b.name+' '+(b.p.BLDG_CODE||'')).toLowerCase().includes(q));
    if(!matches.length)box.textContent='No matches';
    for(const b of matches.slice(0,25)){
      const btn=document.createElement('button');btn.textContent=b.name+' · '+(b.p.YEAR_BL||b.id);btn.onclick=()=>choose(b);box.append(btn);
    }
  };
  $('search').onkeydown=e=>{if(e.key==='Enter')$('results').firstElementChild?.click()};
  $('plus').onclick=()=>{scale=Math.min(6,scale*1.55);mapDraw(false)};
  $('minus').onclick=()=>{scale=Math.max(.13,scale/1.55);mapDraw(false)};
  $('centre').onclick=()=>{focus={...me};scale=1.45;mapDraw(false)};
  const gps=$('gps');
  gps.onpointerdown=e=>{gps.setPointerCapture(e.pointerId);pan={x:e.clientX,y:e.clientY,start:focus}};
  gps.onpointermove=e=>{
    if(!pan)return;
    focus={x:pan.start.x-(e.clientX-pan.x)*gps.width/gps.clientWidth/scale,z:pan.start.z-(e.clientY-pan.y)*gps.height/gps.clientHeight/scale};mapDraw(false);
  };
  gps.onpointerup=e=>{
    if(pan&&Math.hypot(e.clientX-pan.x,e.clientY-pan.y)<5){
      const r=gps.getBoundingClientRect(),x=focus.x+((e.clientX-r.left)/r.width-.5)*gps.width/scale,z=focus.z+((e.clientY-r.top)/r.height-.5)*gps.height/scale;
      const b=buildings.find(b=>near(b,x,z,0)&&test.isPointInPath(b.path,x,z,'evenodd'))||route.find(b=>dist(b,{x,z})*scale<20);
      if(b)choice=b;mapDraw(false);
    }pan=null;
  };
  gps.onpointercancel=()=>pan=null;
  $('light').onclick=()=>{sunset=!sunset;light()};$('view').onclick=view;
  const canvas=renderer.domElement;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  canvas.onpointermove=e=>{
    if(!drag||paused())return;
    yaw+=(e.clientX-drag[0])*.005;pitch=clamp(pitch+(e.clientY-drag[1])*.004,-1.12,.92);drag=[e.clientX,e.clientY];
  };
  canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
  window.addEventListener('keydown',e=>{
    if(e.target.matches('input,textarea,select')||e.ctrlKey||e.altKey||e.metaKey)return;
    const k=e.key.toLowerCase();
    if(!e.repeat&&k==='m')return openPhone();
    if(k==='escape'&&card.open){finish();return}
    if(paused())return;
    if(k===' '){
      e.preventDefault();
      if(!e.repeat&&lift===0&&vertical===0)vertical=4.65;
      return;
    }
    if(k.startsWith('arrow'))e.preventDefault();
    keys.add(k);
    if(!e.repeat&&k==='e')inspect();
    if(!e.repeat&&k==='v')view();
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur',()=>{keys.clear();drag=null});
  window.addEventListener('resize',resize);
}
// Road labels are cartographic annotations along mapped lines, not surveyed signposts.
const roads=[],anchors=[],signs=[];
function initRoads(){
  for(const [name,points] of land.roads){
    let offset=12;
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[X,Z]=points[i],dx=X-x,dz=Z-z,len=Math.hypot(dx,dz);
      if(!len)continue;
      roads.push({x,z,dx,dz,len,name});
      for(;offset<len;offset+=46)anchors.push({name,x:x+dx*offset/len,z:z+dz*offset/len});
      offset-=len;
    }
  }
  for(let i=0;i<2;i++){
    const btn=document.createElement('button');btn.hidden=true;btn.onclick=()=>locateRoad(btn.point);
    $('signs').append(btn);signs.push(btn);
  }
}
function closestRoad(p){
  let best=Infinity,result;
  for(const r of roads){
    const t=clamp(((p.x-r.x)*r.dx+(p.z-r.z)*r.dz)/(r.len*r.len),0,1);
    const x=r.x+r.dx*t,z=r.z+r.dz*t,d=Math.hypot(x-p.x,z-p.z);
    if(d<best){best=d;result={name:r.name,x,z,d}}
  }
  return result;
}
function locateRoad(p){
  if(!p)return;
  openPhone();focus={x:(p.x+me.x)/2,z:(p.z+me.z)/2};scale=clamp(500/Math.max(1,dist(p,me)),.4,3);
  $('roadName').textContent=p.name+' · '+Math.round(dist(me,p))+' m to marked point';
  mapDraw(false);
  const c=$('gps').getContext('2d');c.beginPath();c.strokeStyle='#054534';c.lineWidth=5;
  c.arc(380+(p.x-focus.x)*scale,345+(p.z-focus.z)*scale,17,0,2*PI);c.stroke();
}
function roadLabels(c,pos,k,w,h){
  if(k<.65)return;
  const taken=[],seen=new Set();
  c.save();c.font='bold 19px Arial';c.textAlign='center';c.lineWidth=5;c.strokeStyle='#fffef2';c.fillStyle='#234d40';
  for(const a of anchors){
    if(seen.has(a.name))continue;
    const x=(a.x-pos.x)*k+w/2,y=(a.z-pos.z)*k+h/2;
    if(x<110||x>w-110||y<50||y>h-40||taken.some(p=>Math.abs(x-p.x)<240&&Math.abs(y-p.y)<66))continue;
    if(route.some(b=>Math.abs(b.x-a.x)*k<196&&Math.abs(b.z-a.z)*k<48)||dist(a,me)*k<42)continue;
    c.strokeText(a.name,x,y);c.fillText(a.name,x,y);taken.push({x,y});seen.add(a.name);
  }
  c.restore();
}
function streetHUD(){
  streetFocus=closestRoad(me);
  const text=(streetFocus.d<8?'': 'Near ')+streetFocus.name+'  ↗';
  if($('street').textContent!==text)$('street').textContent=text;
  const shown=[];
  for(const a of anchors.filter(a=>dist(a,me)<74).sort((a,b)=>dist(me,a)-dist(me,b))){
    if(dist(a,me)<8||shown.some(p=>p.name===a.name))continue;
    const projected=new V(a.x,terrain(a.x,a.z)+3.2,a.z).project(camera);
    const x=(1+projected.x)*innerWidth/2,y=(1-projected.y)*innerHeight/2;
    if(projected.z>1||projected.z<0||x<110||x>innerWidth-110||y<130||y>innerHeight*.66||shown.some(p=>Math.abs(p.x-x)<212&&Math.abs(p.y-y)<55))continue;
    let clear=true;
    for(let t=.1;t<1;t+=.1)if(blocked(me.x+(a.x-me.x)*t,me.z+(a.z-me.z)*t)){clear=false;break}
    if(!clear)continue;
    const btn=signs[shown.length];btn.point=a;btn.textContent=a.name;btn.style.left=x+'px';btn.style.top=y+'px';
    shown.push({x,y,name:a.name});if(shown.length===signs.length)break;
  }
  signs.forEach((b,i)=>b.hidden=i>=shown.length);
}

function hud(now){
  const bearing=(yaw*180/PI%360+360)%360,dir=['N','NE','E','SE','S','SW','W','NW'];
  const target=trail.length?trail[Math.min(14,trail.length-1)]:goal;
  const a=Math.atan2(target.x-me.x,me.z-target.z)-yaw,delta=Math.atan2(Math.sin(a),Math.cos(a));
  const metres=Math.round(dist(me,goal)),pin=$('pin'),close=gap(goal)<=reach;
  $('compass').textContent=dir[Math.round(bearing/45)%8]+'   ·   '+Math.round(bearing)+'°';
  streetHUD();
  const prompt=$('inspectBtn');
  prompt.hidden=!nearby||card.open;
  if(!prompt.hidden)prompt.textContent='E  ·  Inspect  '+nearby.name;
  pin.hidden=close||card.open;
  $('distance').textContent=close?'At destination':metres+' m direct   ·   '+(Math.abs(delta)<.2?'Ahead':delta<0?'Turn left':'Turn right');
  pin.textContent=(delta<-.58?'◀  ':'')+(close?'E  ·  Inspect':metres+' m')+(delta>.58?'  ▶':'');
  const point=new V(target.x,terrain(target.x,target.z)+(trail.length?2:Math.min(goal.h,9)),target.z).project(camera);
  pin.style.left=clamp(Math.abs(delta)>PI/2?(delta<0?0:innerWidth):(point.x+1)*innerWidth/2,75,innerWidth-75)+'px';
  pin.style.top=clamp((1-point.y)*innerHeight/2-40,94,innerHeight*.54)+'px';
  if(miniTime<0||now-miniTime>240||refreshFrames===0){mapDraw(true);miniTime=now}
}
let prev=performance.now(),refreshFrames=4;
for(const event of ['keydown','keyup','pointermove','click','resize','focus','blur'])window.addEventListener(event,()=>refreshFrames=3);

function frame(now){
  const dt=Math.min(.09,(now-prev)/1000);prev=now;
  if(!paused()&&(refreshFrames>0||speed>.015||keys.size||lift>0||vertical>0)){refreshFrames--;walking(dt);renderer.render(scene,camera);hud(now)}
  requestAnimationFrame(frame);
}
async function start(){
  const [features,paths,env]=await Promise.all(['structures','surfaces','land'].map(async name=>(await fetch('./data/'+name+'.json')).json()));
  land=env;buildings=features.map(record);surfaces=paths.map(record);
  greens=env.beds.map(([kind,rings])=>({...shape(rings),lawn:/Lawn|Field/.test(kind)}));
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
  $('scene').append(renderer.domElement);resize();
  scene.add(sun,sun.target,skyLight,dome);sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-84,right:84,top:84,bottom:-84,near:1,far:270});sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.095;sun.shadow.bias=-.00022;
  initRoads();buildings.forEach(build);plant();traveller();
  route=stops.map(([id])=>buildings.find(b=>b.id===id));
  const id=new URLSearchParams(location.search).get('id'),pick=buildings.find(b=>b.id===id);
  objective(pick||route[0],!!pick);if(pick)visit(pick);else face(goal);
  avatar.rotation.y=-yaw;controls();light();frame(performance.now());$('loading').remove();
}
start().catch(err=>{console.error(err);$('loading').querySelector('h2').textContent='Unable to start the walk. '+err.message});
