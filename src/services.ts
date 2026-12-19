import { createClient } from '@supabase/supabase-js';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
const env=import.meta.env;
const db=env.VITE_SUPABASE_URL && env.VITE_SUPABASE_ANON_KEY ? createClient(env.VITE_SUPABASE_URL,env.VITE_SUPABASE_ANON_KEY) : null;
const coach=db && env.VITE_COACH==='true';
const get=(id:string)=>document.getElementById(id) as HTMLInputElement|null;
const actions=(items:Record<string,string>)=>Object.entries(items).map(([k,v])=>`<button data-service="${k}">${v}</button>`).join(' ');
let uid='';
db?.auth.onAuthStateChange((_,session)=>{uid=session?.user.id||''});
Object.assign(window,{
 nativeNotifications:Capacitor.isNativePlatform()?LocalNotifications:null,
 syncForm:()=>db?`<div class="card"><h2>Облачная копия</h2>${uid?`<p class="mut">Синхронизация вручную. В облако передаётся весь дневник, кроме фото и GIF.</p><div class="row">${actions({push:'Отправить',pull:'Восстановить из облака',remove:'Удалить из облака',logout:'Выйти'})}</div>`:`<p>Вход в настроенный аккаунт Supabase</p><input type="email" id="cloudEmail" placeholder="Почта" autocomplete="email"><input type="password" id="cloudPwd" placeholder="Пароль" autocomplete="current-password">${actions({login:'Войти'})}`}<p role="status" id="cloudInfo"></p></div>`:'',
 coachForm:()=>coach?`<div class="card"><h2>ИИ-тренер</h2>${uid?`<p class="mut">По нажатию кнопки вопрос, недельная цель и число завершённых тренировок отправятся в OpenAI. Не указывайте личные данные. Ответ не заменяет консультацию врача.</p><textarea maxlength="800" rows="3" placeholder="Вопрос о тренировке" id="coachAsk"></textarea>${actions({ask:'Задать вопрос'})}<p role="status" id="coachReply"></p>`:'<button data-a="settings">Войти через настройки</button>'}</div>`:''
});
if(Capacitor.getPlatform()==='android') App.addListener('backButton',()=>{
 const e=new Event('diary-back',{cancelable:true});
 if(window.dispatchEvent(e))void App.minimizeApp();
});
document.addEventListener('click',async e=>{
 const btn=(e.target as Element).closest<HTMLButtonElement>('[data-service]');
 if(!btn||!db)return;
 const action=btn.dataset.service;
 const msg=get(action==='ask'?'coachReply':'cloudInfo');if(!msg)return;
 btn.disabled=true;msg.textContent='';
 try{
  if(action==='login'||action==='logout'){
   const {error}=action==='login'?await db.auth.signInWithPassword({email:get('cloudEmail')!.value.trim(),password:get('cloudPwd')!.value}):await db.auth.signOut();
   if(error)throw error;
   document.querySelector<HTMLButtonElement>('[data-a=settings]')?.click();return;
  }
  if(!uid)throw Error();
  const snapshot=JSON.parse(localStorage.getItem('podhod2')||'null');
  if(action==='ask'){
   const question=get('coachAsk')!.value.trim();if(!question){msg.textContent='Введите вопрос.';return}
   msg.textContent='Готовлю ответ…';
   const {data,error}=await db.functions.invoke('coach',{body:{question,goal:snapshot.goal,total:snapshot.history.length}});
   if(error)throw error;msg.textContent=data.text;return;
  }
  if(action==='push'){
   if(!snapshot||!confirm('Заменить облачную копию данными этого устройства?'))return;
   const {error}=await db.from('diaries').upsert({user_id:uid,snapshot,saved_at:new Date().toISOString()});if(error)throw error;
   msg.textContent='Копия сохранена.';
  }else if(action==='pull'){
   const {data,error}=await db.from('diaries').select('snapshot,saved_at').eq('user_id',uid).maybeSingle();if(error)throw error;
   if(!data){msg.textContent='Нет сохранённых копий.';return}
   if(confirm(`Заменить данные на устройстве копией от ${new Date(data.saved_at).toLocaleString('ru-RU')}?`)){
    get('bk')!.value=JSON.stringify(data.snapshot);document.querySelector<HTMLButtonElement>('[data-a=restore]')?.click();
   }
  }else if(action==='remove'&&confirm('Удалить облачную копию?')){
   const {error}=await db.from('diaries').delete().eq('user_id',uid);if(error)throw error;msg.textContent='Копия удалена.';
  }
 }catch{msg.textContent='Не удалось выполнить запрос. Проверьте подключение и доступ к сервису.'}finally{btn.disabled=false}
});
