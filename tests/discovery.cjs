const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
const b=await chromium.launch(process.env.CHANNEL?{channel:process.env.CHANNEL}:{});
try{
for(const [width,height] of [[320,568],[390,844],[1366,768]]){
const p=await b.newPage({isMobile:width<500,hasTouch:width<500,viewport:{width,height}});
p.setDefaultTimeout(3500);
let errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.route('**/*',r=>{
const u=new URL(r.request().url());
if(u.host!=='local.test')return r.abort();
const file=path.join(__dirname,'../public',u.pathname,u.pathname.endsWith('/')?'index.html':'');
return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
});
await p.addInitScript(()=>Object.defineProperty(navigator,'share',{value:async data=>window.shared=data}));
await p.goto('https://local.test/');
const shot=async name=>{if(process.env.SHOTS)await p.screenshot({path:'../'+name+width+'.png'})};
await p.waitForSelector('.more-play a');
await shot('homeNew');
for(const a of await p.locator('.more-play a,.mode-start-btn').all()){
const r=await a.boundingBox();assert.ok(r&&r.y>=0&&r.y+r.height<=height+1,JSON.stringify(r));assert.ok(await a.evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))}));await a.click({trial:true})
}
await p.click('a[href="/guide/"]');await p.waitForSelector('table');
assert.equal(await p.locator('a[href="/daily/"]').count(),0);
assert.equal(await p.locator('h2').count(),2);
await shot('guide');
await p.click('.cta');await p.waitForSelector('.more-play a');await p.evaluate(()=>{gameState.usedWords=['고래'];gameState.score=10;showGameEndScreen()});
await p.click('[onclick="copyGameResult()"]');assert.ok((await p.evaluate(()=>window.shared.text)).includes('10점'));
assert.deepEqual(errors,[]);console.log('PASS home, guide, share and solo',width);await p.close()
}
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
