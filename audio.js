'use strict';
(() => {
 const by=id=>document.getElementById(id);
 const url='https://tango-ai.kyankyanp8.workers.dev/speech';
 let ctx,source,sequence=0,controller,pendingKey=null;
 const cache=new Map();
 const stop=()=>{sequence++;controller?.abort();controller=null;pendingKey=null;if(source){try{source.stop()}catch{}source=null}};
 function clear(){stop();cache.clear();}
 async function speak(input){
   const word=String(input||'').trim();
   if(!word||!window.tangoCloud?.active())return;
   const accent=by('audioAccent').value,voice=by('audioVoice').value;
   const key=JSON.stringify([word,accent,voice]);
   if(pendingKey===key)return;
   stop();const seq=sequence;
   try{
     const Context=window.AudioContext||window.webkitAudioContext;
     if(!Context)throw Error('device');
     ctx ||= new Context();
     // Unlock within click gesture before awaiting network.
     if(ctx.state!=='running')await ctx.resume();
     if(seq!==sequence)return;
     let decoded=cache.get(key);
     if(!decoded){
       pendingKey=key;
       const c=new AbortController();controller=c;
       const timer=setTimeout(()=>c.abort(),45000);
       try{
         toast('AI音声を生成中…');
         const token=await window.tangoCloud.token();
         if(seq!==sequence)return;
         const res=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({word,accent,voice}),signal:c.signal});
         if(seq!==sequence)return;
         if(res.status===429){toast('AI音声の利用上限です。保存済みの単語帳はそのまま使えます。');return}
         if(!res.ok||!res.headers.get('Content-Type')?.startsWith('audio/'))throw Error('audio');
         decoded=await ctx.decodeAudioData(await res.arrayBuffer());
         if(seq!==sequence)return;
         if(cache.size>=60)cache.delete(cache.keys().next().value);
         cache.set(key,decoded);
       }finally{clearTimeout(timer);if(controller===c)controller=null;if(seq===sequence)pendingKey=null}
     }
     if(seq!==sequence)return;
     source=ctx.createBufferSource();source.buffer=decoded;
     source.playbackRate.value=Number(by('audioRate').value)||1;
     source.connect(ctx.destination);
     const active=source;active.onended=()=>{if(source===active)source=null};
     active.start();
     if(ctx.state!=='running')toast('音声ボタンをもう一度押してください。');
   }catch{if(seq===sequence){pendingKey=null;toast('AI音声を再生できませんでした。通信や利用上限を確認してください。')}}
 }
 for(const id of ['audioAccent','audioRate','audioVoice'])by(id).addEventListener('change',stop);
 window.addEventListener('pagehide',clear);
 window.tangoAudio={speak,stop,clear};
})();
