/* Gene pool data and genetic profile generator (no dependencies). */
window.FG = (() => {
const POOLS = {
 M:{n:'Muppet Show line',c:'#4cc35a',own:'Disney (The Muppets Studio)',hap:'K-1955, the swamp line founded by Kermit'},
 S:{n:'Sesame Street line',c:'#ffc93c',own:'Sesame Workshop',hap:'BB-1969, the Sesame Street founding flock'},
 F:{n:'Fraggle Rock line',c:'#ff8a3d',own:'The Jim Henson Company',hap:'TM-1983, the Traveling Matt clade'},
 D:{n:'Dark Crystal line',c:'#b78cff',own:'The Jim Henson Company',hap:'UR-1982, the urSkek split line'},
 L:{n:'Labyrinth line',c:'#ff5fa2',own:'The Jim Henson Company',hap:'GK-1986, the Goblin King\u2019s court'},
 Z:{n:'Dinosaurs line',c:'#5ec8e0',own:'Disney',hap:'MG-1991, the Sinclair megalosaur line'}
};
// [value, label, lineage note, weights]
const P = [
 {k:'head',l:'Head plan',g:'CRAN',o:[['wide','Wide oval','Kermit and Fozzie',{M:2}],['round','Round monster','Cookie Monster and Elmo',{S:2}],['egg','Tall egg','Fraggles',{F:2}],['beast','Beaky creature','Skeksis and goblins',{D:1,L:1}]]},
 {k:'col',l:'Colour',g:'PIGM',sw:1,o:[['#3fae3a','Frog green','Kermit, 1955',{M:1}],['#2f6fd6','Monster blue','Cookie and Grover',{S:1}],['#d9342b','Elmo red','Elmo',{S:1}],['#f08a24','Fozzie orange','Fozzie and Gobo',{M:.5,F:.5}],['#f2c230','Big Bird yellow','Big Bird',{S:1}],['#f28cb8','Piggy pink','Miss Piggy',{M:1}],['#7d4cc2','Whatnot purple','Whatnots',{M:.5,S:.5}],['#22a69a','Boober teal','Fraggle Rock',{F:1}],['#8a5a3b','Hoggle brown','Labyrinth',{L:1}]]},
 {k:'tex',l:'Covering',g:'COVR',o:[['felt','Felt','The 1955 founder material',{M:1}],['fleece','Fleece','Muppet Show and Fraggle bodies',{M:.5,F:.5}],['shag','Shag fur','Sesame monsters',{S:1.5}],['feather','Feathers','Big Bird and Camilla',{S:1}],['scale','Scales','Dinosaurs and Skeksis',{Z:1,D:.5}]]},
 {k:'eye',l:'Eyes',g:'OCUL',o:[['pong','Ping-pong halves','Kermit',{M:2}],['googly','Googly','Cookie Monster',{S:2}],['lid','Heavy lids','Statler, Waldorf, Bert',{M:1,S:1}],['oval','Big ovals','Fraggles',{F:2}],['real','Realistic','Gelflings and goblins',{D:1,L:1}]]},
 {k:'nose',l:'Nose',g:'NASL',o:[['none','None','Kermit and Cookie',{M:.5,S:.5}],['ball','Ball nose','Elmo and Fozzie',{S:1,F:1}],['snout','Snout','Miss Piggy',{M:2}],['beak','Beak','Big Bird and the Skeksis',{S:1,D:1}],['honk','Honker','Gonzo',{M:2}]]},
 {k:'mouth',l:'Mouth',g:'HNGE',o:[['frog','Wide hinge','The classic mouth puppet',{M:2}],['open','Big round gulp','Cookie Monster',{S:2}],['smile','Soft smile','Fraggles',{F:2}],['fang','Snaggle teeth','Goblins and Fizzgig',{L:1,D:1}]]},
 {k:'top',l:'Topper',g:'TOPR',o:[['none','Nothing','Kermit',{M:1}],['ant','Antennae','Space aliens and Whatnots',{M:.5,S:.5}],['horn','Horns','Ludo and Aughra',{L:1.5,D:.5}],['yarn','Yarn hair','Red Fraggle and Animal',{F:1,M:1}],['crest','Feather crest','Big Bird and Sam Eagle',{S:1,D:.5}]]},
 {k:'body',l:'Body plan',g:'RODS',o:[['hand','Hand and rod','The classic build',{M:1,S:1}],['live','Live hands','The Swedish Chef',{M:2}],['walk','Full-body walkaround','Big Bird and Ludo',{S:1,L:1}],['anim','Animatronic','Dinosaurs and the Creature Shop',{Z:1.5,D:1}]]},
 {k:'temp',l:'Temperament',g:'TEMP',o:[['chaos','Chaos','Animal',{M:2}],['diva','Diva','Miss Piggy',{M:2}],['puns','Puns','Fozzie',{M:2}],['hunger','Hunger','Cookie Monster',{S:2}],['sunshine','Sunshine','Elmo',{S:2}],['grouch','Grouch','Oscar',{S:2}],['curiosity','Curiosity','Gobo Fraggle',{F:2}],['scheming','Scheming','The Skeksis',{D:2}],['bravado','Bravado','Red Fraggle and Sir Didymus',{F:1,L:1}],['sincerity','Sincerity','every Muppet, quietly',{M:1,S:1,F:1}]]}
];
const FOUND = {
 Kermit:{head:'wide',col:'#3fae3a',tex:'felt',eye:'pong',nose:'none',mouth:'frog',top:'none',body:'hand',temp:'sincerity'},
 Cookie:{head:'round',col:'#2f6fd6',tex:'shag',eye:'googly',nose:'none',mouth:'open',top:'none',body:'hand',temp:'hunger'},
 Gobo:{head:'egg',col:'#f08a24',tex:'fleece',eye:'oval',nose:'ball',mouth:'smile',top:'yarn',body:'hand',temp:'curiosity'},
 Skeksis:{head:'beast',col:'#8a5a3b',tex:'scale',eye:'real',nose:'beak',mouth:'fang',top:'crest',body:'anim',temp:'scheming'},
 Bird:{head:'egg',col:'#f2c230',tex:'feather',eye:'lid',nose:'beak',mouth:'open',top:'crest',body:'walk',temp:'sincerity'}
};
// Canon reference genomes for relative matching (approximate, for fun)
const CANON = [
 ['Kermit the Frog',{head:'wide',col:'#3fae3a',tex:'felt',eye:'pong',nose:'none',mouth:'frog',top:'none',body:'hand',temp:'sincerity'}],
 ['Miss Piggy',{head:'wide',col:'#f28cb8',tex:'fleece',eye:'lid',nose:'snout',mouth:'frog',top:'yarn',body:'hand',temp:'diva'}],
 ['Fozzie Bear',{head:'wide',col:'#f08a24',tex:'shag',eye:'pong',nose:'ball',mouth:'frog',top:'none',body:'hand',temp:'puns'}],
 ['Gonzo',{head:'egg',col:'#7d4cc2',tex:'fleece',eye:'lid',nose:'honk',mouth:'frog',top:'none',body:'hand',temp:'bravado'}],
 ['Animal',{head:'round',col:'#7d4cc2',tex:'shag',eye:'lid',nose:'ball',mouth:'open',top:'yarn',body:'live',temp:'chaos'}],
 ['Cookie Monster',FOUND.Cookie],
 ['Elmo',{head:'round',col:'#d9342b',tex:'shag',eye:'pong',nose:'ball',mouth:'open',top:'none',body:'hand',temp:'sunshine'}],
 ['Big Bird',FOUND.Bird],
 ['Oscar the Grouch',{head:'round',col:'#3fae3a',tex:'shag',eye:'lid',nose:'none',mouth:'open',top:'none',body:'hand',temp:'grouch'}],
 ['Gobo Fraggle',FOUND.Gobo],
 ['Red Fraggle',{head:'egg',col:'#d9342b',tex:'fleece',eye:'oval',nose:'ball',mouth:'smile',top:'yarn',body:'hand',temp:'bravado'}],
 ['A Skeksis',FOUND.Skeksis],
 ['Ludo',{head:'beast',col:'#f08a24',tex:'shag',eye:'real',nose:'ball',mouth:'fang',top:'horn',body:'walk',temp:'sincerity'}],
 ['Hoggle',{head:'beast',col:'#8a5a3b',tex:'felt',eye:'real',nose:'ball',mouth:'fang',top:'none',body:'anim',temp:'grouch'}],
 ['Earl Sinclair',{head:'beast',col:'#8a5a3b',tex:'scale',eye:'real',nose:'snout',mouth:'fang',top:'none',body:'anim',temp:'bravado'}]
];
const MATCH = {chaos:'Keith Moon behind a drum kit',diva:'Madonna in her reinvention era',puns:'a Borscht Belt comic who never reads the room',hunger:'Pac-Man',sunshine:'Ted Lasso',grouch:'Ron Swanson',curiosity:'Indiana Jones',scheming:'Littlefinger',bravado:'Han Solo',sincerity:'Mister Rogers'};
const SYL = {wide:['Ker','Foz','Wal','Bun'],round:['Gro','Mun','Bo','Zo'],egg:['Wem','Mok','Glo','Fip'],beast:['Skek','Ug','Hog','Var']};
const END = {chaos:'bash',diva:'ette',puns:'zie',hunger:'monch',sunshine:'mo',grouch:'grum',curiosity:'bo',scheming:'sil',bravado:'dash',sincerity:'mit'};

const SINC = 9; // index of the recessive sincerity allele in the temperament list
const code = (p,x) => p.k==='temp'&&x===SINC ? 'SINC-r' : p.g+'-'+(x+1);
const hex2 = h => [1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
// Dominance: earlier options are founder alleles and dominate later ones.
// Colour shows incomplete dominance (the two pigments blend to the nearest swatch).
// Temperament: any temperament dominates the recessive sincerity allele.
function dom(p,[a,b]){
 if(a===b) return a;
 if(p.k==='col'){const A=hex2(p.o[a][0]),B=hex2(p.o[b][0]),m=A.map((v,i)=>(v+B[i])/2);let best=a,bd=1e9;p.o.forEach((o,i)=>{const c=hex2(o[0]),d=c.reduce((s,v,j)=>s+(v-m[j])**2,0);if(d<bd){bd=d;best=i}});return best}
 if(p.k==='temp'){if(a===SINC) return b;if(b===SINC) return a}
 return Math.min(a,b);
}
const express = al => {const g={};P.forEach((p,i)=>g[p.k]=p.o[dom(p,al[i])][0]);return g};
const alKey = al => al.map(x=>x.join('')).join('');
const fromAlKey = s => { if(!/^\d{18}$/.test(s||'')) return null; const al=P.map((p,i)=>[+s[2*i],+s[2*i+1]]); return al.every((x,i)=>x.every(v=>v<P[i].o.length))?al:null };
// Cross two genomes (arrays of allele pairs). Each parent passes one allele per gene; 8% chance a passed allele mutates.
function breed(A,B,rnd){
 rnd=rnd||Math.random;
 const rows=P.map((p,i)=>{
  const ia=rnd()<.5?0:1,ib=rnd()<.5?0:1,pair=[A[i][ia],B[i][ib]];let mut=null;
  if(rnd()<.08){const side=rnd()<.5?0:1,m=Math.floor(rnd()*p.o.length);if(m!==pair[side]){mut={side,from:pair[side],to:m};pair[side]=m}}
  const ph=dom(p,pair),cells=[];
  for(const x of A[i])for(const y of B[i])cells.push([x,y,dom(p,[x,y])]);
  const odds=Math.round(cells.filter(c=>c[2]===ph).length/4*100);
  return{p,pair,ph,mut,odds,cells,ia,ib,pa:dom(p,A[i]),pb:dom(p,B[i])};
 });
 const al=rows.map(r=>r.pair);
 return{al,g:express(al),rows};
}
const genome = (g,al) => profile(g,al).genes.map(x=>x.pair);
const opt = (k,v) => P.find(g=>g.k===k).o.find(o=>o[0]===v);
const keyOf = g => P.map(p=>p.o.findIndex(o=>o[0]===g[p.k])).join('');
const fromKey = s => { if(!/^\d{9}$/.test(s||'')) return null; const g={}; let ok=true; P.forEach((p,i)=>{const o=p.o[+s[i]]; if(!o) ok=false; else g[p.k]=o[0]}); return ok?g:null };
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function name(g){const a=SYL[g.head],i=(g.col.charCodeAt(2)+g.eye.length+g.nose.length)%a.length;return a[i]+END[g.temp]}

function profile(g,al){
 const key=keyOf(g),r=rng(hashStr(key)),nm=name(g);
 // ancestry
 const t={};Object.keys(POOLS).forEach(k=>t[k]=0);
 P.forEach(p=>{const w=opt(p.k,g[p.k])[3];for(const k in w)t[k]+=w[k]});
 const sum=Object.values(t).reduce((a,b)=>a+b,0);
 let anc=Object.keys(t).map(k=>[k,t[k]/sum*100]).filter(a=>a[1]>0).sort((a,b)=>b[1]-a[1]);
 const rounded=anc.map(a=>[a[0],Math.round(a[1])]);let diff=100-rounded.reduce((a,b)=>a+b[1],0);rounded[0][1]+=diff;anc=rounded;
 const top=anc[0][0],second=(anc[1]||anc[0])[0];
 // genotypes
 const genes=P.map((p,i)=>{const o=opt(p.k,g[p.k]),idx=p.o.indexOf(o);let pair;
  if(al) pair=al[i];
  else if(p.k==='temp') pair=idx===SINC?[SINC,SINC]:[idx,SINC];
  else if(p.k==='col') pair=[idx,idx];
  else {const homo=r()<.55,rec=p.o.length-1-idx;pair=homo||rec<=0?[idx,idx]:[idx,idx+1+Math.floor(r()*rec)]}
  const [a,b]=pair;let zy;
  if(a===b) zy=p.k==='temp'&&a===SINC?'Homozygous recessive, expressed':'Homozygous';
  else if(p.k==='col') zy='Heterozygous, blended (incomplete dominance)';
  else {const hid=a===idx?b:a;zy=p.k==='temp'&&hid===SINC?'Heterozygous, sincerity carrier':'Heterozygous, hidden '+p.o[hid][1].toLowerCase()}
  return{p,o,pair,code:code(p,a)+' / '+code(p,b),zy}});
 // chromosomes
 const lens=[100,94,88,80,74,68,62,56,50,44,38,30];
 const chrom=lens.map((len,i)=>{const segs=[];let left=100;const n=2+Math.floor(r()*4);for(let s=0;s<n;s++){const w=s===n-1?left:Math.max(6,Math.round(r()*left*.6));left-=w;let x=r()*100,acc=0,pick=anc[0][0];for(const a of anc){acc+=a[1];if(x<=acc){pick=a[0];break}}segs.push([pick,w]);if(left<=0)break}return{n:i+1,len,segs}});
 // relatives
 const rel=CANON.map(([n,c])=>[n,P.filter(p=>c[p.k]===g[p.k]).length]).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([n,m])=>({n,m,shared:Math.round(m/9*50*10)/10,lab:m>=8?'Near-identical twin line':m>=6?'Sibling-level match':m>=4?'Cousin':m>=2?'Distant cousin':'Same felt, different story'}));
 // carrier/wellness
 const traits=[
  ['Sincerity allele',g.temp==='sincerity'?'Expressed (rare, very Kermit)':'Carrier (like every Muppet)'],
  ['Stage fright risk',{chaos:'None detectable',diva:'Low, but demands a dressing room',puns:'High: bombs often, recovers fast',grouch:'Low; prefers to be in a trash can anyway',scheming:'Low',sincerity:'Moderate, manages it with a banjo'}[g.temp]||'Low'],
  ['Cookie metabolism',g.temp==='hunger'?'Extreme; crumbs expected':g.mouth==='open'?'Elevated':'Typical'],
  ['Shedding',{shag:'Heavy, vacuum weekly',fleece:'Moderate',feather:'Seasonal moult',scale:'Sheds a skin once per season',felt:'Minimal, lint only'}[g.tex]],
  ['Rod dependency',g.body==='hand'?'Arms need rods to wave':g.body==='live'?'Needs a second performer for hands':g.body==='walk'?'Needs a performer inside and a monitor':'Needs a technician and spare servos']
 ];
 const h1=POOLS[top],h2=POOLS[second];
 const story=nm+'\u2019s strongest roots run through the '+h1.n+' ('+anc[0][1]+'%)'+(second!==top?', with a solid inheritance from the '+h2.n:'')+'. '+
  'Its eyes ('+opt('eye',g.eye)[1].toLowerCase()+') trace back to '+opt('eye',g.eye)[2]+', and its covering ('+opt('tex',g.tex)[1].toLowerCase()+') to '+opt('tex',g.tex)[2].replace(/^The /,'the ')+'. '+
  'Temperament reads as '+opt('temp',g.temp)[1].toLowerCase()+', a trait famously carried by '+opt('temp',g.temp)[2]+'; in pop culture terms, think '+MATCH[g.temp]+'. '+
  'If adopted, the most likely home is '+h1.own+'.';
 return {key,nm,anc,genes,chrom,rel,traits,hap:[h1.hap,h2.hap],story,id:'FGL-'+hashStr(key).toString(36).toUpperCase().slice(0,6)};
}
return {POOLS,P,FOUND,SINC,opt,keyOf,fromKey,profile,name,code,dom,express,breed,genome,alKey,fromAlKey};
})();
