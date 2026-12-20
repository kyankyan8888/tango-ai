'use strict';
(() => {
 const by=id=>document.getElementById(id);
 const synth=window.speechSynthesis;
 let sequence=0, audio=null, currentUtterance=null, controller=null;
 const cache=new Map();
 const lang=()=>by('audioAccent').value||'en-US';
 const rate=()=>Number(by('audioRate').value)||1;
 const voiceScore=v=> {
   const n=v.name.toLowerCase();
   return (v.lang.replace('_','-').toLowerCase()===lang().toLowerCase()?100:0)
      + (/premium|enhanced|natural|neural|google|siri/.test(n)?30:0)
      + (v.default?3:0);
 };
 const englishVoices=()=> (synth?.getVoices?.()||[]).filter(v=>/^en(?:[-_]|$)/i.test(v.lang)).sort((a,b)=>voiceScore(b)-voiceScore(a));
 function refreshVoices(){
   const select=by('audioVoice'),old=select.value;
   select.replaceChildren(new Option('自動選択',''));
   for(const v of englishVoices())select.add(new Option(v.name+' ('+v.lang+')',v.voiceURI||v.name));
   if([...select.options].some(o=>o.value===old))select.value=old;
 }
 function stop(){
   sequence++;controller?.abort();controller=null;
   if(audio){audio.pause();audio.removeAttribute('src');audio=null}
   synth?.cancel();currentUtterance=null;
   by('audioCredit').hidden=true;
 }
 function speakDevice(word,seq){
   if(seq!==sequence)return;
   if(!synth||!window.SpeechSynthesisUtterance){toast('この端末では音声を再生できません');return}
   try{
     const voices=englishVoices(),selected=by('audioVoice').value;
     const voice=voices.find(v=>(v.voiceURI||v.name)===selected)||voices[0];
     const u=new SpeechSynthesisUtterance(word);
     currentUtterance=u;u.lang=voice?.lang||lang();if(voice)u.voice=voice;
     u.rate=rate();u.pitch=1;
     u.onerror=e=>{if(seq===sequence&&!['canceled','interrupted'].includes(e.error))toast('音声を再生できませんでした。別の端末音声を選んでください。')};
     u.onend=()=>{if(seq===sequence)currentUtterance=null};
     synth.speak(u);
   }catch{toast('音声を再生できませんでした')}
 }
 const safeUrl=(value,hosts)=>{
   try{const u=new URL(value,'https://api.dictionaryapi.dev');return u.protocol==='https:'&&hosts.includes(u.hostname)?u.href:null}catch{return null}
 };
 async function findRecording(word,signal){
   const key=word.toLowerCase()+'|'+lang();
   if(cache.has(key))return cache.get(key);
   const r=await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word.toLowerCase()),{signal,credentials:'omit',referrerPolicy:'no-referrer'});
   if(!r.ok)return null;
   const entries=await r.json();
   if(!Array.isArray(entries))return null;
   const recordings=entries.flatMap(e=>e.phonetics||[]).map(p=>{
     const url=safeUrl(p.audio,['upload.wikimedia.org','commons.wikimedia.org']);
     const source=safeUrl(p.sourceUrl,['commons.wikimedia.org','en.wiktionary.org']);
     const license=safeUrl(p.license?.url,['creativecommons.org','www.creativecommons.org']);
     if(!url||!source||!license||!/^CC(?:\s+BY(?:-SA)?(?:\s+\d+(?:\.\d+)?)?|\s*0(?:\s+\d+(?:\.\d+)?)?)$/i.test(p.license?.name||''))return null;
     const accent=/(?:^|[-_/])(?:us|usa)(?:[-_.\/]|$)/i.test(url)?'en-US':/(?:^|[-_/])(?:uk|gb)(?:[-_.\/]|$)/i.test(url)?'en-GB':null;
     return {url,source,license,name:p.license.name,accent};
   }).filter(Boolean);
   const recording=recordings.find(p=>p.accent===lang())||recordings.find(p=>!p.accent)||null;
   if(cache.size>=150)cache.delete(cache.keys().next().value);
   cache.set(key,recording);
   return recording;
 }
 function credit(r){
   const el=by('audioCredit');el.replaceChildren();
   const source=document.createElement('a');source.href=r.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent='録音元・作者';
   const license=document.createElement('a');license.href=r.license;license.target='_blank';license.rel='noopener noreferrer';license.textContent=r.name;
   el.append('音声：',source,' / ',license,'（Free Dictionary API）');el.hidden=false;
 }
 async function speak(input){
   const word=String(input||'').trim();stop();const seq=sequence;
   if(!word){toast('読み上げる英単語がありません');return}
   if(by('audioMode').value==='device'||!/^[a-zA-Z]+(?:[-'][a-zA-Z]+)*$/.test(word))return speakDevice(word,seq);
   const c=new AbortController();controller=c;const timeout=setTimeout(()=>c.abort(),2500);
   try{
     const key=word.toLowerCase()+'|'+lang();const r=cache.has(key)?cache.get(key):await findRecording(word,c.signal);if(seq!==sequence)return;
     if(!r)return speakDevice(word,seq);
     const a=new Audio(r.url);audio=a;a.playbackRate=rate();a.preservesPitch=true;
     credit(r);
     let fallbackStarted=false;
     const fallback=()=>{if(seq!==sequence||fallbackStarted)return;fallbackStarted=true;a.pause();audio=null;by('audioCredit').hidden=true;speakDevice(word,seq)};
     a.onerror=fallback;
     try{await a.play()}catch(e){
       if(seq!==sequence)return;
       if(e.name==='NotAllowedError'){a.pause();audio=null;toast('辞書音声の準備ができました。もう一度音声ボタンを押してください。');return}
       fallback();
     }
   }catch{if(seq===sequence)speakDevice(word,seq)}
   finally{clearTimeout(timeout);if(controller===c)controller=null}
 }
 by('audioAccent').addEventListener('change',()=>{stop();by('audioVoice').value='';refreshVoices()});
 by('audioRate').addEventListener('change',stop);
 by('audioMode').addEventListener('change',stop);
 by('audioVoice').addEventListener('change',stop);
 synth?.addEventListener?.('voiceschanged',refreshVoices);refreshVoices();
 window.addEventListener('pagehide',stop);
 window.tangoAudio={speak,stop};
})();
