import {clamp} from './rules.js';

// Coordinates on the printed sheet are metres from its north-west corner.
export const paperWidth=372,paperHeight=176;
export class MapView {
  marked=true;
  open(g){
    this.game=g;this.path=null;this.zoom=1;this.x=this.z=0;this.follow=true;
  }
  move(x,z){
    this.x=clamp(x,0,paperWidth-paperWidth/this.zoom);
    this.z=clamp(z,0,paperHeight-paperHeight/this.zoom);
  }
  // Buttons first focus on the player. A wheel gesture holds the point under
  // the cursor still; subsequent button presses keep the inspected area.
  magnify(level,u,v){
    level=clamp(level,1,4);
    if(this.zoom===level)return;
    const delta=1/this.zoom-1/level;
    this.zoom=level;
    this.follow=level===1||(this.follow&&u===undefined);
    if(this.follow){
      const p=this.game.player;
      this.move(p.x-paperWidth/(2*level),p.z-paperHeight/(2*level));
    }else this.move(this.x+(u??.5)*paperWidth*delta,this.z+(v??.5)*paperHeight*delta);
  }
  pan(u,v){
    if(this.zoom===1)return;
    this.follow=false;
    this.move(this.x+u*paperWidth/this.zoom,this.z+v*paperHeight/this.zoom);
  }
  // Reuse the farm's walks, stairs and doors. Search only once per pause,
  // never when panning, zooming or redrawing the menu in the headset.
  route(){
    if(this.path)return this.path;
    const {nav,player,travel,space}=this.game,from=travel?.to??player;
    const walk=nav.path(from,space.bench.approach),line=new Path2D();
    if(walk.length){
      line.moveTo(player.x,player.z);
      if(travel)line.lineTo(from.x,from.z);
      for(const p of walk)line.lineTo(p.x,p.z);
      line.lineTo(space.bench.x,space.bench.z);
    }
    return this.path=line;
  }
  controls(canvas,paint){
    const panel=canvas.closest('.map'),find=id=>panel.querySelector(`[data-map=${id}]`);
    const less=find('less'),more=find('more'),reset=find('reset'),route=find('route'),hint=panel.querySelector('.map-hint');
    const update=()=>{
      const whole=this.zoom===1;
      less.disabled=reset.disabled=whole;more.disabled=this.zoom===4;
      reset.textContent=whole?'Whole farm':`${this.zoom}× · Reset`;
      hint.textContent=whole?'Click or scroll to zoom':'Drag to pan';
      canvas.classList.toggle('detail',!whole);
      route.textContent=this.marked?'Hide route':'Show route';
      paint();
    };
    const zoom=(level,e)=>{
      if(e){
        const r=canvas.getBoundingClientRect();
        this.magnify(level,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height);
      }else this.magnify(level);
      canvas.focus({preventScroll:true});update();
    };
    less.onclick=()=>zoom(this.zoom/2);more.onclick=()=>zoom(this.zoom*2);reset.onclick=()=>zoom(1);
    route.onclick=()=>{this.marked=!this.marked;update()};
    panel.onkeydown=e=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return;
      if(e.key==='+'||e.key==='=')zoom(this.zoom*2);
      else if(e.key==='-')zoom(this.zoom/2);
      else if(e.key==='0')zoom(1);
      else if(e.code==='KeyR'&&!e.repeat)route.click();
      else if(e.key.startsWith('Arrow')&&this.zoom>1){
        this.pan(.14*((e.key==='ArrowRight')-(e.key==='ArrowLeft')),.2*((e.key==='ArrowDown')-(e.key==='ArrowUp')));paint();
      }else return;
      e.preventDefault();
    };
    let nextWheel=0;
    canvas.addEventListener('wheel',e=>{
      if(!e.deltaY||e.ctrlKey||e.metaKey)return;
      if(this.zoom===1&&e.deltaY>0)return; // Scroll down to the journal on narrow screens.
      e.preventDefault();
      if(e.timeStamp<nextWheel)return;
      nextWheel=e.timeStamp+170;zoom(this.zoom*(e.deltaY>0 ? .5 : 2),e);
    },{passive:false});
    let x,y,moved;
    canvas.onpointerdown=e=>{
      if(e.button||!e.isPrimary)return;
      canvas.setPointerCapture(e.pointerId);x=e.clientX;y=e.clientY;moved=false;
    };
    canvas.onpointermove=e=>{
      if(!e.isPrimary||!canvas.hasPointerCapture(e.pointerId))return;
      const dx=x-e.clientX,dy=y-e.clientY;
      if(!moved&&Math.hypot(dx,dy)<4)return;
      moved=true;x=e.clientX;y=e.clientY;
      if(this.zoom>1){this.pan(dx/canvas.clientWidth,dy/canvas.clientHeight);paint()}
    };
    canvas.onpointerup=e=>{
      if(e.isPrimary&&!moved&&canvas.hasPointerCapture(e.pointerId)&&this.zoom<4)zoom(this.zoom*2,e);
    };
    update();
  }
}
