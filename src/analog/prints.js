import {paint} from '../armory/finishes.js';
import {recordings} from '../rules.js';
import {write} from './pen.js';

// Every scale, legend, label and wrapper on one sheet. Regions are returned
// as [u,v,width,height] with the origin at the lower left.
const size=2048,sans='"Helvetica Neue",Helvetica,Arial,sans-serif';
const area=(x,y,w,h)=>[x/size,1-(y+h)/size,w/size,h/size];
const log=(f,a,b)=>Math.log(f/a)/Math.log(b/a);
export const scale={left:-118,span:212,width:292,height:44};
export const keys=['LIGHT','FM','MW','SW 1','SW 2'];
export const buttons=['rec','play','rew','ffwd','stop','pause'];

function speckle(c,rand,x,y,w,h,n,dark,light){
  for(let i=0;i<n;i++){
    c.fillStyle=i%3?dark:light;c.fillRect(x+rand()*w,y+rand()*h,.5+rand()**4*5,.5+rand()*1.1);
  }
}
function dial(c,rand){
  const k=size/scale.width,H=k*scale.height,X=mm=>(mm+scale.width/2)*k;
  const glow=c.createLinearGradient(0,0,0,H);
  glow.addColorStop(0,'#5c3a16');glow.addColorStop(.5,'#4b2c10');glow.addColorStop(1,'#35200d');
  c.fillStyle=glow;c.fillRect(0,0,size,H);
  const rows=[
    {name:'FM',unit:'MHz',ink:'#ffe9bb',at:f=>(f-88)/20,label:[88,90,92,94,96,98,100,102,104,106,108],minor:[88,108,.5]},
    {name:'MW',unit:'kHz × 10',ink:'#ffd08a',at:f=>log(f,53,161),label:[53,60,70,80,100,120,140,160],minor:[53,160,2]},
    {name:'SW 1',unit:'MHz',ink:'#d9e2bd',at:f=>log(f,2.3,7.5),label:[2.3,2.5,3,3.5,4,5,6,7],minor:[2.4,7.4,.1],
      band:[[3.2,3.4,'90 m'],[4.75,5.06,'60 m'],[5.9,6.2,'49 m'],[7.1,7.35,'41 m']]},
    {name:'SW 2',unit:'MHz',ink:'#d9e2bd',at:f=>log(f,8,22.4),label:[8,9,10,12,14,16,18,20,22],minor:[8,22,.25],
      band:[[9.4,9.9,'31 m'],[11.6,12.1,'25 m'],[15.1,15.8,'19 m'],[17.5,17.9,'16 m'],[21.45,21.85,'13 m']]},
  ];
  const place=t=>X(scale.left+scale.span*t);
  c.textBaseline='alphabetic';
  rows.forEach(({name,unit,ink,at,label,minor:[a,b,d],band=[]},i)=>{
    const y=61+i*72;
    c.strokeStyle='#ffdc9a4a';c.lineWidth=1.4;
    if(i){c.beginPath();c.moveTo(X(-143),y-54);c.lineTo(X(99),y-54);c.stroke();}
    c.fillStyle=ink;c.textAlign='left';
    c.font=`700 29px ${sans}`;c.fillText(name,X(-143),y-11);
    c.font=`500 16px ${sans}`;c.fillText(unit,X(-143),y+8);
    c.fillStyle='#e8762fd0';
    for(const [f,g,text] of band){
      c.fillRect(place(at(f)),y+5,Math.max(9,place(at(g))-place(at(f))),6);
      c.font=`600 14px ${sans}`;c.textAlign='center';c.fillText(text,(place(at(f))+place(at(g)))/2,y+1);
    }
    c.fillStyle=ink;
    for(let f=a,j=0;f<=b+1e-6;f+=d,j++)c.fillRect(place(at(f))-1,y+(j%2?7:4),j%2?1.4:2,j%2?4:7);
    c.fillRect(place(at(a)),y+11,place(at(b))-place(at(a)),1.6);
    c.textAlign='center';c.font=`600 26px ${sans}`;
    for(const f of label){
      const p=place(at(f));c.fillRect(p-1.4,y-6,2.8,17);
      c.fillText(f,p,y-14);
    }
  });
  c.fillStyle='#120b06';c.fillRect(X(101),0,X(104)-X(101),H);
  // Field strength on the right, behind the same pane.
  const mx=X(125),my=H*.93,r=k*31;
  c.fillStyle='#b59d68';c.fillRect(X(104),0,size-X(104),H);
  const shade=c.createRadialGradient(mx,my-130,40,mx,my-90,220);
  shade.addColorStop(0,'#fff1c04d');shade.addColorStop(1,'#4a2d0c8f');c.fillStyle=shade;c.fillRect(X(104),0,size-X(104),H);
  c.strokeStyle=c.fillStyle='#1f1710';c.lineWidth=3;
  c.beginPath();c.arc(mx,my,r,-Math.PI/2-.62,-Math.PI/2+.32);c.stroke();
  c.strokeStyle='#a02a17';c.lineWidth=9;c.beginPath();c.arc(mx,my,r+4,-Math.PI/2+.32,-Math.PI/2+.62);c.stroke();
  c.font=`600 19px ${sans}`;c.textAlign='center';
  for(let i=0;i<=10;i++){
    const a=-.62+i*.124,s=Math.sin(a),co=Math.cos(a),l=i%2?9:18;
    c.strokeStyle='#1f1710';c.lineWidth=i%2?1.6:2.6;c.beginPath();c.moveTo(mx+r*s,my-r*co);c.lineTo(mx+(r+l)*s,my-(r+l)*co);c.stroke();
    if(!(i%2))c.fillText(i,mx+(r+34)*s,my-(r+27)*co+6);
  }
  c.font=`600 17px ${sans}`;c.fillText('SIGNAL',mx,my-62);c.font=`500 13px ${sans}`;c.fillText('BATT.',mx+66,my-44);
  speckle(c,rand,0,0,size,H,900,'#1a0d0436','#ffe3a624');
  return area(0,0,size,H);
}

const stock=[['#a8482b','#d58a3c'],['#2c4a63','#6d8b91'],['#46603c','#9aa05a'],['#3d6b74','#b9c7b4'],['#8b5a2c','#cf9f52'],['#6a3548','#b77a6c'],['#33312e','#7b766a']];
export const tapes=Object.keys(recordings);
function sticker(c,rand,id,i,x,y,w,h){
  const k=w/89,[deep,pale]=stock[i],Y=mm=>y+(28.5-mm)*k,X=mm=>x+(mm+44.5)*k;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle=['#d9ceb2','#d6d2c4','#d9cba6'][i%3];c.fillRect(x,y,w,h);
  c.fillStyle=deep;c.fillRect(x,Y(-5.4),w,h);
  c.fillStyle=pale;c.fillRect(x,Y(-4.2),w,1.1*k);c.fillRect(x,Y(-2.6),w,.5*k);
  c.strokeStyle=deep+'90';c.lineWidth=1.1;
  for(const l of [21.2,14.2]){c.beginPath();c.moveTo(X(-31),Y(l));c.lineTo(X(41),Y(l));c.stroke();}
  c.fillStyle=deep;c.textAlign='center';c.font=`800 ${7.6*k}px ${sans}`;c.fillText(id==='secret'?'B':'A',X(-37.4),Y(16.6));
  c.font=`600 ${1.9*k}px ${sans}`;c.fillText('SIDE',X(-37.4),Y(24.4));
  c.fillStyle='#ece2c8';c.font=`700 ${4.4*k}px ${sans}`;c.fillText('60',X(38.4),Y(-10.6));
  c.font=`500 ${1.75*k}px ${sans}`;c.textAlign='left';
  c.fillText('NORMAL BIAS · 120 µs EQ',X(-41),Y(-8.2));c.fillText('2 × 30 MIN.',X(-41),Y(-10.8));
  c.fillStyle=deep;c.fillText('N.R.    IN      OUT',X(12),Y(-1.4)-3);
  c.lineWidth=1;c.strokeStyle=deep;c.strokeRect(X(19.6),Y(-1.4)-3-1.5*k,1.6*k,1.6*k);c.strokeRect(X(27),Y(-1.4)-3-1.5*k,1.6*k,1.6*k);
  const {no,title}=recordings[id];
  // The first tape was labelled before the pen began to run dry.
  write(c,rand,no,X(-29.4),Y(21.9),5.5*k,{nib:.15,color:'#2a2b33'});
  write(c,rand,title,X(-15.6),Y(15.1),i===3?7.2*k:8*k,{nib:.13+.012*(i%3),limit:55*k,color:['#1d2433','#22284a','#252323','#1d2433','#33241f','#22284a','#1b1b1d'][i]});
  // Thumb grease, a lifted corner and the grey line dirt leaves at the edge.
  for(const [a,b,r,s] of [[-38,-3,11,.15],[36,20,13,.12],[4,26,9,.07]]){
    const g=c.createRadialGradient(X(a),Y(b),1,X(a),Y(b),r*k);
    g.addColorStop(0,`rgba(74,51,28,${s})`);g.addColorStop(1,'rgba(74,51,28,0)');c.fillStyle=g;c.fillRect(x,y,w,h);
  }
  c.strokeStyle='#4a3a285c';c.lineWidth=3;c.strokeRect(x+1,y+1,w-2,h-2);
  speckle(c,rand,x,y,w,h,420,'#4b35203a','#fff8e650');
  c.restore();return area(x,y,w,h);
}
// What a boy draws while the tape runs.
const doodle={
  jetty:'M0 30L78 22M8 29L9 58M34 27L35 62M62 24L64 55M-6 50Q4 44 14 50T34 50T54 50T74 50T94 49M2 60Q12 54 22 60T42 60T62 60T82 59',
  farm:'M14 0L58 -2L60 66L13 67ZM24 9L48 8L48 28L24 29ZM24 38L49 37L49 58L25 59ZM54 34L55 36M60 66L82 78',
  barn:'M20 8Q48 -8 62 16Q70 40 50 50Q26 58 18 36Q14 20 20 8M60 14L82 4M50 50L58 74L70 88M16 28L64 24',
  white:'M4 16L44 16Q58 16 58 32L58 40L46 40L46 34Q46 28 40 28L4 28ZM22 16L22 4M12 4L32 3M52 50Q46 60 52 62Q58 60 52 50M53 70Q47 80 53 82Q59 80 53 70',
  mill:'M4 10L30 10L30 60L4 60ZM60 0L60 72M30 30L56 30Q64 31 62 40M12 20L13 21M12 50L13 51M56 26L70 26L70 46L56 46',
  oak:'M0 6Q40 -6 92 4M28 2L32 62M62 0L60 61M24 62L68 60L68 66L24 68M44 -4L50 -30M50 -30Q70 -36 82 -26',
};
function card(c,rand,id,i,x,y,w,h){
  const k=w/102,[deep,pale]=stock[i];
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();
  c.fillStyle=i%2?'#d8d1bd':'#d9cda9';c.fillRect(x,y,w,h);
  c.fillStyle=deep;c.fillRect(x,y,w,4.2*k);c.fillStyle=pale;c.fillRect(x,y+5*k,w,.9*k);
  c.fillStyle=deep;c.fillRect(x,y+65*k,w,1);
  c.strokeStyle=deep+'70';c.lineWidth=.9;
  for(let r=0;r<6;r++){c.beginPath();c.moveTo(x+5*k,y+(24+r*7)*k);c.lineTo(x+w-5*k,y+(24+r*7)*k);c.stroke();}
  const {no,title}=recordings[id];
  write(c,rand,title,x+6*k,y+22.6*k,8.6*k,{nib:.12,limit:72*k});
  write(c,rand,no,x+88*k,y+18*k,6*k,{nib:.13,color:'#8d2f22'});
  c.save();c.translate(x+(i%2?48:56)*k,y+(36+i%3)*k);c.scale(.27*k,.27*k);c.rotate((rand()-.5)*.13);
  c.strokeStyle='#26345ed8';c.lineWidth=3.1;c.lineCap=c.lineJoin='round';c.stroke(new Path2D(doodle[id]));
  c.lineWidth=1.6;c.translate(1.3,-1.6);c.stroke(new Path2D(doodle[id]));c.restore();
  write(c,rand,no+'  '+title,x+8*k,y+75*k,6.2*k,{nib:.13,limit:80*k});
  speckle(c,rand,x,y,w,h,360,'#5a422442','#fffbee52');c.restore();
  return area(x,y,w,h);
}
function knobs(c){
  const x=0,y=1068,k=512/76;
  c.save();c.translate(256,y+256);c.fillStyle=c.strokeStyle='#17130f';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<=50;i++){
    const a=-2.36+i*4.72/50,major=!(i%5);
    c.save();c.rotate(a);c.fillRect(-(major?1.5:.8),-33.2*k,major?3:1.6,(major?2.3:1.3)*k);
    if(!(i%10)){c.font=`600 ${2.5*k}px ${sans}`;c.fillText(i*2,0,-35.4*k);}
    c.restore();
  }
  c.font=`700 ${2.7*k}px ${sans}`;c.fillText('TUNING',0,34.6*k);c.restore();
  const small=['VOLUME','TONE'].map((name,i)=>{
    const px=512+i*256,s=256/36;
    c.save();c.translate(px+128,y+118);c.fillStyle='#17130f';c.textAlign='center';c.textBaseline='middle';
    for(let j=0;j<=10;j++){
      c.save();c.rotate(-2.36+j*.472);c.fillRect(-1.2,-14.6*s,2.4,(j%5?1:1.8)*s);c.restore();
    }
    c.font=`700 ${2.5*s}px ${sans}`;c.fillText(name,0,16.1*s);
    c.font=`600 ${2.1*s}px ${sans}`;if(i){c.fillText('BASS',-11*s,11.9*s);c.fillText('TREBLE',11*s,11.9*s);}
    c.restore();return area(px,y,256,256);
  });
  return {tuning:area(x,y,512,512),volume:small[0],tone:small[1]};
}
function caps(c){
  const y=1068,out={keys:[],buttons:[]};
  c.textAlign='center';c.textBaseline='middle';
  keys.forEach((name,i)=>{
    const x=1024+i*164;c.fillStyle='#1b1613';c.font=`700 27px ${sans}`;c.fillText(name,x+80,y+46);
    out.keys.push(area(x,y,160,88));
  });
  // Piano keys: engraved, then filled with paint.
  buttons.forEach((name,i)=>{
    const x=1024+i*164,yy=y+92,cx=x+80,cy=yy+44;
    c.fillStyle='#efe5cc0a';c.fillRect(x,yy,160,88);c.fillStyle='#efe5cc';
    const tri=(at,s,h=15)=>{c.beginPath();c.moveTo(at-s*11,cy-h);c.lineTo(at+s*13,cy);c.lineTo(at-s*11,cy+h);c.fill();};
    if(name==='rec'){c.beginPath();c.arc(cx,cy,14,0,7);c.fill();}
    if(name==='play')tri(cx,1.15,17);
    if(name==='rew'){tri(cx-13,-1);tri(cx+13,-1);}
    if(name==='ffwd'){tri(cx-13,1);tri(cx+13,1);}
    if(name==='stop'){c.fillRect(cx-31,cy-12,24,24);c.beginPath();c.moveTo(cx+6,cy+5);c.lineTo(cx+20,cy-13);c.lineTo(cx+34,cy+5);c.fill();c.fillRect(cx+6,cy+8,28,5);}
    if(name==='pause'){c.fillRect(cx-13,cy-15,9,30);c.fillRect(cx+4,cy-15,9,30);}
    out.buttons.push(area(x,yy,160,88));
  });
  c.fillStyle='#d9d2bf0a';c.fillRect(1024,y+184,1020,70);
  c.fillStyle='#d9d2bf';c.font=`600 20px ${sans}`;
  out.words={};
  ['mic','lamp','counter'].forEach((id,i)=>{
    const x=1024+i*170;c.fillText(['MIC','REC / BATT','COUNTER'][i],x+65,y+219);out.words[id]=area(x,y+202,130,34);
  });
  c.textAlign='center';c.font=`700 45px ${sans}`;
  for(let i=0;i<10;i++){
    c.fillStyle='#141210';c.fillRect(1024+i*56,y+258,54,68);c.fillStyle='#e9e2d0';c.fillText(i,1051+i*56,y+294);
  }
  out.digits=Array.from({length:10},(_,i)=>area(1025+i*56,y+259,52,66));
  return out;
}
// Trade-neutral wrappers. The tins were opened long ago; the paper ends in a
// tear, and a strip of dried glue shows how far round it once went.
function wrapper(c,rand,i,x,y,w,h){
  const [ground,band,name,below]=[['#c7b27d','#7c2e22','TOMATOES','PEELED · IN OWN JUICE'],['#c9bfa0','#2f4b40','FIGS','WHOLE · HEAVY SYRUP']][i];
  const torn=new Path2D(),from=w*.07,to=w*(i?.64:.79);
  torn.moveTo(from,y);
  for(let v=0;v<=h;v+=7)torn.lineTo(x+from+7*Math.sin(v*.05)+rand()*9,y+v);
  for(let v=h;v>=0;v-=5)torn.lineTo(x+to+44*Math.sin(v*.021+i*2)+19*Math.sin(v*.09)+rand()*13,y+v);
  torn.closePath();
  c.fillStyle='#8c6b3c58';c.fillRect(x+to+20,y+h*.2,w*.034,h*.62);
  c.save();c.translate(3,1);c.fillStyle='#e6dcc2';c.fill(torn);c.restore();
  c.save();c.clip(torn);
  c.fillStyle=ground;c.fillRect(x,y,w,h);
  c.fillStyle=band;c.fillRect(x,y+h*.07,w,h*.045);c.fillRect(x,y+h*.86,w,h*.07);
  for(const u of [.21,.62]){
    const cx=x+w*u;c.textAlign='center';c.textBaseline='middle';
    c.fillStyle=band;c.font=`800 ${h*.25}px Georgia,serif`;c.fillText(name,cx,y+h*.68,w*.3);
    c.font=`600 ${h*.062}px ${sans}`;c.fillText(below,cx,y+h*.805);
    c.save();c.translate(cx,y+h*.34);
    if(i){
      c.fillStyle='#4a3148';for(const s of [-1,0,1]){c.beginPath();c.moveTo(s*44,-34);c.bezierCurveTo(s*44+10,-18,s*44+31,4,s*44+21,24);c.bezierCurveTo(s*44+10,37,s*44-10,37,s*44-21,24);c.bezierCurveTo(s*44-31,4,s*44-10,-18,s*44,-34);c.fill();}
      c.strokeStyle='#8d7391';c.lineWidth=1.6;for(const s of [-1,0,1])for(const q of [-9,0,9]){c.beginPath();c.moveTo(s*44,-28);c.quadraticCurveTo(s*44+q*1.7,0,s*44+q,28);c.stroke();}
    }else{
      for(const [a,b,r] of [[-31,4,33],[33,7,30],[1,-6,36]]){
        const g=c.createRadialGradient(a-9,b-10,2,a,b,r);g.addColorStop(0,'#d9694a');g.addColorStop(.5,'#b1351f');g.addColorStop(1,'#74190f');
        c.fillStyle=g;c.beginPath();c.ellipse(a,b,r,r*.88,0,0,7);c.fill();
        c.fillStyle='#4c6234';for(let s=0;s<5;s++){c.save();c.translate(a,b-r*.7);c.rotate(s*1.26);c.beginPath();c.ellipse(0,-7,2.6,9,0,0,7);c.fill();c.restore();}
      }
    }
    c.restore();
  }
  for(let q=0;q<9;q++){
    const a=x+rand()*w,b=y+rand()*h,r=14+rand()*46,g=c.createRadialGradient(a,b,r*.4,a,b,r);
    g.addColorStop(0,'#6b431a2c');g.addColorStop(.84,'#5a351447');g.addColorStop(1,'#5a351400');c.fillStyle=g;c.fillRect(a-r,b-r,r*2,r*2);
  }
  speckle(c,rand,x,y,w,h,1500,'#4d331a4a','#f4e9cc55');
  c.restore();return area(x,y,w,h);
}
function back(c,x,y){
  c.fillStyle='#b9b2a0';c.fillRect(x,y,420,240);c.strokeStyle='#26221c';c.lineWidth=2;c.strokeRect(x+7,y+7,406,226);
  c.fillStyle='#26221c';c.textAlign='left';c.textBaseline='alphabetic';
  c.font=`700 21px ${sans}`;c.fillText('4-BAND PORTABLE RECEIVER',x+18,y+36);
  c.font=`500 15px ${sans}`;
  ['FM  88 – 108 MHz','MW  530 – 1610 kHz','SW 1  2.3 – 7.5 MHz','SW 2  8 – 22.4 MHz','POWER  6 V ⎓  4 × “D” CELL','ANT.  300 Ω  /  LONG WIRE'].forEach((s,i)=>c.fillText(s,x+18,y+66+i*22));
  c.font=`500 12px ${sans}`;c.fillText('REMOVE CELLS BEFORE STORING. DO NOT EXPOSE TO RAIN.',x+18,y+214,384);
  return area(x,y,420,240);
}
function band(c,rand,x,y){
  c.fillStyle='#b99a63';c.fillRect(x,y,640,150);c.fillStyle='#5b2d1c';c.fillRect(x,y+9,640,5);c.fillRect(x,y+136,640,5);
  c.textAlign='center';c.textBaseline='middle';c.font='700 46px Georgia,serif';c.fillText('JUTE TWINE',x+320,y+60);
  c.font=`600 17px ${sans}`;c.fillText('3 PLY  ·  NATURAL  ·  1 LB. NET',x+320,y+103);
  speckle(c,rand,x,y,640,150,900,'#4f331a55','#f0dcaa66');return area(x,y,640,150);
}

export function prints(){
  const out={};
  const map=paint(size,size,(c,rand)=>{
    out.dial=dial(c,rand);
    out.label={};out.card={};
    tapes.forEach((id,i)=>{out.label[id]=sticker(c,rand,id,i,i%4*512,312+(i>>2)*244,508,240);});
    tapes.filter(id=>id!=='secret').forEach((id,i)=>{out.card[id]=card(c,rand,id,i,i*341,800,337,264);});
    out.back=back(c,1536,556);
    Object.assign(out,knobs(c),caps(c));
    out.tins=[0,1].map(i=>wrapper(c,rand,i,i*1024,1584,1020,250));
    out.twine=band(c,rand,0,1840);
  });
  map.anisotropy=8;
  return {map,...out};
}
