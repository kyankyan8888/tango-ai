const $=id=>document.getElementById(id);
const base='https://www.gstatic.com/firebasejs/13.5.1/';
const project='tango-ai-8a1ba', worker='https://tango-ai.kyankyanp8.workers.dev';
const config={apiKey:"AIzaSyDSr2-njpSRhndsFHxxaKrlghw1eOi_HSY",authDomain:project+".firebaseapp.com",projectId:project,storageBucket:project+".firebasestorage.app",messagingSenderId:"780699827799",appId:"1:780699827799:web:9cf32b640e57f580e3ed12"};
let auth,api,user=null,epoch=0,rows=[],page=0,stats;
const set=(id,v)=>$(id).textContent=v;
const count=n=>(Number(n)||0).toLocaleString('ja-JP');
const usd=n=>'$'+(Number(n)/1e6).toFixed(3);
const stamp=n=>n?new Date(n).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):'—';
const jstDay=n=>n?new Date(n+9*3600000).toISOString().slice(0,10):'';
const node=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
async function post(path,account){
 const token=await account.getIdToken();
 const res=await fetch(worker+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:AbortSignal.timeout(60000)});
 if(!res.ok){const e=Error('request');e.status=res.status;throw e}return res.json();
}
function clear(){
 $('dashboard').hidden=true;$('gate').hidden=false;$('refresh').hidden=true;$('actual').value='';set('actualJPY','—');
 $('userRows').replaceChildren();$('dailyRows').replaceChildren();$('chart').replaceChildren();$('search').value='';rows=[];stats=null;page=0;
}
function periodRows(data,kind){return data.find(r=>r.kind===kind)||{calls:0,reserved:0}}
function renderStats(s){
 set('period',s.day+'（日本時間） / 予算月 '+s.month+'（UTC）');
 set('active',count(s.active.today)+'人');set('monthlyActive',count(s.active.monthly)+'人');
 const used=s.monthly.reduce((a,r)=>a+Number(r.reserved),0);
 set('reserved',usd(used));set('usedBudget',usd(used));set('budget','上限 '+usd(s.budget));
 $('budgetBar').max=s.budget;$('budgetBar').value=Math.min(used,s.budget);
 set('remaining','残り '+usd(Math.max(0,s.budget-used))+'（約'+Math.round(Math.max(0,s.budget-used)/1e6*150)+'円）');
 for(const [kind,label] of [['translate','translate'],['speech','speech']]){
  const t=periodRows(s.today,kind),m=periodRows(s.monthly,kind),lim=s.limits[kind];
  set(label+'Today',count(t.calls)+' / '+lim.global+'回');$(label+'Bar').max=lim.global;$(label+'Bar').value=t.calls;
  set(label+'Month',count(m.calls)+'回');
 }
 set('individual','1人1日：翻訳 '+s.limits.translate.user+'回 / 音声 '+s.limits.speech.user+'回');
 set('registered','—');set('newUsers','—');set('registeredNote','Firebaseで確認できます');
 const dates=Array.from({length:30},(_,i)=>new Date(Date.parse(s.day+'T00:00:00Z')-(29-i)*86400000).toISOString().slice(0,10));
 const days=dates.map(day=>{const list=s.history.filter(r=>r.day===day);return {day,t:periodRows(list,'translate'),a:periodRows(list,'speech')}});
 const max=Math.max(1,...days.flatMap(d=>[d.t.calls,d.a.calls]));
 $('chart').replaceChildren();$('dailyRows').replaceChildren();
 for(const [i,d] of days.entries()){
  const col=node('div');col.className='chart-day';col.title=d.day+' 翻訳 '+d.t.calls+' / 音声 '+d.a.calls;
  for(const [n,kind] of [[d.t,''],[d.a,'speech']]){const bar=node('div');bar.className='bar '+kind;bar.style.height=100*n.calls/max+'%';col.append(bar)}
  if(i%7===0||i===29){const l=node('span',d.day.slice(5));l.className='chart-label';col.append(l)}$('chart').append(col);
  const tr=node('tr');for(const x of [d.day,count(d.t.calls),count(d.a.calls),usd(Number(d.t.reserved)+Number(d.a.reserved))])tr.append(node('td',x));$('dailyRows').append(tr);
 }
 rows=s.users.map(x=>({...x}));page=0;table();
 set('userNote','今月API利用者のUIDのみ（最大1,000件）。全登録者はFirebaseで確認できます。');
}
function renderUsers(result,s){
 if(!result.configured)return;
 const usage=new Map(s.users.map(x=>[x.uid,x]));
 rows=result.users.map(x=>({...x,...(usage.get(x.uid)||{})}));
 const known=new Set(rows.map(x=>x.uid));for(const x of s.users)if(!known.has(x.uid))rows.push(x);
 rows.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
 const prefix=result.complete?'':'少なくとも ';
 set('registered',prefix+count(result.users.length)+'人');set('registeredNote',result.complete?'Firebase登録アカウント数':'最大10,000件取得');
 set('newUsers',prefix+count(result.users.filter(x=>jstDay(x.createdAt)===s.day).length)+'人');
 set('userNote','Firebase登録者'+(result.complete?'':'（一部）')+'と今月のAPI予約回数。利用記録は上位1,000件まで。記録がない場合は — 。');page=0;table();
}
function table(){
 const q=$('search').value.trim().toLowerCase(), filtered=rows.filter(r=>[r.email,r.uid].some(x=>String(x||'').toLowerCase().includes(q)));
 const pages=Math.max(1,Math.ceil(filtered.length/25));page=Math.min(page,pages-1);$('userRows').replaceChildren();
 for(const x of filtered.slice(page*25,page*25+25)){
  const tr=node('tr'),id=node('td');id.append(node('div',x.email||x.uid),node('small',x.email?x.uid:''));if(x.disabled)id.append(node('small','無効化済み'));tr.append(id);
  for(const v of [stamp(x.createdAt),stamp(x.lastLoginAt),x.translations==null?'—':count(x.translations),x.speech==null?'—':count(x.speech),x.reserved==null?'—':usd(x.reserved)])tr.append(node('td',v));
  $('userRows').append(tr);
 }
 if(!filtered.length){const tr=node('tr'),td=node('td','該当する記録がありません');td.colSpan=6;tr.append(td);$('userRows').append(tr)}
 set('page',filtered.length+'件 / '+(page+1)+' / '+pages);$('prev').disabled=page===0;$('next').disabled=page+1>=pages;
}
async function refresh(){
 if(!user)return;const account=user,run=++epoch;clear();$('logout').hidden=false;$('login').disabled=true;set('status','管理者権限と利用状況を確認中…');
 try{
  const s=await post('/admin/stats',account);if(run!==epoch)return;stats=s;renderStats(s);$('gate').hidden=true;$('dashboard').hidden=false;$('refresh').hidden=false;set('status','更新 '+new Date().toLocaleTimeString('ja-JP'));
  if(s.registryAvailable){try{const users=await post('/admin/users',account);if(run===epoch)renderUsers(users,s)}catch{if(run===epoch)set('userNote','登録者の取得に失敗しました。Firebase一覧を確認してください。')}}
 }catch(e){if(run!==epoch)return;clear();set('status',e.status===403?'管理者権限がありません。別のアカウントでログインしてください。':e.status===401?'認証できませんでした。再ログインしてください。':'管理機能に接続できません。Workerの更新・設定を確認してください。');$('login').disabled=false}
}
$('refresh').onclick=refresh;$('search').oninput=()=>{page=0;table()};$('prev').onclick=()=>{page--;table()};$('next').onclick=()=>{page++;table()};
$('actual').oninput=()=>{const x=$('actual').valueAsNumber;set('actualJPY',Number.isFinite(x)&&x>=0?'約 ¥'+Math.round(x*150).toLocaleString('ja-JP'):'—')};
$('login').onclick=async()=>{if(!auth)return;$('login').disabled=true;try{const provider=new api.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});await api.signInWithPopup(auth,provider)}catch(e){set('status','ログインできませんでした。SafariまたはChromeで直接開いて再試行してください。')}finally{$('login').disabled=false}};
$('logout').onclick=async()=>{if(!auth)return;++epoch;clear();try{await api.signOut(auth)}catch{set('status','ログアウトに失敗しました。再試行してください。')}};
try{
 const [app,authModule]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js')]);api=authModule;auth=api.getAuth(app.initializeApp(config));api.onAuthStateChanged(auth,u=>{user=u;++epoch;clear();$('login').disabled=false;$('logout').hidden=!u;if(u)refresh();else set('status','管理者アカウントでログインしてください。')},()=>set('status','認証エラー。再読み込みしてください。'));
}catch{set('status','認証サービスに接続できません。再読み込みしてください。')}
