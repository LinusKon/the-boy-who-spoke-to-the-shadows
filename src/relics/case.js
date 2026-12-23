import {desk} from '../interior/family.js';
import {hurricane} from '../interior/lanterns.js';
import {padlock} from './lock.js';
import {pinned} from './print.js';

const half=Math.PI/2, leather=0x3c5552, welt=0x542e1c, strap=0x94522f, brass=0xe7ad61,
  copper=0xb76a46,black=0x37261e, baize=0x793425,crimson=0xa9442c;

function bench(k){
  k.at(-.638,0,-.063,0,()=>desk(k,1.613,.532,.714,0x775237));
  k.shade(0,.2,1.485,.598,.716);
  // Two bait tins under the lamp throw light across the folds in the letter.
  for(let i=0;i<2;i++)k.at(.774,.714+i*.093,.21,i?.135:-.046,()=>{
    k.eased('enamel',i?0x9b4c35:0x798276,0,.046,0,.329,.092,.275,.012);
    for(const y of [.011,.077])k.eased('metal',brass,0,y,0,.331,.006,.278,.003);
    k.panel('fish',0xf6d593,0,.044,.138,.119,.049);
  });
  hurricane(k,.774,.90,.21,3.15,4.8,true);
}

function binding(k,lid){
  const y=lid?.038:-.086,h=lid?.074:.165;
  // Worn leather reinforcement strips, rolled piping and brass corner shoes.
  for(const s of [-1,1]){
    const x=.437*s;
    for(const z of [.002,.401])k.eased('leather',strap,x,y,z,.079,h,.016,.006);
    k.eased('metal',copper,x,y,.41,.061,h*.77,.006,.003);
    for(const a of [-1,1]){
      k.box('leather',welt,x+.032*a,y,.41,.004,h,.004);
      for(const b of [-1,1])k.ball('metal',brass,x+a*.02,y+b*h*.27,.413,.009,.009,.005);
    }
    const end=lid?.062:-.151;
    for(const z of [.04,.362]){
      k.eased('metal',copper,s*.539,end,z,.073,.033,.096,.009);
      k.eased('metal',brass,s*.568,y,z,.013,h-.006,.078,.005);
      k.ball('metal',brass,s*.513,end,z>.2?.409:-.007,.012,.012,.006);
    }
    k.box('leather',welt,s*.564,lid?.008:-.009,.201,.014,.014,.404);
    k.box('leather',welt,0,lid?.008:-.009,.201+s*.201,1.135,.014,.01);
  }
  for(let i=0;i<22;i++){
    const x=(k.rand()-.5)*1.03;
    k.box('leather',i%2?0xd0995e:0x281710,x,y+(k.rand()-.5)*h*.76,.402,.006+k.rand()*.047,.001+k.rand()*.002,.0016,0,0,k.rand()-.5);
  }
}

function lid(k){
  k.eased('leather',leather,0,.036,.201,1.136,.07,.402,.013);
  binding(k,true);
  k.eased('leather',welt,0,.07,.201,1.079,.008,.342,.004);
  k.eased('leather',leather,0,.074,.201,1.065,.005,.331,.002);
  for(const s of [-1,1]){
    k.eased('leather',strap,.437*s,.078,.201,.079,.011,.401,.005);
    for(const a of [-1,1]){
      k.box('leather',welt,.437*s+.033*a,.083,.201,.003,.002,.373);
      for(let i=0;i<25;i++)k.box('linen',0xe3bd85,.437*s+.027*a,.0837,.025+i*.0146,.0016,.001,.007);
    }
    k.eased('metal',copper,.437*s,.084,.312,.079,.006,.055,.003);
    for(const a of [-1,1])k.ball('metal',brass,.437*s+a*.026,.087,.312,.011,.006,.011);
  }
  // The travel label and the inset behind it share the die on the key.
  k.at(.184,.077,.192,0,()=>{
    k.eased('metal',copper,0,0,0,.286,.156,.008,.004);
    k.eased('metal',brass,0,0,.004,.272,.143,.004,.002);
    k.eased('metal',black,0,0,.006,.259,.133,.002,.001);
    k.panel('fish',0xffda94,0,0,.0075,.206,.127);
    for(const x of [-.124,.124])for(const y of [-.059,.059])k.ball('metal',brass,x,y,.007,.008,.008,.003);
  },-half);
  k.shade(-.184,.221,.516,.362,.078);
  k.at(-.188,.079,.205,-.103,()=>pinned(k,'caseNote',.363,.244),-half);
  k.eased('linen',baize,0,.002,.201,1.033,.029,.297,.012);
  k.eased('linen',crimson,0,-.009,.201,1.019,.017,.281,.008);
  k.panel('fish',0xd49557,0,-.018,.201,.314,.185,0,half);
}

function trunk(k){
  binding(k,false);
  k.eased('leather',welt,0,-.152,.201,1.136,.028,.402,.009);
  k.eased('linen',baize,0,-.127,.201,1.094,.028,.373,.012);
  for(const s of [-1,1]){
    k.eased('leather',leather,s*.556,-.082,.201,.024,.164,.40,.007);
    k.eased('leather',leather,0,-.083,.201+s*.19,1.106,.162,.022,.005);
    k.eased('linen',crimson,s*.53,-.063,.201,.026,.096,.361,.011);
    k.eased('linen',crimson,0,-.063,.201+s*.165,1.055,.096,.024,.011);
    k.at(s*.337,0,0,0,()=>k.cyl('metal',brass,0,0,0,.012,.094),0,half);
    // Carry handle, folded down out of the way of the lock.
    const x=.124+s*.115;
    k.eased('metal',brass,x,-.062,.405,.048,.053,.009,.004);
    k.ball('metal',copper,x,-.061,.416,.027,.023,.025);
    k.beam('leather',strap,x,-.06,.421,.124+s*.088,-.107,.449,.022,true);
    k.ball('metal',brass,.124+s*.083,-.107,.446,.03,.034,.036);
  }
  k.eased('leather',welt,.124,-.107,.446,.174,.031,.036,.012);
  // Soft bolsters support barrel and stock. Shells sit in their own loops.
  k.eased('linen',crimson,-.343,-.103,.176,.068,.038,.217,.014);
  k.eased('linen',crimson,.319,-.10,.176,.068,.042,.217,.014);
  k.eased('linen',crimson,-.254,-.1,.301,.202,.044,.102,.017);
  for(const x of [-.291,-.243]){
    k.eased('leather',welt,x,-.077,.30,.042,.012,.079,.006);
    k.eased('leather',strap,x,-.058,.299,.041,.039,.017,.007);
    k.eased('leather',black,x,-.058,.299,.031,.031,.018,.007);
  }
}

export function travelCase(k,model,shell){
  k.cluster('mill.0.tackle-bench',18,()=>bench(k));
  k.block(0,.837,.201,1.155,.25,.425,false);
  let open;
  k.at(0,.88,0,0,()=>{
    const base=k.cluster('mill.0.fisher',17,()=>trunk(k),true);
    const top=k.cluster('fisher.lid',17,()=>lid(k),true);
    const load=k.cluster('fisher.load',0,()=>{
      k.shade(0,.164,1.149,.281,-.112);
      k.at(-.291,-.057,.337,0,()=>shell(k,false,'fish'),-half);
    },true);
    base.add(load);load.position.set(0,0,0);load.quaternion.identity();
    model.position.set(.009,-.061,.129);
    model.rotation.set(0,half,-half,'YXZ');
    load.add(model);
    top.rotation.reorder('YXZ');
    const lock=padlock(k,base,top,-.166,-.028,.46,true);
    k.space.quest.case=k.point(-.166,-.116,.495);
    // The same fourth live shell changes hands on Hard, just like the ammo count.
    const spare=k.cluster('fisher.spare',Infinity,()=>shell(k,false,'fish'),true);
    open=(gun,time,box)=>{
      const holder=gun.caseShells===1?box:load;
      if(spare.parent!==holder){
        holder.add(spare);
        if(holder===box){spare.position.set(-.018,.036,.026);spare.rotation.set(0,-.135,0);}
        else {spare.position.set(-.243,-.057,.337);spare.rotation.set(-half,0,0);}
      }
      const raise=lock(gun.caseAt,gun.caseTestedAt,time);
      top.rotation.x=-1.65*raise;
      load.visible=gun.caseAt>=0&&raise>0&&!gun.fisher;
    };
  });
  return open;
}
