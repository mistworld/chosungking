const assert=require('node:assert/strict');
const patch=require('../scripts/room-cap.cjs');
const source=patch(require('node:fs').readFileSync(process.argv[2],'utf8'));
(async()=>{
  Error.stackTraceLimit=0;
  const {default:worker,GameStateRoom}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
  for(const gameMode of ['time','turn']){
    let room={id:'abc',players:['a','b','c'].map(id=>({id,name:id})),gameMode,gameStarted:false};
    let queue=Promise.resolve(),gate;
    const env={
      ROOM_LIST:{get:async()=>structuredClone(room),put:async(_,json)=>{await new Promise(r=>setTimeout(r,15));room=JSON.parse(json)}},
      GAME_STATE:{idFromName:key=>key,get:key=>{
        if(key==='abc') return {fetch:async()=>Response.json(room)};
        assert.equal(key,'admission:abc');
        return gate??=new GameStateRoom({blockConcurrencyWhile:fn=>queue=queue.then(fn)},env);
      }}
    };
    const join=async id=>(await worker.fetch(new Request('https://test/api/join-room',{method:'POST',body:JSON.stringify({roomId:'abc',playerId:id,playerName:id})}),env,{})).json();
    const results=await Promise.all([join('d'),join('e')]);
    assert.equal(results.filter(r=>r.success).length,1);
    assert.equal(results.filter(r=>r.error==='Room is full').length,1);
    assert.equal(room.players.length,4);
    assert.equal(room.maxPlayers,4);
    assert.ok((await join('a')).success);
    assert.equal(room.players.length,4);
    console.log('PASS',gameMode);
  }
})().catch(e=>{console.error(e.message.slice(0,150));process.exitCode=1});
