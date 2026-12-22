import {rag} from './belongings.js';

const brass=0xa67a42,steel=0xa59a89,oxide=0x674637,white=0xe6dabe,pi=Math.PI;

function shower(k) {
  k.beam('iron',steel,.018,.675,.455,.018,2.09,.455,.016);
  for(const y of [.716,1.68,2.048])k.cyl('iron',brass,.018,y,.455,.023,.038);
  k.beam('iron',steel,.018,1.997,.455,.021,2.163,.939,.01);
  k.line('iron',steel,[[.018,2.088,.455],[.024,2.134,.455],[.05,2.161,.455],[.093,2.178,.455],
    [.384,2.178,.455],[.413,2.162,.455],[.432,2.109,.455]],.016);
  k.at(.433,2.109,.455,0,()=>{
    k.turned('iron',steel,0,0,0,[[0,-.088],[.076,-.088],[.08,-.084],[.08,-.074],[.061,-.046],[.02,-.025],[.02,0]],1,1,24);
    for(let j=1;j<4;j++)for(let i=0;i<j*7;i++){
      const a=2*pi*i/(j*7),r=j*.019;
      k.cyl('iron',oxide,r*Math.sin(a),-.088,r*Math.cos(a),.0029,.002,1,6);
    }
  },0,.278);
}

function duck(k) {
  const yellow=0xf0a827,beak=0xb74c19;
  k.at(1.436,.58,.437,.472,()=>{
    k.ball('enamel',yellow,0,.032,0,.108,.086,.135);
    k.ball('enamel',yellow,0,.09,.032,.083,.08,.083);
    k.ball('enamel',yellow,0,.054,-.048,.04,.049,.054);
    k.ball('enamel',beak,0,.085,.071,.061,.017,.049);
    k.ball('enamel',0x8c3016,0,.076,.067,.045,.012,.045);
    for(const s of [-1,1]) {
      k.ball('enamel',0x30170f,s*.027,.094,.063,.011);
      k.ball('enamel',yellow,.052*s,.035,-.007,.016,.034,.071);
    }
    k.shade(0,0,.233,.291,.01);
  });
}

export function bath(k) {
  shower(k);
  const farm=k.house==='farm',mill=k.house==='mill',colour=farm?0x466269:mill?0x797050:0xb08582;
  k.at(.68,.011,1.364,.18,()=>{
    k.shade(0,0,1.37,.847,-.005);
    const p=(u,v)=>[(u-.5)*.825+.022*Math.sin(u*3)*v,
      .005+.024*Math.exp(-Math.abs(u*.3+v-.36)*32)*(1-u),(.5-v)*.55+.012*Math.sin(9*u+v*5)];
    k.drape(colour,19,14,p,'ticking',.84,.571);
    for(const x of [0,.969])k.drape(white,1,14,(u,v)=>{
      const a=p(x+u*.032,v);a[1]+=.002;return a;
    },'linen',.026,.568);
  });
  if(farm)duck(k);
  else rag(k,mill?1.002:1.133,.68,.889,.273,.193,.47,colour,'linen');
  k.at(1.683,.664,.198,.33,()=>{
    k.turned('enamel',mill?0x605136:farm?0xb56f40:0xb5c293,0,0,0,
      [[0,0],[.031,.007],[.038,.028],[.038,.141],[.025,.174],[.016,.177],[.017,.201],[0,.2]],1,1,16);
    k.cyl('iron',brass,0,.199,0,.019,.025);
    k.label(white,0,.086,0,.039,.091,11,-.33);
  });
}

// Each leaf of the roll is wound about the spindle across two little
// brackets. At the farm the loose end has unrolled onto the wet tile.
export function dispenser(k,r) {
  const farm=k.house==='farm';
  k.wall(r,'east',farm?3.52:.593,.647,()=>{
    for(const s of [-1,1]) {
      k.beam('iron',steel,s*.081,0,0,s*.081,0,.119,.014);
      k.beam('iron',steel,s*.081,0,-.001,s*.081,0,.015,.034);
    }
    k.at(0,0,.115,0,()=>{
      k.cyl('oak',oxide,0,0,0,.021,.166);
      k.turned('linen',white,0,0,0,[[.022,-.061],[.066,-.061],[.068,-.059],[.068,.06],[.065,.063],[.022,.063],[.022,-.061]],1,1,19);
    },0,pi/2);
    const length=farm?.916:k.house==='mill'?.168:.217;
    k.drape(white,6,32,(u,v)=>{
      const t=length*v,bend=Math.max(0,t-.62);
      return [(u-.5)*.118-.117*bend,.005-Math.min(.645,t)+.006*v*v*(1+Math.cos(11*u+22*v)),
        .183+.013*v*Math.sin(12*u+4*v)+.049*v*v+bend];
    },'linen',.127,length);
  });
}
