const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({channel:process.env.CHANNEL||'msedge'});
 try{
 const p=await b.newPage();
 await p.route('**/*',r=>{
  const u=new URL(r.request().url());
  if(u.host!=='local.test')return r.abort();
  const file=path.join(__dirname,'../public',decodeURIComponent(u.pathname==='/'?'index.html':u.pathname));
  return fs.existsSync(file)?r.fulfill({path:file}):r.abort();
 });
 for(const width of [1216,1280,1366,1920]){
 await p.setViewportSize({width,height:Math.round(width*9/16)});
 await p.goto('https://local.test/');
 await p.click('.mode-start-btn.solo');
 await p.waitForFunction(()=>decoded.has('10.mp3') && decoded.has('turn-tap.wav') && ctx.state==='running',null,{timeout:5000});
 const stable=await p.evaluate(()=>{
    const input=document.getElementById('wordInput');
    input.focus();
    const {x,y}=input.getBoundingClientRect();
    for(const word of ['ㅂ','바','반','반ㅅ','반사','','ㅅ','사','사병','']){
       input.value=word;
       const rect=input.getBoundingClientRect();
       if(rect.x!==x||rect.y!==y||document.activeElement!==input||
          getComputedStyle(input).textAlign!=='left'||getComputedStyle(input,'::placeholder').opacity!=='0')return false;
    }
    const played=[];
    const original=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
        played.push(this.buffer===decoded.get('10.mp3')?'10.mp3':'other');
        return original.apply(this,args);
    };
    gameState.sfxEnabled=true;
    playScoreSound(10);
    gameState.sfxEnabled=false;
    playScoreSound(10);
    AudioBufferSourceNode.prototype.start=original;
    return played;
 });
 assert.deepEqual(stable,['10.mp3']);
 const result=await p.evaluate(()=>{
 const input=document.getElementById('wordInput');
 const top=()=>input.getBoundingClientRect().top;
 const start=top(), list=[];
 for(const [word,n] of [['수리',10],['신용장',100],['우리나라사람',500]]){
 updateEmoji('🤩','대박 사건!',n,word);
 const pop=document.querySelector('.answer-pop');
 const box=pop.getBoundingClientRect();
 list.push([pop.textContent,top()-start,box.width,box.top,box.bottom]);
 }
 updateEmoji('😓','이미 사용한 단어예요',0);
 return [list,!!document.querySelector('.answer-pop')];
 });
 console.log(width,result);
 assert(!result[1]);
 for(const [word,move,w,t,bottom] of result[0]){
 assert(w>0&&t>0&&bottom<width*9/16&&Math.abs(move)<1,word);
 }
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
