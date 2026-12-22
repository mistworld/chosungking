(()=>{
const decks=[
['고래|바다에 사는 거대한 포유류','토끼|긴 귀에 깡충깡충','상어|등지느러미가 솟은 바다의 포식자','나비|애벌레에서 날개 달린 모습으로','기린|목이 가장 긴 육지 동물','낙타|등에 혹을 지고 사막을 건너요','하마|물속에서 큰 입을 쩍 벌려요','악어|비늘 갑옷에 긴 주둥이, 강가에 살아요','제비|봄이면 처마 밑에 집을 지어요','펭귄|남극에서 뒤뚱뒤뚱 걷는 새','사자|갈기 달린 백수의 왕','거미|여덟 다리로 그물을 짜요','오리|꽥꽥, 발에는 물갈퀴가 있어요','개미|작은 몸으로 줄지어 먹이를 날라요','까치|반가운 손님이 온다고 우는 새','박쥐|거꾸로 매달려 자는 날개 달린 포유류','판다|대나무를 먹는 흑백 곰'],
['수박|초록 줄무늬 안에 빨간 과육과 까만 씨','김밥|김에 밥과 속재료를 넣고 돌돌','두부|콩물을 굳혀 만든 하얀 네모','포도|한 송이에 탱글탱글한 알이 가득','냉면|시원한 육수에 먹는 쫄깃한 면','참외|노란 껍질에 하얀 세로줄이 있는 과일','우유|젖소에서 짜낸 하얀 음료','딸기|빨간 표면에 작은 씨가 콕콕 박힌 과일','호떡|겨울에 뜨거운 설탕 소를 조심하며 먹는 간식','송편|추석에 솔잎을 깔고 찌는 떡','당근|땅속에서 자라는 주황색 채소','고추|고춧가루를 만들기 전의 매운 열매','식혜|밥알이 동동 뜨는 달콤한 전통 음료','양파|겹겹이 벗기다 눈물이 나는 채소','만두|얇은 피에 소를 넣고 빚어요','국수|잔칫날 길게 후루룩 먹는 면 요리','미역|생일 아침 국에 넣는 바닷말','호두|단단한 껍데기 안에 뇌를 닮은 알맹이','레몬|신맛이 강한 노란 감귤류'],
['우산|비 오는 날 머리 위에 펼쳐요','연필|깎아 쓰고 지우개로 지우는 필기구','거울|내 얼굴을 그대로 비춰요','시계|시침과 분침으로 시간을 알려 줘요','안경|코에 걸치고 귀에 거는 두 렌즈','가위|두 날을 벌렸다 오므려 종이를 잘라요','열쇠|자물쇠 구멍에 넣고 돌려요','양말|신발을 신기 전 발에 신어요','이불|잠잘 때 몸 위에 덮어요','달력|한 달의 날짜와 요일이 한눈에','풍선|바람을 불어 넣고 입구를 묶어요','칠판|교실 앞에서 분필로 글씨를 쓰는 판','비누|손에 문질러 거품을 내는 고체 세정제','모자|챙이 있어 머리에 쓰면 햇볕을 가려요','의자|등받이와 다리가 있어 앉을 수 있어요','지도|길과 지명을 한 장에 담아요','장갑|손가락까지 감싸는 겨울 손옷','주사|병원에서 바늘로 약을 넣어요','주판|알을 위아래로 튕겨 계산해요','바늘|작은 귀에 실을 꿰어 바느질해요','베개|잘 때 머리를 받쳐 줘요','수건|세수한 뒤 얼굴의 물기를 닦아요','붓꽃|붓끝을 닮은 꽃봉오리, 보라색 꽃을 피워요']
];
const initials=w=>Array.from(w,c=>'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((c.charCodeAt(0)-44032)/588)]);
const kst=()=>Math.floor((Date.now()+32400000)/86400000), day=kst(),date=new Date(day*86400000).toISOString().slice(0,10);
const $=s=>document.querySelector(s);
const quiz=decks.map((a,i)=>a[(day*[7,11,13][i])%a.length].split('|'));
const tiles=quiz.flatMap(([w])=>initials(w));
let seed=day;
for(let i=5;i>0;i--){seed=seed*16807%2147483647;const j=seed%(i+1);[tiles[i],tiles[j]]=[tiles[j],tiles[i]]}
$('#tiles').textContent='';
tiles.forEach(c=>{let el=document.createElement('b');el.textContent=c;$('#tiles').append(el)});
$('#date').textContent=date.replaceAll('-','. ')+' · 매일 자정 새 문제 (한국 시간)';
const key='chosung.daily.v1';
let state={day,answers:[],hints:[]},saved=true;
try{const old=JSON.parse(localStorage.getItem(key));if(old?.day===day&&Array.isArray(old.answers)&&Array.isArray(old.hints))state=old}catch{saved=false}
const {answers,hints}=state;
const complete=()=>answers.length===3;
function draw(message=''){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{saved=false}
  if(!saved)$('small').textContent='이 브라우저에서는 창을 닫으면 기록이 사라져요.';
  $('#hints').replaceChildren();
  quiz.forEach(([word,clue],i)=>{
    const li=document.createElement('li'),b=document.createElement('b'),ok=answers.includes(i);
    if(ok)li.className='done';
    b.textContent=ok?'✓ '+word:hints.includes(i)?word[0]+'□':'□□';
    li.append(clue,b);$('#hints').append(li)
  });
  $('form').hidden=complete();
  $('#hint').disabled=quiz.every((_,i)=>answers.includes(i)||hints.includes(i));
  $('#note').textContent=complete()?'세 단어 모두 정답! '+(hints.length?'힌트 '+hints.length+'개 사용':'힌트 없이 성공했어요.'):(message||'세 가지 힌트 중 하나부터 풀어 보세요.')+' ('+answers.length+'/3)';
  $('#share').textContent=complete()?'기록 공유':'친구에게 공유';
}
const fresh=()=>{if(kst()===day)return true;location.reload();return false};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)fresh()});
$('form').onsubmit=e=>{
  e.preventDefault();if(!fresh())return;
  const input=$('input'),word=input.value.trim().normalize('NFC'),idx=quiz.findIndex(([w])=>w===word);
  input.value='';
  if(idx<0)draw('힌트와 초성에 맞는 두 글자를 찾아보세요.');
  else if(answers.includes(idx))draw('이미 맞힌 단어예요.');
  else{answers.push(idx);draw(word+' 정답!')}
  if(!complete())input.focus();
};
$('#hint').onclick=()=>{if(!fresh())return;const i=quiz.findIndex((_,i)=>!answers.includes(i)&&!hints.includes(i));if(i>=0){hints.push(i);draw((i+1)+'번 첫 글자를 열었어요.')}};
$('#share').onclick=()=>{if(fresh())shareChosung(date+' 오늘의 초성퀴즈\n'+tiles.join(' ')+'\n'+answers.length+'/3 정답 · 힌트 '+hints.length+'개 사용','/daily/')};
draw();
})();
