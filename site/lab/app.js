import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const {P,FOUND,opt,keyOf,fromKey,profile,POOLS,code,breed,genome,alKey,fromAlKey} = window.FG;
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Scene ---------- */
const view = document.getElementById('view');
const renderer = new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});
// Phones and touch devices get a lighter render: lower pixel density, smaller shadows, fewer fur shells.
const LITE = matchMedia('(pointer: coarse), (max-width: 860px)').matches;
renderer.setPixelRatio(Math.min(devicePixelRatio, LITE ? 1.5 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
view.appendChild(renderer.domElement);
document.getElementById('loading').remove();

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34,1,.1,100);
camera.position.set(1.6,2.6,8.6);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0,2.0,0);
controls.enableDamping = true;
controls.minDistance = 4; controls.maxDistance = 14;
controls.maxPolarAngle = Math.PI*.58;
controls.enablePan = false;

scene.add(new THREE.HemisphereLight(0xfff4e0,0x1d4a2c,1.3));
const key = new THREE.DirectionalLight(0xffffff,2.4);
key.position.set(3,6,5); key.castShadow = true;
key.shadow.mapSize.set(LITE?512:1024, LITE?512:1024);
Object.assign(key.shadow.camera,{left:-3,right:3,top:5,bottom:-1});
scene.add(key);
const rim = new THREE.DirectionalLight(0xffc9e4,1.1); rim.position.set(-4,3,-4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(3.2,64), new THREE.MeshStandardMaterial({color:0x2b1a12,roughness:.85}));
floor.rotation.x = -Math.PI/2; floor.receiveShadow = true; scene.add(floor);

function resize(){const w=view.clientWidth,h=view.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}
const ro = new ResizeObserver(resize); ro.observe(view);

/* ---------- Materials ---------- */
const furVS = `
uniform float uLen; uniform float uLayer;
varying vec2 vUv; varying vec3 vN;
void main(){
 vUv = uv;
 vec3 p = position + normal * uLen * uLayer;
 vec4 w = modelMatrix * vec4(p,1.0);
 w.y -= uLayer * uLayer * uLen * 0.35;
 vN = normalize(mat3(modelMatrix) * normal);
 gl_Position = projectionMatrix * viewMatrix * w;
}`;
const furFS = `
uniform vec3 uColor; uniform float uLayer; uniform vec2 uDensity; uniform vec3 uLight; uniform float uStripe;
varying vec2 vUv; varying vec3 vN;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
void main(){
 vec2 st = vUv * uDensity;
 vec2 id = floor(st);
 float h = hash(id);
 vec2 f = fract(st) - 0.5;
 float thick = (1.0 - uLayer) * 0.55 + 0.08;
 if (h < uLayer || length(f) > thick) discard;
 float diff = max(dot(normalize(vN), normalize(uLight)), 0.0) * 0.75 + 0.35;
 vec3 c = uColor * mix(0.45, 1.15, uLayer) * diff;
 if (uStripe > 0.5) c *= 0.85 + 0.3 * step(0.5, fract(st.y * 0.5));
 gl_FragColor = vec4(c, 1.0);
 #include <colorspace_fragment>
}`;
const FUR = {fleece:{n:10,len:.05,d:[260,130]},shag:{n:16,len:.16,d:[200,100]},feather:{n:10,len:.09,d:[60,40],stripe:1}};
if(LITE) for(const k in FUR) FUR[k].n = Math.ceil(FUR[k].n*.55); // same fur length, fewer layers

function baseMat(tex,color){
 const c = new THREE.Color(color);
 if(tex==='scale') return new THREE.MeshStandardMaterial({color:c,roughness:.45,metalness:.05,flatShading:true});
 const m = new THREE.MeshPhysicalMaterial({color:tex==='shag'?c.clone().multiplyScalar(.6):c,roughness:.95,sheen:1,sheenRoughness:.7,sheenColor:c.clone().lerp(new THREE.Color(0xffffff),.35)});
 return m;
}
function furShells(mesh,tex,color){
 const f = FUR[tex]; if(!f) return;
 const col = new THREE.Color(color);
 for(let i=1;i<=f.n;i++){
  const m = new THREE.ShaderMaterial({vertexShader:furVS,fragmentShader:furFS,uniforms:{
   uLen:{value:f.len},uLayer:{value:i/f.n},uColor:{value:col},uDensity:{value:new THREE.Vector2(f.d[0],f.d[1])},uLight:{value:new THREE.Vector3(3,6,5)},uStripe:{value:f.stripe||0}}});
  const s = new THREE.Mesh(mesh.geometry,m);
  s.castShadow = false;
  mesh.add(s);
 }
}
const dark = new THREE.MeshStandardMaterial({color:0x2a0f14,roughness:.9,side:THREE.DoubleSide});
const white = new THREE.MeshStandardMaterial({color:0xfbfaf4,roughness:.35});
const black = new THREE.MeshStandardMaterial({color:0x111111,roughness:.3});
const std = (c,r=.6) => new THREE.MeshStandardMaterial({color:c,roughness:r});

/* ---------- Creature builder ---------- */
let creature=null, jaw=null, mouthMax=.35;
const HEAD = {wide:[1.35,.9,1.0],round:[1.1,1.1,1.1],egg:[.95,1.3,.95],beast:[1.05,1.0,1.2]};
const CUT = Math.PI*.56;

function covered(geo,g,parent){
 const m = new THREE.Mesh(geo, baseMat(g.tex,g.col));
 m.castShadow = true; furShells(m,g.tex,g.col); parent.add(m); return m;
}
function onHead(s,x,y,z){ const v=new THREE.Vector3(x,y,z).normalize(); return new THREE.Vector3(v.x*s[0],v.y*s[1],v.z*s[2]) }

function build(g){
 if(creature){ scene.remove(creature); creature.traverse(o=>{ o.geometry?.dispose(); if(o.material && o.material!==dark && o.material!==white && o.material!==black) o.material.dispose?.() }) }
 creature = new THREE.Group(); scene.add(creature);
 const segs = g.tex==='scale'?[14,10]:[56,40];
 const s = HEAD[g.head], hy = (g.body==='walk'?.45:.15)+1.42+s[1]*.88;
 const head = new THREE.Group(); head.position.y = hy; creature.add(head);
 // upper head
 const up = new THREE.Group(); up.scale.set(...s); head.add(up);
 covered(new THREE.SphereGeometry(1,segs[0],segs[1],0,Math.PI*2,0,CUT),g,up);
 const yc = Math.cos(CUT), rc = Math.sin(CUT);
 const roof = new THREE.Mesh(new THREE.CircleGeometry(rc*.98,48),dark); roof.rotation.x=Math.PI/2; roof.position.y=yc+.002; up.add(roof);
 // jaw pivots at the back of the mouth
 jaw = new THREE.Group(); jaw.position.set(0,yc*s[1],-rc*s[2]*.92); head.add(jaw);
 const jawIn = new THREE.Group(); jawIn.scale.set(...s); jawIn.position.set(0,-yc*s[1],rc*s[2]*.92); jaw.add(jawIn);
 covered(new THREE.SphereGeometry(1,segs[0],Math.round(segs[1]*.6),0,Math.PI*2,CUT,Math.PI-CUT),g,jawIn);
 const floorM = new THREE.Mesh(new THREE.CircleGeometry(rc*.98,48),dark); floorM.rotation.x=-Math.PI/2; floorM.position.y=yc-.002; jawIn.add(floorM);
 const tongue = new THREE.Mesh(new THREE.SphereGeometry(.4,24,12),std(0xd0567a,.8)); tongue.scale.set(1,.25,1); tongue.position.set(0,yc+.03,.2); jawIn.add(tongue);
 mouthMax = {frog:.42,open:.65,smile:.16,fang:.3}[g.mouth];
 if(g.mouth==='fang'){ for(const x of [-.35,.35]){ const t=new THREE.Mesh(new THREE.ConeGeometry(.07,.25,8),white); t.position.set(x,yc+.12,.75); jawIn.add(t) } }
 // eyes
 const eyeY = g.head==='egg'?.42:.5, eyeX = g.eye==='real'?.3:.36;
 for(const side of [-1,1]){
  const e = new THREE.Group(); const p = onHead(s,side*eyeX,eyeY,.82);
  e.position.copy(p).multiplyScalar(g.eye==='pong'?.98:1.0); e.position.y+=hy;
  creature.add(e); e.lookAt(p.clone().multiplyScalar(3).add(new THREE.Vector3(0,hy,0)));
  if(g.eye==='pong'){ const d=new THREE.Mesh(new THREE.SphereGeometry(.32,32,16,0,Math.PI*2,0,Math.PI/2),white); d.rotation.x=Math.PI/2; e.add(d); const pu=new THREE.Mesh(new THREE.BoxGeometry(.3,.06,.02),black); pu.position.z=.32; e.add(pu) }
  else if(g.eye==='googly'){ const b=new THREE.Mesh(new THREE.SphereGeometry(.33,32,16),white); e.add(b); const pu=new THREE.Mesh(new THREE.SphereGeometry(.13,16,8),black); pu.position.set(side*.08,-.06*side,.26); e.add(pu) }
  else if(g.eye==='lid'){ const b=new THREE.Mesh(new THREE.SphereGeometry(.26,32,16),white); e.add(b); const pu=new THREE.Mesh(new THREE.SphereGeometry(.09,16,8),black); pu.position.set(0,-.05,.22); e.add(pu); const lid=new THREE.Mesh(new THREE.SphereGeometry(.275,32,16,0,Math.PI*2,0,Math.PI*.42),baseMat('felt',g.col)); lid.rotation.x=.35; e.add(lid) }
  else if(g.eye==='oval'){ const b=new THREE.Mesh(new THREE.SphereGeometry(.26,32,16),white); b.scale.set(.8,1.3,.6); e.add(b); const pu=new THREE.Mesh(new THREE.SphereGeometry(.1,16,8),black); pu.position.set(0,-.06,.14); e.add(pu) }
  else { const b=new THREE.Mesh(new THREE.SphereGeometry(.17,32,16),std(0xf1e6cc,.3)); b.scale.set(1.3,.8,.7); e.add(b); const ir=new THREE.Mesh(new THREE.SphereGeometry(.09,16,8),std(0x8a5a12,.2)); ir.position.z=.07; e.add(ir); const pu=new THREE.Mesh(new THREE.SphereGeometry(.04,8,6),black); pu.position.z=.15; e.add(pu); const brow=new THREE.Mesh(new THREE.BoxGeometry(.42,.07,.1),std(new THREE.Color(g.col).multiplyScalar(.6))); brow.position.set(0,.16,.05); brow.rotation.z=side*-.25; e.add(brow) }
 }
 // nose
 const np = onHead(s,0,.12,1); np.y += hy;
 const contrast = g.col==='#f08a24'||g.col==='#d9342b'?0xf2c230:0xf08a24;
 if(g.nose==='ball'){ const n=new THREE.Mesh(new THREE.SphereGeometry(.2,32,16),std(contrast,.5)); n.position.copy(np); creature.add(n) }
 if(g.nose==='snout'){ const n=new THREE.Mesh(new THREE.CylinderGeometry(.24,.28,.3,32),std(new THREE.Color(g.col).lerp(new THREE.Color(0xffffff),.25),.7)); n.rotation.x=Math.PI/2; n.position.copy(np); n.position.z+=.08; creature.add(n); for(const x of [-.09,.09]){const h=new THREE.Mesh(new THREE.SphereGeometry(.05,12,8),dark);h.position.set(np.x+x,np.y,np.z+.24);creature.add(h)} }
 if(g.nose==='beak'){ const n=new THREE.Mesh(new THREE.ConeGeometry(.28,.85,24),std(0xf2a23a,.45)); n.rotation.x=Math.PI/2; n.position.copy(np); n.position.z+=.35; n.position.y-=.05; n.castShadow=true; creature.add(n) }
 if(g.nose==='honk'){ const c=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.05,0),new THREE.Vector3(0,.2,.45),new THREE.Vector3(0,0,.8),new THREE.Vector3(0,-.35,.75)]); const n=new THREE.Mesh(new THREE.TubeGeometry(c,32,.15,16),std(new THREE.Color(g.col).multiplyScalar(1.1),.8)); n.position.copy(np); n.position.z-=.15; n.castShadow=true; creature.add(n) }
 // topper
 const topY = hy + s[1]*.95;
 if(g.top==='ant'){ for(const x of [-1,1]){ const c=new THREE.CatmullRomCurve3([new THREE.Vector3(x*.3,topY-.1,0),new THREE.Vector3(x*.45,topY+.5,0),new THREE.Vector3(x*.75,topY+.85,.1)]); creature.add(new THREE.Mesh(new THREE.TubeGeometry(c,20,.04,8),std(0x222222))); const b=new THREE.Mesh(new THREE.SphereGeometry(.13,16,8),std(0xff5fa2,.4)); b.position.set(x*.75,topY+.85,.1); creature.add(b) } }
 if(g.top==='horn'){ for(const x of [-1,1]){ const h=new THREE.Mesh(new THREE.ConeGeometry(.18,.9,16),std(0xe8dcc0,.5)); h.position.set(x*s[0]*.7,topY-.15,-.1); h.rotation.z=-x*.6; h.castShadow=true; creature.add(h) } }
 if(g.top==='yarn'){ const yc2=g.col==='#d9342b'?0xf08a24:0xd9342b; const ym=std(yc2,.9); const rr=(i)=>Math.sin(i*12.9898)*.5+.5; for(let i=0;i<46;i++){ const a=i/46*Math.PI*2, r0=.25+rr(i)*.35; const st=new THREE.Vector3(Math.cos(a)*r0*s[0],topY-.12,Math.sin(a)*r0*s[2]*.8); const c=new THREE.CatmullRomCurve3([st,st.clone().add(new THREE.Vector3(Math.cos(a)*.15,.35+rr(i+3)*.2,Math.sin(a)*.15)),st.clone().add(new THREE.Vector3(Math.cos(a)*.45,.2+rr(i+7)*.3,Math.sin(a)*.45))]); creature.add(new THREE.Mesh(new THREE.TubeGeometry(c,12,.035,6),ym)) } }
 if(g.top==='crest'){ const cm=std(new THREE.Color(g.col).lerp(new THREE.Color(0xffffff),.3),.8); for(let i=-2;i<=2;i++){ const f=new THREE.Mesh(new THREE.ConeGeometry(.12,.8,12),cm); f.scale.z=.35; f.position.set(i*.12,topY+.25,-.1-Math.abs(i)*.05); f.rotation.z=-i*.28; creature.add(f) } }
 // body
 const walk = g.body==='walk';
 const prof = walk?[[0,0],[.95,.05],[1.15,.6],[1.05,1.1],[.7,1.5],[.45,1.6]]:[[0,0],[.8,0],[.9,.5],[.75,1.0],[.5,1.35],[.35,1.45]];
 const body = new THREE.Group(); body.position.y = walk?.45:.15; creature.add(body);
 covered(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),g.tex==='scale'?12:48),g,body);
 if(walk){ for(const x of [-.45,.45]){ const l=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.5,16),std(0xf2a23a,.5)); l.position.set(x,.22,0); creature.add(l); const ft=new THREE.Mesh(new THREE.SphereGeometry(.25,16,8),std(0xf2a23a,.5)); ft.scale.set(1,.4,1.5); ft.position.set(x,.03,.15); creature.add(ft) } }
 if(g.body==='anim'){ for(const yy of [.4,.8]){ const t=new THREE.Mesh(new THREE.TorusGeometry(.86-yy*.12,.03,8,48),std(0x333333,.3)); t.rotation.x=Math.PI/2; t.position.y=yy; body.add(t) } }
 // arms
 const shoulderY = (walk?.45:.15)+1.2;
 for(const x of [-1,1]){
  const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x*.55,shoulderY,0),new THREE.Vector3(x*1.05,shoulderY-.4,.15),new THREE.Vector3(x*1.1,shoulderY-1.0,.35)]);
  covered(new THREE.TubeGeometry(c,24,.13,12),g,creature);
  const hp = new THREE.Vector3(x*1.1,shoulderY-1.05,.38);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(g.body==='live'?.2:.17,20,12),g.body==='live'?std(0xe9b48c,.6):baseMat('felt',g.col)); hand.position.copy(hp); hand.castShadow=true; creature.add(hand);
  if(g.body==='hand'){ const rod=new THREE.Mesh(new THREE.CylinderGeometry(.015,.015,1.6,6),std(0x222222,.3)); rod.position.set(hp.x,hp.y-.8,hp.z+.05); creature.add(rod) }
 }
 // Kermit-style collar
 if(g.head==='wide'&&g.eye==='pong'){ const cm=baseMat('felt',new THREE.Color(g.col).multiplyScalar(.75).getHex()); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; const p=new THREE.Mesh(new THREE.ConeGeometry(.16,.45,4),cm); p.position.set(Math.cos(a)*.5,1.55,Math.sin(a)*.5); p.rotation.set(Math.PI,0,0); p.rotation.z=Math.cos(a)*.6; p.rotation.x=Math.PI-Math.sin(a)*.6; creature.add(p) } }
 creature.position.y = 0;
}

/* ---------- Animation ---------- */
let talking = true, clock = new THREE.Clock();
// Only animate while the 3D view is on screen and the tab is visible (saves battery on phones).
let onScreen = true;
const frame = ()=>{
 const t = clock.getElapsedTime();
 if(jaw){ const flap = talking&&!reduced ? .18+.82*Math.max(0,Math.sin(t*9))*(.6+.4*Math.sin(t*1.7)) : .2; jaw.rotation.x = flap*mouthMax }
 if(creature && !reduced) creature.rotation.y = Math.sin(t*.5)*.18;
 controls.update(); renderer.render(scene,camera);
};
const setLoop = ()=>renderer.setAnimationLoop(onScreen && !document.hidden ? frame : null);
new IntersectionObserver(([e])=>{ onScreen = e.isIntersecting; setLoop() }).observe(view);
document.addEventListener('visibilitychange', setLoop);
setLoop();

/* ---------- UI ---------- */
let st = Object.assign({},FOUND.Kermit), sal = null, lin = null, hist = [];
function readHash(){
 const h = location.hash, g = fromKey((h.match(/g=(\d{9})/)||[])[1]); if(!g) return null;
 const al = fromAlKey((h.match(/a=(\d{18})/)||[])[1]);
 const ok = al && keyOf(window.FG.express(al))===keyOf(g);
 const lm = h.match(/p=([^&]+)/); let l = null;
 if(ok && lm){ const parts = decodeURIComponent(lm[1]).split('.'); if(parts.length===4) l = parts }
 return {g, al: ok?al:null, lin: ok?l:null};
}
const fromHash = readHash(); if(fromHash){ st = fromHash.g; sal = fromHash.al; lin = fromHash.lin }
const ctl = document.getElementById('ctl'), msg = document.getElementById('msg');
ctl.innerHTML = '<fieldset><legend>Start from a founder</legend><div class="chips">'+Object.keys(FOUND).map(f=>'<button type="button" data-f="'+f+'">'+(f==='Bird'?'Big Bird':f)+'</button>').join('')+'</div></fieldset>'+
 P.map(g=>'<fieldset><legend>'+g.l+'</legend><div class="chips">'+g.o.map(o=>g.sw?'<button type="button" class="sw" data-k="'+g.k+'" data-v="'+o[0]+'" aria-label="'+o[1]+'" title="'+o[1]+'"><span class="dot" style="--sw:'+o[0]+';background:'+o[0]+'"></span></button>':'<button type="button" data-k="'+g.k+'" data-v="'+o[0]+'">'+o[1]+'</button>').join('')+'</div></fieldset>').join('');

function renderProfile(){
 const r = profile(st,sal), el = document.getElementById('profile');
 const bars = r.anc.map(([k,v])=>'<div class="bar"><span>'+POOLS[k].n+'</span><span class="t"><i style="width:'+v+'%;background:'+POOLS[k].c+'"></i></span><b>'+v+'%</b></div>').join('');
 const chrom = r.chrom.map(c=>'<div><span>'+c.n+'</span><span class="s" style="width:'+c.len+'%">'+c.segs.map(([k,w])=>'<i style="width:'+w+'%;background:'+POOLS[k].c+'" title="'+POOLS[k].n+'"></i>').join('')+'</span></div>').join('');
 const key = r.anc.map(([k])=>'<span style="--c:'+POOLS[k].c+'">'+POOLS[k].n+'</span>').join('');
 const genes = '<tr><th>Gene</th><th>Trait</th><th>Genotype</th><th>Zygosity</th><th>Lineage</th></tr>'+r.genes.map(x=>'<tr><td data-l="Gene"><code>'+x.p.g+'</code></td><td data-l="Trait">'+x.p.l+': '+esc(x.o[1])+'</td><td data-l="Genotype"><code>'+x.code+'</code></td><td data-l="Zygosity">'+esc(x.zy)+'</td><td data-l="Lineage">'+esc(x.o[2])+'</td></tr>').join('');
 const rel = r.rel.map(x=>'<div><span><strong>'+esc(x.n)+'</strong><small>'+x.lab+' · shares '+x.m+' of 9 traits</small></span><b>'+x.shared+'%</b></div>').join('');
 const tr = r.traits.map(([a,b])=>'<tr><td data-l="Marker"><strong>'+a+'</strong></td><td data-l="Result">'+esc(b)+'</td></tr>').join('');
 el.innerHTML = '<div class="phead"><div><h2>Genetic profile: '+esc(r.nm)+'</h2><span class="id">Sample '+r.id+' · genome key '+r.key+' · generated in your browser</span></div><button type="button" id="copyp" class="ghost">Copy profile</button></div>'+
  '<p class="story">'+esc(r.story)+'</p>'+
  (lin?'<div class="card" style="margin-bottom:18px"><h3>Pedigree</h3><p style="margin:0">Bred in the pen from <strong>'+esc(lin[0])+'</strong> (genome '+esc(lin[1])+') × <strong>'+esc(lin[2])+'</strong> (genome '+esc(lin[3])+'). The trait report below shows the exact alleles it inherited, not estimates.</p></div>':'')+
  '<div class="pgrid">'+
   '<div class="card"><h3>Ancestry composition</h3><div class="bars">'+bars+'</div></div>'+
   '<div class="card"><h3>Haplogroups</h3><p style="margin:0 0 4px;color:var(--soft)">Maternal line</p><p class="hap">'+esc(r.hap[0])+'</p><p style="margin:10px 0 4px;color:var(--soft)">Paternal line</p><p class="hap" style="margin:0">'+esc(r.hap[1])+'</p></div>'+
   '<div class="card"><h3>Chromosome painting</h3><div class="chr">'+chrom+'</div><div class="key">'+key+'</div></div>'+
   '<div class="card"><h3>Closest canon relatives</h3><div class="rel">'+rel+'</div><p style="margin-top:10px;color:var(--soft);font-size:14px">Percent is estimated shared felt DNA, where 50% would be parent-level.</p></div>'+
  '</div>'+
  '<div class="card" style="margin-top:18px"><h3>Trait report</h3><div class="scroll"><table class="stack">'+genes+'</table></div></div>'+
  '<div class="card" style="margin-top:18px"><h3>Carrier status and care notes</h3><div class="scroll"><table class="stack"><tr><th>Marker</th><th>Result</th></tr>'+tr+'</table></div></div>';
 document.getElementById('copyp').onclick = async()=>{
  const txt = 'Genetic profile: '+r.nm+' ('+r.id+')\n'+r.story+'\n\nAncestry: '+r.anc.map(([k,v])=>POOLS[k].n+' '+v+'%').join(', ')+'\nHaplogroups: '+r.hap.join(' / ')+'\nRelatives: '+r.rel.map(x=>x.n+' '+x.shared+'%').join(', ')+'\n'+r.genes.map(x=>x.p.g+' '+x.code+' ('+x.p.l+': '+x.o[1]+')').join('\n')+'\n'+location.href;
  try{ await navigator.clipboard.writeText(txt); msg.textContent='Profile copied.' }catch(e){ msg.textContent='Copy was blocked by the browser.' }
 };
}
function render(){
 ctl.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',st[b.dataset.k]===b.dataset.v));
 build(st);
 document.getElementById('cname').textContent = window.FG.name(st);
 renderProfile();
 history.replaceState(null,'','#g='+keyOf(st)+(sal?'&a='+alKey(sal):'')+(sal&&lin?'&p='+encodeURIComponent(lin.join('.')):''));
}
const push = () => { hist.push({g:Object.assign({},st),al:sal,lin}); if(hist.length>50) hist.shift() };
const wild = () => { sal = null; lin = null };
ctl.addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; push(); wild();
 if(b.dataset.f) st=Object.assign({},FOUND[b.dataset.f]); else if(b.dataset.k) st[b.dataset.k]=b.dataset.v; render() });
document.getElementById('mut').onclick = ()=>{ push(); wild(); P.forEach(g=>{ if(Math.random()<.6) st[g.k]=g.o[Math.floor(Math.random()*g.o.length)][0] }); render() };
document.getElementById('undo').onclick = ()=>{ if(hist.length){ const h=hist.pop(); st=h.g; sal=h.al; lin=h.lin; render() } };
const tb = document.getElementById('talk');
tb.onclick = ()=>{ talking=!talking; tb.setAttribute('aria-pressed',talking); tb.textContent = talking?'Talking':'Quiet' };
document.getElementById('png').onclick = ()=>{ const a=document.createElement('a'); a.href=renderer.domElement.toDataURL('image/png'); a.download=window.FG.name(st)+'.png'; a.click() };
document.getElementById('share').onclick = async()=>{ try{ await navigator.clipboard.writeText(location.href); msg.textContent='Share link copied: anyone opening it sees this creature and profile.' }catch(e){ msg.textContent='Copy blocked; the link in your address bar already holds this creature.' } };
addEventListener('hashchange',()=>{ const h=readHash(); if(h && (keyOf(h.g)!==keyOf(st) || (h.al&&alKey(h.al))!==(sal&&alKey(sal)))){ st=h.g; sal=h.al; lin=h.lin; render() } });

/* ---------- Breeding pen ---------- */
const par = {A:null,B:null}, litter = document.getElementById('litter');
const alName = (p,x) => '<code>'+code(p,x)+'</code> '+esc(p.o[x][1].toLowerCase());
function showSlot(s){
 const x = par[s];
 document.getElementById('img'+s).innerHTML = x?'<img alt="'+esc(x.nm)+'" src="'+x.img+'">':'Empty nest';
 document.getElementById('nm'+s).textContent = x?x.nm:'Parent '+s;
 document.getElementById('breed').disabled = !(par.A&&par.B);
 document.getElementById('swap').disabled = !(par.A&&par.B);
}
function save(s){
 renderer.render(scene,camera);
 par[s] = {g:Object.assign({},st), al:genome(st,sal), nm:window.FG.name(st), key:keyOf(st), img:renderer.domElement.toDataURL('image/png')};
 showSlot(s); msg.textContent = par[s].nm+' is in the pen as parent '+s+'.';
}
document.getElementById('saveA').onclick = ()=>save('A');
document.getElementById('saveB').onclick = ()=>save('B');
document.getElementById('swap').onclick = ()=>{ [par.A,par.B]=[par.B,par.A]; showSlot('A'); showSlot('B'); litter.innerHTML='' };
let brood = 0;
document.getElementById('breed').onclick = ()=>{
 const A = par.A, B = par.B, kid = breed(A.al,B.al);
 push(); st = kid.g; sal = kid.al; lin = [A.nm,A.key,B.nm,B.key]; brood++;
 render();
 const nm = window.FG.name(st), t = kid.rows[kid.rows.length-1];
 const sincOdds = Math.round(t.cells.filter(c=>c[2]===window.FG.SINC).length/4*100);
 // Iris-style Punnett square: a real table, every allele named, each cell 1 of 4, one rolled cell marked in text.
 const OUT = ['#E69F00','#56B4E9','#CC79A7','#F0E442']; // ito_seven (ggpubfigs/pypubfigs), light members for dark text
 const outs = [...new Set(t.cells.map(c=>c[2]))], fillOf = v=>OUT[outs.indexOf(v)%OUT.length];
 const tn = x=>esc(t.p.o[x][1].toLowerCase()), al = x=>'<code>'+code(t.p,x)+'</code> '+tn(x);
 const pun = '<table class="punnett"><caption>Each cell is one of four equally likely pairs (1 of 4, 25%), before the 8% mutation chance.</caption>'+
  '<tr><td></td>'+B.al[8].map(y=>'<th scope="col"><span>From B</span>'+al(y)+'</th>').join('')+'</tr>'+
  A.al[8].map((x,i)=>'<tr><th scope="row"><span>From A</span>'+al(x)+'</th>'+B.al[8].map((y,j)=>{
   const c=t.cells[i*2+j], hit=i===t.ia&&j===t.ib;
   return '<td class="cell'+(hit?' hit':'')+'" style="--f:'+fillOf(c[2])+'"><b>'+tn(c[2])+'</b><small>'+code(t.p,c[0])+' / '+code(t.p,c[1])+'</small><small>1 of 4</small>'+(hit?'<i>'+(t.mut?'rolled, then mutated':'rolled')+'</i>':'')+'</td>' }).join('')+'</tr>').join('')+'</table>'+
  '<div class="odds" role="img" aria-label="'+outs.map(v=>{const n=t.cells.filter(c=>c[2]===v).length;return tn(v)+' '+n+' of 4'}).join(', ')+'">'+t.cells.map(c=>c[2]).sort((u,v)=>outs.indexOf(u)-outs.indexOf(v)).map(v=>'<span style="--f:'+fillOf(v)+'"></span>').join('')+'</div>'+
  '<ul class="oddkey">'+outs.map(v=>{const n=t.cells.filter(c=>c[2]===v).length;return '<li style="--f:'+fillOf(v)+'"><b>'+tn(v)+'</b> '+n+' of 4 ('+n*25+'%)'+(v===window.FG.SINC?', recessive: needs two copies':'')+'</li>'}).join('')+'</ul>';
 // Iris-style inheritance table: one category per row, counted once for the summary; denominators for odds.
 const kindOf = r => r.mut?'mut':(r.p.k==='col'&&r.pair[0]!==r.pair[1])?'blend':(r.ph!==r.pa&&r.ph!==r.pb)?'throw':(r.pair[0]===r.pair[1])?'same':'dom';
 const KTAG = {mut:'<span class="tag m">\u2731 Mutation</span>',blend:'<span class="tag b">Blend</span>',throw:'<span class="tag t">\u21BA Throwback</span>'};
 const gave = (r,side) => { const p=r.p; if(r.mut&&r.mut.side===side) return '<span class="was">'+alName(p,r.mut.from)+'</span><span class="now">\u2192 '+alName(p,r.mut.to)+' <em>mutated</em></span>'; return alName(p,r.pair[side]) };
 const pips = n => '<span class="pips" aria-hidden="true">'+[0,1,2,3].map(i=>'<i'+(i<n?' class="on"':'')+'></i>').join('')+'</span>';
 const rows = kid.rows.map(r=>{
  const p=r.p, k=kindOf(r), n=r.cells.filter(c=>c[2]===r.ph).length;
  let why;
  if(k==='mut') why=KTAG.mut+' '+code(p,r.mut.from)+' was copied as '+code(p,r.mut.to);
  else if(k==='blend') why=KTAG.blend+' pigments mix (incomplete dominance)';
  else if(k==='throw') why=KTAG.throw+' a hidden allele surfaced: neither parent shows it';
  else if(k==='same') why='Same allele from both parents';
  else why='Dominant over '+esc(p.o[r.pair[0]===r.ph?r.pair[1]:r.pair[0]][1].toLowerCase());
  const odds = n ? pips(n)+'<b>'+n+' of 4</b> <small>('+n*25+'%)</small>' : pips(0)+'<b>0 of 4</b> <small>only by mutation</small>';
  return '<tr class="'+(k==='mut'||k==='throw'?'ex':'')+'"><td data-l="Gene"><code>'+p.g+'</code> '+p.l+'</td><td data-l="A gave">'+gave(r,0)+'</td><td data-l="B gave">'+gave(r,1)+'</td><td data-l="Child shows"><strong>'+esc(p.o[r.ph][1])+'</strong></td><td data-l="Sibling odds" class="odd">'+odds+'</td><td data-l="Why">'+why+'</td></tr>';
 }).join('');
 const kinds = kid.rows.map(kindOf), muts = kinds.filter(k=>k==='mut').length, throw_ = kinds.filter(k=>k==='throw').length;
 litter.innerHTML = '<div class="kid"><div class="phead"><div><h3>Offspring '+brood+': '+esc(nm)+'</h3><span class="id">'+esc(A.nm)+' × '+esc(B.nm)+' · '+muts+' mutation'+(muts===1?'':'s')+' · '+throw_+' throwback'+(throw_===1?'':'s')+' · now on the stage</span></div><div class="row"><button type="button" id="again">Breed a sibling</button><button type="button" id="look" class="ghost">See it on stage</button></div></div>'+
  '<div class="kgrid"><div class="card"><h3>Temperament Punnett square</h3>'+pun+'<p style="margin:10px 0 0;color:var(--soft);font-size:14px">The outlined cell marked <b>rolled</b> is the pair this child got'+(t.mut?', before a mutation changed it':'')+'. Odds of a sincere child (two <code>SINC-r</code> copies): '+sincOdds+'%.</p></div>'+
  '<div class="card"><h3>How to read this</h3><p style="margin:0;font-size:15px">Earlier founder alleles dominate later ones, any temperament masks sincerity, and colour blends. Odds are the chance a sibling shows the same trait, before mutation (8% per gene). Save this child as a parent to start a second generation.</p></div></div>'+
  '<div class="scroll"><table class="stack inh"><caption>How each of the nine genes passed down. Sibling odds count how many of the four equally likely allele pairs give a sibling the same trait, before the 8% mutation chance. Shaded rows are the exceptions: mutations and throwbacks.</caption><tr><th scope="col">Gene</th><th scope="col">A gave</th><th scope="col">B gave</th><th scope="col">Child shows</th><th scope="col">Sibling odds</th><th scope="col">Why</th></tr>'+rows+'</table></div></div>';
 document.getElementById('again').onclick = ()=>document.getElementById('breed').click();
 document.getElementById('look').onclick = ()=>document.querySelector('.stage').scrollIntoView({behavior:reduced?'auto':'smooth'});
 msg.textContent = nm+' hatched from '+A.nm+' × '+B.nm+'.';
};
resize(); render();
