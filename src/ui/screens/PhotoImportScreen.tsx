'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, FileImage, FileSpreadsheet, RefreshCw, Upload, AlertCircle, ShieldCheck } from 'lucide-react';

interface Item { id:string; file_name:string; status:string; error_code:string|null; retryable:boolean; code:string|null; given_names:string|null; family_names:string|null }
interface Job { id:string; academicYearId:string; status:string; archiveReady:boolean; replaceExisting:boolean; missingCount:number; counts:Record<string,number>; items:Item[]; previewToken?:string; expiresAt:string }
const messages:Record<string,string>={NO_MATCH:'Sin coincidencia en este padrón',AMBIGUOUS_IDENTIFIER:'Identificador ambiguo',DUPLICATE_STUDENT:'Más de un archivo para el estudiante',EXISTING_PHOTO:'Se conserva la fotografía actual',PROCESSING_UNAVAILABLE:'Servicio temporalmente no disponible',VALIDATION_ERROR:'Imagen dañada o no admitida',CONFLICT:'La matrícula o la fotografía cambió',FORBIDDEN:'El permiso ya no está vigente',ATTEMPTS_EXHAUSTED:'Se agotaron los intentos',IMPORT_EXPIRED:'El lote venció'};
const labels:Record<string,string>={READY:'Lista para cargar',PROCESSING:'Procesando',DONE:'Cargada',SKIPPED:'Conservada',REJECTED:'No se cargará',FAILED:'Con error'};

export function PhotoImportScreen({schoolId,yearId,onBack,onAccessFailure}:{schoolId:string;yearId:string;onBack:()=>void;onAccessFailure:(status:'expired'|'forbidden')=>void}) {
  const [archive,setArchive]=useState<File|null>(null),[mapping,setMapping]=useState<File|null>(null);
  const [replace,setReplace]=useState(false),[job,setJob]=useState<Job|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [filter,setFilter]=useState('ALL');
  const [refreshRequired,setRefreshRequired]=useState(false);
  const uploadKey=useRef(crypto.randomUUID()),actionKey=useRef<{signature:string;key:string}|null>(null);
  const storageKey=`photo-import:${schoolId}:${yearId}`;
  const query=new URLSearchParams({schoolId}).toString();
  async function read(response:Response):Promise<Job> {
    const data=await response.json();
    if(response.status===401)onAccessFailure('expired');
    if(response.status===403)onAccessFailure('forbidden');
    if(!response.ok)throw new Error(data?.error?.message||'No se pudo procesar la importación.');
    return data as Job;
  }
  function remember(id:string|null){try{if(id)sessionStorage.setItem(storageKey,id);else sessionStorage.removeItem(storageKey);}catch{/* Status remains usable when browser storage is disabled. */}}
  useEffect(()=>{
    const controller=new AbortController();
    let id:string|null=null;try{id=sessionStorage.getItem(storageKey);}catch{}
    if(id){setBusy(true);fetch(`/api/v1/photo-imports/${encodeURIComponent(id)}?${query}`,{cache:'no-store',credentials:'same-origin',signal:controller.signal})
      .then(read).then(data=>{if(!controller.signal.aborted)setJob(data);})
      .catch(e=>{if(!controller.signal.aborted){remember(null);setError(e instanceof Error?e.message:'No se pudo recuperar el lote.');}})
      .finally(()=>{if(!controller.signal.aborted)setBusy(false);});}
    return()=>controller.abort();
  // The selected school/year defines the entire lifetime of this screen.
  },[schoolId,yearId]);
  const pending=(job?.counts.READY??0)+(job?.counts.PROCESSING??0);
  useEffect(()=>{
    if(!job||job.status!=='COMMITTED'||(!pending&&!refreshRequired))return;
    const controller=new AbortController();
    const timer=window.setTimeout(()=>{
      fetch(`/api/v1/photo-imports/${job.id}?${query}`,{credentials:'same-origin',cache:'no-store',signal:controller.signal})
        .then(read).then(data=>{if(!controller.signal.aborted){setJob(data);setRefreshRequired(false);actionKey.current=null;setError('');}})
        .catch(e=>{if(!controller.signal.aborted){setError(e instanceof Error?e.message:'No se pudo actualizar el progreso.');setJob(previous=>previous?{...previous}:previous);}});
    },5000);
    return()=>{window.clearTimeout(timer);controller.abort();};
  },[job,pending,refreshRequired]);
  function reset(){remember(null);setJob(null);setRefreshRequired(false);setError('');setFilter('ALL');uploadKey.current=crypto.randomUUID();actionKey.current=null;}
  async function preview(event:React.FormEvent){
    event.preventDefault();if(!archive||busy)return;
    if(archive.size>20*1024*1024||!archive.name.toLowerCase().endsWith('.zip')){setError('Selecciona un ZIP de hasta 20 MB.');return;}
    if(mapping&&(mapping.size>1024*1024||!(/\.(csv|xlsx)$/i.test(mapping.name)))){setError('La relación debe ser Excel o CSV, de hasta 1 MB.');return;}
    setBusy(true);setError('');
    try{const form=new FormData();form.append('archive',archive);if(mapping)form.append('mapping',mapping);
      const params=new URLSearchParams({schoolId,academicYearId:yearId,replaceExisting:String(replace)});
      const data=await read(await fetch(`/api/v1/photo-imports?${params}`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Idempotency-Key':uploadKey.current},body:form}));
      remember(data.id);setJob(data);
    }catch(e){setError(e instanceof Error?e.message:'No se pudo revisar el ZIP.');}finally{setBusy(false);}
  }
  async function act(action:'confirm'|'retry'){
    if(!job||busy||refreshRequired)return;
    const body=JSON.stringify(action==='confirm'?{action,previewToken:job.previewToken,confirmedCount:job.counts.READY??0}:{action});
    const signature=job.id+body;
    if(actionKey.current?.signature!==signature)actionKey.current={signature,key:crypto.randomUUID()};
    setBusy(true);setError('');
    try{await read(await fetch(`/api/v1/photo-imports/${job.id}?${query}`,{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json','Idempotency-Key':actionKey.current.key},body}));
      setJob(previous=>previous?{...previous,status:'COMMITTED'}:previous);
      setRefreshRequired(true);
      setJob(await read(await fetch(`/api/v1/photo-imports/${job.id}?${query}`,{credentials:'same-origin',cache:'no-store'})));
      setRefreshRequired(false);
      actionKey.current=null;
    }catch(e){setError(e instanceof Error?e.message:'No se pudo confirmar el lote.');}finally{setBusy(false);}
  }
  const reviewed=job?.status==='PREVIEWED',done=job?.counts.DONE??0,ready=job?.counts.READY??0;
  const retryCount=job?.items.filter(i=>i.status==='FAILED'&&i.retryable).length??0;
  const total=job?Object.values(job.counts).reduce((a,b)=>a+b,0):0;
  const items=job?.items.filter(i=>filter==='ALL'||filter==='ERROR'&&['FAILED','REJECTED'].includes(i.status)||i.status===filter)??[];
  const primary='inline-flex items-center justify-center gap-2 rounded-xl bg-wine px-5 py-3 text-sm font-semibold text-white hover:bg-wine-hover disabled:cursor-not-allowed disabled:opacity-50';
  return <section className="space-y-6" aria-busy={busy}>
    <button type="button" onClick={onBack} disabled={busy} className="inline-flex items-center gap-2 text-sm text-ink-secondary disabled:opacity-50"><ArrowLeft className="size-4"/>Volver al padrón</button>
    <div><h2 className="font-serif text-3xl text-ink">Fotografías del padrón</h2><p className="mt-2 text-sm text-ink-secondary">Asocia las fotografías al año del padrón seleccionado mediante el DNI del estudiante.</p></div>
    <ol aria-label="Etapas de importación" className="flex flex-wrap gap-5 text-sm text-ink-muted">{['Archivos','Revisión','Progreso'].map((s,i)=><li key={s} aria-current={(job?reviewed?1:2:0)===i?'step':undefined} className={(job?reviewed?1:2:0)===i?'font-semibold text-wine':''}>{i+1}. {s}</li>)}</ol>
    {error&&<p role="alert" className="flex gap-2 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><AlertCircle className="size-5 shrink-0"/>{error}</p>}
    {!job?<form onSubmit={preview} className="space-y-5 rounded-2xl border border-hairline bg-white p-5 sm:p-7">
      <h3 className="text-lg font-semibold">Seleccionar archivos</h3>
      <label className="flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-wine/40 bg-wine/5 p-6"><Upload className="size-7 shrink-0 text-wine"/><span className="min-w-0 flex-1"><span className="block break-all font-semibold">{archive?.name??'Seleccionar ZIP de fotografías'}</span><span className="mt-1 block text-xs text-ink-secondary">{archive?`${(archive.size/1024/1024).toFixed(1)} MB · Cambiar ZIP`:'Hasta 20 MB y 1000 fotos · JPG, PNG o WebP de hasta 2 MB por foto'}</span></span><input type="file" accept=".zip" disabled={busy} className="sr-only" onChange={e=>{setArchive(e.target.files?.[0]??null);uploadKey.current=crypto.randomUUID();}}/></label>
      <p className="text-sm text-ink-secondary">Ejemplo: <code className="font-mono">00123456.jpg</code> se asocia al DNI <code className="font-mono">00123456</code> del padrón.</p>
      <label className="block text-sm font-semibold"><span className="mb-2 flex items-center gap-2"><FileSpreadsheet className="size-4 text-wine"/>Relación Excel o CSV · opcional</span><input type="file" accept=".csv,.xlsx" disabled={busy} className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:border-hairline file:bg-white file:px-3 file:py-2" onChange={e=>{setMapping(e.target.files?.[0]??null);uploadKey.current=crypto.randomUUID();}}/></label>
      <p className="text-xs leading-relaxed text-ink-secondary">Si las imágenes se llaman IMG_001.jpg, utiliza las columnas <code>identifier</code> y <code>file</code> para relacionarlas. Guarda el DNI como texto de 8 dígitos para conservar los ceros iniciales. La relación admite hasta 1 MB.</p>
      <label className="flex items-start gap-3 border-t border-hairline pt-5 text-sm"><input type="checkbox" checked={replace} disabled={busy} onChange={e=>{setReplace(e.target.checked);uploadKey.current=crypto.randomUUID();}} className="mt-1 accent-wine"/><span><strong>Reemplazar fotografías existentes</strong><span className="mt-1 block text-ink-secondary">Sin marcar, las fotografías actuales se conservan.</span></span></label>
      <button type="submit" disabled={!archive||busy} className={primary}>{busy?'Revisando archivos…':'Revisar coincidencias'}<ArrowRight className="size-4"/></button>
    </form>:<>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-hairline bg-white sm:flex-row">
        <div className="flex min-w-56 items-center gap-5 bg-wine-deep px-6 py-5 text-white"><CheckCircle2 className="size-6"/><div><p className="text-xs">{reviewed?'Listas para cargar':'Fotografías cargadas'}</p><p className="font-serif text-4xl">{reviewed?ready:done}<span className="ml-2 font-sans text-sm text-white/75">de {total}</span></p></div></div>
        <dl className="grid flex-1 grid-cols-2 gap-5 p-5 text-sm sm:grid-cols-3"><div><dt className="text-xs text-ink-muted">{reviewed?'Con foto · se conservan':'Pendientes'}</dt><dd className="mt-1 text-xl font-semibold">{reviewed?job.counts.SKIPPED??0:pending}</dd></div><div><dt className="text-xs text-ink-muted">Con error</dt><dd className="mt-1 text-xl font-semibold">{(job.counts.REJECTED??0)+(job.counts.FAILED??0)}</dd></div><div><dt className="text-xs text-ink-muted">{reviewed?'Estudiantes sin archivo':'Errores recuperables'}</dt><dd className="mt-1 text-xl font-semibold">{reviewed?job.missingCount:retryCount}</dd></div></dl>
      </div>
      {!reviewed&&<div className="space-y-2"><p role="status" className="text-sm text-ink-secondary">{job.status==='EXPIRED'?'El lote venció. Inicia una nueva carga.':refreshRequired?'Actualizando el estado del lote…':pending?'La importación continúa en segundo plano. Puedes seguir usando el sistema.':'Procesamiento del lote terminado. Revisa los resultados.'}</p><progress aria-label="Fotografías procesadas" max={Math.max(total,1)} value={total-pending} className="h-2 w-full accent-wine"/></div>}
      <div className="overflow-hidden rounded-2xl border border-hairline bg-white"><div className="flex flex-wrap gap-2 border-b border-hairline p-4" aria-label="Filtrar fotografías">{[['ALL','Todas'],['READY','Listas'],['DONE','Cargadas'],['SKIPPED','Conservadas'],['ERROR','Con error']].map(([value,label])=><button type="button" key={value} aria-pressed={filter===value} onClick={()=>setFilter(value)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${filter===value?'bg-wine text-white':'bg-wine/5 text-ink-secondary'}`}>{label}</button>)}</div>
        <div className="max-h-[28rem] overflow-auto"><table className="w-full min-w-[38rem] text-left text-sm"><thead className="sticky top-0 bg-[#f3eae1]"><tr>{['Archivo','Estudiante','Resultado'].map(s=><th key={s} className="px-5 py-3 text-xs font-semibold">{s}</th>)}</tr></thead><tbody>{items.map(item=><tr key={item.id} className="border-t border-hairline"><td className="max-w-72 break-all px-5 py-4"><span className="inline-flex items-center gap-2"><FileImage className="size-4 shrink-0 text-wine"/>{item.file_name}</span></td><td className="px-5 py-4">{item.code?<><span className="block">{item.given_names} {item.family_names}</span><span className="font-mono text-xs text-ink-muted">{item.code}</span></>:'Sin coincidencia'}</td><td className="px-5 py-4"><span className={`rounded-md px-2 py-1 text-xs font-medium ${['FAILED','REJECTED'].includes(item.status)?'bg-rose-50 text-rose-900':item.status==='DONE'?'bg-emerald-50 text-emerald-900':'bg-wine/5 text-wine'}`}>{labels[item.status]??item.status}</span>{item.error_code&&<p className="mt-2 max-w-64 text-xs text-ink-secondary">{messages[item.error_code]??'Revisa este archivo antes de volver a cargarlo.'}</p>}</td></tr>)}</tbody></table>{!items.length&&<p className="p-5 text-sm text-ink-secondary">No hay fotografías en este estado.</p>}</div>
      </div>
      <div className="flex flex-wrap gap-3">{reviewed?<button type="button" disabled={busy||!ready||!job.previewToken||!job.archiveReady} onClick={()=>void act('confirm')} className={primary}>{busy?'Confirmando…':`Confirmar ${ready} fotos`}<ArrowRight className="size-4"/></button>:<button type="button" disabled={busy||refreshRequired||!retryCount||job.status==='EXPIRED'} onClick={()=>void act('retry')} className={primary}><RefreshCw className="size-4"/>{busy?'Reintentando…':`Reintentar ${retryCount} recuperables`}</button>}<button type="button" disabled={busy} onClick={reset} className="rounded-xl border border-wine/20 bg-white px-5 py-3 text-sm font-semibold text-wine">{reviewed?'Cambiar archivos':'Revisar otro lote'}</button></div>
      <p className="flex items-start gap-2 text-xs leading-relaxed text-ink-secondary"><ShieldCheck className="size-4 shrink-0"/>{reviewed?'Solo se cargarán las coincidencias válidas. Las imágenes dañadas pueden fallar durante el procesamiento.':'Las fotografías son privadas. Los errores no se muestran como cargas exitosas.'}</p>
    </>}
  </section>;
}
