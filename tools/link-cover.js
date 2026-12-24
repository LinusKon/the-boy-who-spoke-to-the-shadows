// Compose only the social card from the menu layers in the farm release.
// Run from the repository root: node tools/link-cover.js
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright-core';

async function cover(sources) {
  const [plate, title] = await Promise.all(sources.map(async source => {
    const img = new Image();
    img.src = 'data:image/webp;base64,' + source;
    await img.decode();
    return img;
  }));
  const card = document.createElement('canvas');
  card.width = 1200;
  card.height = 630;
  const large = new OffscreenCanvas(card.width * 2, card.height * 2);
  const ctx = large.getContext('2d');
  ctx.scale(2, 2);
  ctx.imageSmoothingQuality = 'high';

  // Anchor the boy by his feet. Keep the roof, the hollow and the full
  // length of his shadow in frame even in a centred 2:1 or 16:9 crop.
  const h = 1052, w = h * plate.width / plate.height;
  const x = 836 - .5835 * w, y = 526 - .872 * h;
  ctx.filter = 'brightness(125%) contrast(103%)';
  ctx.drawImage(plate, x, y, w, h);
  ctx.filter = 'none';
  const shade = ctx.createLinearGradient(0, 0, 765, 0);
  for (const [p, alpha] of [[0,.58], [.42,.68], [.69,.75], [.81,.70], [.93,.09], [1,0]])
    shade.addColorStop(p, `rgba(5,8,8,${alpha})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, card.width, card.height);

  // A still moment of the menu's ember at the same point on the painting.
  const lx = x + .6063 * w, ly = y + .7477 * h, r = .047 * w;
  const ember = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
  for (const [p, color] of [[0,'#ffeac6ba'], [.08,'#ffa14b70'], [.3,'#ff973046'], [1,'#ff923600']])
    ember.addColorStop(p, color);
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = ember;
  ctx.fillRect(lx-r, ly-r, 2*r, 2*r);
  ctx.globalCompositeOperation = 'source-over';
  ctx.shadowColor = '#000e';
  ctx.shadowBlur = 28;
  ctx.drawImage(title, 62, 143, 561, 561 * title.height / title.width);

  const output = card.getContext('2d');
  output.imageSmoothingQuality = 'high';
  output.drawImage(large, 0, 0, card.width, card.height);
  return card.toDataURL('image/jpeg', .97).split(',')[1];
}

const sources = await Promise.all(['cover', 'title'].map(id => readFile(`public/ui/${id}.webp`, 'base64')));
const browser = await chromium.launch({channel: 'chrome'});
try {
  const page = await browser.newPage();
  await writeFile('public/share.jpg', await page.evaluate(cover, sources), 'base64');
} finally {
  await browser.close();
}
