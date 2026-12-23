// Run with Playwright installed. No production connections or accounts are used.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch(process.env.CHANNEL ? {channel:process.env.CHANNEL} : {});
  try {
    for (const mode of ['time','turn']) {
      const page = await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:360,height:740}});
      const errors=[],sent=[];
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(5000);
      const room = {id:'test',title:'초성킹 한판',roomNumber:1,gameMode:mode,hostId:'p0',
        players:['현희','노트북','초성왕'].map((name,i)=>({id:'p'+i,name})),
        gameStarted:false,playerCount:3,playerLives:{p0:1,p1:2,p2:1},scores:{p1:123456},roundNumber:0};
      await page.route('**/*',route=>{
        const u = new URL(route.request().url());
        if(u.host==='local.test' && ['/','/phone-room.css','/phone-room.js','/share.js'].includes(u.pathname))
          return route.fulfill({path:path.join(__dirname,'../public',u.pathname==='/'?'index.html':u.pathname.slice(1))});
        if(u.pathname==='/api/chat' && route.request().method()==='POST') sent.push(route.request().postDataJSON().message);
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
      await page.waitForSelector('.mp-join-btn');
      room.playerCount=4;
      await page.evaluate(()=>showRoomList());
      assert.equal(await page.isDisabled('.mp-join-btn'),true);
      assert.match(await page.innerText('.mp-room-status'),/4\/4명/);
      room.playerCount=3;
      await page.evaluate(()=>showRoomList());
      await page.click('.mp-join-btn');
      await page.waitForSelector('.phone-room [data-self]');
      assert.match(await page.innerText('#phoneLobby'),/4 \/ 4명/);
      const rules=page.locator(mode==='turn'?'.room-turn':'.room-time');
      assert.ok(await rules.isVisible());
      for (const [width,height] of [[320,568],[360,740],[430,932]]) {
        await page.setViewportSize({width,height});
        await page.waitForTimeout(120);
        if(process.env.SHOTS) await page.screenshot({path:'../lobby-'+mode+width+'.png'});
        const exit=await page.locator('#gameModeButtons button:visible').last().boundingBox();
        assert.ok(exit && exit.y+exit.height<=height,JSON.stringify({exit,width,height}));
      }
      await page.setViewportSize({width:360,height:740});
      await page.click('#phoneBar button[aria-expanded]');
      await page.waitForSelector('#phoneChat input');
      await page.click('#phoneBar button[aria-expanded]');
      const now=Date.now();
      Object.assign(room,{gameStarted:true,roundNumber:1,startTime:now,turnStartTime:now,
        currentTurnPlayerId:room.players[3].id,usedWords:[],consonants:Array.from('ㄱㄴㄸㅍㄱㄹ',char=>({char,isSpecial:['ㄸ','ㅍ'].includes(char)}))});
      await page.evaluate(data=>{
        multiplayerState.lastRoomData=data;
        joinActiveGame(data);
        if(data.gameMode==='turn') startTurnModeTimer(data);
      },room);
      if(mode==='time'){
        const others=room.players.splice(0,3);
        await page.setViewportSize({width:320,height:220});
        await page.evaluate(data=>{
          updateScoreboard({...data,players:data.players.slice(-1)});
          updateDefinition('단어를 입력하면 뜻이 표시됩니다');
        },room);
        await page.waitForSelector('#timedIntro.visible');
        if(process.env.CHAT_SHOTS) await page.screenshot({path:'../intro220.png'});
        room.players.unshift(...others);
        await page.evaluate(data=>updateScoreboard(data),room);
        await page.waitForSelector('#timedIntro',{state:'hidden'});
      }
      for(const [width,height] of [[320,305],[360,340],[390,844],[430,932],[384,453],[375,298]]){
        await page.setViewportSize({width,height});
        await page.waitForTimeout(140);
        const result=await page.evaluate(()=>{
          const players=[...document.querySelectorAll('[data-nick]')];
          const letters=[...document.querySelectorAll('.consonant')];
          const timer=document.querySelector(document.body.classList.contains('turn-mode')?
            '#phoneBar output':'#timer');
          const bad=[...players,...letters,timer,document.querySelector('#wordInput'),document.querySelector('.submit-btn')].filter(el=>{
            const r=el.getBoundingClientRect();
            return r.width<=0 || r.height<10 || r.top<0 || r.bottom>innerHeight+1 || r.left<0 ||
              r.right>innerWidth+1 || el.scrollWidth>el.clientWidth+3;
          });
          return [players.length,letters.length,bad.map(el=>el.className),players.some(el=>el.dataset.nick==='여덟글자닉네임임')];
        });
        assert.deepEqual(result,[4,6,[],true],mode+' '+width+'x'+height+' '+JSON.stringify(result));
      }
      await page.setViewportSize({width:360,height:740});
      for(const height of [320,280,245,220,410,480]){
        await page.evaluate(h=>{
          const v=visualViewport;
          Object.defineProperties(v,{offsetTop:{value:42,configurable:true},height:{value:h,configurable:true}});
          v.dispatchEvent(new Event('resize'));
        },height);
        await page.waitForTimeout(180);
        const clipped=await page.evaluate(()=>[...document.querySelectorAll('[data-nick],.consonant,#wordInput,.submit-btn,body.turn-mode #phoneBar output,body:not(.turn-mode) #timer')].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.top<41 || r.bottom>43+visualViewport.height || !r.height;
        }).map(el=>el.id||el.className));
        assert.deepEqual(clipped,[],mode+' keyboard '+height+' '+clipped);
        if(mode==='time'){
          const gap=await page.evaluate(()=>visualViewport.offsetTop+visualViewport.height-document.querySelector('#wordInput').getBoundingClientRect().bottom);
          assert.ok(Math.abs(gap-7)<1,'gap '+gap);
          await page.evaluate(()=>{
            updateDefinition('바다에 사는 몸집이 큰 포유류.');
            document.querySelector('#definitionText').dataset.answer='고래';
            document.querySelector('#definitionText').dataset.points='+10점';
          });
          if(process.env.CHAT_SHOTS) await page.screenshot({path:'../timeMeaning'+height+'.png',clip:{x:0,y:42,width:360,height}});
        }
        if(mode==='turn'){
          await page.evaluate(()=>{
            showTurnAnswer('기러기','노트북',1,'오릿과의 큰 새. 가을에 우리나라에 온다.');
          });
          const bounds=await page.evaluate(()=>{
            const box=sel=>document.querySelector(sel).getBoundingClientRect();
            const tiles=box('#consonants'),ans=box('#turnAnswer'),input=box('#wordInput');
            return [ans.top>=tiles.bottom-1,ans.bottom<=input.top+1,Math.abs(visualViewport.offsetTop+visualViewport.height-input.bottom-7)<1];
          });
          assert.ok(bounds.every(Boolean),'turn '+height+' '+bounds);
        }
        await page.evaluate(()=>addChatMessage('노트북','이거 보여? ㅋㅋㅋ 긴 메시지도 확인해볼게!'));
        await page.waitForSelector('#phoneBar .unread');
        const capture=async name=>{
          if(process.env.CHAT_SHOTS) await page.screenshot({path:'../'+mode+name+height+'.png',clip:{x:0,y:42,width:360,height}});
        };
        await capture('Preview');
        if(mode==='time') assert.ok(await page.evaluate(()=>{
          const d=document.querySelector('#definitionText').getBoundingClientRect();
          return d.height>=18 && d.top>=document.querySelector('#consonants').getBoundingClientRect().bottom-1 &&
            d.bottom<=document.querySelector('#wordInput').getBoundingClientRect().top+1 && !document.querySelector('#phonePreview');
        }), 'meaning '+height);
        assert.equal(await page.isVisible('#phonePreview'),false);
        await page.click('#phoneBar button[aria-expanded]');
        await page.waitForSelector('#phoneDock input');
        await page.fill('#phoneDock input','나도 보여!');
        await page.evaluate(()=>addChatMessage('노트북','시간 얼마 안 남았어 ㅋㅋ'));
        await capture('Chat');
        const layout=await page.evaluate(mode=>{
          const box=sel=>document.querySelector(sel).getBoundingClientRect();
          const tiles=box('#consonants'),clock=box(mode==='time'?'#timer':'#phoneBar output');
          const messages=box('#chatMessages'),field=box('#phoneChat input');
          return [clock.top>=41,clock.height>10,tiles.height>30,messages.bottom<=tiles.top+1,
            messages.height>=20,messages.bottom<=field.top+1,field.bottom<=43+visualViewport.height,
            document.activeElement===document.querySelector('#phoneChat input')];
        },mode);
        assert.ok(layout.every(Boolean),mode+' '+height+' '+layout);
        await page.evaluate(()=>addChatMessage('노트북','<b>테스트</b>'));
        assert.equal(await page.locator('#chatMessages b').count(),0);
        const count=sent.length;
        await page.press('#phoneDock input','Enter');
        await page.waitForTimeout(130);
        assert.deepEqual(sent.slice(count),['나도 보여!']);
        await page.click('#phoneBar button[aria-expanded]');
        await page.waitForSelector('#wordInput');
        await page.evaluate(()=>addChatMessage(multiplayerState.playerName,'내 말'));
        assert.equal(await page.isVisible('#phonePreview'),false);
      }
      await page.evaluate(()=>{
        delete visualViewport.height;
        delete visualViewport.offsetTop;
        visualViewport.dispatchEvent(new Event('resize'));
      });
      {
        await page.click('#timedSettings');
        if(process.env.CHAT_SHOTS) await page.screenshot({path:'../sound.png'});
        for(const id of ['modalBgmBtn','modalSfxBtn','modalTypingBtn']){
          const sel='#'+id, before=await page.innerText(sel);
          await page.click(sel);
          assert.notEqual(await page.innerText(sel),before);
          await page.click(sel);
        }
        await page.click('#settingsModal .close');
      }
      if(mode==='turn'){
        await page.setViewportSize({width:320,height:220});
        await page.evaluate(data=>{
          data.currentTurnPlayerId=data.players[1].id;
          data.turnStartTime=Date.now()-3250;
          data.turnCount={[data.currentTurnPlayerId]:2};
          multiplayerState.lastRoomData=data;
          updateScoreboard(data);
          startTurnModeTimer(data);
        },room);
        await page.waitForSelector('#phoneBar:not(.my-turn) output.urgent');
        assert.equal(await page.locator('#phoneBar output').evaluate(el=>getComputedStyle(el).color),'rgb(255, 184, 95)');
        if(process.env.CHAT_SHOTS) await page.screenshot({path:'../opponent.png'});
      }
      room.endTime=Date.now();
      const me=room.players.at(-1).id;
      room.turnCount={[me]:11};
      room.scores[me]=320;
      await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:async data=>window.shared=data}));
      await page.evaluate(data=>showFinalResults(data),room);
      await page.waitForSelector('.phone-results .mp-result-content');
      assert.equal(await page.isVisible('#chatContainer'),false);
      await page.evaluate(()=>addChatMessage('노트북','한판 더?'));
      await page.click('#phonePreview');
      await page.waitForSelector('#phoneChat input');
      await page.click('#phoneBar button[aria-expanded]');
      await page.click('.share-score');
      const shared=await page.evaluate(()=>window.shared);
      assert.equal(shared.url,'https://www.chosungking.com/');
      assert.ok(shared.text.includes(mode==='turn'?'11개':'320점'));
      assert.ok(!shared.text.includes('현희'));
      assert.equal(await page.getAttribute('.mp-result-banner a','href'),'https://smartstore.naver.com/gemfarm');
      assert.deepEqual(errors,[]);
      await page.close();
      console.log('PASS mobile lobby, chat, 4 players, 6 viewport sizes and results:',mode);
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
