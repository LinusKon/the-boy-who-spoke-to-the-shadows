import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright-core';
import build from '../package.json' with {type:'json'};

// Test the Pages artifact, not a dev server with a different URL base. A path
// to Backwater.html tests the offline copy with the connection cut.
const target=process.argv[2]||'https://linuskon.github.io/the-boy-who-spoke-to-the-shadows/';
const online=/^https?:/.test(target);
const root=online?new URL(target):pathToFileURL(resolve(target));
const browser=await chromium.launch({channel:'chrome',args:[
  '--autoplay-policy=document-user-activation-required',
  // GitHub's runners have no display GPU. This checks compatibility, not FPS.
  ...(process.env.GITHUB_ACTIONS?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:[])
]});
try{
  const page=await browser.newPage({viewport:{width:720,height:450}}),errors=[];
  // Without a GPU the first start takes minutes.
  page.setDefaultTimeout(300000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.status()>=400)errors.push(`${r.status()} ${r.url()}`)});
  if(!online){
    page.on('request',r=>{if(/^(https?|wss?):/.test(r.url()))errors.push(`The offline copy asked for ${r.url()}`)});
    await page.context().setOffline(true);
  }
  root.searchParams.set('build',build.version);
  await page.goto(root.href,{waitUntil:'domcontentloaded'});
  const play=page.getByRole('button',{name:'Survive the night'});
  await play.or(page.locator('#retry:not([hidden])')).first().waitFor();
  assert.deepEqual(errors,[]);
  assert.ok(await play.isVisible(),'The farm did not load');
  const copy=await page.locator('.bottom a[download]').evaluateAll(links=>links.map(a=>a.href));
  assert.deepEqual(copy,online?[`https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/download/v${build.version}/Backwater.html`]:[]);
  // The audio prompt can disappear between visibility and click as Chrome
  // starts the context. Choosing a difficulty is a stable unlock gesture.
  await page.getByRole('button',{name:'Normal',exact:true}).click();
  await page.locator('.enable-sound').waitFor({state:'hidden'});
  await play.click();
  await page.locator('#hud').waitFor();
  await page.keyboard.down('w');
  await page.keyboard.press('f');
  await page.waitForFunction(()=>document.querySelector('#clock')?.textContent.includes(':'));
  await page.keyboard.up('w');
  await page.keyboard.press('m');
  const map=page.locator('#atlas');await map.waitFor();
  // Compare the drawn print, not just the number on the zoom button.
  const print=()=>map.evaluate(c=>{
    const sample=document.createElement('canvas');sample.width=128;sample.height=60;
    sample.getContext('2d').drawImage(c,0,0,128,60);return sample.toDataURL();
  });
  const whole=await print();
  await page.getByRole('button',{name:'Hide route'}).click();
  assert.ok(whole!==await print(),'The marked route was not erased');
  await page.getByRole('button',{name:'Show route'}).click();
  await page.getByRole('button',{name:'Zoom in'}).click();
  const close=await print();assert.ok(close!==whole,'Map did not zoom');
  await page.keyboard.press('ArrowRight');assert.ok(close!==await print(),'Map did not pan');
  await page.getByRole('button',{name:'Whole farm'}).click();
  assert.ok(whole===await print(),'Reset did not restore the original print');
  await page.getByRole('button',{name:'Traps',exact:true}).click();
  const other=page.locator('button.recipe[aria-pressed="false"]').first();
  const name=await other.locator('span').innerText();
  await other.click();
  assert.equal(await page.locator('.journal .effect h3').innerText(),name);
  assert.ok(await page.getByText('Make this at the stable workbench.').isVisible());
  await page.keyboard.press('m');
  await page.locator('#hud').waitFor();
  await page.keyboard.press('Escape');
  await page.locator('.feedback').waitFor();
  assert.ok((await page.locator('.feedback').innerText()).includes(`v${build.version}`));
  // A second round starts from everything the first one has already loaded.
  await page.getByRole('button',{name:'Main menu'}).click();
  await page.getByRole('button',{name:'End this run'}).click();
  const broken=page.waitForEvent('pageerror').then(e=>{throw e;});
  await play.click();
  await Promise.race([page.locator('#hud').waitFor(),broken]);
  await page.waitForFunction(()=>document.querySelector('#clock')?.textContent.includes(':'));
  assert.deepEqual(errors,[]);
  const gl=await page.locator('#world').evaluate(c=>{
    const g=c.getContext('webgl2');
    return g&&!g.isContextLost()&&g.getError()===g.NO_ERROR&&g.getParameter(g.VERSION);
  });
  assert.ok(gl);
  assert.deepEqual(errors,[]);
  console.log(`${build.version} · ${online?'online':'offline copy'} · ${process.platform} · Chrome ${browser.version()} · ${gl} · sunset, controls, journal, pause, second round`);
}finally{
  await browser.close();
}
