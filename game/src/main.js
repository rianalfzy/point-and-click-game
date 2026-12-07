// Mothlight Harbor — an original point and click tale.
// Wren, apprentice lantern-keeper, must relight the harbor lamp before the
// fishing fleet reaches the rocks. Three rooms, one cat, four useful objects.
'use strict';
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 960, H = 600, SCENE_H = 468;
const A = window.MothAudio;

const ITEMS = {
  cloth: { name: 'Linen cloth' },
  key:   { name: 'Brass key' },
  oil:   { name: 'Oil can' },
  crank: { name: 'Crank handle' },
};

let S;
function freshState() {
  return {
    mode: 'title',            // title | play | won
    scene: 'dock',            // dock | workshop | lamp
    x: 430, tx: 430, face: 1, walkPhase: 0, pending: null,
    inv: [], selected: null,
    flags: {},
    who: 'Wren', line: 'The storm blew the harbor lamp out. The fleet comes home at midnight — I have to relight it.',
    hover: null, tabIdx: -1, clicks: 0, startedAt: 0, wonAt: 0,
    showMarkers: false,
  };
}
S = freshState();

function say(who, line) { S.who = who; S.line = line; }
function has(id) { return S.inv.includes(id); }
function give(id) { if (!has(id)) S.inv.push(id); }
function take(id) { S.inv = S.inv.filter(i => i !== id); if (S.selected === id) S.selected = null; }

function objective() {
  const f = S.flags;
  if (S.mode === 'won') return 'The harbor light burns again.';
  if (!f.doorOpen && !has('cloth') && !f.lensClean) return 'Objective: find a way into the workshop — and something to clean with.';
  if (!f.doorOpen) return 'Objective: unlock the workshop door.';
  if (!has('oil') && !f.oiled) return 'Objective: find lamp oil in the workshop.';
  if (!has('crank') && !f.crankOn) return 'Objective: find the crank handle. Something high up, perhaps.';
  if (!f.oiled || !f.crankOn || !f.lensClean)
    return 'Objective: at the lamp — oil it, fit the crank, clean the lens.';
  return 'Objective: turn the crank and light the harbor!';
}

// ---- Hotspots -------------------------------------------------------------
// Each: id, scene, rect [x,y,w,h], label, walkX (where Wren stands), visible()
function hotspots() {
  const f = S.flags, all = [
    { id:'cloth', scene:'dock', r:[118,196,86,64], label:'Linen cloth on the line', walkX:170, vis:()=>!has('cloth') && !f.lensClean },
    { id:'crate', scene:'dock', r:[f.crateMoved?560:596,330,104,92], label:'Heavy crate', walkX:575, vis:()=>true },
    { id:'key', scene:'dock', r:[706,404,44,30], label:'Something brass glinting', walkX:700, vis:()=>f.crateMoved && !has('key') && !f.doorOpen },
    { id:'cat', scene:'dock', r:[300,372,74,58], label:'Miso the cat', walkX:360, vis:()=>true },
    { id:'bell', scene:'dock', r:[78,286,54,66], label:'Harbor bell', walkX:150, vis:()=>true },
    { id:'door', scene:'dock', r:[796,196,104,226], label:'Workshop door', walkX:790, vis:()=>true },
    { id:'sign', scene:'dock', r:[452,238,92,86], label:'Weathered sign', walkX:470, vis:()=>true },

    { id:'oil', scene:'workshop', r:[150,300,58,72], label:'Oil can', walkX:215, vis:()=>!has('oil') && !f.oiled },
    { id:'shelf', scene:'workshop', r:[560,120,250,86], label:'High shelf', walkX:660, vis:()=>true },
    { id:'stool', scene:'workshop', r:[f.stoolMoved?620:392,348,92,78], label:'Three-legged stool', walkX:430, vis:()=>true },
    { id:'bench', scene:'workshop', r:[96,330,250,92], label:'Workbench & note', walkX:260, vis:()=>true },
    { id:'cat2', scene:'workshop', r:[742,368,74,58], label:'Miso, somehow inside', walkX:720, vis:()=>true },
    { id:'stairsUp', scene:'workshop', r:[830,150,104,272], label:'Stairs to the lamp', walkX:830, vis:()=>true },
    { id:'doorBack', scene:'workshop', r:[8,196,86,226], label:'Door to the dock', walkX:110, vis:()=>true },

    { id:'reservoir', scene:'lamp', r:[398,300,66,66], label:'Lamp oil reservoir', walkX:430, vis:()=>true },
    { id:'socket', scene:'lamp', r:[560,318,64,58], label:'Empty crank socket', walkX:560, vis:()=>!f.crankOn },
    { id:'wheel', scene:'lamp', r:[548,296,92,96], label:'Crank wheel', walkX:560, vis:()=>!!f.crankOn },
    { id:'lens', scene:'lamp', r:[404,96,152,178], label:'Great glass lens', walkX:480, vis:()=>true },
    { id:'telescope', scene:'lamp', r:[96,252,150,120], label:'Telescope', walkX:230, vis:()=>true },
    { id:'stairsDown', scene:'lamp', r:[812,190,112,232], label:'Stairs down', walkX:820, vis:()=>true },
  ];
  return all.filter(h => h.scene === S.scene && h.vis());
}

// ---- Interactions ---------------------------------------------------------
function needItem(item, hint) {
  if (S.selected === item) return true;
  if (has(item)) say('Wren', hint);
  return false;
}
function interact(id) {
  const f = S.flags, sel = S.selected;
  S.selected = null;
  switch (id) {
    case 'cloth': give('cloth'); A.pickup();
      say('Wren', 'A clean linen cloth. Perfect for glass, terrible for fashion.'); break;
    case 'crate':
      if (!f.crateMoved) { f.crateMoved = true; A.creak();
        say('Wren', 'Heave…! Something brass was hiding underneath.'); }
      else say('Wren', 'Just rope and old fish now. The crate has given all it can.');
      break;
    case 'key': give('key'); A.pickup();
      say('Wren', 'The workshop key! Miso, you have been sitting on this all week, haven\'t you?'); break;
    case 'cat': A.meow();
      say('Miso', f.doorOpen ? 'Mrrp. (The lamp, Wren. The lamp.)'
        : 'Mrrrow. (Move the crate. Trust the cat.)'); break;
    case 'cat2': A.meow();
      say('Miso', 'Prrt. (High shelf. Stool first. I believe in you.)'); break;
    case 'bell': A.bell();
      say('Wren', 'One ring for fog, two for storm. Tonight we need the light, not the bell.'); break;
    case 'sign':
      say('Sign', '“MOTHLIGHT HARBOR — lamp lit nightly, storms permitting. Keeper: E. Wren (apprentice).”'); break;
    case 'door':
      if (f.doorOpen) { S.scene = 'workshop'; S.x = S.tx = 150;
        say('Wren', 'Warm oil and old wood. Home.'); }
      else if (sel === 'key' && has('key')) { f.doorOpen = true; take('key'); A.unlock();
        S.scene = 'workshop'; S.x = S.tx = 150; say('Wren', 'Unlocked! In we go.'); }
      else if (has('key')) say('Wren', 'Locked. I should use the brass key on it — select it below first.');
      else say('Wren', 'Locked fast. The key must be out here somewhere…');
      break;
    case 'doorBack': S.scene = 'dock'; S.x = S.tx = 760;
      say('Wren', 'Back to the dock. The sea is getting louder.'); break;
    case 'oil': give('oil'); A.pickup();
      say('Wren', 'Lamp oil, nearly full. Careful now — no spilling the good stuff.'); break;
    case 'stool':
      if (!f.stoolMoved) { f.stoolMoved = true; A.creak();
        say('Wren', 'Stool under the high shelf. Three legs, all of them optimistic.'); }
      else say('Wren', 'It wobbles, but so do I before tea. We manage.');
      break;
    case 'shelf':
      if (has('crank') || f.crankOn) say('Wren', 'Jars, twine, and a jar labelled “do not shake”. I will not shake it.');
      else if (!f.stoolMoved) say('Wren', 'The crank handle is up there, just out of reach. I need something to stand on.');
      else { give('crank'); A.pickup();
        say('Wren', 'Got the crank handle! The stool only complained a little.'); }
      break;
    case 'bench':
      say('Note', '“Wren — oil first, crank second, polish the lens LAST or you will smear it. — Gran”'); break;
    case 'stairsUp': S.scene = 'lamp'; S.x = S.tx = 790;
      say('Wren', f.lit ? 'It burns!' : 'The great lamp, cold and dark. Not for long.'); break;
    case 'stairsDown': S.scene = 'workshop'; S.x = S.tx = 820;
      say('Wren', 'Down we go. Mind the third step, it minds you back.'); break;
    case 'reservoir':
      if (f.oiled) say('Wren', 'Full and ready. It smells like every good evening ever.');
      else if (sel === 'oil' && has('oil')) { f.oiled = true; take('oil'); A.pour();
        say('Wren', 'Oil in. One job done, Gran.'); }
      else if (has('oil')) say('Wren', 'Dry as a sermon. Select the oil can below, then use it here.');
      else say('Wren', 'Empty. There is lamp oil in the workshop below.');
      break;
    case 'socket':
      if (sel === 'crank' && has('crank')) { f.crankOn = true; take('crank'); A.unlock();
        say('Wren', 'Crank fitted. It turns like it remembers the way.'); }
      else if (has('crank')) say('Wren', 'Select the crank handle below, then fit it here.');
      else say('Wren', 'An empty socket. The crank handle lives on the workshop\'s high shelf.');
      break;
    case 'lens':
      if (f.lensClean) say('Wren', 'Clear as spring water. The fleet will see us for miles.');
      else if (sel === 'cloth' && has('cloth')) { f.lensClean = true; take('cloth'); A.pickup();
        say('Wren', 'Polished last, just like Gran said. Look at that shine.'); }
      else if (has('cloth')) say('Wren', 'Salt and soot all over it. Select the linen cloth, then polish.');
      else say('Wren', 'Filthy with salt. I need a clean cloth — there was laundry on the dock.');
      break;
    case 'wheel': {
      const missing = [];
      if (!f.oiled) missing.push('oil in the reservoir');
      if (!f.crankOn) missing.push('the crank fitted');
      if (!f.lensClean) missing.push('a clean lens');
      if (missing.length) { A.creak();
        say('Wren', 'Not yet — still needs ' + missing.join(', ') + '.'); }
      else { f.lit = true; S.mode = 'won'; S.wonAt = performance.now(); A.win(); A.bell();
        say('Wren', 'There! Mothlight Harbor burns again. Come home safe, all of you.'); }
      break;
    }
    case 'telescope':
      say('Wren', f.lit ? 'Lanterns on the water, turning for home. We did it.'
        : 'I can see the fleet\'s lanterns beyond the rocks. Hurry, Wren.'); break;
  }
}

// ---- Painting helpers -----------------------------------------------------
function R(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h);}
function C(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}
function E(x,y,rx,ry,c){ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,7);ctx.fill();}
function P(pts,c){ctx.fillStyle=c;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);
  for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fill();}
function L(x1,y1,x2,y2,c,w){ctx.strokeStyle=c;ctx.lineWidth=w||2;ctx.beginPath();
  ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function T(txt,x,y,size,c,align,weight){ctx.fillStyle=c;ctx.font=(weight||'')+' '+size+'px Georgia,serif';
  ctx.textAlign=align||'left';ctx.textBaseline='alphabetic';ctx.fillText(txt,x,y);}
// deterministic speckle so the painting never flickers
function speckle(n,x,y,w,h,c,r,seed){let s=seed||7;ctx.fillStyle=c;
  for(let i=0;i<n;i++){s=(s*16807)%2147483647;const px=x+(s%1000)/1000*w;
    s=(s*16807)%2147483647;const py=y+(s%1000)/1000*h;
    ctx.beginPath();ctx.arc(px,py,r,0,7);ctx.fill();}}
function glow(x,y,r,c){const g=ctx.createRadialGradient(x,y,4,x,y,r);
  g.addColorStop(0,c);g.addColorStop(1,'rgba(255,190,80,0)');ctx.fillStyle=g;
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();}

function drawSky(t){
  const g=ctx.createLinearGradient(0,0,0,SCENE_H);
  g.addColorStop(0,'#101a3d');g.addColorStop(.55,'#24365f');g.addColorStop(1,'#3d4a6e');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,SCENE_H);
  speckle(130,0,0,W,300,'rgba(255,244,200,.75)',1.4,31);
  C(842,74,34,'#f6e7bd');C(828,64,30,'#16224a');            // crescent moon
  ctx.fillStyle='rgba(38,50,88,.85)';                        // storm clouds
  [[140,58,120],[300,40,150],[560,66,170],[740,36,120]].forEach(([x,y,w],i)=>{
    E(x+Math.sin(t/2600+i)*6,y,w,26,'rgba(38,50,88,.85)');
    E(x+40,y+16,w*.7,20,'rgba(30,42,78,.85)');});
}
function drawSea(t){
  const g=ctx.createLinearGradient(0,300,0,SCENE_H);
  g.addColorStop(0,'#1d3a5c');g.addColorStop(1,'#122740');
  ctx.fillStyle=g;ctx.fillRect(0,300,W,SCENE_H-300);
  ctx.strokeStyle='rgba(170,205,235,.5)';ctx.lineWidth=2;
  for(let i=0;i<26;i++){const y=312+i*6,x=((i*137+t/28)%(W+120))-60;
    ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+22,y-5,x+44,y);ctx.stroke();}
  // distant fleet lanterns
  for(let i=0;i<5;i++){const x=90+i*86+Math.sin(t/900+i*2)*4,y=322+((i*29)%26);
    glow(x,y,17,'rgba(255,190,90,.5)');C(x,y,3,'#ffd98a');}
}
function drawBoat(x,y,s,t){
  const bob=Math.sin(t/700+x)*3;
  P([[x-52*s,y+bob],[x+52*s,y+bob],[x+34*s,y+22*s+bob],[x-34*s,y+22*s+bob]],'#6b4630');
  R(x-3*s,y-58*s+bob,5*s,58*s,'#4a3222');
  P([[x+3*s,y-56*s+bob],[x+3*s,y-6*s+bob],[x+40*s,y-6*s+bob]],'#e8dcc0');
  P([[x-5*s,y-50*s+bob],[x-5*s,y-6*s+bob],[x-32*s,y-6*s+bob]],'#cdbb96');
  glow(x+16*s,y-30*s+bob,22*s,'rgba(255,190,90,.55)');C(x+16*s,y-30*s+bob,4*s,'#ffd98a');
}
function drawLighthouse(x,baseY,lit,t){
  P([[x-46,baseY],[x+46,baseY],[x+30,baseY-238],[x-30,baseY-238]],'#e6ddcb');
  P([[x-40,baseY-70],[x+40,baseY-70],[x+36,baseY-128],[x-36,baseY-128]],'#b34a3e');
  P([[x-34,baseY-176],[x+34,baseY-176],[x+31,baseY-224],[x-31,baseY-224]],'#b34a3e');
  R(x-34,baseY-262,68,26,'#2c3550');                          // lamp room
  C(x,baseY-249,11,lit?'#ffe9a8':'#5a6a86');
  if(lit){glow(x,baseY-249,86,'rgba(255,205,100,.75)');
    ctx.fillStyle='rgba(255,220,140,.20)';
    const a=Math.sin(t/1400)*.16;
    P([[x,baseY-249],[x-430,baseY-330+a*300],[x-430,baseY-180+a*300]],'rgba(255,220,140,.18)');
    P([[x,baseY-249],[x+430,baseY-180-a*300],[x+430,baseY-330-a*300]],'rgba(255,220,140,.18)');}
  P([[x-42,baseY-262],[x+42,baseY-262],[x,baseY-296]],'#22304f');
  R(x-11,baseY-52,22,52,'#4a3222');
}
function drawCat(x,y,t){
  const tail=Math.sin(t/420)*7;
  E(x,y-16,30,20,'#3a3f52');C(x+24,y-38,17,'#454b63');       // body & head
  P([[x+12,y-50],[x+16,y-66],[x+24,y-52]],'#454b63');
  P([[x+28,y-52],[x+36,y-66],[x+40,y-48]],'#454b63');
  C(x+19,y-40,3,'#ffd98a');C(x+31,y-40,3,'#ffd98a');        // eyes
  ctx.strokeStyle='#3a3f52';ctx.lineWidth=7;ctx.beginPath();
  ctx.moveTo(x-26,y-12);ctx.quadraticCurveTo(x-48,y-30+tail,x-40,y-52+tail);ctx.stroke();
  R(x+2,y-30,20,7,'#c8553d');                                 // collar
  C(x+12,y-20,4,'#ffd98a');
}
function drawWren(x,y,t,moving,face){
  const bob=moving?Math.abs(Math.sin(t/95))*4:Math.sin(t/800)*1.5;
  const leg=moving?Math.sin(t/95)*13:0;
  ctx.save();ctx.translate(x,y-bob);ctx.scale(face,1);
  L(-4,-34,-4+leg,-2,'#2e3350',9);L(6,-34,6-leg,-2,'#252a44',9);   // legs
  E(-4+leg,-2,8,4,'#1d2036');E(6-leg,-2,8,4,'#1d2036');           // boots
  P([[-17,-86],[17,-86],[13,-30],[-13,-30]],'#1f6f6b');           // teal coat
  R(-17,-88,34,9,'#185653');R(-3,-86,6,54,'#ffd98a');             // trim & buttons line
  C(0,-62,3,'#f4ead2');C(0,-48,3,'#f4ead2');
  L(14,-78,30,-52+(moving?-leg*.4:0),'#1f6f6b',9);                // arm to lantern
  L(-14,-78,-24,-54+(moving?leg*.4:0),'#185653',9);
  C(0,-104,17,'#f2c49b');                                         // head
  P([[-17,-108],[17,-108],[12,-128],[-12,-128]],'#31456e');       // keeper cap
  R(-19,-110,38,6,'#22304f');C(0,-132,5,'#ffd98a');
  C(6,-104,2.4,'#22304f');                                        // eye
  ctx.strokeStyle='#a05a3a';ctx.lineWidth=2;ctx.beginPath();
  ctx.arc(7,-96,5,.3,2.4);ctx.stroke();                           // smile
  P([[-14,-92],[16,-92],[10,-80],[-8,-80]],'#e07a3f');            // scarf
  // hand lantern
  const lx=34,ly=-46+(moving?-leg*.4:0);
  glow(lx,ly,44,'rgba(255,190,90,.65)');
  R(lx-8,ly-13,16,24,'#2c3550');R(lx-5,ly-9,10,16,'#ffd98a');
  C(lx,ly-1,4,'#fff3cf');L(lx-8,ly-13,lx,ly-22,'#2c3550',3);L(lx+8,ly-13,lx,ly-22,'#2c3550',3);
  ctx.restore();
}

function drawDock(t){
  const f=S.flags;
  drawSky(t); drawSea(t);
  ctx.save();ctx.translate(64,322);ctx.scale(.52,.52);drawLighthouse(0,0,!!f.lit,t);ctx.restore();
  drawBoat(240,318,1,t); drawBoat(520,330,.72,t+900);
  // dock planks
  R(0,404,W,64,'#5d4130');
  for(let x=0;x<W;x+=64){L(x,404,x-14,468,'rgba(40,26,18,.55)',3);}
  L(0,404,W,404,'#7a5a40',5); speckle(90,0,408,W,56,'rgba(30,20,14,.35)',2,17);
  for(const x of [60,330,620]){R(x,378,16,40,'#4a3222');C(x+8,376,10,'#5d4130');}
  // laundry line with cloth
  L(96,182,232,196,'#cdbf9d',2);R(100,150,8,262,'#4a3222');
  if(!has('cloth')&&!f.lensClean){
    const sway=Math.sin(t/600)*4;
    P([[126,190],[196,198],[190+sway,258],[132+sway,250]],'#f0e6cf');
    P([[126,190],[196,198],[194,214],[128,206]],'#d9c9a4');
    L(140,196,138+sway,252,'rgba(160,140,105,.6)',2);L(170,200,166+sway,254,'rgba(160,140,105,.6)',2);
  }
  P([[206,200],[232,203],[228,244],[208,241]],'#b34a3e');
  // harbor bell on a post
  R(96,330,10,82,'#4a3222');L(70,292,132,292,'#4a3222',7);
  P([[84,296],[118,296],[126,338],[76,338]],'#c9973f');E(101,340,26,7,'#a87c2e');C(101,350,6,'#8a6524');
  // sign
  R(492,318,10,92,'#4a3222');R(452,240,92,66,'#7a5a40');R(458,246,80,54,'#8f6c4c');
  T('MOTHLIGHT',498,268,15,'#f4ead2','center','bold');T('HARBOR',498,288,15,'#f4ead2','center','bold');
  // crate (slides when moved) + key glint
  const cx=f.crateMoved?560:596;
  R(cx,330,104,92,'#8a6844');R(cx,330,104,14,'#75562f');
  L(cx,330,cx+104,422,'rgba(70,48,28,.7)',6);L(cx+104,330,cx,422,'rgba(70,48,28,.7)',6);
  R(cx+44,330,16,92,'rgba(70,48,28,.45)');
  if(f.crateMoved&&!has('key')&&!f.doorOpen){
    glow(726,418,26,'rgba(255,205,100,.7)');
    C(718,416,8,'rgba(0,0,0,0)');ctx.strokeStyle='#ffd98a';ctx.lineWidth=4;
    ctx.beginPath();ctx.arc(716,416,8,0,7);ctx.stroke();
    L(722,420,740,428,'#ffd98a',4);L(734,425,734,433,'#ffd98a',4);L(740,428,740,436,'#ffd98a',4);
  }
  // workshop building + door
  R(772,150,188,272,'#4e3b52');P([[760,152],[972,152],[866,96]],'#33263c');
  R(796,196,104,226,'#5d4130');R(806,208,84,92,'#6e4f38');R(806,312,84,96,'#6e4f38');
  C(882,316,7,'#ffd98a');R(824,168,52,20,'#ffd98a');glow(850,178,40,'rgba(255,190,90,.45)');
  T('WORKSHOP',850,183,13,'#4a3222','center','bold');
  if(f.doorOpen){R(796,196,104,226,'#241a2e');glow(848,300,70,'rgba(255,190,90,.35)');}
  drawCat(336,428,t);
}
function drawWorkshop(t){
  const f=S.flags;
  R(0,0,W,SCENE_H,'#3b2c33');
  for(let x=0;x<W;x+=80)L(x,0,x,404,'rgba(0,0,0,.18)',3);
  R(0,404,W,64,'#4a3428');
  for(let x=0;x<W;x+=64)L(x,404,x-14,468,'rgba(25,16,10,.6)',3);
  // round window with night sky
  C(452,128,58,'#22304f');C(452,128,58,'rgba(0,0,0,0)');
  ctx.strokeStyle='#7a5a40';ctx.lineWidth=9;ctx.beginPath();ctx.arc(452,128,58,0,7);ctx.stroke();
  L(394,128,510,128,'#7a5a40',5);L(452,70,452,186,'#7a5a40',5);
  C(478,102,12,'#f6e7bd');C(472,98,10,'#22304f');speckle(24,404,80,96,96,'#ffeec2',1.4,43);
  if(f.lit)glow(452,128,90,'rgba(255,205,100,.5)');
  // hanging lamp
  L(250,0,250,64,'#2c2320',4);glow(250,96,86,'rgba(255,190,90,.55)');
  P([[222,96],[278,96],[262,64],[238,64]],'#c8553d');C(250,100,11,'#ffe9a8');
  // workbench, tools, note
  R(96,352,250,20,'#7a5a40');R(110,372,16,52,'#5d4130');R(316,372,16,52,'#5d4130');
  R(120,322,44,30,'#8f6c4c');R(196,330,64,22,'#f0e6cf');       // note paper
  L(204,338,252,338,'#8a7a5c',2);L(204,346,244,346,'#8a7a5c',2);
  L(286,352,306,318,'#9aa4b5',6);C(310,314,8,'#c9973f');       // wrench-ish tool
  for(let i=0;i<3;i++){R(132+i*26,296,18,28,['#7d9b76','#b34a3e','#4a6a8a'][i]);}
  // oil can
  if(!has('oil')&&!f.oiled){
    P([[158,372],[196,372],[190,322],[164,322]],'#b34a3e');R(168,306,18,18,'#8c372c');
    P([[190,330],[222,306],[226,314],[196,342]],'#c9973f');R(164,338,26,16,'#f0e6cf');
    T('OIL',177,350,11,'#8c372c','center','bold');
  }
  // high shelf with jars + crank
  R(552,196,268,14,'#7a5a40');L(576,210,560,238,'#5d4130',6);L(796,210,812,238,'#5d4130',6);
  const jarCols=['#7d9b76','#c9973f','#4a6a8a','#b34a3e'];
  for(let i=0;i<4;i++){const x=574+i*46;R(x,152,32,44,jarCols[i]);R(x+4,142,24,12,'#5d4130');
    R(x+6,166,20,16,'rgba(240,230,207,.85)');}
  if(!has('crank')&&!f.crankOn){
    ctx.strokeStyle='#d9d9e2';ctx.lineWidth=7;ctx.beginPath();
    ctx.moveTo(772,196);ctx.lineTo(772,158);ctx.lineTo(800,158);ctx.stroke();
    C(772,196,9,'#9aa4b5');R(796,148,12,22,'#8a6844');
  }
  // stool (slides under shelf)
  const sx=f.stoolMoved?620:392;
  E(sx+42,362,46,13,'#8f6c4c');L(sx+14,368,sx+6,424,'#6e4f38',8);
  L(sx+70,368,sx+80,424,'#6e4f38',8);L(sx+42,370,sx+42,424,'#75562f',8);
  // gear wall clock
  C(150,140,44,'#f0e6cf');ctx.strokeStyle='#7a5a40';ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(150,140,44,0,7);ctx.stroke();
  L(150,140,150,112,'#33263c',5);L(150,140,170,150,'#33263c',5);C(150,140,5,'#c8553d');
  // stairs up (right) + door back (left)
  for(let i=0;i<6;i++)R(836+i*18,404-i*38,124-i*18,16,'#6e4f38');
  L(830,404,952,190,'#4a3222',7);
  R(8,196,86,226,'#5d4130');R(18,208,66,92,'#6e4f38');C(80,316,6,'#ffd98a');
  glow(51,300,54,'rgba(120,150,200,.30)');
  drawCat(776,428,t+500);
}
function drawLampRoom(t){
  const f=S.flags;
  drawSky(t); drawSea(t);
  // stone tower room: arched opening onto the night
  R(0,0,300,SCENE_H,'#4a4258');R(660,0,300,SCENE_H,'#4a4258');R(0,0,W,44,'#3c3549');
  speckle(70,0,0,290,SCENE_H,'rgba(0,0,0,.25)',2.4,23);speckle(70,670,0,290,SCENE_H,'rgba(0,0,0,.25)',2.4,29);
  R(0,404,W,64,'#3c3549');
  for(let x=0;x<W;x+=80)L(x,404,x-16,468,'rgba(0,0,0,.4)',3);
  // the great lamp
  R(438,368,84,40,'#2c3550');R(420,356,120,14,'#3c4a6e');
  // lens: concentric glass rings
  const lensC=f.lensClean?'rgba(190,225,245,.92)':'rgba(140,150,150,.85)';
  E(480,185,76,92,'#2c3550');E(480,185,68,84,lensC);
  for(let i=1;i<4;i++){ctx.strokeStyle=f.lensClean?'rgba(255,255,255,.75)':'rgba(90,95,90,.7)';
    ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(480,185,68-i*16,84-i*19,0,0,7);ctx.stroke();}
  if(!f.lensClean)speckle(46,424,110,112,150,'rgba(105,100,80,.55)',3,53);
  C(480,185,20,f.lit?'#fff3cf':'#6a7a94');
  if(f.lit){glow(480,185,210,'rgba(255,205,100,.85)');
    P([[480,185],[0,60],[0,320]],'rgba(255,220,140,.16)');
    P([[480,185],[960,60],[960,320]],'rgba(255,220,140,.16)');}
  P([[404,96],[556,96],[480,44]],'#22304f');                  // lamp cap
  R(404,272,152,12,'#2c3550');
  // reservoir + socket / wheel
  R(404,306,54,52,'#8c372c');R(412,296,38,12,'#6e2a21');
  T('OIL',431,338,13,'#f4ead2','center','bold');
  if(f.oiled)C(431,318,6,'#ffd98a');
  if(f.crankOn){
    ctx.strokeStyle='#d9d9e2';ctx.lineWidth=8;ctx.beginPath();ctx.arc(594,344,34,0,7);ctx.stroke();
    for(let i=0;i<4;i++){const a=i*Math.PI/2+(f.lit?t/300:0);
      L(594,344,594+Math.cos(a)*34,344+Math.sin(a)*34,'#9aa4b5',6);}
    C(594,344,9,'#c9973f');R(622,330,14,30,'#8a6844');
  } else {
    C(592,347,15,'#22283e');ctx.strokeStyle='#9aa4b5';ctx.lineWidth=5;
    ctx.beginPath();ctx.arc(592,347,15,0,7);ctx.stroke();
  }
  // telescope
  L(150,360,118,424,'#5d4130',7);L(168,360,196,424,'#5d4130',7);L(159,362,159,424,'#4a3222',7);
  ctx.save();ctx.translate(158,318);ctx.rotate(-.5);
  R(-58,-13,116,26,'#c9973f');R(38,-16,26,32,'#a87c2e');R(-74,-9,18,18,'#8a6524');
  ctx.restore();
  // stairs down
  for(let i=0;i<5;i++)R(820+i*20,404-i*36,140-i*20,15,'#554b66');
  L(814,404,940,238,'#33263c',7);
  // checklist chalkboard
  R(56,84,196,128,'#2e4038');R(56,84,196,128,'rgba(0,0,0,0)');
  ctx.strokeStyle='#7a5a40';ctx.lineWidth=6;ctx.strokeRect(56,84,196,128);
  T('TO LIGHT:',72,112,16,'#f4ead2','left','bold');
  const rows=[['oil',f.oiled],['crank',f.crankOn],['clean lens',f.lensClean]];
  rows.forEach(([label,done],i)=>{T((done?'✓ ':'○ ')+label,72,142+i*26,16,done?'#a8d8a8':'#cdbf9d');});
}

function drawItemIcon(id,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  if(id==='cloth'){P([[-20,-16],[20,-16],[16,18],[-16,18]],'#f0e6cf');
    P([[-20,-16],[20,-16],[19,-6],[-19,-6]],'#d9c9a4');}
  if(id==='key'){ctx.strokeStyle='#ffd98a';ctx.lineWidth=6;
    ctx.beginPath();ctx.arc(-12,0,11,0,7);ctx.stroke();
    L(-2,4,24,14,'#ffd98a',6);L(16,11,16,22,'#ffd98a',5);L(24,14,24,25,'#ffd98a',5);}
  if(id==='oil'){P([[-16,20],[16,20],[11,-14],[-11,-14]],'#b34a3e');R(-7,-24,14,11,'#8c372c');
    P([[12,-8],[30,-22],[33,-15],[17,2]],'#c9973f');R(-11,-2,22,13,'#f0e6cf');
    T('OIL',0,8,10,'#8c372c','center','bold');}
  if(id==='crank'){ctx.strokeStyle='#d9d9e2';ctx.lineWidth=7;ctx.beginPath();
    ctx.moveTo(-16,20);ctx.lineTo(-16,-12);ctx.lineTo(14,-12);ctx.stroke();
    C(-16,20,8,'#9aa4b5');R(10,-22,12,22,'#8a6844');}
  ctx.restore();
}
function wrap(text,x,y,maxW,size,c){
  ctx.font=size+'px Georgia,serif';ctx.fillStyle=c;ctx.textAlign='left';
  const words=text.split(' ');let line='',yy=y;
  for(const w of words){const test=line?line+' '+w:w;
    if(ctx.measureText(test).width>maxW&&line){ctx.fillText(line,x,yy);line=w;yy+=size+5;}
    else line=test;}
  if(line)ctx.fillText(line,x,yy);
  return yy;
}
function drawUI(t){
  // objective ribbon
  R(0,0,W,34,'rgba(16,22,44,.88)');
  T(objective(),16,23,16,'#ffd98a','left','bold');
  const room={dock:'Mothlight Harbor — the dock',workshop:'The workshop',lamp:'The lamp room'}[S.scene];
  T(room,W-16,23,15,'#cdbf9d','right','italic');
  // hotspot markers / hover outline
  const hs=hotspots();
  hs.forEach((h,i)=>{
    const [x,y,w,hh]=h.r, active=S.hover===h.id||S.tabIdx===i;
    if(S.showMarkers||active){
      ctx.strokeStyle=active?'#ffd98a':'rgba(255,217,138,.55)';
      ctx.lineWidth=active?3:2;ctx.setLineDash([7,5]);
      ctx.strokeRect(x,y,w,hh);ctx.setLineDash([]);
    } else {
      const p=1+Math.sin(t/380+i*1.7)*.25;
      glow(x+w/2,y+8,13*p,'rgba(255,205,100,.55)');C(x+w/2,y+8,3,'#ffe9a8');
    }
    if(active){
      ctx.font='bold 15px Georgia,serif';
      const tw=ctx.measureText(h.label).width+18;
      const lx=Math.min(Math.max(x+w/2-tw/2,6),W-tw-6), ly=Math.max(y-34,40);
      R(lx,ly,tw,25,'rgba(16,22,44,.92)');
      ctx.strokeStyle='#d9a441';ctx.lineWidth=1.5;ctx.strokeRect(lx,ly,tw,25);
      T(h.label,lx+tw/2,ly+18,15,'#f4ead2','center','bold');
    }
  });
  // dialogue panel
  R(0,SCENE_H,W,62,'#1a2242');L(0,SCENE_H,W,SCENE_H,'#d9a441',3);
  C(40,SCENE_H+31,21,S.who==='Miso'?'#454b63':'#1f6f6b');
  T(S.who==='Miso'?'🐾':'W',40,SCENE_H+38,17,'#f4ead2','center','bold');
  T(S.who,74,SCENE_H+24,15,'#ffd98a','left','bold');
  wrap(S.line,74,SCENE_H+46,W-100,17,'#f4ead2');
  // inventory strip
  R(0,530,W,70,'#121a36');L(0,530,W,530,'#d9a441',3);
  T('INVENTORY',16,552,13,'#cdbf9d','left','bold');
  T(S.selected?'Using: '+ITEMS[S.selected].name+' — click a hotspot':'Click an item to use it',
    16,576,14,'#8fa0c4');
  for(let i=0;i<4;i++){
    const x=300+i*104,y=538;
    R(x,y,92,54,'#1e2a52');
    ctx.strokeStyle=S.inv[i]&&S.selected===S.inv[i]?'#ffd98a':'#46578a';
    ctx.lineWidth=S.inv[i]&&S.selected===S.inv[i]?3:1.5;ctx.strokeRect(x,y,92,54);
    if(S.inv[i]){drawItemIcon(S.inv[i],x+46,y+24,.82);
      T(ITEMS[S.inv[i]].name,x+46,y+50,12,'#f4ead2','center');}
  }
  const mins=S.startedAt?Math.floor(((S.mode==='won'?S.wonAt:performance.now())-S.startedAt)/60000):0;
  const secs=S.startedAt?Math.floor((((S.mode==='won'?S.wonAt:performance.now())-S.startedAt)/1000)%60):0;
  T('Clicks '+S.clicks+' · '+mins+':'+String(secs).padStart(2,'0'),W-16,576,14,'#8fa0c4','right');
}
function drawTitle(t){
  R(0,0,W,H,'rgba(8,12,28,.58)');
  T('MOTHLIGHT HARBOR',W/2,150,58,'#ffe9a8','center','bold');
  T('a point and click tale in three rooms',W/2,186,21,'#f4ead2','center','italic');
  wrap('The storm blew out the harbor lamp and the fishing fleet is coming home through the rocks. '+
       'Help Wren — and Miso the cat — oil, crank and polish the great lamp back to life.',
       W/2-300,232,600,18,'#e8dcc0');
  const bx=W/2-110,by=330;
  R(bx,by,220,56,'#c8553d');ctx.strokeStyle='#ffd98a';ctx.lineWidth=3;ctx.strokeRect(bx,by,220,56);
  T('▶  LIGHT THE LAMP',W/2,by+37,21,'#fff3cf','center','bold');
  T('Click to walk · click glowing spots to examine · use items from your inventory',
    W/2,by+92,16,'#cdbf9d','center');
}
function drawWon(t){
  R(0,0,W,H,'rgba(8,12,28,.38)');
  T('THE LIGHT BURNS AGAIN',W/2,168,46,'#ffe9a8','center','bold');
  const secs=Math.round((S.wonAt-S.startedAt)/1000);
  T('The fleet turns for home, safe past the rocks.',W/2,206,20,'#f4ead2','center','italic');
  T('Finished in '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0')+' with '+S.clicks+' clicks. Miso approves.',
    W/2,240,18,'#e8dcc0','center');
  const bx=W/2-100,by=286;
  R(bx,by,200,50,'#1f6f6b');ctx.strokeStyle='#ffd98a';ctx.lineWidth=3;ctx.strokeRect(bx,by,200,50);
  T('↻  PLAY AGAIN',W/2,by+33,19,'#fff3cf','center','bold');
}
function draw(t){
  if(S.scene==='dock')drawDock(t);
  else if(S.scene==='workshop')drawWorkshop(t);
  else drawLampRoom(t);
  const groundY=S.scene==='lamp'?452:448;
  drawWren(S.x,groundY,t,Math.abs(S.tx-S.x)>4,S.face);
  drawUI(t);
  if(S.mode==='title')drawTitle(t);
  if(S.mode==='won')drawWon(t);
}

// ---- Input ----------------------------------------------------------------
function pos(ev){const r=cv.getBoundingClientRect();
  return {x:(ev.clientX-r.left)*W/r.width,y:(ev.clientY-r.top)*H/r.height};}
function hotspotAt(p){return hotspots().find(h=>p.x>=h.r[0]&&p.x<=h.r[0]+h.r[2]&&p.y>=h.r[1]&&p.y<=h.r[1]+h.r[3]);}
cv.addEventListener('mousemove',ev=>{
  const p=pos(ev),h=S.mode==='play'?hotspotAt(p):null;
  S.hover=h?h.id:null;cv.style.cursor=h?'pointer':'default';
});
cv.addEventListener('click',ev=>{
  const p=pos(ev);A.click();
  if(S.mode==='title'){
    if(p.x>W/2-110&&p.x<W/2+110&&p.y>330&&p.y<386){
      S.mode='play';S.startedAt=performance.now();
      say('Wren','The storm blew the harbor lamp out. The fleet comes home at midnight — I have to relight it.');
    } return;
  }
  if(S.mode==='won'){
    if(p.x>W/2-100&&p.x<W/2+100&&p.y>286&&p.y<336){const keep=S.showMarkers;S=freshState();S.showMarkers=keep;}
    return;
  }
  S.clicks++;
  if(p.y>530){ // inventory
    for(let i=0;i<4;i++){const x=300+i*104;
      if(S.inv[i]&&p.x>=x&&p.x<=x+92&&p.y>=538&&p.y<=592){
        S.selected=S.selected===S.inv[i]?null:S.inv[i];
        if(S.selected)say('Wren','Use the '+ITEMS[S.selected].name.toLowerCase()+' on…?');
        return;}}
    return;
  }
  if(p.y>SCENE_H)return;
  const h=hotspotAt(p);
  if(h){S.tx=h.walkX;S.face=h.walkX>=S.x?1:-1;S.pending=h.id;}
  else{S.tx=Math.max(40,Math.min(W-40,p.x));S.face=S.tx>=S.x?1:-1;S.pending=null;S.selected=null;}
});
window.addEventListener('keydown',ev=>{
  if(ev.key==='r'||ev.key==='R'){const keep=S.showMarkers;S=freshState();S.showMarkers=keep;return;}
  if(S.mode!=='play')return;
  const hs=hotspots();
  if(ev.key==='Tab'){ev.preventDefault();S.tabIdx=(S.tabIdx+1)%hs.length;
    if(hs[S.tabIdx])say('Look',hs[S.tabIdx].label);}
  if(ev.key==='Enter'&&hs[S.tabIdx]){const h=hs[S.tabIdx];
    S.tx=h.walkX;S.face=h.walkX>=S.x?1:-1;S.pending=h.id;S.clicks++;}
  if(ev.key==='ArrowLeft'){S.tx=Math.max(40,S.x-70);S.face=-1;S.pending=null;}
  if(ev.key==='ArrowRight'){S.tx=Math.min(W-40,S.x+70);S.face=1;S.pending=null;}
});

// ---- Screenshot presets (real renders of the game's own state) ------------
(function preset(){
  const hash=location.hash.replace('#','');
  if(!hash.startsWith('shot'))return;
  S.showMarkers=true;
  if(hash==='shot-title'){S.inv=['cloth','key'];return;}
  S.mode='play';S.startedAt=performance.now()-74000;S.clicks=9;
  if(hash==='shot-dock'){S.inv=['cloth','key'];S.flags.crateMoved=true;S.x=S.tx=430;
    say('Wren','Key in hand, cloth in pocket. Workshop, here I come.');}
  if(hash==='shot-workshop'){S.scene='workshop';S.inv=['oil','crank'];
    S.flags={doorOpen:true,crateMoved:true,stoolMoved:true};S.x=S.tx=520;S.clicks=17;
    say('Wren','Oil and crank in hand. Up to the lamp, Miso.');}
  if(hash==='shot-lamp'){S.scene='lamp';S.inv=['cloth'];
    S.flags={doorOpen:true,crateMoved:true,stoolMoved:true,oiled:true,crankOn:true};
    S.x=S.tx=300;S.clicks=23;
    say('Wren','Oil in, crank fitted. Now polish the lens — last, like Gran said.');}
})();

// ---- Main loop --------------------------------------------------------------
let lastStep=0;
function frame(t){
  const dx=S.tx-S.x;
  if(Math.abs(dx)>3){
    S.x+=Math.sign(dx)*Math.min(Math.abs(dx),3.4);
    if(t-lastStep>260){A.step();lastStep=t;}
  } else if(S.pending&&S.mode==='play'){
    const id=S.pending;S.pending=null;interact(id);
  }
  draw(t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
