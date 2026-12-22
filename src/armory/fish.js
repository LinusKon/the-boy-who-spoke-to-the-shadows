// Worn brass trout die shared by the breech, case and key. Current fill.
let die;
export function fish(c,cx,cy,size){
  die??=new Path2D(`
    M2 50 Q9 36 31 33 L45 20 Q52 23 55 33
    Q66 35 76 42 Q84 40 98 30 Q94 43 89 50 L98 71
    Q84 64 76 57 Q68 60 61 61 L65 68 L50 64
    Q40 66 36 65 L28 74 L27 63 Q13 61 5 54 L17 53 Z
    M13 45 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0
    M23 38 Q34 47 23 59 Q29 48 23 38
    M30 49 Q50 36 74 49 Q53 42 30 49
    M32 54 L48 49 L38 58 Z`);
  c.save();c.translate(cx-size*.5,cy-size*.5);c.scale(size/100,size/100);
  c.fill(die,'evenodd');c.restore();
}
