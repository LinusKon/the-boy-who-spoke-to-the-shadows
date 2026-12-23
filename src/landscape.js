import {Group} from 'three';
import {materials} from './land/mesh.js';
import {fields,terrain} from './land/terrain.js';
import {grove} from './land/grove.js';
import {carpentry} from './land/carpentry.js';
import {meadow,cover} from './land/meadow.js';
import {bayou} from './land/bayou.js';
import {margins} from './land/margins.js';
import {yards} from './land/yard.js';

export async function makeLandscape(scene,space,load) {
  const group=new Group();
  group.name='Oxbow';group.matrixAutoUpdate=false;
  const [field,mat]=await Promise.all([fields(),materials(load)]);
  space.limits.x1=360;
  space.ground=field.ground;
  space.material=field.material;
  const {trees,woodland}=grove(group,space,field,mat);
  const swing=carpentry(group,space,field,mat);
  const laundry=yards(group,space,field,mat);
  const hide=cover(group,space,field,mat);
  const detail=new Group();
  detail.matrixAutoUpdate=false;
  group.add(detail);
  const grass=meadow(detail,space,field,mat);
  margins(detail,field,space,mat);
  const woods=woodland();
  const land=terrain(group,field,mat);
  const water=bayou(group,detail,field,mat);
  scene.add(group);
  const {time,night,sun,eye,travel}=mat.weather;
  return {bark:mat.bark,fruit:mat.fruit,sawn:mat.sawn,update(dt,view) {
    time.value=view.time;
    night.value=view.night;
    sun.value.copy(view.sun);
    eye.value.copy(view.eye);
    travel.value=Math.min(1,view.speed*.47);
    swing(dt,view);
    laundry(view);
    land(view.eye);
    woods(view.eye);
    trees(view);
    grass(view);
    water(dt,view,hide(view));
  }};
}
