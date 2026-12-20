'use strict';
(() => {
 const dialog=$('ocrDialog'), limit=10, maxCandidates=250;
 let generation=0, busy=false, rows=[], aborter, worker, previewUrl, scriptPromise;
 const setStatus=msg=>$('ocrStatus').textContent=msg;
 function extractWords(text, existing){
   const seen=new Set(existing.map(w=>w.trim().toLowerCase().replace(/’/g,"'")));
   const result=[];
   for(const match of text.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g)){
     const en=match[0].replace(/’/g,"'").toLowerCase();
     if(en.length<2||en.length>80||seen.has(en))continue;
     seen.add(en);result.push(en);
     if(result.length===maxCandidates)break;
   }
   return result;
 }
 function selected(){return rows.filter(r=>r.checked)}
 function update(){
   const n=selected().length;
   $('ocrCount').textContent=n+' / '+limit+' 語選択（候補 '+rows.length+'語）';
   for(const id of ['ocrCamera','ocrFile','ocrText','ocrExtract','ocrClear','ocrTag'])$(id).disabled=busy;
   for(const id of ['ocrFree','ocrAi','ocrSave'])$(id).disabled=busy||!n;
   for(const input of $('ocrList').querySelectorAll('input'))input.disabled=busy;
 }
 function draw(){
   $('ocrCandidates').hidden=!rows.length;
   $('ocrList').replaceChildren();
   for(const row of rows){
     const el=document.createElement('div');el.className='ocr-row';
     const label=document.createElement('label');label.className='ocr-word';
     const check=document.createElement('input');check.type='checkbox';check.checked=row.checked;
     const word=document.createElement('span');word.textContent=row.en;
     check.onchange=()=>{if(check.checked&&selected().length>=limit){check.checked=false;setStatus('1回につき'+limit+'語まで選択できます。');return}row.checked=check.checked;update()};
     label.append(check,word);
     const ja=document.createElement('input');ja.type='text';ja.maxLength=300;ja.placeholder='日本語訳';ja.value=row.ja||'';ja.setAttribute('aria-label',row.en+' の日本語訳');ja.oninput=()=>{row.ja=ja.value;row.error=''};
     el.append(label,ja);
     if(row.error){const hint=document.createElement('small');hint.textContent=row.error;el.append(hint)}
     $('ocrList').append(el);
   }
   update();
 }
 function releasePreview(){if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=null;$('ocrPreview').removeAttribute('src');$('ocrPreview').hidden=true}
 function reset(){
   generation++;aborter?.abort();aborter=null;
   if(worker){const old=worker;worker=null;old.terminate().catch(()=>{})}
   releasePreview();busy=false;rows=[];$('ocrText').value='';$('ocrCamera').value='';$('ocrFile').value='';$('ocrProgress').hidden=true;$('ocrProgress').removeAttribute('value');draw();
   setStatus('画像を選択するか、英語の文章を貼り付けてください。');
   if(dialog.open)dialog.close();
 }
 function loadOCR(){
   if(window.Tesseract)return Promise.resolve(window.Tesseract);
   if(!scriptPromise)scriptPromise=new Promise((resolve,reject)=>{
     const s=document.createElement('script');s.src='./tesseract.min.js';s.onload=()=>window.Tesseract?resolve(window.Tesseract):reject(Error('OCR unavailable'));
     s.onerror=()=>{s.remove();scriptPromise=null;reject(Error('load'))};document.head.append(s);
   });
   return scriptPromise;
 }
 async function imageCanvas(file){
   const url=URL.createObjectURL(file);
   try{
     const image=new Image();image.src=url;await image.decode();
     const w=image.naturalWidth,h=image.naturalHeight;
     if(!w||!h||w*h>80000000)throw Error('size');
     const ratio=Math.min(1,2400/Math.max(w,h));
     const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
     const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas;
   }finally{URL.revokeObjectURL(url)}
 }
 async function recognize(file){
   if(!file||busy||!canEdit())return;
   if((file.type&&!file.type.startsWith('image/'))||file.size>20*1024*1024){setStatus('20MB以下の画像を選んでください。');return}
   const run=++generation;const current=()=>run===generation&&dialog.open;
   busy=true;rows=[];$('ocrText').value='';draw();releasePreview();
   previewUrl=URL.createObjectURL(file);$('ocrPreview').src=previewUrl;$('ocrPreview').hidden=false;
   $('ocrProgress').hidden=false;$('ocrProgress').removeAttribute('value');setStatus('読み取りを準備中（初回は時間がかかります）…');
   let localWorker,timer,expired=false;
   try{
     const job=(async()=>{
       const canvas=await imageCanvas(file);if(!current()||expired)return;
       const lib=await loadOCR();if(!current()||expired)return;
       localWorker=await lib.createWorker('eng',1,{logger:m=>{if(!current()||expired)return;if(m.status==='recognizing text'){setStatus('英語を読み取り中… '+Math.round(m.progress*100)+'%');$('ocrProgress').value=m.progress}else{setStatus('OCRデータを準備中…');$('ocrProgress').removeAttribute('value')}}});
       if(!current()||expired){await localWorker.terminate();localWorker=null;return}
       worker=localWorker;
       const result=await localWorker.recognize(canvas);
       if(current()&&!expired){$('ocrText').value=String(result.data.text||'').slice(0,20000);extract()}
     })();
     await Promise.race([job,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('timeout'))},120000)})]);
   }catch(e){if(current())setStatus('画像を読み取れませんでした。通信を確認し、明るく鮮明なJPEG・PNGで再試行してください。')}
   finally{clearTimeout(timer);if(localWorker){if(worker===localWorker)worker=null;await localWorker.terminate().catch(()=>{})}if(current()){busy=false;$('ocrProgress').hidden=true;update()}}
 }
 function extract(){
   const words=extractWords($('ocrText').value,data.words.map(w=>w.en));
   rows=words.map(en=>({en,checked:false,ja:'',pos:'',ipa:'',example:'',exampleJa:''}));
   draw();setStatus(words.length?'候補 '+words.length+'語。覚えたい単語を選んでください。':'新しい英単語が見つかりませんでした。英文を修正して再試行してください。');
 }
 async function translateBatch(ai){
   if(busy||!canEdit())return;
   const targets=selected();if(!targets.length||targets.length>limit)return;
   if(ai&&!confirm(targets.length+'語をAIで翻訳します。API利用料金が発生します。実行しますか？'))return;
   const run=++generation;const current=()=>run===generation&&dialog.open&&window.tangoCloud?.active();
   busy=true;draw();let done=0,failed=0;
   try{
     for(const row of targets){
       if(!current())return;
       setStatus('翻訳中 '+(done+failed+1)+' / '+targets.length+'：'+row.en);
       const c=new AbortController();aborter=c;const timeout=setTimeout(()=>c.abort(),ai?35000:12000);
       try{
         let entry;
         if(ai){
           const token=await window.tangoCloud.token();if(!current())return;
           const r=await fetch(AI_URL,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({word:row.en}),signal:c.signal});
           if(r.status===401||r.status===403){row.error='AI翻訳は開発者テストアカウント限定です。';failed++;break}
           if(r.status===429){row.error='利用上限です。時間をおいて再試行してください。';failed++;break}
           if(!r.ok)throw Error('AI');entry=await r.json();
         }else{
           const l=Object.hasOwn(lexicon,row.en)?lexicon[row.en]:null;
           entry=l?{ja:l[0]}:{ja:await remoteTranslate(row.en,c.signal)};
         }
         if(!current())return;
         if(typeof entry.ja!=='string'||!entry.ja.trim())throw Error('empty');
         for(const [key,length] of Object.entries({ja:300,pos:80,ipa:100})){if(typeof entry[key]==='string')row[key]=entry[key].slice(0,length)}
         row.error='';done++;
       }catch{if(!current())return;row.error='翻訳できませんでした。手入力または再試行してください。';failed++}
       finally{clearTimeout(timeout);if(aborter===c)aborter=null}
     }
     if(current())setStatus(done+'語翻訳しました。'+(failed?'失敗 '+failed+'語。':'')+'日本語訳を確認して登録してください。');
   }finally{if(current()){busy=false;draw()}}
 }
 function saveSelected(){
   if(busy||!canEdit())return;
   const targets=selected();if(!targets.length||targets.length>limit)return;
   const existing=new Set(data.words.map(w=>w.en.toLowerCase()));
   const newRows=targets.filter(r=>!existing.has(r.en));
   if(newRows.some(r=>!r.ja.trim())){setStatus('日本語訳が空の単語があります。翻訳するか入力してください。');return}
   if(!newRows.length){setStatus('選んだ単語はすでに登録されています。');return}
   const oldWords=data.words;
   data.words=[...newRows.map(r=>({id:uid(),en:r.en,ja:r.ja.trim(),pos:r.pos||'',ipa:r.ipa||'',example:r.example||'',exampleJa:r.exampleJa||'',tag:$('ocrTag').value,status:'new',created:Date.now()})),...oldWords];
   if(!save()){data.words=oldWords;setStatus('保存できません。再接続してください。');return}
   const n=newRows.length;reset();render();toast(n+'語をクラウドへ保存しています。');
 }
 $('openOcr').onclick=()=>{if(canEdit()){reset();dialog.showModal()}};
 $('ocrClose').onclick=reset;dialog.addEventListener('cancel',e=>{e.preventDefault();reset()});
 $('ocrCamera').onchange=e=>recognize(e.target.files[0]);$('ocrFile').onchange=e=>recognize(e.target.files[0]);
 $('ocrExtract').onclick=()=>{if(!busy)extract()};$('ocrClear').onclick=()=>{rows.forEach(r=>r.checked=false);draw()};
 $('ocrFree').onclick=()=>translateBatch(false);$('ocrAi').onclick=()=>translateBatch(true);$('ocrSave').onclick=saveSelected;
 window.tangoOCR={reset};
})();
