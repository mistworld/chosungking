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
 for(const width of [1280,1366,1920]){
 await p.setViewportSize({width,height:Math.round(width*9/16)});
 await p.goto('https://local.test/');
 await p.click('.mode-start-btn.solo');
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
