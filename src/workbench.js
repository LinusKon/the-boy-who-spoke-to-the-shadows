import {materials,recipes,trapKeys} from './rules.js';

export const verse=[
  'Lay tin beside the twine to make it fall.',
  'Hang tin below to hear it down the hall.',
  'Lay oak beside the twine to bar the door.',
  'Hang oak below… and drop it to the floor.'
];
const patterns=trapKeys.map(kind=>{
  const {parts,down=false}=recipes[kind];
  const pair=Object.entries(parts).flatMap(([part,n])=>Array(n).fill(part));
  return {kind,pair,down};
});

// The board is a draft. No inventory changes hands until the last knot.
export class Workbench {
  cells=Array(4).fill(null);
  holding=null;
  open=false;
  note='';
  constructor(game){this.game=game;}
  clear(){this.cells.fill(null);this.holding=null;this.note='';}
  pattern(kind){
    this.clear();
    const {pair,down}=patterns.find(p=>p.kind===kind);
    this.cells[0]=pair[0];this.cells[down?2:1]=pair[1];
  }
  get recipe(){
    const cells=this.cells;
    if(cells.filter(Boolean).length!==2)return;
    const i=cells.findIndex(Boolean),j=cells.findLastIndex(Boolean),down=j===i+2;
    if(!down&&(i%2||j!==i+1))return;
    return patterns.find(p=>p.down===down&&(p.pair[0]===cells[i]&&p.pair[1]===cells[j]||
      !down&&p.pair[1]===cells[i]&&p.pair[0]===cells[j]))?.kind;
  }
  get reachable(){
    const g=this.game;
    return !!g.space.bench&&!g.hidden&&!g.travel&&!g.reading&&!g.building&&
      ['sunset','night','morning'].includes(g.phase)&&g.interaction()?.type==='bench';
  }
  craft(){
    const g=this.game,kind=this.recipe;
    if(!kind||!g.available(kind)||!this.reachable)return false;
    const {parts,name}=recipes[kind];
    for(const p in parts)g.bag[p]-=parts[p];
    g.kits[kind]++;
    g.picked=null;
    this.note=`Packed ${name.toLowerCase()} · ${g.kits[kind]} ready`;
    return true;
  }
  command(cmd){
    const [,op,a,b]=cmd.split(':');
    this.note='';
    if(op==='part')this.holding=this.holding===a?null:a;
    if(op==='cell'){
      this.cells[a]=b||this.holding;
      this.holding=null;
    }
    if(op==='cycle'){
      const parts=[null,...Object.keys(materials)],n=parts.length;
      this.cells[a]=parts[(parts.indexOf(this.cells[a])+(+b||1)+n)%n];
    }
    if(op==='move'){
      [this.cells[a],this.cells[b]]=[this.cells[b],this.cells[a]];
      this.holding=null;
    }
    if(op==='pattern')this.pattern(a);
    if(op==='clear')this.clear();
    if(op==='pack')return this.craft();
  }
  get help(){
    if(this.holding)return `Place ${materials[this.holding].toLowerCase()} on the board.`;
    if(this.note)return this.note;
    if(!this.cells.some(Boolean))return 'Arrange two parts, or choose a pattern.';
    return this.recipe?'Tap either part to lift it.':'Set two parts beside each other, or one below the other.';
  }
}
