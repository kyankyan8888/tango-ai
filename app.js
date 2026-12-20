'use strict';
const $=id=>document.getElementById(id);
const lexicon={
negotiate:['交渉する','We need to negotiate the price.','価格について交渉する必要があります。'],
postpone:['延期する','The client decided to postpone the meeting.','顧客は会議を延期することにしました。'],
shipment:['出荷、発送','The shipment will arrive on Wednesday.','荷物は水曜日に到着します。'],
estimate:['見積もり、見積もる','Could you send me an estimate?','見積書を送っていただけますか。'],
quotation:['見積書、引用','Please send us a quotation by Friday.','金曜日までに見積書をお送りください。'],
appointment:['予約、面会の約束','I have an appointment with a client.','顧客との面会予定があります。'],
inventory:['在庫','We need to check our inventory.','在庫を確認する必要があります。'],
revenue:['売上高、収益','Our revenue increased this year.','今年の売上高は増加しました。'],
inquiry:['問い合わせ','Thank you for your inquiry.','お問い合わせありがとうございます。'],
venue:['会場','The venue is near the station.','会場は駅の近くです。'],
confirm:['確認する','Please confirm your reservation.','予約をご確認ください。'],
provide:['提供する','We provide technical support.','当社は技術サポートを提供します。'],
require:['必要とする','This position requires experience.','この職種には経験が必要です。'],
regarding:['〜に関して','I am writing regarding your order.','ご注文に関してご連絡します。'],
available:['利用可能な、空いている','Is this product still available?','この製品はまだ入手できますか。'],
deadline:['締め切り','The deadline is next Monday.','締め切りは来週月曜日です。'],
purchase:['購入する、購入','We plan to purchase new equipment.','新しい設備を購入する予定です。'],
improve:['改善する','We want to improve customer satisfaction.','顧客満足度を改善したいと考えています。'],
evaluate:['評価する','We will evaluate the proposal.','その提案を評価します。'],
efficient:['効率的な','This system is more efficient.','このシステムはより効率的です。'],
effect:['影響、効果','The change had a positive effect.','その変更は良い影響をもたらしました。'],
once:['一度、いったん〜すると','Once we receive your order, we will ship it.','ご注文を受け取り次第、発送します。'],
conduct:['実施する','We will conduct a survey.','調査を実施します。'],
ensure:['確実にする','Please ensure that the details are correct.','詳細が正しいことを確認してください。'],
acquire:['獲得する、取得する','The company plans to acquire new technology.','その会社は新技術の取得を計画しています。'],
allocate:['割り当てる','We need to allocate more resources.','より多くの資源を割り当てる必要があります。'],
expand:['拡大する','We hope to expand our business overseas.','海外で事業を拡大したいと考えています。'],
submit:['提出する','Please submit the report today.','今日中に報告書を提出してください。'],
invoice:['請求書','The invoice is attached to this email.','このメールに請求書を添付しています。'],
supplier:['供給業者','We contacted a new supplier.','新しい仕入先に連絡しました。'],
maintain:['維持する','We maintain good relationships with clients.','顧客と良好な関係を維持しています。'],
resolve:['解決する','We need to resolve this issue quickly.','この問題を迅速に解決する必要があります。'],
implement:['実施する、導入する','We will implement the new system.','新しいシステムを導入します。'],
nevertheless:['それにもかかわらず','Nevertheless, we decided to proceed.','それにもかかわらず、進めることにしました。'],
competitive:['競争力のある','We offer competitive prices.','競争力のある価格を提示しています。'],
achieve:['達成する','We achieved our sales target.','売上目標を達成しました。'],
responsible:['責任がある','I am responsible for domestic sales.','私は国内営業を担当しています。'],
delivery:['配達、納品','Delivery is scheduled for Friday.','納品は金曜日の予定です。'],
profit:['利益','The company made a profit.','その会社は利益を上げました。'],
apply:['応募する、適用する','I would like to apply for this position.','この職種に応募したいです。']
};
const icons={home:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3z"/>',book:'<path d="M4 5c3-2 6-2 8 0v15c-2-2-5-2-8 0zM12 5c2-2 5-2 8 0v15c-3-2-6-2-8 0"/>',cards:'<rect x="5" y="3" width="15" height="15" rx="2"/><path d="M16 21H3V8"/>',chart:'<path d="M3 3v18h18M8 17v-5m5 5V8m5 9V5"/>',sound:'<path d="M3 9h4l5-5v16l-5-5H3zM16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',edit:'<path d="m14 5 5 5M4 20l5-1L20 8l-5-5L4 14z"/>',trash:'<path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/>'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k]+'</svg>';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const day=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function normalize(raw){
 if(!raw||!Array.isArray(raw.words)||!Array.isArray(raw.logs))throw Error('ファイル形式が正しくありません');
 const seen=new Set();
 const words=raw.words.map(w=>{if(typeof w.en!=='string'||typeof w.ja!=='string'||!w.en.trim()||!w.ja.trim())throw Error('不正な単語データ');
 let id=String(w.id||uid());if(!/^[A-Za-z0-9_-]{1,150}$/.test(id)||seen.has(id))id=uid();seen.add(id);
 return {id,en:w.en.trim().slice(0,160),ja:w.ja.trim().slice(0,300),pos:String(w.pos||'').slice(0,80),ipa:String(w.ipa||'').slice(0,100),example:String(w.example||'').slice(0,500),exampleJa:String(w.exampleJa||'').slice(0,500),tag:['TOEIC','ビジネス','日常英会話','その他'].includes(w.tag)?w.tag:'その他',status:['new','weak','done'].includes(w.status)?w.status:'new',created:Number(w.created)||Date.now()};});
 return {words,logs:raw.logs.filter(l=>l&&/^\d{4}-\d{2}-\d{2}$/.test(l.date)&&typeof l.correct==='boolean').map((l,i)=>({id:typeof l.id==='string'&&/^[A-Za-z0-9_-]{1,150}$/.test(l.id)?l.id:uid(),date:l.date,correct:l.correct})),version:1};
}
let data={words:[],logs:[],version:1};
let toastTimer;function toast(msg){$('toast').textContent=msg;$('toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),3500)}
function save(){return window.tangoCloud?.save()||false}
function canEdit(){if(window.tangoCloud?.canEdit())return true;toast('オンラインでクラウドに接続してから変更してください。');return false}
const navs=[['home','home','ホーム'],['words','book','単語帳'],['study','cards','暗記'],['stats','chart','記録']];
let page='home',query='',filter='all',tagFilter='all',studyMode='all',queue=[],index=0,flipped=false,sessionCorrect=0,sessionAnswered=0,editId=null,studyKind='cards',testResult=null,translateSeq=0,autoTimer,controller=null;
const statusLabel={new:'未学習',weak:'苦手',done:'習得済み'};
const statValues=()=>({total:data.words.length,weak:data.words.filter(w=>w.status==='weak').length,done:data.words.filter(w=>w.status==='done').length,today:data.logs.filter(l=>l.date===day()).length});
function navRender(){for(const id of ['nav','mobileNav'])$(id).innerHTML=navs.map(([p,i,label])=>'<button class="nav-btn '+(page===p?'active':'')+'" data-page="'+p+'" '+(page===p?'aria-current="page"':'')+'>'+icon(i)+'<span>'+label+'</span></button>').join('')}
function go(p){if(!navs.some(x=>x[0]===p))p='home';page=p;if(location.hash!=='#'+p)location.hash=p;render();}
function statsHtml(){const s=statValues();return '<div class="stats"><div class="stat"><div class="label">登録単語</div><div class="num">'+s.total+'<span class="unit">語</span></div></div><div class="stat"><div class="label">習得率</div><div class="num">'+(s.total?Math.round(s.done/s.total*100):0)+'<span class="unit">%</span></div></div><div class="stat"><div class="label">苦手単語</div><div class="num">'+s.weak+'<span class="unit">語</span></div></div></div>'}
function wordRow(w){return '<article class="word-row"><div class="word-main"><h3>'+esc(w.en)+'</h3>'+(w.pos||w.ipa?'<p class="hint">'+esc([w.pos,w.ipa].filter(Boolean).join(' · '))+'</p>':'')+'<p>'+esc(w.ja)+'</p><span class="pill '+w.status+'">'+statusLabel[w.status]+'</span><span class="pill">'+esc(w.tag)+'</span>'+(w.example?'<div class="example-line"><p>'+esc(w.example)+'</p><button class="icon-btn example-audio" data-action="speak-example" data-id="'+esc(w.id)+'" aria-label="例文を再生" title="例文を再生">'+icon('sound')+'</button></div>':'')+'</div><div class="word-actions"><button class="icon-btn" data-action="speak" data-id="'+esc(w.id)+'" aria-label="単語の発音" title="単語の発音">'+icon('sound')+'</button><button class="icon-btn" data-action="edit" data-id="'+esc(w.id)+'" aria-label="編集">'+icon('edit')+'</button><button class="icon-btn" data-action="delete" data-id="'+esc(w.id)+'" aria-label="削除">'+icon('trash')+'</button></div></article>'}
function render(){navRender();$('heading').textContent=navs.find(x=>x[0]===page)[2];document.title='Tango AI | '+$('heading').textContent;
 if(page==='home'){$('view').innerHTML='<section class="hero"><div><h2>AIで効率よく覚える</h2><p>単語を登録し、暗記カードで復習しよう。</p><button class="primary" data-action="begin">暗記を始める</button></div><div class="hero-art" aria-hidden="true"></div></section>'+statsHtml()+'<div class="section-head"><h2>最近の単語</h2><button class="soft" data-page="words">すべて見る</button></div><div class="recent">'+(data.words.length?[...data.words].sort((a,b)=>b.created-a.created).slice(0,5).map(wordRow).join(''):'<div class="empty"><p>まだ単語がありません。</p><button class="primary" data-action="new">＋ 最初の単語を追加</button><br><button class="soft" data-action="samples" style="margin-top:12px">TOEIC・営業向けサンプル10語を追加</button></div>')+'</div>';}
 else if(page==='words'){$('view').innerHTML='<div class="filters"><input id="search" placeholder="英単語・日本語で検索" aria-label="単語検索" value="'+esc(query)+'"><select id="filter" aria-label="学習状態">'+[['all','すべて'],['new','未学習'],['weak','苦手'],['done','習得済み']].map(([v,l])=>'<option value="'+v+'" '+(filter===v?'selected':'')+'>'+l+'</option>').join('')+'</select><select id="tagFilter" aria-label="カテゴリー">'+['all','TOEIC','ビジネス','日常英会話','その他'].map(v=>'<option '+(tagFilter===v?'selected':'')+' value="'+v+'">'+(v==='all'?'全カテゴリー':v)+'</option>').join('')+'</select></div><div id="wordList" class="recent"></div>';renderList();}
 else if(page==='study')renderStudy();
 else renderStats();

}
function renderList(){const list=data.words.filter(w=>(filter==='all'||w.status===filter)&&(tagFilter==='all'||w.tag===tagFilter)&&[w.en,w.ja,w.example,w.exampleJa].some(x=>x.toLowerCase().includes(query.toLowerCase())));$('wordList').innerHTML=list.length?list.map(wordRow).join(''):'<div class="empty"><p>該当する単語がありません。</p><button class="soft" data-action="new">単語を追加</button></div>'}
function start(mode=studyMode){studyMode=mode;testResult=null;queue=data.words.filter(w=>mode==='all'||w.status===mode).map(w=>w.id);for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}index=0;flipped=false;sessionCorrect=0;sessionAnswered=0;go('study')}
function renderStudy(){
 const kinds=[['cards','暗記カード'],['write','書き取り'],['listen','リスニング']];
 const kindBar='<div class="study-options study-kind">'+kinds.map(([k,l])=>'<button class="soft '+(k===studyKind?'selected':'')+'" data-action="kind" data-kind="'+k+'">'+l+'</button>').join('')+'</div>';
 if(studyKind!=='cards'){renderTypingStudy(kindBar);return}
 const w=data.words.find(w=>w.id===queue[index]);let body=kindBar+'<div class="study-options">'+[['all','全単語'],['weak','苦手だけ'],['new','未学習']].map(([m,l])=>'<button class="soft '+(m===studyMode?'selected':'')+'" data-action="mode" data-mode="'+m+'">'+l+'</button>').join('')+'</div>';
 if(!w){body+=queue.length?'<div class="empty"><h2>おつかれさま！</h2><p>'+sessionAnswered+'問中 '+sessionCorrect+'問 覚えた</p><button class="primary" data-action="restart">もう一度学習</button></div>':'<div class="empty"><h2>暗記カード</h2><p>対象の単語を選んで学習を開始できます。</p><button class="primary" data-action="restart">学習を開始</button></div>'}
 else{body+='<div class="section-head"><span class="label">'+(index+1)+' / '+queue.length+' 問</span><button class="icon-btn" data-action="speak" data-id="'+esc(w.id)+'" aria-label="単語の発音" title="単語の発音">'+icon('sound')+'</button></div><div class="progress"><span style="width:'+Math.round(index/queue.length*100)+'%"></span></div><div class="flashcard" role="button" tabindex="0" data-action="flip" aria-label="カードをめくる"><span class="label">ENGLISH</span><h2>'+esc(w.en)+'</h2>'+(flipped?'<div class="answer">'+esc(w.ja)+'</div>'+(w.pos||w.ipa?'<p class="hint">'+esc([w.pos,w.ipa].filter(Boolean).join(' · '))+'</p>':'')+(w.example?'<p>'+esc(w.example)+'</p>':'')+(w.exampleJa?'<p class="hint">'+esc(w.exampleJa)+'</p>':''):'<p class="hint">タップして意味を見る</p>')+'</div>'+(flipped&&w.example?'<button class="soft wide example-study" data-action="speak-example" data-id="'+esc(w.id)+'">'+icon('sound')+' 例文を再生</button>':'')+(flipped?'<div class="study-actions"><button class="danger" data-action="grade" data-correct="false">もう一度（苦手）</button><button class="primary" data-action="grade" data-correct="true">覚えた</button></div>':'<button class="primary wide" style="margin-top:14px" data-action="flip">答えを見る</button>');}
 $('view').innerHTML=body;}
function renderTypingStudy(kindBar){
 const w=data.words.find(w=>w.id===queue[index]);
 const listen=studyKind==='listen';
 let body=kindBar+'<div class="study-options">'+[['all','全単語'],['weak','苦手だけ'],['new','未学習']].map(([m,l])=>'<button class="soft '+(m===studyMode?'selected':'')+'" data-action="mode" data-mode="'+m+'">'+l+'</button>').join('')+'</div>';
 if(!w){body+=queue.length?'<div class="empty"><h2>おつかれさま！</h2><p>'+sessionAnswered+'問中 '+sessionCorrect+'問 正解</p><button class="primary" data-action="restart">もう一度学習</button></div>':'<div class="empty"><h2>'+(listen?'リスニングテスト':'書き取りテスト')+'</h2><p>登録済みの単語で練習できます。</p><button class="primary" data-action="restart">学習を開始</button></div>';}
 else{
   body+='<div class="section-head"><span class="label">'+(index+1)+' / '+queue.length+' 問</span></div><div class="progress"><span style="width:'+Math.round(index/queue.length*100)+'%"></span></div><section class="panel typing-card"><p class="label">'+(listen?'音声を聴いて英単語を入力':'日本語の意味から英単語を入力')+'</p>';
   if(listen)body+='<button class="soft listen-play" data-action="speak" data-id="'+esc(w.id)+'">'+icon('sound')+' 音声を再生</button>';
   else body+='<h2>'+esc(w.ja)+'</h2>';
   if(testResult){body+='<div role="status" class="test-feedback '+(testResult.correct?'is-correct':'is-wrong')+'"><strong>'+(testResult.correct?'正解！':'不正解')+'</strong><p>あなたの答え：'+esc(testResult.answer||'（未入力）')+'</p><p>正解：'+esc(w.en)+'</p><p>'+esc(w.ja)+'</p></div><button class="primary wide" data-action="test-next">次へ</button>';}
   else body+='<form id="typingForm"><label for="typingAnswer">英単語</label><input id="typingAnswer" required maxlength="160" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="英単語を入力"><button type="submit" class="primary wide">答え合わせ</button></form>';
   body+='</section>';
 }
 $('view').innerHTML=body;
}
function checkTyping(answer){
 if(!canEdit()||testResult||studyKind==='cards')return;
 const w=data.words.find(w=>w.id===queue[index]);if(!w)return;
 const norm=s=>s.trim().toLowerCase().replace(/’/g,"'").replace(/\s+/g,' ');
 const correct=norm(answer)===norm(w.en);
 w.status=correct?'done':'weak';data.logs.push({id:uid(),date:day(),correct});
 sessionCorrect+=Number(correct);sessionAnswered++;testResult={answer,correct};
 save();render();
}
function grade(correct){if(!flipped)return;const w=data.words.find(w=>w.id===queue[index]);if(!w)return;w.status=correct?'done':'weak';data.logs.push({id:uid(),date:day(),correct});sessionCorrect+=Number(correct);sessionAnswered++;index++;flipped=false;save();render();}
function renderStats(){const last7=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return {label:(d.getMonth()+1)+'/'+d.getDate(),count:data.logs.filter(l=>l.date===day(d)).length}});const max=Math.max(1,...last7.map(x=>x.count));const correct=data.logs.filter(l=>l.correct).length;$('view').innerHTML=statsHtml()+'<section class="panel"><h2>過去7日間の学習</h2><div class="chart" role="img" aria-label="'+last7.map(x=>x.label+' '+x.count+'問').join('、')+'">'+last7.map(x=>'<div class="chart-col"><strong>'+x.count+'</strong><div class="bar" style="height:'+Math.round(x.count/max*110)+'px"></div><span>'+x.label+'</span></div>').join('')+'</div><p>今日：'+statValues().today+'問　累計：'+data.logs.length+'問　正答率：'+(data.logs.length?Math.round(correct/data.logs.length*100):0)+'%</p></section><section class="panel"><h2>データ管理</h2><p>単語と学習記録はGoogleアカウントごとにクラウドへ保存します。変更後は同期済みの表示を確認してください。必要な場合だけバックアップを書き出せます。</p><div class="data-buttons"><button class="primary" data-action="export">バックアップを書き出す</button><button class="outline" data-action="import">読み込む</button><input type="file" id="importFile" accept=".json,application/json" hidden></div></section>';}
function openEditor(w){clearTimeout(autoTimer);translateSeq++;controller?.abort();editId=w?.id||null;$('formTitle').textContent=w?'単語を編集':'単語を追加';$('english').value=w?.en||'';$('japanese').value=w?.ja||'';$('pos').value=w?.pos||'';$('ipa').value=w?.ipa||'';$('aiState').textContent=window.tangoCloud?.active()?'Googleログイン済み（AIは開発者テスト中）':'AI翻訳にはGoogleログインが必要です。';$('aiTranslateBtn').disabled=false;$('example').value=w?.example||'';$('exampleJa').value=w?.exampleJa||'';$('tag').value=w?.tag||'TOEIC';$('translateStatus').textContent='英単語を入力すると自動で翻訳します。';$('translateBtn').disabled=false;$('editor').showModal();$('english').focus();}
function closeEditor(){clearTimeout(autoTimer);translateSeq++;controller?.abort();$('editor').close();}
async function remoteTranslate(str,signal){const u=new URL('https://api.mymemory.translated.net/get');u.searchParams.set('q',str);u.searchParams.set('langpair','en|ja');const r=await fetch(u,{signal});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(Number(j.responseStatus)!==200||!j.responseData?.translatedText)throw Error('translation');return j.responseData.translatedText;}
async function translate(force=false){const en=$('english').value.trim();if(!en)return;const seq=++translateSeq;controller?.abort();controller=new AbortController();const requestController=controller;const signal=requestController.signal;const local=lexicon[en.toLowerCase()];const oldJa=$('japanese').value,oldEx=$('example').value,oldExJa=$('exampleJa').value;
 const valid=()=>seq===translateSeq&&$('editor').open&&$('english').value.trim()===en;
 const place=(id,value,old)=>{if(value&&valid()&&$(id).value===old&&(force||!old))$(id).value=value};
 $('translateBtn').disabled=true;$('translateStatus').textContent='翻訳しています…';
 const timer=setTimeout(()=>requestController.abort(),9000);
 try{if(local){place('japanese',local[0],oldJa);if(valid())$('translateStatus').textContent='内蔵辞書から取得しました。自由に修正できます。';return}
 const ja=await remoteTranslate(en,signal);place('japanese',ja,oldJa);
 if(valid())$('translateStatus').textContent='翻訳候補を取得しました。意味を確認してください。';

 }catch(e){if(valid())$('translateStatus').textContent='自動翻訳できませんでした。日本語訳を手入力してください。'}finally{clearTimeout(timer);if(valid())$('translateBtn').disabled=false}}
$('english').addEventListener('input',()=>{clearTimeout(autoTimer);translateSeq++;controller?.abort();$('translateBtn').disabled=false;$('aiTranslateBtn').disabled=false;const en=$('english').value.trim();if(en&&!$('japanese').value.trim())autoTimer=setTimeout(()=>translate(false),650)});
$('translateBtn').onclick=()=>{clearTimeout(autoTimer);$('aiTranslateBtn').disabled=false;translate(true)};
const AI_URL='https://tango-ai.kyankyanp8.workers.dev/translate';
async function aiTranslate(){
 const en=$('english').value.trim();
 if(!en){$('translateStatus').textContent='英単語を入力してください。';return}
 if(!window.tangoCloud?.active()){$('translateStatus').textContent='ホーム上部からGoogleでログインしてください。';return}
 clearTimeout(autoTimer);const seq=++translateSeq;controller?.abort();controller=new AbortController();const current=controller;
 const valid=()=>seq===translateSeq&&$('editor').open&&$('english').value.trim()===en;
 const names={japanese:'ja',pos:'pos',ipa:'ipa'};
 const old=Object.fromEntries(Object.keys(names).map(id=>[id,$(id).value]));
 $('aiTranslateBtn').disabled=true;$('translateBtn').disabled=true;$('translateStatus').textContent='AIが意味・品詞・発音記号を生成中…';
 const timer=setTimeout(()=>current.abort(),30000);
 try{
 const aiToken=await window.tangoCloud.token();
 const r=await fetch(AI_URL,{method:'POST',headers:{'Authorization':'Bearer '+aiToken,'Content-Type':'application/json'},body:JSON.stringify({word:en}),signal:current.signal});
 const entry=await r.json();
 if(!valid())return;
 if(r.status===401||r.status===403){$('translateStatus').textContent='AI翻訳は現在、許可されたテストアカウントのみ利用できます。自動翻訳・手入力は引き続き利用できます。';return}
 if(!r.ok||!entry.ja)throw Error('AI error '+r.status);
 for(const [id,key] of Object.entries(names))if(typeof entry[key]==='string'&&$(id).value===old[id])$(id).value=entry[key].slice(0,Number($(id).maxLength)>0?$(id).maxLength:500);
 $('aiState').textContent='AI翻訳接続済み';$('translateStatus').textContent='AI翻訳を取得しました。内容を確認して保存してください。';
 }catch(e){if(valid())$('translateStatus').textContent='AI翻訳できませんでした。通信・利用上限を確認するか、自動翻訳・手入力を利用してください。'}
 finally{clearTimeout(timer);if(valid()){$('aiTranslateBtn').disabled=false;$('translateBtn').disabled=false}}
}
$('aiTranslateBtn').onclick=aiTranslate;
$('editor').addEventListener('close',()=>{translateSeq++;clearTimeout(autoTimer);controller?.abort()});
$('wordForm').addEventListener('submit',e=>{e.preventDefault();if(!canEdit())return;const en=$('english').value.trim(),ja=$('japanese').value.trim();if(!en||!ja){toast('英単語と日本語訳を入力してください');return}if(data.words.some(w=>w.id!==editId&&w.en.toLowerCase()===en.toLowerCase())&&!confirm('同じ英単語が登録されています。追加しますか？'))return;
 const fields={en,ja,pos:$('pos').value.trim(),ipa:$('ipa').value.trim(),example:$('example').value.trim(),exampleJa:$('exampleJa').value.trim(),tag:$('tag').value};
 const w=data.words.find(w=>w.id===editId);if(w)Object.assign(w,fields);else data.words.unshift({id:uid(),...fields,status:'new',created:Date.now()});const ok=save();closeEditor();render();if(ok)toast('クラウドへ保存しています…');});
function speak(text){if(!text?.trim()){toast('読み上げる英文がありません');return;}if(!('speechSynthesis' in window)){toast('このブラウザは音声読み上げに対応していません');return}try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='en-US';u.rate=.88;u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))toast('音声を再生できませんでした')};speechSynthesis.speak(u)}catch{toast('音声を再生できませんでした')}}
function exportData(){const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='tango-ai-backup-'+day()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('バックアップを書き出しました')}
document.addEventListener('click',e=>{const el=e.target.closest('[data-page],[data-action]');if(!el)return;if(el.dataset.page){go(el.dataset.page);return}const w=data.words.find(w=>w.id===el.dataset.id);if(['new','edit','delete','grade','samples','import'].includes(el.dataset.action)&&!canEdit())return;switch(el.dataset.action){case'new':openEditor();break;case'close':closeEditor();break;case'edit':if(w)openEditor(w);break;case'delete':if(w&&confirm('「'+w.en+'」を削除しますか？')){data.words=data.words.filter(x=>x.id!==w.id);queue=[];index=0;save();render()}break;case'speak':speak(w?.en);break;case'speak-example':speak(w?.example);break;case'speak-input':speak($('example').value);break;case'begin':studyKind='cards';start('all');break;case'kind':studyKind=el.dataset.kind;start(studyMode);break;case'test-next':if(testResult){index++;testResult=null;render()}break;case'mode':start(el.dataset.mode);break;case'restart':start();break;case'flip':flipped=!flipped;renderStudy();break;case'grade':grade(el.dataset.correct==='true');break;case'export':exportData();break;case'import':$('importFile').click();break;case'samples':{let n=0;for(const [en,[ja,example,exampleJa]] of Object.entries(lexicon).slice(0,10)){if(data.words.some(w=>w.en.toLowerCase()===en))continue;data.words.push({id:uid(),en,ja,example,exampleJa,tag:'TOEIC',status:'new',created:Date.now()});n++}const ok=save();render();if(ok)toast(n+'語をクラウドへ保存しています…');break}}});
document.addEventListener('submit',e=>{if(e.target.id==='typingForm'){e.preventDefault();checkTyping($('typingAnswer').value)}});
document.addEventListener('keydown',e=>{if(e.target.matches('.flashcard')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();flipped=!flipped;renderStudy();document.querySelector('.flashcard')?.focus()}});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;renderList()}});
document.addEventListener('change',async e=>{if(e.target.id==='filter'){filter=e.target.value;renderList()}if(e.target.id==='tagFilter'){tagFilter=e.target.value;renderList()}if(e.target.id==='importFile'&&e.target.files[0]){try{const imported=normalize(JSON.parse(await e.target.files[0].text()));if(canEdit()&&confirm('現在の単語帳と学習記録をバックアップの内容で置き換えますか？')){data=imported;queue=[];index=0;const ok=save();render();if(ok)toast('クラウドへ復元しています…')}}catch{toast('バックアップを読み込めませんでした')}finally{e.target.value=''}}});
window.addEventListener('hashchange',()=>{const next=location.hash.slice(1);if(next!==page)go(next)});
go(location.hash.slice(1)||'home');
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
