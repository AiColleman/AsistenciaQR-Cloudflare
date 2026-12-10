'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, BarChart3, Sparkles, X } from 'lucide-react';

type Counts = { day:string; entries:number; late:number };
type Aggregate = { from:string; to:string; totals:{entries:number;late:number}; levels:{primary:number;secondary:number;other:number}; lateByLevel?:{primary:number;secondary:number;other:number}|null; days:Counts[] };
type Ranking = {name:string; count:number; year?:string; studentId?:string; yearId?:string};
type Comparison = {current:{from:string;to:string;entries:number;late:number;days:number};previous:{from:string;to:string;entries:number;late:number;days:number}};
type Message = { id:number; role:'user'|'assistant'; text:string; query?:string; weekly?:boolean; aggregate?:Aggregate; contextAggregate?:Aggregate; ranking?:Ranking[]; rankingKind?:'late'|'missing'; range?:{from:string;to:string}; comparison?:Comparison; error?:boolean; detail?:{day:string;section:string}[] };
type Props = { schoolId:string; today:string; open:boolean; onClose:()=>void };
const prompts = ['Comparar primaria y secundaria', 'Tendencia de tardanzas', 'Comparar con periodo anterior', '¿Qué estudiante tiene más tardanzas?', '¿Qué estudiante tiene más faltas?'];
function weekStart(today:string) { const d=new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7); return d.toISOString().slice(0,10); }
function chartDays(days:Counts[]) { return days.length > 31 ? days.slice(-31) : days; }
function chartWeeks(days:Counts[]) { const weeks=new Map<string,Counts>(); for(const day of days) {const start=weekStart(day.day); const row=weeks.get(start) ?? {day:start,entries:0,late:0}; row.entries+=day.entries; row.late+=day.late; weeks.set(start,row);} return [...weeks.values()].sort((a,b)=>a.day.localeCompare(b.day)); }
function isLateQuery(query?:string) { return !!query?.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('tardanza'); }

export function AttendanceAssistant({schoolId,today,open,onClose}:Props) {
  const [from,setFrom]=useState(`${today.slice(0,7)}-01`), [to,setTo]=useState(today);
  const [question,setQuestion]=useState(''), [messages,setMessages]=useState<Message[]>([]), [loading,setLoading]=useState(false);
  const controller=useRef<AbortController|null>(null), nextId=useRef(0), inputRef=useRef<HTMLInputElement>(null), endRef=useRef<HTMLDivElement>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  useEffect(()=>{ if(open) inputRef.current?.focus(); },[open]);
  useEffect(()=>{ if(open) endRef.current?.scrollIntoView({block:'nearest'}); },[messages,loading,open]);
  useEffect(()=>{ if(!open) return; const close=(event:KeyboardEvent)=>{ if(event.key==='Escape') onClose(); }; window.addEventListener('keydown',close); return ()=>window.removeEventListener('keydown',close); },[open,onClose]);
  function period(value:'day'|'week'|'month') { setTo(today); setFrom(value==='day'?today:value==='week'?weekStart(today):`${today.slice(0,7)}-01`); }
  async function ask(value:string) {
    const text=value.trim(); if(!text || loading) return;
    const followup=text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z ]/g,'').replace(/\s+/g,' ').trim();
    const last=[...messages].reverse().find(message=>message.role==='assistant' && !message.error);
    const level= ['y en primaria','y primaria'].includes(followup)?'primary':['y en secundaria','y secundaria'].includes(followup)?'secondary':null;
    const weekly=['muestralo por semana','mostralo por semana','ver por semana','por semana'].includes(followup);
    if(level || weekly) {
      setQuestion('');
      const aggregate=last?.aggregate ?? last?.contextAggregate; const late=isLateQuery(last?.query);
      let answer='Primero consulta un resumen de ingresos o tardanzas para ese período.';
      if(aggregate && level) {const count=late ? aggregate.lateByLevel?.[level] : aggregate.levels[level]; answer=count===undefined ? 'No hay datos de tardanzas por nivel para esta consulta.' : `${level==='primary'?'Primaria':'Secundaria'} · ${aggregate.from} al ${aggregate.to}: ${count} ${late?'tardanzas':'ingresos'} registrados en Puerta.`;}
      if(aggregate && weekly) answer=`Registros por semana del ${aggregate.from} al ${aggregate.to}. Las semanas sin jornadas registradas no se muestran.`;
      setMessages(previous=>[...previous,{id:++nextId.current,role:'user',text},{id:++nextId.current,role:'assistant',text:answer,query:last?.query,aggregate:weekly?aggregate:undefined,contextAggregate:aggregate,weekly:!!aggregate&&weekly,range:last?.range}]); return;
    }
    let requestFrom=from,requestTo=to;
    const previousMonth=['y el mes anterior','y el mes pasado','como fue el mes anterior','como fue el mes pasado'].includes(followup);
    if(previousMonth && last?.range && last.query) { const first=new Date(`${last.range.to.slice(0,7)}-01T00:00:00Z`); requestTo=new Date(first.getTime()-86400000).toISOString().slice(0,10); requestFrom=`${requestTo.slice(0,7)}-01`; }
    const sent = previousMonth && last?.query ? last.query.replace(/\s+(este mes|esta semana|hoy)(?=[?¿!¡.]*$)/i,'') : last && ['y el periodo anterior','y el anterior'].includes(followup) ? 'Comparar con periodo anterior' : last && ['y la semana pasada','y como se compara con la semana pasada'].includes(followup) ? 'Comparar con semana pasada' : last && ['y como se compara con el mes pasado'].includes(followup) ? 'Comparar con mes pasado' : last && ['y las tardanzas','y tardanzas'].includes(followup) ? 'Resumen de tardanzas' : text;
    const request=new AbortController(); controller.current=request;
    setQuestion(''); setLoading(true);
    setMessages(previous=>[...previous,{id:++nextId.current,role:'user',text}]);
    try {
      const response=await fetch(`/api/v1/supervision/attendance-ai?${new URLSearchParams({schoolId})}`,{
        method:'POST',credentials:'same-origin',cache:'no-store',signal:request.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({from:requestFrom,to:requestTo,question:sent}),
      });
      const body=await response.json();
      if(!response.ok) throw new Error(body?.error?.message || 'No se pudo generar la respuesta.');
      if(!request.signal.aborted) setMessages(previous=>[...previous,{id:++nextId.current,role:'assistant',text:previousMonth ? `Del ${requestFrom} al ${requestTo}: ${body.answer}` : body.answer,query:sent,aggregate:body.aggregate,ranking:body.ranking,rankingKind:body.rankingKind,range:{from:requestFrom,to:requestTo},comparison:body.comparison}]);
    } catch(error) {
      if(!request.signal.aborted) setMessages(previous=>[...previous,{id:++nextId.current,role:'assistant',text:error instanceof Error?error.message:'No se pudo completar la consulta.',error:true}]);
    } finally {if(!request.signal.aborted) setLoading(false);}
  }
  async function showDetail(message:Message, row:Ranking) {
    if(loading || !message.range || !message.rankingKind || !row.studentId || !row.yearId) return;
    const request=new AbortController(); controller.current=request; setLoading(true);
    try {
      const response=await fetch(`/api/v1/supervision/attendance-ai?${new URLSearchParams({schoolId})}`,{
        method:'POST',credentials:'same-origin',cache:'no-store',signal:request.signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({...message.range,question:'Detalle',detail:{studentId:row.studentId,yearId:row.yearId,kind:message.rankingKind}}),
      });
      const body=await response.json(); if(!response.ok) throw new Error(body?.error?.message || 'No se pudo cargar el detalle.');
      if(!request.signal.aborted) setMessages(previous=>[...previous,{id:++nextId.current,role:'assistant',text:`${row.name} · ${row.year ?? ''} · ${message.rankingKind==='late'?'Tardanzas':'Jornadas cerradas sin ingreso'} en Puerta`,detail:body.detail}]);
    } catch(error) { if(!request.signal.aborted) setMessages(previous=>[...previous,{id:++nextId.current,role:'assistant',text:error instanceof Error?error.message:'No se pudo cargar el detalle.',error:true}]); }
    finally {if(!request.signal.aborted) setLoading(false);}
  }
  return <aside hidden={!open} aria-label="Asistente IA" className={`${open ? 'flex' : 'hidden'} fixed inset-y-0 right-0 z-50 w-full max-w-[475px] flex-col border-l border-[#e8dbd6] bg-[#fffdfb] shadow-2xl`}>
    <header className="flex items-start justify-between border-b border-[#e8dbd6] px-7 py-6">
      <div><h2 className="font-serif text-[27px] text-ink">Asistente IA</h2><p className="mt-1 text-[13px] text-ink-secondary">Asistencia escolar · Puerta</p></div>
      <button type="button" onClick={onClose} aria-label="Cerrar asistente" className="rounded-lg p-2 text-wine hover:bg-wine/5"><X size={20}/></button>
    </header>
    <div className="flex-1 space-y-5 overflow-y-auto px-7 py-6" aria-live="polite">
      <div><p className="font-semibold text-ink">Hola, ¿qué te gustaría consultar?</p><p className="mt-2 text-sm text-ink-secondary">Consulta ingresos, tardanzas y tendencias de Puerta.</p></div>
      {messages.map(message=><div key={message.id} className={message.role==='user'?'ml-10 rounded-2xl bg-wine px-4 py-3 text-sm text-white':'mr-2 rounded-2xl bg-[#f7f2f0] px-4 py-4 text-sm leading-relaxed text-ink'}>
        {message.role==='assistant' && <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-wine">{message.error?'No se pudo responder':'Asistente'}</p>}
        <p className="whitespace-pre-wrap">{message.text}</p>
        {message.ranking && (message.ranking.length?<ol className="mt-3 space-y-2">{message.ranking.map((row,index)=><li key={`${index}-${row.name}`} className="flex justify-between gap-3 border-t border-wine/10 pt-2"><span>{index+1}. {row.name}{row.year ? ` · ${row.year}`:''}</span>{row.studentId && row.yearId ? <button type="button" disabled={loading} onClick={()=>void showDetail(message,row)} className="font-semibold text-wine underline" aria-label={`Ver ${row.count} registros de ${row.name}`}>{row.count}</button> : <strong>{row.count}</strong>}</li>)}</ol>:<p className="mt-3">No hay registros que coincidan en el período.</p>)}
        {message.detail && (message.detail.length?<ul className="mt-3 space-y-1 border-t border-wine/10 pt-2">{message.detail.map((row,index)=><li key={`${row.day}-${row.section}-${index}`}>{row.day} · Sección {row.section}</li>)}</ul>:<p className="mt-3">No se encontraron registros en este período.</p>)}
        {message.comparison && <div className="mt-3 space-y-2 text-xs"><p><strong>Período actual:</strong> {message.comparison.current.from} al {message.comparison.current.to} · {message.comparison.current.entries} ingresos · {message.comparison.current.late} tardanzas · {message.comparison.current.days} jornadas</p><p><strong>Período anterior:</strong> {message.comparison.previous.from} al {message.comparison.previous.to} · {message.comparison.previous.entries} ingresos · {message.comparison.previous.late} tardanzas · {message.comparison.previous.days} jornadas</p>{(!message.comparison.current.days || !message.comparison.previous.days) && <p>No hay jornadas registradas en uno de los períodos.</p>}</div>}
        {message.aggregate && <div className="mt-4 border-t border-wine/10 pt-3"><p className="font-semibold">{message.aggregate.totals.entries.toLocaleString('es-PE')} ingresos · {message.aggregate.totals.late.toLocaleString('es-PE')} tardanzas</p><p className="mt-1 text-xs text-ink-secondary">Primaria: {message.aggregate.levels.primary} · Secundaria: {message.aggregate.levels.secondary}. Son ingresos por jornada, no estudiantes únicos.</p>
          {message.aggregate.days.length>1 && <details className="mt-3" open={message.weekly||undefined}><summary className="cursor-pointer text-xs font-semibold text-wine"><BarChart3 size={14} className="mr-1 inline"/>Ver {isLateQuery(message.query)?'tardanzas':'ingresos'} por semana</summary><div className="mt-2 space-y-1">{chartWeeks(message.aggregate.days).map(week=><div key={week.day} className="grid grid-cols-[5.3rem_1fr_auto] items-center gap-2 text-xs"><span>{week.day}</span><span className="h-2 rounded bg-wine/10"><span className="block h-2 rounded bg-wine" style={{width:`${100*(isLateQuery(message.query)?week.late:week.entries)/Math.max(1,...chartWeeks(message.aggregate!.days).map(point=>isLateQuery(message.query)?point.late:point.entries))}%`}} /></span><span>{week.entries} ingresos · {week.late} tardanzas</span></div>)}</div><p className="mt-2 text-xs">Cada fecha indica el lunes de inicio; solo se suman jornadas registradas.</p></details>}
          {message.aggregate.days.length>1 && <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-wine"><BarChart3 size={14} className="mr-1 inline"/>Ver ingresos por día</summary><div className="mt-2 space-y-1">{chartDays(message.aggregate.days).map(day=><div key={day.day} className="grid grid-cols-[5.3rem_1fr_3rem] items-center gap-2 text-xs"><span>{day.day}</span><span className="h-2 rounded bg-wine/10"><span className="block h-2 rounded bg-wine" style={{width:`${100*day.entries/Math.max(1,...chartDays(message.aggregate!.days).map(point=>point.entries))}%`}} /></span><span className="text-right">{day.entries}</span></div>)}</div>{message.aggregate.days.length>31&&<p className="mt-2 text-xs">Se muestran los últimos 31 días con datos.</p>}</details>}
        </div>}
      </div>)}
      {loading && <p role="status" className="text-sm text-ink-secondary">Consultando los datos…</p>}
      {!messages.length && <div><p className="mb-3 text-[11px] font-semibold uppercase tracking-wide text-wine">Sugerencias</p><div className="space-y-2">{prompts.map(prompt=><button type="button" key={prompt} onClick={()=>void ask(prompt)} disabled={loading} className="block w-full rounded-xl border border-[#e5d6d1] bg-white px-3 py-2.5 text-left text-sm text-ink hover:bg-wine/5 disabled:opacity-50">{prompt}</button>)}</div></div>}
      <div ref={endRef}/>
    </div>
    <div className="border-t border-[#e8dbd6] px-7 py-4">
      <div className="mb-3 flex flex-wrap gap-1.5 text-xs">{([['day','Hoy'],['week','Esta semana'],['month','Este mes']] as const).map(([value,label])=><button type="button" key={value} onClick={()=>period(value)} disabled={loading} className="rounded-lg bg-wine/5 px-2 py-1.5 text-wine hover:bg-wine/10">{label}</button>)}</div>
      <div className="mb-3 grid grid-cols-2 gap-2 text-xs text-ink-secondary"><label>Desde<input aria-label="Desde" type="date" value={from} max={to} disabled={loading} onChange={e=>setFrom(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e5d6d1] bg-white p-2"/></label><label>Hasta<input aria-label="Hasta" type="date" value={to} min={from} max={today} disabled={loading} onChange={e=>setTo(e.target.value)} className="mt-1 w-full rounded-lg border border-[#e5d6d1] bg-white p-2"/></label></div>
      <form onSubmit={event=>{event.preventDefault();void ask(question);}} className="flex items-center rounded-xl border border-[#dbc9c4] bg-white p-2"><input ref={inputRef} aria-label="Escribe tu pregunta" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={240} placeholder="Escribe tu pregunta…" className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm outline-none"/><button type="submit" disabled={loading||!question.trim()} aria-label="Enviar pregunta" className="rounded-lg bg-wine p-2 text-white disabled:opacity-40"><ArrowUp size={18}/></button></form>
      <p className="mt-2 flex items-center gap-1 text-[11px] text-ink-muted"><Sparkles size={12}/> Consultas de Puerta · Acceso de administración</p>
    </div>
  </aside>;
}
