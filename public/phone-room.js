// Keep the existing game, scoring, word input and chat transport.
(() => {
  const $ = id => document.getElementById(id);
  const small = matchMedia('(max-width:768px), (pointer:coarse) and (max-height:540px)');
  const slots = $('playerSlotsLeft'), game = $('gameScreen'), chat = $('chatContainer');
  const bar = document.createElement('div');
  bar.id = 'phoneBar';
  bar.innerHTML = '<strong></strong><button type="button" aria-expanded="false" aria-controls="chatContainer">채팅</button>';
  document.body.append(bar);
  const info=$('timeModeInfo');
  const gear=document.createElement('button');
  gear.id='timedSettings';
  gear.type='button';
  gear.setAttribute('aria-label','소리 설정');
  gear.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M10 2h4l.7 2.6 2 .9 2.4-1.2 2.2 3.6-2 2v4.2l2 2-2.2 3.6-2.4-1.2-2 .9L14 22h-4l-.7-2.6-2-.9-2.4 1.2-2.2-3.6 2-2V9.9l-2-2 2.2-3.6 2.4 1.2 2-.9Z"/><circle cx="12" cy="12" r="3.4"/></svg>';
  gear.onclick=()=>openSettings();
  const clock = document.createElement('output');
  bar.insertBefore(clock,bar.lastChild);
  const timer = $('turnModeTimer');
  function mirrorTime() {
    clock.textContent=timer.textContent+'초';
    clock.classList.toggle('urgent',Number(timer.textContent)<=2);
  }
  new MutationObserver(mirrorTime).observe(timer,{childList:true});
  mirrorTime();
  const toggle = bar.querySelector('button'), label = bar.querySelector('strong');
  bar.append(gear);
  const form = document.createElement('form');
  form.id = 'phoneChat';
  form.innerHTML = '<input aria-label="방 채팅" placeholder="메시지" enterkeyhint="send" autocomplete="off"><button>전송</button>';
  chat.append(form);
  const lobby = document.createElement('div');
  lobby.id='phoneLobby';
  lobby.innerHTML=`
    <b></b>
    <div class="room-guide">
      <strong>초성 6개로 순서 상관없이</strong>
      <div>두 글자 이상의 단어를 맞히세요!</div>
      <div class="room-turn">
        <div class="room-clock">첫 차례 10초 · 이후 5초</div><div>3글자 이상이나 특별초성으로 ♥ 모으기</div>
        <dl>
          <dt>특별초성 포함 2글자</dt><dd>♥ 1개</dd>
          <dt>3글자</dt><dd>♥ 1개</dd>
          <dt>4글자</dt><dd>♥ 3개</dd>
          <dt>5글자 이상</dt><dd>♥ 5개</dd>
        </dl>
        <div class="room-extra">특별초성　ㄲ ㄸ ㅃ ㅆ ㅉ ㅊ ㅋ ㅌ ㅍ</div>
        <strong>끝까지 살아남는 사람이 초성킹!</strong>
      </div>
      <div class="room-time">
        <div class="room-clock">180초 · 되도록 긴 단어에 도전!</div>
        <dl>
          <dt>2글자</dt><dd>10점</dd><dt>3글자</dt><dd>100점</dd>
          <dt>4글자</dt><dd>400점</dd><dt>5글자</dt><dd>900점</dd>
          <dt>6글자</dt><dd>1,500점</dd>
        </dl>
        <div class="room-extra">특별초성 ㄲ ㄸ ㅃ ㅆ ㅉ ㅊ ㅋ ㅌ ㅍ<br>하나당 20점 추가!</div>
        <strong>가장 높은 점수를 얻으면 승리!</strong>
      </div>
    </div>
    <span></span>`.trim();
  $('gameStartSection').prepend(lobby);
  const field = form.querySelector('input');
  const historyPanel = $('chatMessages');
  const dock = document.createElement('div');
  dock.id='phoneDock';
  game.querySelector('.input-section').before(dock);
  const preview = document.createElement('button');
  preview.type='button';
  preview.id='phonePreview';
  preview.setAttribute('aria-live','polite');
  preview.innerHTML='<b></b><span></span>';
  preview.onclick=()=>openChat(true);

  function clearPreview(){
    preview.remove();
  }
  function previewMessage(row){
    const name=row?.querySelector('.chat-name')?.textContent.replace(/:\s*$/,'');
    if(!name || name===multiplayerState.playerName) return;
    clearPreview();
    preview.firstChild.textContent=name;
    preview.lastChild.textContent=row.querySelector('.chat-text').textContent;
    if(document.body.classList.contains('phone-play')){
      toggle.classList.add('unread');
      toggle.setAttribute('aria-label','채팅, 새 메시지 있음');
      return;
    }
    toggle.textContent='채팅 •';
    bar.insertBefore(preview,toggle);
  }
  field.addEventListener('keydown',e=>e.stopPropagation());
  form.onsubmit = e => {
    e.preventDefault();
    if (field.value.trim()) sendChatMessageFromInput(field.value.trim());
    field.value = '';
    field.focus();
  };
  function openChat(on) {
    clearPreview();
    const inGame=on && document.body.classList.contains('phone-play');
    toggle.classList.remove('unread');
    toggle.removeAttribute('aria-label');
    if(inGame){
      bar.after(historyPanel);
      dock.append(form);
    } else if(form.parentNode===dock){
      chat.insertBefore(historyPanel,$('turnModeLeaveBtn'));
      chat.append(form);
    }
    toggle.setAttribute('aria-controls',inGame?'chatMessages phoneDock':'chatContainer');
    document.body.classList.toggle('phone-chat',on);
    toggle.textContent = on ? '닫기' : '채팅';
    toggle.setAttribute('aria-expanded', String(on));
    if(on) {
      $('chatMessages').scrollTop = $('chatMessages').scrollHeight;
      field.focus({preventScroll:true});
    } else if (document.activeElement===field) field.blur();
  }
  toggle.onclick = () => {
    const on = !document.body.classList.contains('phone-chat');
    openChat(on);
    if(!on && gameState.gameRunning) $('wordInput').focus();
  };
  new MutationObserver(records=>{
    if(!historyPanel.childElementCount) clearPreview();
    if(!document.body.classList.contains('phone-room') || document.body.classList.contains('phone-chat')) return;
    for(const record of records) for(const row of record.addedNodes)
      if(row.nodeType===1 && row.isConnected) previewMessage(row);
  }).observe(historyPanel,{childList:true});
  const word = $('wordInput');
  const meaning=$('definitionText');
  const originalHint=word.placeholder;
  const intro=document.createElement('div');
  intro.id='timedIntro';
  intro.innerHTML='<b>혼자 먼저 시작해도 돼요!</b><span>다른 사람이 들어오면 남은 시간 동안 함께해요.</span>';
  meaning.before(intro);
  function updateIntro(){
    const alone=slots.querySelectorAll('[data-player-id]').length===1;
    const initial=meaning.textContent.trim()==='단어를 입력하면 뜻이 표시됩니다';
    intro.classList.toggle('visible',alone && initial && !gameState.usedWords?.length);
  }
  new MutationObserver(updateIntro).observe(meaning,{childList:true});
  $('settingsModal').querySelector('.close').addEventListener('click',()=>{
    if(document.body.classList.contains('phone-play'))
      (document.body.classList.contains('phone-chat')?field:word).focus({preventScroll:true});
  });
  new MutationObserver(()=>{meaning.scrollTop=0}).observe(meaning,{childList:true});
  word.setAttribute('enterkeyhint','send');
  word.setAttribute('autocorrect','off');
  word.spellcheck=false;
  // A tap on submit must not dismiss the keyboard between attempts.
  game.querySelector('.submit-btn').addEventListener('mousedown', e=>{
    if(small.matches && document.activeElement===word) e.preventDefault();
  });
  const vv = window.visualViewport;
  function size(){
    if (!small.matches) return;
    const style = document.body.style, height = vv?.height || innerHeight;
    style.setProperty('--phone-h',Math.floor(height)+'px');
    style.setProperty('--phone-y',(vv?.offsetTop || 0)+'px');
    document.body.classList.toggle('phone-short',height<500);
    document.body.classList.toggle('phone-tiny',height<268);
    document.body.classList.toggle('phone-compact',height<316);
  }
  function sync(){
    const room = small.matches && multiplayerState.isMultiplayer && !!multiplayerState.roomId;
    document.body.classList.toggle('phone-solo', small.matches && !multiplayerState.isMultiplayer && !game.classList.contains('hidden'));
    const result=room && !!document.querySelector('.mp-result-modal');
    const playing = room && !result && !game.classList.contains('hidden');
    const body = document.body.classList;
    if((!room && body.contains('phone-room')) || playing !== body.contains('phone-play')) {
      if(body.contains('phone-play') && !$('settingsModal').classList.contains('hidden')) closeSettings();
      openChat(false);
      field.value='';
    }
    body.toggle('phone-room',room);
    body.toggle('phone-play',playing);
    body.toggle('phone-results',result);
    const timed=playing && multiplayerState.gameMode==='time';
    if(timed!==body.contains('phone-timed')){
      if(!timed && word.placeholder==='두 글자부터 · 순서는 자유') word.placeholder=originalHint;
      if(timed) word.placeholder='두 글자부터 · 순서는 자유';
      body.toggle('phone-timed',timed);
    }
    if(timed) updateIntro();
    if(timed && info.parentNode!==bar) bar.insertBefore(info,toggle);
    if(!timed && info.parentNode===bar) game.prepend(info);
    if (!room) return;
    if(result){
      label.textContent='게임 결과';
      if(document.activeElement===$('wordInput')) $('wordInput').blur();
      return;
    }
    const turn = multiplayerState.gameMode==='turn';
    const current=slots.querySelector('.current-turn .slot-name')?.textContent;
    const mine=$('consonants').classList.contains('active-turn');
    const title=playing ? (turn ? (mine ? '내 차례' : (current || '상대')+' 차례') : '시간제') :
      (turn?'턴제':'시간제')+' 대기실';
    bar.classList.toggle('my-turn',playing && turn && mine);
    if(label.textContent!==title) label.textContent=title;
    const players=slots.querySelectorAll('[data-player-id]');
    for (const el of players) {
      el.toggleAttribute('data-self',el.dataset.playerId===multiplayerState.playerId);
      const name=el.querySelector('.slot-name');
      if(name) el.dataset.nick=turn ? name.textContent : name.textContent.replace(/^\d+위\s*/, '');
    }
    if (!playing) {
      const info=$('roomInfoInChat').querySelector('.turn-room-title').textContent;
      lobby.firstElementChild.textContent=info || '초성킹';
      lobby.lastElementChild.textContent=players.length+' / '+ROOM_LIMIT+'명  ·  '+(multiplayerState.isHost ?
        (turn && players.length<2?'한 명 더 오면 시작할 수 있어요':turn?'게임을 시작할 수 있어요':'혼자 시작해도 중간에 합류할 수 있어요'):'방장의 시작을 기다리는 중…');
    }
  }
  const observer=new MutationObserver(sync);
  for(const node of [slots,game,$('consonants'),$('gameModeButtons'),document.body])
    observer.observe(node,{childList:true,attributes:true,attributeFilter:['class']});
  for(const event of ['resize','scroll']) vv?.addEventListener(event,size);
  window.addEventListener('resize',()=>{size();sync()});
  $('wordInput').addEventListener('focus',()=>{if(document.body.classList.contains('phone-chat')) openChat(false)});
  small.addEventListener('change',()=>{size();sync()});
  window.addEventListener('pageshow',()=>{size();sync()});
  size();sync();
})();
