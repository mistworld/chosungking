const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),{chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch(process.env.CHANNEL?{channel:process.env.CHANNEL}:{});
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:340}});
  await page.route('**/*',r=>{
    const u=new URL(r.request().url());
    if(u.host!=='local.test')return r.abort();
    const file=path.join(__dirname,'../public',decodeURIComponent(u.pathname==='/'?'index.html':u.pathname));
    return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
  });
  await page.goto('https://local.test/');
  await page.click('.mode-start-btn.solo');
  await page.waitForFunction(()=>decoded.has('typing.mp3') && ctx.state==='running',null,{timeout:5000});
  const result=await page.evaluate(()=>{
    let time, starts=[];
    const original=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer===decoded.get('typing.mp3'))starts.push({offset:args[1],elapsed:performance.now()-time});
      return original.apply(this,args);
    };
    const input=document.getElementById('wordInput');
    function fire(){
      time=performance.now();
      input.dispatchEvent(new InputEvent('input',{data:'가',bubbles:true}));
    }
    fire(); fire();
    gameState.typingEnabled=false;
    lastTypingSoundAt=0;
    fire();
    return starts;
  });
  assert.equal(result.length,1);
  assert.equal(result[0].offset,0.009);
  console.log('PASS typing onset, rapid input suppression and mute',result);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
