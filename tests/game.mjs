import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { chromium } from 'playwright';
// Compare every key and interpolation parameter without exporting production state.
const source=await readFile('src/game.js','utf8');
const catalog=vm.runInNewContext('('+source.slice(source.indexOf('const catalog=')+14,source.indexOf(";\nlet locale"))+')');
assert.deepEqual(Object.keys(catalog.en).sort(),Object.keys(catalog.ru).sort());
for(const key of Object.keys(catalog.en)) assert.deepEqual(String(catalog.en[key]).match(/\{\w+\}/g),String(catalog.ru[key]).match(/\{\w+\}/g),key);
execFileSync(process.execPath,['scripts/build.mjs'],{stdio:'inherit'});
const html=await readFile('dist/index.html');
const server=createServer((req,res)=>{res.setHeader('content-type','text/html;charset=utf-8');res.end(html)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base=`http://127.0.0.1:${server.address().port}`;
const executablePath=process.env.CHROME_BIN || ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(existsSync);
const browser=await chromium.launch({executablePath,args:['--no-sandbox']});
const errors=[];
async function language(page,lang,touch=false){if(touch){await page.locator('#language').tap();await page.locator(`[data-locale="${lang}"]`).tap()}else{await page.locator('#language').focus();await page.keyboard.press('Enter');await page.locator(`[data-locale="${lang}"]`).click()}}
async function state(page){return JSON.parse(await page.evaluate(()=>window.render_game_to_text()))}
async function move(page,dir,touch=false){if(touch)await page.locator(dir===1?'#up':'#down').tap();else await page.keyboard.press(dir===1?'ArrowUp':'ArrowDown');await page.waitForTimeout(380)}
try{
 for(const mobile of [false,true]){
  const context=await browser.newContext({locale:'ru-RU',viewport:mobile?{width:360,height:800}:{width:1280,height:900},hasTouch:mobile,isMobile:mobile});
  const page=await context.newPage();page.on('pageerror',error=>errors.push(error.message));await page.clock.install();await page.goto(base);
  assert.equal(await page.locator('html').getAttribute('lang'),'en');
  assert.equal((await state(page)).mode,'ready');assert.equal(await page.locator('#version').innerText(),'v1.0.0');
  await page.waitForTimeout(300);assert.equal((await state(page)).seconds,90);
  await language(page,'ru',mobile);assert.equal(await page.locator('h1').innerText(),'Лифт для призраков');
  assert.equal(await page.locator('#language').boundingBox().then(b=>b.height>=44),true);
  await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'ru');
  await language(page,'en',mobile);await move(page,1,mobile);assert.equal((await state(page)).score,1);assert.equal((await state(page)).riders[0].type,'fire');
  assert.equal(await page.locator('#version').isVisible(),false);
  await move(page,1,mobile);const before=await state(page);assert.equal(before.riders.length,2);
  await language(page,'ru',mobile);const after=await state(page);assert.equal(after.floor,before.floor);assert.equal(after.score,before.score);assert.deepEqual(after.riders,before.riders);assert.match(await page.locator('#notice').innerText(),/оба сбегут/);
  await language(page,'en',mobile);assert.match(await page.locator('#notice').innerText(),/Both will flee/);
  await move(page,-1,mobile);const fled=await state(page);assert.equal(fled.riders.length,0);assert.equal(fled.queues[2].length,2);assert.match(await page.locator('#notice').innerText(),/fled/);
  await move(page,1,mobile);await move(page,-1,mobile);assert.equal((await state(page)).riders.length,1);assert.equal((await state(page)).riders[0].type,'fire');
  assert.equal((await state(page)).queues[2].some(guest=>guest.type==='ice'),true);
  for(const locale of ['ru','en']){await language(page,locale,mobile);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await page.screenshot({path:`/tmp/ghost-lift-${mobile?'mobile':'desktop'}-${locale}.png`})}
  await page.clock.fastForward(91000);assert.equal((await state(page)).mode,'ended');assert.equal(await page.locator('#end').isVisible(),true);
  for(let i=0;i<3;i++){await page.locator('#restart').click();assert.equal((await state(page)).score,0);assert.equal((await state(page)).seconds,90);assert.equal((await state(page)).mode,'ready');if(i<2){await move(page,1,mobile);await page.clock.fastForward(91000)}}
  await page.evaluate(()=>localStorage.setItem('pg:ghost-lift:locale','invalid'));await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'en');
  await context.close();
 }
 const landscape=await browser.newContext({viewport:{width:740,height:360},hasTouch:true,isMobile:true});
 const landscapePage=await landscape.newPage();await landscapePage.goto(base);
 for(const locale of ['ru','en']){await language(landscapePage,locale,true);await landscapePage.locator('#language').tap();assert.equal(await landscapePage.locator('#languages button').count(),2);assert.equal(await landscapePage.locator(`[data-locale="${locale}"]`).getAttribute('aria-pressed'),'true');assert.equal(await landscapePage.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);await landscapePage.screenshot({path:`/tmp/ghost-lift-landscape-${locale}.png`,fullPage:true});await landscapePage.locator('#language').tap()}
 await move(landscapePage,1,true);assert.equal((await state(landscapePage)).score,1);await landscape.close();
 const blocked=await browser.newContext();await blocked.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw Error('storage unavailable')}})});const page=await blocked.newPage();await page.goto(base);await language(page,'ru');assert.equal(await page.locator('html').getAttribute('lang'),'ru');await blocked.close();
 assert.deepEqual(errors,[]);console.log('PASS: desktop/mobile movement, delivery, conflict/recovery, timer, 3 restarts, locale catalogs/default/persistence/state/storage/layout; no page errors');
}finally{await browser.close();await new Promise(resolve=>server.close(resolve))}
