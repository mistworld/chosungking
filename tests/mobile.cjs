// Run with Playwright installed. No production connections or accounts are used.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch(process.env.CHANNEL ? {channel:process.env.CHANNEL} : {});
  try {
    for (const mode of ['turn','time']) {
      const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:740}});
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(5000);
      const room = {id:'test',title:'초성킹 한판',roomNumber:1,gameMode:mode,hostId:'p0',
        players:['현희','노트북','초성왕','가나다'].map((name,i)=>({id:'p'+i,name})),
        gameStarted:false,playerCount:4,playerLives:{p0:1,p1:2,p2:1,p3:1},scores:{p1:123456},roundNumber:0};
      await page.route('**/*',route=>{
        const u = new URL(route.request().url());
        if(u.host==='local.test' && ['/','/phone-room.css','/phone-room.js','/share.js'].includes(u.pathname))
          return route.fulfill({path:path.join(__dirname,'../public',u.pathname==='/'?'index.html':u.pathname.slice(1))});
        if(u.pathname==='/api/join-room'){
          const {playerId,playerName}=route.request().postDataJSON();
          room.players.push({id:playerId,name:playerName});
          room.playerLives[playerId]=1;
        }
        return route.fulfill({json:u.pathname==='/api/rooms'?[room]:u.pathname==='/api/join-room'?{success:true,roomData:room}:room});
      });
      await page.goto('https://local.test/');
      await page.evaluate(()=>localStorage.setItem('playerName','여덟글자닉네임임'));
      await page.click('.mode-start-btn.together');
      await page.click('.mp-join-btn');
      await page.waitForSelector('.phone-room [data-self]');
      await page.click('#phoneBar button');
      await page.waitForSelector('#phoneChat input');
      await page.click('#phoneBar button');
      const now=Date.now();
      Object.assign(room,{gameStarted:true,roundNumber:1,startTime:now,turnStartTime:now,
        currentTurnPlayerId:room.players[4].id,usedWords:[],consonants:Array.from('ㄱㄴㄸㅍㄱㄹ',char=>({char}))});
      await page.evaluate(data=>{
        multiplayerState.lastRoomData=data;
        joinActiveGame(data);
        if(data.gameMode==='turn') startTurnModeTimer(data);
      },room);
      for(const [width,height] of [[320,305],[360,340],[390,844],[430,932],[384,453],[375,298]]){
        await page.setViewportSize({width,height});
        await page.waitForTimeout(140);
        const result=await page.evaluate(()=>{
          const players=[...document.querySelectorAll('[data-nick]')];
          const letters=[...document.querySelectorAll('.consonant')];
          const timer=document.querySelector(document.body.classList.contains('turn-mode')?
            (document.body.classList.contains('phone-short')?'#phoneBar output':'#turnModeTimer'):'#timer');
          const bad=[...players,...letters,timer,document.querySelector('#wordInput'),document.querySelector('.submit-btn')].filter(el=>{
            const r=el.getBoundingClientRect();
            return r.width<=0 || r.height<10 || r.top<0 || r.bottom>innerHeight+1 || r.left<0 ||
              r.right>innerWidth+1 || el.scrollWidth>el.clientWidth+3;
          });
          return [players.length,letters.length,bad.map(el=>el.className),players.some(el=>el.dataset.nick==='여덟글자닉네임임')];
        });
        assert.deepEqual(result,[5,6,[],true],mode+' '+width+'x'+height+' '+JSON.stringify(result));
      }
      room.endTime=Date.now();
      const me=room.players.at(-1).id;
      room.turnCount={[me]:11};
      room.scores[me]=320;
      await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>window.shared=data}));
      await page.evaluate(data=>showFinalResults(data),room);
      await page.waitForSelector('.phone-results .mp-result-content');
      assert.equal(await page.isVisible('#chatContainer'),false);
      await page.click('.share-score');
      const shared=await page.evaluate(()=>window.shared);
      assert.equal(shared.url,'https://www.chosungking.com/');
      assert.ok(shared.text.includes(mode==='turn'?'11개':'320점'));
      assert.ok(!shared.text.includes('현희'));
      assert.equal(await page.getAttribute('.mp-result-banner a','href'),'https://smartstore.naver.com/gemfarm');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS mobile lobby, chat, 5 players, 6 viewport sizes and results:',mode);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
