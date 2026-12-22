async function shareChosung(result,path='/'){
  const url='https://www.chosungking.com'+path;
  const text='👑 초성킹 | '+result+'\n'+(path==='/'?'초성 6개로 몇 단어까지 가능해?':'너도 오늘의 세 단어를 찾아봐!');
  if(navigator.share){
    try { await navigator.share({title:'초성킹',text,url}); return; }
    catch(e){ if(e.name==='AbortError') return; }
  }
  const full=text+'\n'+url;
  try {await navigator.clipboard.writeText(full)}
  catch {window.prompt('공유할 기록을 복사해 주세요.',full);return}
  const toast=document.createElement('div');
  toast.role='status';
  toast.style.cssText='position:fixed;z-index:2147483647;left:50%;transform:translateX(-50%);top:12%;background:#222039;color:white;font:bold 15px sans-serif;border-radius:16px;padding:14px;white-space:nowrap;pointer-events:none';
  toast.textContent='기록과 링크를 복사했어요!';
  document.body.append(toast);
  setTimeout(()=>toast.remove(),2300);
}
