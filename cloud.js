'use strict';
// The Firebase WEB config identifies the project; it is not an OpenAI secret.
const firebaseConfig = {
  apiKey: "AIzaSyDSr2-njpSRhndsFHxxaKrlghw1eOi_HSY",
  authDomain: "tango-ai-8a1ba.firebaseapp.com",
  projectId: "tango-ai-8a1ba",
  storageBucket: "tango-ai-8a1ba.firebasestorage.app",
  messagingSenderId: "780699827799",
  appId: "1:780699827799:web:9cf32b640e57f580e3ed12"
};
(() => {
  let auth,db,api,authApi,account=null,ready=false,busy=false,running=false,initialized=false,epoch=0,timer;
  let baseline=empty(),pending=new Map();
  function empty(){return {words:[],logs:[],version:1}}
  const clone=x=>JSON.parse(JSON.stringify(x));
  const status=msg=>{$('cloudStatus').textContent=msg;$('welcomeStatus').textContent=msg};
  const code=e=>typeof e?.code==='string'?e.code.slice(0,120):'unknown';
  function updateUI(){
    document.body.classList.toggle('auth-locked',!ready);
    $('welcomeActions').hidden=!!account;
    $('welcomeTitle').textContent=account?'クラウド単語帳に接続中':'Tango AIへようこそ';
    $('googleLogin').disabled=busy||!initialized;
    $('googleRegister').disabled=busy||!initialized;
    $('retryCloud').hidden=!account||ready;
    $('retryCloud').disabled=running||!navigator.onLine;
    $('cancelCloud').hidden=!account||ready;
    $('cancelCloud').disabled=busy;
    $('googleLogout').hidden=!account;
    $('googleLogout').disabled=busy||running||pending.size>0;
    $('syncNow').hidden=!account;
    $('syncNow').disabled=running||!navigator.onLine;
    $('cloudName').textContent=account?(account.displayName||'Googleアカウント')+' の単語帳':'クラウド単語帳';
  }
  function schedule(delay=150){clearTimeout(timer);if(account&&navigator.onLine)timer=setTimeout(sync,delay)}
  function switchAccount(user){
    if((user?.uid||null)===(account?.uid||null)&&ready){account=user;updateUI();return}
    epoch++;window.tangoAudio?.clear();clearTimeout(timer);window.tangoOCR?.reset();
    if($('editor').open)closeEditor();
    account=user;ready=false;baseline=empty();data=empty();pending=new Map();
    queue=[];index=0;flipped=false;testResult=null;render();
    status(user?'クラウドのデータを読み込んでいます…':'Googleアカウントでログインまたは新規登録できます。');
    updateUI();if(user)schedule(0);
  }
  function saveAccount(){
    if(!account||!ready)return false;
    for(const type of ['words','logs']){
      const a=new Map(baseline[type].map(x=>[x.id,x])),b=new Map(data[type].map(x=>[x.id,x]));
      for(const [id,row] of b)if(JSON.stringify(row)!==JSON.stringify(a.get(id)))pending.set(type+'/'+id,{type,id,row:clone(row),op:uid()});
      for(const id of a.keys())if(!b.has(id))pending.set(type+'/'+id,{type,id,row:null,op:uid()});
    }
    baseline=clone(data);status('クラウドへ保存中…');updateUI();schedule();return true;
  }
  async function sync(){
    if(!account||running)return;
    if(!navigator.onLine){status('通信がオフラインです。オンラインで再試行してください。');updateUI();return}
    running=true;const startEpoch=epoch,userId=account.uid;
    const current=()=>account?.uid===userId&&startEpoch===epoch;
    const parent=api.doc(db,'users',userId);
    try{
      status(pending.size?'クラウドへ保存中…':'クラウド同期中…');updateUI();
      const changes=[...pending];
      for(let i=0;i<changes.length;i+=100){
        if(!current())return;
        const batch=api.writeBatch(db);
        for(const [,ch] of changes.slice(i,i+100)){
          if(!['words','logs'].includes(ch.type)||!/^[A-Za-z0-9_-]{1,150}$/.test(ch.id))throw Error('invalid row');
          const ref=api.doc(parent,ch.type,ch.id);
          if(ch.row)batch.set(ref,ch.row);else batch.delete(ref);
        }
        await batch.commit();if(!current())return;
      }
      const [words,logs]=await Promise.all(['words','logs'].map(type=>api.getDocsFromServer(api.collection(parent,type))));
      if(!current())return;
      const fresh=normalize({words:words.docs.map(d=>({...d.data(),id:d.id})),logs:logs.docs.map(d=>({...d.data(),id:d.id}))});
      const sent=new Map(changes);
      for(const [key,ch] of pending){
        if(sent.get(key)?.op===ch.op){pending.delete(key);continue}
        fresh[ch.type]=fresh[ch.type].filter(x=>x.id!==ch.id);if(ch.row)fresh[ch.type].push(clone(ch.row));
      }
      fresh.words.sort((a,b)=>b.created-a.created);fresh.logs.sort((a,b)=>a.date.localeCompare(b.date));
      const changed=JSON.stringify(data)!==JSON.stringify(fresh);data=fresh;baseline=clone(fresh);const first=!ready;ready=true;
      status(pending.size?'追加変更を保存中…':'同期済み '+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}));
      if(first||changed)render();updateUI();
    }catch(e){if(current())status(pending.size?'未保存の変更があります。通信を確認し、同期を押してください。画面を閉じないでください。':'クラウド接続エラー：'+code(e))}
    finally{running=false;updateUI();if(account&&(epoch!==startEpoch||pending.size))schedule(epoch!==startEpoch?0:10000)}
  }
  async function login(register){
    if(!initialized||busy)return;busy=true;updateUI();
    try{
      status(register?'Googleで新規登録しています…':'Googleに接続しています…');
      const provider=new authApi.GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});
      await authApi.signInWithPopup(auth,provider);
    }catch(e){status('ログインエラー：'+code(e))}
    finally{busy=false;updateUI()}
  }
  async function logout(){
    if(!auth||busy||pending.size||running)return;busy=true;updateUI();
    try{await authApi.signOut(auth)}catch(e){status('ログアウトできません：'+code(e))}
    finally{busy=false;updateUI()}
  }
  window.tangoCloud={active:()=>!!account&&ready,canEdit:()=>!!account&&ready&&navigator.onLine,save:saveAccount,token:async()=>{if(!account||!ready)throw Error('login');return account.getIdToken()}};
  $('googleLogin').onclick=()=>login(false);$('googleRegister').onclick=()=>login(true);
  $('googleLogout').onclick=logout;$('cancelCloud').onclick=logout;$('syncNow').onclick=sync;$('retryCloud').onclick=sync;
  window.addEventListener('beforeunload',e=>{if(pending.size){e.preventDefault();e.returnValue=''}});
  window.addEventListener('online',()=>{updateUI();schedule(0)});
  window.addEventListener('offline',()=>{if(account)status(pending.size?'未保存の変更があります。通信回復まで画面を閉じないでください。':'オフラインです。変更には通信が必要です。');updateUI()});
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&account)schedule(0)});
  setInterval(()=>{if(account&&document.visibilityState==='visible')sync()},60000);
  async function init(){
    try{
      const base='https://www.gstatic.com/firebasejs/13.5.1/';
      const [app,authModule,firestore]=await Promise.all([import(base+'firebase-app.js'),import(base+'firebase-auth.js'),import(base+'firebase-firestore.js')]);
      authApi=authModule;api=firestore;const instance=app.initializeApp(firebaseConfig);
      auth=authApi.getAuth(instance);db=api.getFirestore(instance);
      authApi.onAuthStateChanged(auth,user=>{initialized=true;switchAccount(user)},e=>status('認証エラー：'+code(e)));
    }catch(e){status('クラウドに接続できません。再読み込みしてください。 '+code(e))}
  }
  init();
})();
