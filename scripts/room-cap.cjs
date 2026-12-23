const fs = require('node:fs');
// Patch a private export of the API worker. Do not check the export into git.
function patch(source) {
  let s = source.replaceAll('\r\n','\n');
  function change(from, to, count=1) {
    if (s.split(from).length!==count+1) throw Error('Unexpected worker revision: '+from);
    s=s.replaceAll(from,to);
  }
  change('roomData.maxPlayers || 5','4',3);
  change('maxPlayers: 5','maxPlayers: 4');
  change('roomData.players.length >= 5','roomData.players.length >= 4');
  change('  if (!roomData.players.find((p) => p.id === playerId) && roomData.players.length >= 4)', '  roomData.maxPlayers = 4;\n  if (!roomData.players.find((p) => p.id === playerId) && roomData.players.length >= 4)');
  change('      return handleJoinRoom(request, env);',`      const {roomId} = await request.clone().json();
      if (!roomId) return jsonResponse({error:"Missing parameters"},400);
      // Separate instance: reconnects may call the gameplay object.
      const gate = env.GAME_STATE.get(env.GAME_STATE.idFromName("admission:"+roomId));
      return gate.fetch(new Request("https://internal/admit",request));`);
  change('  async fetch(request) {',`  async fetch(request) {
    if (request.method === "POST" && new URL(request.url).pathname === "/admit") {
      return this.state.blockConcurrencyWhile(async () => {
        try { return await handleJoinRoom(request,this.env); }
        catch { return jsonResponse({error:"Admission unavailable"},503); }
      });
    }`);
  return s;
}
module.exports=patch;
if(require.main===module) fs.writeFileSync(process.argv[3],patch(fs.readFileSync(process.argv[2],"utf8")),{flag:"wx"});
