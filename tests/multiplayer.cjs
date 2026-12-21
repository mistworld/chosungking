const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('path').join(__dirname,'../public/index.html'),'utf8');
const source=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const blank=()=>{}, listeners={}, elements={}, jobs=[],sounds=[],played=[],sent=[];
const element=()=>({children:[],dataset:{},value:'',style:{setProperty:blank},classList:{add:blank,remove:blank,toggle:blank,contains:()=>false},focus:blank,addEventListener:blank,setAttribute:blank,appendChild:blank,querySelector:()=>null,querySelectorAll:()=>[],getBoundingClientRect:()=>({height:100})});
let modals=0,now=10000,ok=true,db={};
const document={...element(),documentElement:element(),body:{...element(),appendChild(el){if(el.className==='mp-result-modal')modals++}},getElementById:id=>elements[id]??=element(),createElement:element,querySelector:x=>x==='.mp-result-modal'&&modals?{}:null};
const jobsAdd=(fn,ms)=>{let j={fn,ms};jobs.push(j);return j};
const c=vm.createContext({document,console:{log:blank,warn:blank,error:console.error},navigator:{userAgent:'test'},innerWidth:1550,innerHeight:900,location:{hostname:'localhost',search:''},screen:{width:1550,height:900},addEventListener:(k,fn)=>listeners[k]=fn,removeEventListener:blank,localStorage:{getItem:()=>null,setItem:blank},sessionStorage:{getItem:()=>null,setItem:blank},matchMedia:()=>({matches:false,addEventListener:blank}),Date:class extends Date{static now(){return now}},setInterval:jobsAdd,setTimeout:jobsAdd,clearInterval:j=>{if(j)j.off=true},clearTimeout:j=>{if(j)j.off=true},AbortController,AbortSignal,URLSearchParams,URL,performance,requestAnimationFrame:blank,
Audio:class{constructor(f){this.src=f;this.paused=true}load(){}pause(){this.paused=true}play(){this.paused=false;played.push(this.src);return Promise.resolve()}},
fetch:async(url,init)=>{if(init?.body)sent.push(JSON.parse(init.body));return {ok,json:async()=>db}},
});
c.window=c;c.globalThis=c;
const run=s=>vm.runInContext(s,c,{filename:'chosungking.js'});
run(source);run('const savedScoreboard=updateScoreboard');
async function main(){
run("Object.assign(multiplayerState,{gameMode:'turn',roomId:'test',playerId:'me',currentRound:1,isMultiplayer:true});Object.assign(gameState,{bgmEnabled:true,sfxEnabled:true,gameRunning:true});");
run("playBGM();fadeOutBGM();");const fade=jobs.at(-1);run('playBGM()');fade.fn();assert.ok(run('bgmAudio.volume>0&&!bgmAudio.paused'));assert.equal(played.at(-1),'turn_background.mp3');
console.log('PASS BGM after fade/restart');
c.events=sounds;run("playSfxFile=(file)=>events.push(file);resetTurnEvents({usedWords:[],playerLives:{me:1,other:2}})");
let words=[];
for(let i=1;i<=145;i++){
  let word='가'+String.fromCodePoint(44032+i);
  words.push(word);c.room={usedWords:words.slice(-100),playerLives:{me:1,other:2}};
  if(i%2)run('myWord=room.usedWords.at(-1)');
  run('turnEvents(room);turnEvents(room)');
}
assert.equal(sounds.length,72);
run("room.playerLives.other=1;turnEvents(room);turnEvents(room);room.eliminatedPlayers=['other'];turnEvents(room);turnEvents(room)");
assert.deepEqual(sounds.slice(-2),['life-spent.wav','turndeath.mp3']);
console.log('PASS 145 words / 100 visible, 72 opponent cues, no repeated events');
run("resetTurnEvents({playerLives:{me:0,other:0}});room={playerLives:{me:0,other:3},usedWords:['가나다라']};turnEvents(room);turnEvents(room);room.playerLives.me=1;turnEvents(room);turnEvents(room);room.playerLives.me=0;turnEvents(room);room.playerLives.me=-1;turnEvents(room);turnEvents(room)");
assert.deepEqual(sounds.slice(-4),['life-rival.wav','life-up.wav','life-spent.wav','turndeath.mp3']);
console.log('PASS distinct rewards, spend and final elimination, no duplicates');
const starts=[];
c.ctxTest={state:'running',currentTime:3,createGain:()=>({connect:blank,gain:{setValueAtTime:blank,exponentialRampToValueAtTime:blank}}),createBufferSource:()=>{let rec={};starts.push(rec);return{connect:blank,frequency:{},start:t=>rec.start=t,stop:()=>rec.cancelled=true}}};
run("ctx=ctxTest;decoded.set('turn_seconds.mp3',{});multiplayerState.lastRoomData={};startTurnModeTimer({turnStartTime:10000,currentTurnPlayerId:'me'})");
const timer=jobs.at(-1);assert.deepEqual(starts.map(r=>r.start),[6,7]);
now=13000;timer.fn();assert.equal(elements.turnModeTimer.textContent,2);
now=14000;timer.fn();assert.equal(elements.turnModeTimer.textContent,1);
run("startTurnModeTimer({turnStartTime:15000,currentTurnPlayerId:'other'})");
assert.equal(starts.length,4);assert.ok(starts.slice(0,2).every(r=>r.cancelled));assert.equal(run("cuePlan.volume"),.4);
run("decoded.delete('turn_seconds.mp3');startTurnModeTimer({turnStartTime:15000,currentTurnPlayerId:'me'})");
const backup=jobs.at(-1);for(now of [18000,19000,19500,20000,20100])backup.fn();
assert.equal(sounds.filter(x=>x==='turn_seconds.mp3').length,2);
assert.equal(sent.filter(x=>x.action==='turn_timeout').length,1);
sent.length=0;
now=30000;
run("resetTurnEvents({});startTurnModeTimer({turnStartTime:30000,currentTurnPlayerId:'me',isFirstTurn:true})");
for(const duration of [10,5]){
 const tick=jobs.at(-1),start=now;
 for(let i=0;i<duration;i++){
  for(const ms of [0,999]){now=start+i*1000+ms;tick.fn();assert.equal(elements.turnModeTimer.textContent,duration-i)}
 }
 assert.equal(sent.length,0);
 now=start+duration*1000;tick.fn();tick.fn();assert.equal(elements.turnModeTimer.textContent,0);
 assert.deepEqual(sent.map(x=>x.action),['turn_timeout']);sent.length=0;
 run("startTurnModeTimer({turnStartTime:Date.now(),currentTurnPlayerId:'me',isFirstTurn:true})");
}
await new Promise(setImmediate);
now=50000;
run("startTurnModeTimer({turnStartTime:45000,currentTurnPlayerId:'me'})");
await new Promise(setImmediate);
run("const sameTurn={turnStartTime:45000,currentTurnPlayerId:'me',gameStarted:true};retryExpiredTurn(sameTurn,50000);retryExpiredTurn({...sameTurn,turnStartTime:50001},51400);retryExpiredTurn({...sameTurn,endTime:50001},51400)");
assert.equal(sent.length,1);
run("retryExpiredTurn(sameTurn,51400);retryExpiredTurn(sameTurn,53000)");
assert.equal(sent.length,2);sent.length=0;
console.log('PASS only retry unchanged turn after fresh confirmation');
console.log('PASS 10s then 5s, each digit 1s, one timeout at zero');
console.log('PASS scheduled 2s/1s, turn cancellation, fallback ticks');
run("Object.assign(multiplayerState,{gameMode:'time'});resetScoreQueue();gameState.usedWords=['화장실'];gameState.score=4630");
await run('flushScore()');run('resetScoreQueue();gameState.score=100;scheduleTimeScoreSync()');await jobs.at(-1).fn();
assert.deepEqual(sent.map(x=>x.score),[4630,100]);
run('gameState.score=200');ok=false;await run('flushScore()');ok=true;await jobs.at(-1).fn();
assert.deepEqual(sent.map(x=>x.score),[4630,100,200,200]);
console.log('PASS round 2 lower score and failed request retry');
db={gameMode:'time',roundNumber:1,endTime:20000,scores:{me:200},players:[{id:'me',name:'개발자'}],playerWords:{me:[{word:'화장실',score:100}]}};
c.db=db;run('updateScoreboard=()=>{};stopTickSound=()=>{};gameState.sfxEnabled=false');
await run('Promise.all([showFinalResults(db),showFinalResults(db)])');
assert.equal(modals,1);
let input=document.getElementById('modalChatInput');input.value='안녕';await run('Promise.all([sendModalChatMessage(),sendModalChatMessage()])');assert.equal(sent.filter(x=>x.message).length,1);
console.log('PASS simultaneous results open once and chat sends once');
run("gameState.sfxEnabled=true;gameState.gameRunning=true;gameState.isMobile=false;gameState.currentConsonants=['ㅎ','ㅈ','ㅅ','ㅊ','ㅂ','ㄷ'].map(char=>({char}));gameState.score=0;gameState.usedWords=[];gameState.wordDefinitions={};resetScoreQueue()");
db={valid:true,definitions:[{definition:'설명'}]};
const wordInput=document.getElementById('wordInput');wordInput.value='화장실';
await run('Promise.all([checkWord(),checkWord()])');
assert.equal(run('gameState.score'),100);assert.equal(run('gameState.usedWords.length'),1);
await run('flushScore()');assert.equal(sent.at(-1).words[0].word,'화장실');
console.log('PASS real checkWord async validation, double Enter ignored, first correct word synced');
wordInput.value='학생';await run('(async()=>{const p=checkWord();gameGeneration++;await p})()');assert.equal(run('gameState.score'),100);
console.log('PASS stale validation ignored');
run("multiplayerState.gameMode='turn';gameState.sfxEnabled=true;ctx=ctxTest;decoded.set('turn_seconds.mp3',{});startTurnModeTimer({turnStartTime:Date.now(),currentTurnPlayerId:'me'});toggleSFX()");
assert.ok(starts.slice(-2).every(s=>s.cancelled===true));
const nStart=starts.length;run('toggleSFX()');assert.equal(starts.length,nStart+2);assert.ok(starts.slice(-2).every(s=>!s.cancelled));
run('cancelCues()');assert.ok(starts.slice(-2).every(s=>s.cancelled===true));
console.log('PASS SFX off/on rearming and cancellation');
modals=0; c.fetch=async(url,init)=>{
  if(url.includes('validate-word'))return {ok:true,json:async()=>({valid:true})};
  if(url.includes('/chat'))return {ok:true,json:async()=>[]};
  if(init?.body){
    const update=JSON.parse(init.body);
    if('score' in update){
      db.scores[update.playerId]=update.score;
      db.playerWords[update.playerId]=update.words;
    }
  }
  return {ok:true,json:async()=>structuredClone(db)};
};
run('ctx=null;gameState.sfxEnabled=false;gameState.bgmEnabled=false;updateScoreboard=savedScoreboard;');
db={players:[{id:'other',name:'노트북'},{id:'me',name:'개발자'}],gameStarted:true,consonants:[...'ㅎㅈㅅㅊㅂㄷ'].map(char=>({char})),gameMode:'time',scores:{},playerWords:{},startTime:now,roundNumber:2};
c.db=db;run('joinActiveGame(db)');
const postAnswer=async word=>{wordInput.value=word;await run('checkWord()'); await run('flushScore()');};
await postAnswer('화장실');await postAnswer('학생증');
assert.equal(db.scores.me,200);
let oldPoll=run('multiplayerState.pollingInterval.fn');
await oldPoll();
assert.match(elements.playerSlotsLeft.innerHTML,/200점/);
db.startTime=++now;db.roundNumber=3;db.scores={other:10};db.playerWords={other:[{word:'화재',score:10}]};
await oldPoll();
assert.equal(run('gameState.score'),0);
await postAnswer('화장실');
const poll=run('multiplayerState.pollingInterval.fn');
await poll();
assert.equal(db.scores.me,100);
assert.match(elements.playerSlotsLeft.innerHTML,/100점/);
assert.match(elements.playerSlotsLeft.innerHTML,/단어 1개/);
assert.match(elements.playerSlotsLeft.innerHTML,/10점/);
const originalFetch=c.fetch;
let release;
c.fetch=()=>new Promise(resolve=>{release=resolve});
const late=poll();c.fetch=originalFetch;
await postAnswer('학생증');await poll();
release({ok:true,json:async()=>({...db,scores:{me:0}})});await late;
assert.match(elements.playerSlotsLeft.innerHTML,/200점/);
console.log('PASS 2-player time rematch scoreboard, late response discarded');
const rules=run('JSON.stringify(calculateScore("화장실",getChosung("화장실")))');
assert.equal(JSON.parse(rules).total,100);
run('resetTurnEvents({usedWords:["가방"]});gameState.sfxEnabled=true;myWord="바다"');
const before=sounds.length;
run('turnEvents({usedWords:["가방","바다","화장실"]});turnEvents({usedWords:["가방","바다","화장실"]})');
assert.equal(sounds.length,before+1);
console.log('PASS rapid opponent reply coalesced with own answer');
}
main().catch(e=>{console.error(e);process.exitCode=1});
