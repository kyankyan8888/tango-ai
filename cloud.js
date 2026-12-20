'use strict';
// The Firebase WEB config identifies the project; it is not an OpenAI secret.
const firebaseConfig = {
  apiKey: "AIzaSyDSr2-njpSRhndsFHxxaKrlghw1e0i_HSY",
  authDomain: "tango-ai-8a1ba.firebaseapp.com",
  projectId: "tango-ai-8a1ba",
  storageBucket: "tango-ai-8a1ba.firebasestorage.app",
  messagingSenderId: "780699827799",
  appId: "1:780699827799:web:9cf32b640e57f580e3ed12"
};
(() => {
  let auth, db, api, authApi, account=null, state=null, busy=false, running=false, timer, generation=0;
  const empty=()=>({words:[],logs:[],version:1});
  const clone=x=>JSON.parse(JSON.stringify(x));
  const accountKey=id=>'tango-ai-account-v3:'+id;
  const status=msg=>{$('cloudStatus').textContent=msg;};
  const guest=()=>{try{return normalize(JSON.parse(localStorage.getItem(KEY)||'{"words":[],"logs":[]}'))}catch{return empty()}};
  const pendingCount=()=>state?Object.keys(state.pending).length:0;
  const persist=()=>{
    if(!account||!state)return false;
    try{localStorage.setItem(accountKey(account.uid),JSON.stringify(state));storageError=false;return true}
    catch{storageError=true;toast('端末保存に失敗。バックアップを保存してください。');status('端末保存エラー');return false}
  };
  const mapRows=rows=>new Map(rows.map(row=>[row.id,row]));
  const diff=(before,after,pending)=>{
    for(const type of ['words','logs']){
      const a=mapRows(before[type]),b=mapRows(after[type]);
      for(const [id,row] of b)if(JSON.stringify(a.get(id))!==JSON.stringify(row))pending[type+'/'+id]={type,id,row:clone(row),op:uid()};
      for(const id of a.keys())if(!b.has(id))pending[type+'/'+id]={type,id,row:null,op:uid()};
    }
  };
  const saveAccount=()=>{
    if(!account||!state)return false;
    diff(state.data,data,state.pending);
    state.data=clone(data);
    const ok=persist();
    if(ok){status(pendingCount()?'端末保存済み・同期待ち':'端末保存済み');schedule()}
    return ok;
  };
  const schedule=()=>{clearTimeout(timer);if(account&&navigator.onLine)timer=setTimeout(sync,500)};
  const updateUI=()=>{
    $('googleLogin').hidden=!!account;$('googleLogin').disabled=busy||!auth;
    $('googleLogout').hidden=!account;$('googleLogout').disabled=busy;
    $('syncNow').hidden=!account;$('migrateGuest').hidden=!account;
    $('cloudName').textContent=account?(account.displayName||'Googleアカウント')+' の単語帳':'端末の単語帳';
    document.querySelector('.sidefoot').textContent=account?'端末保存 ＋ クラウド同期':'端末に自動保存';
  };
  function switchAccount(user){
    if((user?.uid||null)===(account?.uid||null)&&state){account=user;updateUI();return}
    generation++;clearTimeout(timer);if($('editor').open)closeEditor();queue=[];index=0;flipped=false;
    account=user;
    if(!user){state=null;data=guest();status('端末保存モード');updateUI();render();return}
    try{const saved=JSON.parse(localStorage.getItem(accountKey(user.uid))||'null');
      state=saved?{data:normalize(saved.data),pending:saved.pending||{}}:{data:empty(),pending:{}};
    }catch{state={data:empty(),pending:{}};toast('このアカウントの端末データを読み込めませんでした。')}
    data=clone(state.data);status('クラウド同期を準備しています…');updateUI();render();schedule();
  }
  async function sync(){
    if(!account||!db||running)return;
    if(!navigator.onLine){status('オフライン・端末に保存');return}
    running=true;const epoch=generation;const userId=account.uid;
    const current=()=>account?.uid===userId&&epoch===generation;
    const parent=api.doc(db,'users',userId);
    try{
      status('同期しています…');
      const changes=Object.entries(state.pending);
      // Upload only changed records; never overwrite the whole remote deck.
      for(let i=0;i<changes.length;i+=100){
        if(!current())return;
        const part=changes.slice(i,i+100),batch=api.writeBatch(db);
        for(const [,change] of part){
          if(!['words','logs'].includes(change.type)||!/^[A-Za-z0-9_-]{1,150}$/.test(change.id))throw Error('invalid pending item');
          const ref=api.doc(parent,change.type,change.id);
          if(change.row)batch.set(ref,change.row);else batch.delete(ref);
        }
        await batch.commit();
        if(!current())return;
        // Keep pending until a fresh server read succeeds, so local changes cannot disappear.
      }
      if(!current())return;
      const [words,logs]=await Promise.all(['words','logs'].map(type=>api.getDocsFromServer(api.collection(parent,type))));
      if(!current())return;
      const fresh=normalize({words:words.docs.map(d=>({...d.data(),id:d.id})),logs:logs.docs.map(d=>({...d.data(),id:d.id}))});
      const sent=new Map(changes);
      // Overlay edits made during sync, and acknowledge only the precise uploaded revision.
      for(const [key,ch] of Object.entries(state.pending)){
        if(sent.get(key)?.op===ch.op){delete state.pending[key];continue}
        fresh[ch.type]=fresh[ch.type].filter(x=>x.id!==ch.id);
        if(ch.row)fresh[ch.type].push(clone(ch.row));
      }
      fresh.words.sort((a,b)=>b.created-a.created);fresh.logs.sort((a,b)=>a.date.localeCompare(b.date));
      const changed=JSON.stringify(data)!==JSON.stringify(fresh);
      data=fresh;state.data=clone(fresh);
      if(persist()){status(pendingCount()?'追加変更を同期待ち':'同期済み '+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}));}
      if(changed)render();
    }catch(e){if(current())status('同期できません。端末データを保持しています。オンラインで再試行してください。')}
    finally{running=false;if(account&&(generation!==epoch||pendingCount())){clearTimeout(timer);timer=setTimeout(sync,generation!==epoch?500:15000)}}
  }
  window.tangoCloud={active:()=>!!account,save:saveAccount,token:async()=>{if(!account)throw Error('login');return account.getIdToken()}};
  $('migrateGuest').onclick=()=>{
    if(!account||!state||!confirm('この端末のログイン前の単語と学習履歴を、このGoogleアカウントへ追加しますか？ 元の端末データは削除しません。'))return;
    const source=guest(),ids=new Set(data.words.map(w=>w.id)),existing=new Set(data.words.map(w=>w.en.toLowerCase()));
    for(const w of source.words)if(!ids.has(w.id)&&!existing.has(w.en.toLowerCase())){data.words.push(w);ids.add(w.id);existing.add(w.en.toLowerCase())}
    const logs=new Set(data.logs.map(l=>l.id));for(const l of source.logs)if(!logs.has(l.id)){data.logs.push(l);logs.add(l.id)}
    if(saveAccount())toast('端末データを取り込みました');render();
  };
  $('syncNow').onclick=sync;
  $('googleLogin').onclick=async()=>{
    if(!auth||busy)return;busy=true;updateUI();
    try{await authApi.signInWithPopup(auth,new authApi.GoogleAuthProvider())}
    catch(e){status(e.code==='auth/unauthorized-domain'?'Firebaseの承認済みドメインを確認してください。':'ログインできません。SafariまたはChromeでポップアップを許可して再試行してください。')}
    finally{busy=false;updateUI()}
  };
  $('googleLogout').onclick=async()=>{
    if(!auth||busy)return;
    if(pendingCount()&&!confirm('同期していない変更はこの端末のアカウント専用データに残ります。ログアウトしますか？'))return;
    busy=true;updateUI();try{await authApi.signOut(auth)}catch{status('ログアウトできませんでした')}finally{busy=false;updateUI()}
  };
  window.addEventListener('online',schedule);
  window.addEventListener('offline',()=>{if(account)status('オフライン・端末に保存')});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&account)schedule()});
  setInterval(()=>{if(account&&document.visibilityState==='visible')sync()},300000);
  const init=async()=>{
    try{
      const base='https://www.gstatic.com/firebasejs/13.5.1/';
      const [app,authModule,firestore]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
      authApi=authModule;api=firestore;const instance=app.initializeApp(firebaseConfig);
      auth=authApi.getAuth(instance);db=api.getFirestore(instance);
      authApi.onAuthStateChanged(auth,switchAccount,()=>status('認証を確認できません。端末モードで利用できます。'));
      updateUI();
    }catch{status('クラウドに接続できません。端末モードで利用できます（再読み込みで再試行）。')}
  };
  init();
})();
