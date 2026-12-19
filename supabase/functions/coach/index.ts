import {createClient} from 'npm:@supabase/supabase-js@2';
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS'};
Deno.serve(async req=>{
 const reply=(text:string,status=200)=>Response.json({text},{status,headers});
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 if(req.method!=='POST')return reply('POST only',405);
 try {
  const sb=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_ANON_KEY')!);
  const {data:{user},error}=await sb.auth.getUser((req.headers.get('Authorization')||'').replace(/^Bearer /,''));
  if(error||!user||user.id!==Deno.env.get('COACH_USER_ID'))return reply('Нет доступа',403);
  const {question,goal,total}=await req.json();
  if(typeof question!=='string'||!question.trim()||question.length>800)return reply('Неверный вопрос',400);
  const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${Deno.env.get('OPENAI_API_KEY')}`},body:JSON.stringify({model:Deno.env.get('OPENAI_MODEL')||'gpt-5-mini',store:false,max_output_tokens:1200,instructions:'Ты тренер по силовым упражнениям. Отвечай только о фитнесе, по-русски, кратко, без разметки. Предлагай щадящую прогрессию и разминку, не давай медицинских советов. При боли советуй остановиться и обратиться к врачу.',input:`Цель: ${Number(goal)} тренировок в неделю, завершено всего: ${Number(total)}. Вопрос: ${question}`})});
  if(!response.ok)return reply('Сервис недоступен',502);
  const {output}=await response.json();
  const text=output.find((o:{type:string})=>o.type==='message')?.content?.[0]?.text;
  return text?reply(text):reply('Повторите вопрос',502);
 }catch{return reply('Ошибка запроса',400)}
});
