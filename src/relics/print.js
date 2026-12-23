import * as T from 'three';
import {heron} from '../armory/heron.js';
import {fish} from '../armory/fish.js';
import {verse} from '../workbench.js';

// A short, impatient hand, drawn the same way on every platform. Coordinates
// are pen widths; the x-height is ten, with six above and below the line.
const hand={
  D:[11,'M1 -6L2 10M-1 -5C13 -9 14 10 0 10'],E:[10,'M10 -5L1 -5L1 10L10 9M1 2L8 2'],
  H:[11,'M1 -6L1 10M10 -7L9 10M0 3L11 1'],L:[10,'M1 -6L1 10L10 9'],'’':[2,'M2 -7L0 -3'],
  O:[12,'M7 -6C-1 -6 -3 10 5 10C13 10 14 -6 7 -6'],W:[17,'M0 -5L4 10L9 -4L12 10L17 -5'],
  ',':[4,'M2 9Q2 12 -1 14'],
  I:[8,'M0 -5L7 -6M4 -5L3 10M0 10L7 10'],T:[11,'M-1 -5Q6 -6 12 -5M6 -5L5 10'],
  S:[10,'M9 -4C5 -9 -3 -2 5 1C16 5 6 14 0 8'],
  a:[10,'M8 1C0 -4 -3 15 5 9Q8 6 8 0Q7 11 10 10'],b:[9,'M1 -6L1 10C0 -4 12 -2 8 6Q6 11 1 10'],
  c:[8,'M7 2C5 -3 0 1 1 7Q2 13 8 8'],d:[10,'M8 2C2 -4 -3 13 5 10Q9 8 9 -6L8 9L10 10'],
  e:[8,'M1 6C12 4 6 -4 2 2Q-2 11 5 10L8 8'],f:[6,'M7 -5Q2 -9 2 0L2 11M-1 2L6 1'],
  g:[9,'M8 2C2 -5 -3 13 5 9Q8 7 8 0L8 10C8 19 -4 16 2 13L9 9'],h:[9,'M1 -6L1 10Q3 -1 7 0Q9 1 8 10'],
  i:[4,'M1 0L2 10M1 -4L1 -4.6'],j:[4,'M3 0L3 11Q3 17 -2 15M3 -4L3 -4.5'],
  k:[9,'M1 -6L1 10M8 0L1 5L9 10'],l:[4,'M2 -6Q0 9 3 10'],m:[14,'M1 0L1 10Q4 -8 7 10Q9 -3 12 1L13 10'],
  n:[9,'M1 0L1 10C2 1 9 -6 8 6L8 10'],o:[9,'M6 0C-1 -2 -1 12 5 10C10 9 9 0 5 0'],
  p:[9,'M1 0L1 16L1 6C4 -5 11 1 7 7Q6 10 1 10'],r:[7,'M1 0L1 10Q2 -2 7 1'],
  s:[8,'M7 1C3 -2 -1 2 3 4C12 8 5 12 0 9'],t:[6,'M2 -4L2 7Q2 11 6 9M-1 1L6 0'],
  u:[9,'M1 0Q0 10 3 10Q7 10 8 0L8 10'],v:[9,'M0 0L4 10L9 0'],w:[14,'M0 0L3 10L7 1L10 10L14 0'],
  y:[9,'M0 0L4 10M9 0L3 14Q2 17 -1 15'],'.':[4,'M1 10L1 9.4'], ' ':[6,'']
};

function ink(c,rand,text,limit=244){
  const styles=new Map();
  const words=text.split(' '),lines=[];
  let width=0,line='';
  for(const word of words){
    let next=0;
    for(const ch of word) next+=hand[ch][0]+1.5;
    if(width+next>limit||limit<244&&width>120&&line.endsWith('.')){
      lines.push(line);line='';width=0;
    }
    line+=(line?' ':'')+word;
    width+=next+7.5;
  }
  lines.push(line);
  c.strokeStyle='#252528';c.lineCap=c.lineJoin='round';
  for(let i=0;i<lines.length;i++){
    let x=53+rand()*21;
    const y=116+i*93;
    c.fillStyle='#65778552';c.fillRect(0,y+2,960,1.8);
    for(const ch of lines[i]){
      const [step,path]=hand[ch];
      if(!styles.has(ch)) styles.set(ch,new Path2D(path));
      c.save();c.translate(x,y+Math.sin(x/51+i)*2.2+rand()*3);
      c.transform(3.53,0,-.69,3.5+rand()*.45,0,-36);
      c.rotate((rand()-.5)*.15);
      c.lineWidth=1.21+rand()*.31;
      c.stroke(styles.get(ch));c.restore();
      x+=(step+1.5)*3.53;
    }
  }
}

// A rough plan seen from the water: slats in perspective, posts, a lamp,
// the steps, and a second pass in pencil under the end board.
function sketch(c,rand){
  c.save();c.translate(84,411);c.scale(.81,.64);
  c.strokeStyle='#352722eb';c.lineWidth=3;
  c.stroke(new Path2D(`M50 124 Q210 75 464 118 T914 115
    M395 23L149 209L147 233L794 248L798 215L589 24Z
    M150 209L798 215M160 218L795 225M386 237L348 288L601 294L565 240
    M364 264L586 269M376 252L579 256M357 277L597 282`));
  for(let i=0;i<10;i++){
    const t=i/10,y=35+161*t*t;
    c.beginPath();c.moveTo(380-219*t*t,y);
    c.lineTo(603+180*t*t,y+t*5+rand()*4);c.stroke();
  }
  for(const x of [192,745]){
    c.strokeStyle='#4d3730';c.fillStyle='#d9c7a1';
    const post=new Path2D(`M${x} 127q13 -9 26 0l-3 155q-14 8 -24 -2Z`);
    c.fill(post);c.stroke(post);
    c.stroke(new Path2D(`M${x} 128q11 6 25 2M${x+5} 133l-1 142M${x+10} 161l2 84`));
  }
  c.stroke(new Path2D('M186 122L220 122L216 85L192 85ZM190 83Q204 45 219 83M193 117Q206 86 211 117Z'));
  for(let i=0;i<62;i++){
    const x=52+rand()*805,y=rand()*135+161;
    if(x>145&&x<800&&y<250)continue;
    c.strokeStyle='#4330298c';c.lineWidth=1+rand()*1.5;
    c.stroke(new Path2D(`M${x} ${y}q14 4 ${rand()*40+18} -2`));
  }
  c.strokeStyle='#963622';c.lineWidth=4;
  c.stroke(new Path2D('M619 248l41 -27M623 220l29 36M595 241C609 198 694 213 679 246S578 274 597 232'));
  c.restore();
}

function paper(c,rand,text,h,limit){
  const color=c.createLinearGradient(0,0,960,h);
  for(const [u,hex] of [[0,'#d8bc88'],[.19,'#f9efd3'],[.56,'#e9ddbc'],[.85,'#f5eccc'],[1,'#c8a26a']])color.addColorStop(u,hex);
  c.fillStyle=color;c.fillRect(0,0,960,h);
  c.fillStyle='#a03c3159';c.fillRect(36,0,2,h);
  for(const x of [0,480,960]){
    const g=c.createLinearGradient(x-32,0,x+30,0);
    for(const [u,t] of [[0,'#5e391100'],[.41,'#70431d38'],[.49,'#4c2b104a'],[.51,'#ffffffe0'],[.6,'#ffffff67'],[1,'#ffffff00']])g.addColorStop(u,t);
    c.fillStyle=g;c.fillRect(x-32,0,62,h);
  }
  for(let i=0;i<3700;i++){
    c.fillStyle=i%3?'#724c2316':'#fffde862';
    c.fillRect(rand()*960,rand()*h,rand()*5,rand()*2.8);
  }
  for(let i=0;i<57;i++){
    const x=rand()*960,y=rand()**3*h*.22,r=rand()**2*14;
    c.fillStyle='#71351120';c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  ink(c,rand,text,limit);
}

function print(w,h,draw,params){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.8,...params});
}

export function finishes(mats,clues){
  let seed=6641;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  // Water spots, pitting and the horizontal scoring of brushed lock plates.
  const metal=print(384,256,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,384,256);
    for(let i=0;i<63;i++){
      const x=384*rand(),y=256*rand(),r=rand()**2*63+3;
      const spot=c.createRadialGradient(x,y,0,x,y,r);
      spot.addColorStop(0,'#362a181b');spot.addColorStop(.8,'#593f2911');spot.addColorStop(1,'#50362600');
      c.fillStyle=spot;c.fillRect(x-r,y-r,r*2,r*2);
    }
    c.fillStyle='#30180725';
    for(let i=0;i<1900;i++)c.fillRect(rand()*384,rand()*256,1+rand()**7*95,.4+rand()**4);
  },{metalness:.63,roughness:.56,roughnessMap:mats.iron.roughnessMap,
    normalMap:mats.iron.normalMap,normalScale:new T.Vector2(.14,.14),emissive:0x1c0e02});
  const note=(text,h,limit,illustrate)=>print(960,h,c=>{
    paper(c,rand,text,h,limit);
    illustrate?.(c,rand);
  },{name:'weaponClue',side:T.DoubleSide});
  const die=draw=>print(256,256,c=>{
    c.fillStyle='#fff1bd';draw(c,128,128,244);
  },{alphaTest:.39,roughness:.33,metalness:.39});
  const carton=print(512,256,c=>{
    c.fillStyle='#17504c';c.fillRect(0,0,512,256);
    for(const x of [0,300]){
      c.fillStyle='#bd5333';c.fillRect(x,107,212,42);
      c.fillStyle='#e1aa58';c.fillRect(x,118,212,6);
    }
    c.strokeStyle='#efcf8b';
    for(const i of [9,19]){c.lineWidth=i===9?5:2;c.strokeRect(i,i,512-2*i,256-2*i);}
    c.fillStyle='#e9c077';c.beginPath();c.arc(256,128,103,0,Math.PI*2);c.fill();
    c.fillStyle='#721e1a';c.beginPath();c.arc(256,128,97,0,Math.PI*2);c.fill();
    c.fillStyle='#ffedb7';heron(c,256,128,192);
    for(let i=0;i<1200;i++){
      c.fillStyle=i%2?'#fff1bc6b':'#29090040';c.fillRect(rand()*512,rand()*256,rand()*4,rand()*2);
    }
  });
  const address=print(312,104,c=>{
    c.fillStyle='#f5dca5';c.fillRect(0,0,312,104);
    c.translate(-18,-44);ink(c,rand,'Stables');
  },{name:'weaponClue'});
  const glass=mats.glass.clone();glass.opacity=.32;glass.metalness=.27;
  // A wiped centre with haze at the glazing bars, faint scratches and a
  // couple of broad glints across the pane. Preserve the enamel relief.
  const wipe=document.createElement('canvas');wipe.width=256;wipe.height=512;
  const c=wipe.getContext('2d');
  const wash=c.createLinearGradient(0,0,256,0);
  for(const [u,a] of [[0,.92],[.11,.54],[.22,.25],[.69,.18],[.88,.41],[1,.91]])
    wash.addColorStop(u,`rgba(255,255,255,${a})`);
  c.fillStyle=wash;c.fillRect(0,0,256,512);
  c.save();c.rotate(.56);
  for(const x of [133,157,181,247,256,361]){
    const band=c.createLinearGradient(x,0,x+24,0);
    band.addColorStop(0,'#fff0');band.addColorStop(.92,'#fffa');band.addColorStop(1,'#fff1');
    c.fillStyle=band;c.fillRect(x,-150,24,630);
  }
  c.restore();c.lineWidth=.6;c.strokeStyle='#ffffff80';
  for(let i=0;i<155;i++){
    const x=rand()*256,y=rand()*512;
    c.beginPath();c.moveTo(x,y);c.lineTo(x+rand()*11,y+rand()*7-4);c.stroke();
  }
  glass.map=new T.CanvasTexture(wipe);
  glass.emissive.set(0x566266);
  const benchNote=print(960,366,c=>{
    paper(c,rand,'',366);
    c.translate(36,4);c.scale(.55,.72);
    for(const line of verse){ink(c,rand,line.replace('…',','),510);c.translate(0,104);}
  },{name:'workbenchNote',side:T.DoubleSide});
  const lineNote=note(clues.line,530);
  lineNote.color.setHex(0xbda78f); // Left in the rain; hold the ink under a close beam.
  return {...mats,metal,emblem:die(heron),fish:die(fish),carton,address,glass,benchNote,lineNote,
    barnNote:note(clues.shells,504),washNote:note(clues.cabinet,459,219),
    caseNote:note(clues.case,644,241,sketch)};
}

export function pinned(k,mat,w,h){
  // Flipped corner, lifted bottom edge and a sharp valley where the paper had been folded.
  k.drape(0xfffcf6,20,10,(u,v)=>{
    const corner=Math.max(0,u+v-1.8);
    return [(u-.5)*w-corner**2*.32,(.5-v)*h+corner**2*.27,
      .001+.009*Math.abs(u-.5)+v**4*.005+.004*v*Math.sin(8*u+v)+.044*corner];
  },mat);
  k.beam('metal',0x9e7338,0,.438*h,-.002,0,.438*h,.009,.003);
  k.ball('metal',0xa02c17,0,.438*h,.009,.017,.017,.011);
}
