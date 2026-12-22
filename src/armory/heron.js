// Shared die for the engraved lock, paper hulls and box. Current fill, square bounds.
let die;
export function heron(ctx,cx,cy,size){
  die??=new Path2D(`
 M1 54 L16 50 Q19 46 25 49 C31 53 19 62 33 58 L38 56
 C29 45 35 27 22 9 Q35 15 39 32 Q35 18 31 12 Q44 21 46 38
 C54 29 54 19 85 6 L73 18 L91 10 L75 24 L91 19 L77 30 L90 26
 Q81 37 71 40 L80 39 Q74 46 60 47 L67 49 L62 53 L79 60 L70 61
 L97 73 L99 78 L93 75 L64 64 L60 65 L92 79 L93 83 L87 80 L52 67
 C38 68 24 68 22 62 C20 58 26 52 21 52 Z
 M45 54 Q52 34 69 23 Q56 36 52 45 L66 40 Q54 47 45 54 Z
 M10 85 Q32 80 57 85 Q32 84 10 85 Z M25 90 L78 88 L44 91 Z`);
  ctx.save();ctx.translate(cx-size*.5,cy-size*.5);ctx.scale(size/100,size/100);
  ctx.fill(die,'evenodd');ctx.restore();
}
