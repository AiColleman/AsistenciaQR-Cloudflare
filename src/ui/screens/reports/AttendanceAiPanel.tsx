'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BarChart3, Sparkles } from 'lucide-react';

type Month = { month: string; expected: number; entries: number; late: number };
type Day = { day: string; expected: number; entries: number; late: number };
type Analysis = { answer: string; aggregate: { from: string; to: string; days: Day[]; months: Month[]; levels: { primary: number; secondary: number; other: number }; lateRate: number | null } };
type Preset = 'day' | 'week' | 'month' | 'custom';

function firstDay(day: string) { return `${day.slice(0, 4)}-03-01` <= day ? `${day.slice(0, 4)}-03-01` : `${day.slice(0, 4)}-01-01`; }
function weekStart(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - (date.getUTCDay() + 6) % 7);
  return date.toISOString().slice(0, 10);
}

function consecutive(left: string, right: string, daily: boolean) {
  if (daily) return Date.parse(`${right}T00:00:00Z`) - Date.parse(`${left}T00:00:00Z`) === 86400000;
  const [year, month] = left.split('-').map(Number);
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
  return next === right;
}

function TrendChart({ points, daily }: { points: Array<{ label: string; value: number }>; daily: boolean }) {
  const max = Math.max(1, ...points.map(point => point.value));
  const dates = points.map(point => Date.parse(`${point.label}${daily ? '' : '-01'}T00:00:00Z`));
  const span = Math.max(1, dates[dates.length - 1] - dates[0]);
  const plotted = points.map((point, index) => ({ ...point, x: points.length === 1 ? 260 : 34 + (dates[index] - dates[0]) / span * 460, y: 120 - point.value / max * 90 }));
  return <div>
    <svg viewBox="0 0 520 155" className="mt-3 h-auto w-full" role="img" aria-label={`Ingresos por ${daily ? 'día' : 'mes'}. Consulta la tabla para los valores exactos.`}>
      <line x1="34" x2="494" y1="120" y2="120" stroke="#d7c6c9" />
      <line x1="34" x2="494" y1="30" y2="30" stroke="#e8dcdd" strokeDasharray="4 4" />
      <text x="28" y="34" textAnchor="end" fontSize="10" fill="#75666a">{max}</text>
      <text x="28" y="124" textAnchor="end" fontSize="10" fill="#75666a">0</text>
      {plotted.slice(1).map((point, index) => consecutive(plotted[index].label, point.label, daily) && <line key={`${point.label}-line`} x1={plotted[index].x} y1={plotted[index].y} x2={point.x} y2={point.y} stroke="#76283c" strokeWidth="2.5" />)}
      {plotted.map(point => <circle key={point.label} cx={point.x} cy={point.y} r="3.5" fill="#76283c"><title>{point.label}: {point.value} ingresos</title></circle>)}
      <text x="34" y="145" fontSize="10" fill="#75666a">{points[0].label}</text>
      {points.length > 1 && <text x="494" y="145" textAnchor="end" fontSize="10" fill="#75666a">{points[points.length - 1].label}</text>}
    </svg>
    <details className="mt-2 text-xs text-ink-secondary"><summary className="cursor-pointer font-semibold text-wine">Ver valores exactos</summary><div className="mt-2 max-h-48 overflow-auto"><table className="w-full text-left"><thead><tr><th className="py-1">Período</th><th className="py-1 text-right">Ingresos</th></tr></thead><tbody>{points.map(point => <tr key={point.label} className="border-t border-wine/10"><td className="py-1">{point.label}</td><td className="py-1 text-right tabular-nums">{point.value}</td></tr>)}</tbody></table></div></details>
  </div>;
}

export function AttendanceAiPanel({ schoolId, today, refreshToken }: { schoolId: string; today: string; refreshToken: number }) {
  const [from, setFrom] = useState(() => firstDay(today));
  const [to, setTo] = useState(today);
  const [preset, setPreset] = useState<Preset>('custom');
  const [question, setQuestion] = useState('');
  const [data, setData] = useState<Analysis | null>(null);
  const [stats, setStats] = useState<Analysis['aggregate'] | null>(null);
  const [statsError, setStatsError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  useEffect(() => () => requestRef.current?.abort(), []);
  useEffect(() => {
    if (preset === 'custom') return;
    setTo(today);
    setFrom(preset === 'day' ? today : preset === 'week' ? weekStart(today) : `${today.slice(0, 7)}-01`);
  }, [today, preset]);
  useEffect(() => {
    const controller = new AbortController();
    requestRef.current?.abort(); requestRef.current = null;
    setLoading(false); setData(null); setError('');
    setStats(null); setStatsError('');
    const params = new URLSearchParams({ schoolId, from, to });
    fetch(`/api/v1/supervision/attendance-ai?${params}`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal })
      .then(async response => { const body = await response.json(); if (!response.ok) throw new Error(body?.error?.message || 'No se pudieron cargar las estadísticas.'); return body; })
      .then(body => { if (!controller.signal.aborted) setStats(body.aggregate); })
      .catch(err => { if (!controller.signal.aborted) setStatsError(err instanceof Error ? err.message : 'No se pudieron cargar las estadísticas.'); });
    return () => controller.abort();
  }, [schoolId, from, to, refreshToken]);
  async function ask(value: string) {
    if (!value.trim() || loading) return;
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setQuestion(value); setLoading(true); setError(''); setData(null);
    try {
      const response = await fetch(`/api/v1/supervision/attendance-ai?${new URLSearchParams({ schoolId })}`, {
        method: 'POST', credentials: 'same-origin', cache: 'no-store', signal: controller.signal,
        headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from, to, question: value }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(body?.error?.message || 'No se pudo generar el análisis.');
      if (!controller.signal.aborted) setData(body as Analysis);
    } catch (err) {
      if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'No se pudo generar el análisis.');
    } finally { if (!controller.signal.aborted) setLoading(false); }
  }
  function selectPreset(value: Preset) {
    setPreset(value); setData(null); setError('');
    if (value === 'custom') return;
    setTo(today);
    setFrom(value === 'day' ? today : value === 'week' ? weekStart(today) : `${today.slice(0, 7)}-01`);
  }
  const dayChart = preset === 'day' || preset === 'week' || preset === 'month';
  const bars = dayChart ? (stats?.days ?? []).map(row => ({ label: row.day, value: row.entries })) : (stats?.months ?? []).map(row => ({ label: row.month, value: row.entries }));
  const maxLevel = Math.max(1, stats?.levels.primary ?? 0, stats?.levels.secondary ?? 0, stats?.levels.other ?? 0);
  return <section className="overflow-hidden rounded-2xl border border-wine/15 bg-white" aria-labelledby="attendance-ai-title">
    <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
      <div>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-wine"><Sparkles className="h-4 w-4" aria-hidden="true"/>Análisis con IA</p>
        <h2 id="attendance-ai-title" className="mt-2 font-serif text-2xl text-ink">Pregunta por los ingresos</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-secondary">Consulta los datos de Puerta y compara la asistencia por nivel o mes.</p>
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filtro de período">{([['day','Hoy'], ['week','Esta semana'], ['month','Este mes'], ['custom','Rango de fechas']] as const).map(([value,label]) => <button type="button" key={value} disabled={loading} aria-pressed={preset===value} onClick={() => selectPreset(value)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${preset===value?'bg-wine text-white':'bg-wine/5 text-wine'} disabled:opacity-50`}>{label}</button>)}</div>
        <div className="mt-5 grid grid-cols-2 gap-3 text-xs font-semibold text-ink-secondary">
          <label>Desde<input type="date" value={from} max={to} disabled={loading} onChange={e => { setPreset('custom'); setFrom(e.target.value); setData(null); }} className="mt-1 block w-full rounded-lg border border-hairline bg-white p-2 text-sm text-ink"/></label>
          <label>Hasta<input type="date" value={to} min={from} max={today} disabled={loading} onChange={e => { setPreset('custom'); setTo(e.target.value); setData(null); }} className="mt-1 block w-full rounded-lg border border-hairline bg-white p-2 text-sm text-ink"/></label>
        </div>
        <form className="mt-4 flex gap-2" onSubmit={event => { event.preventDefault(); void ask(question); }}>
          <label className="sr-only" htmlFor="attendance-ai-question">Pregunta sobre asistencia</label>
          <input id="attendance-ai-question" value={question} onChange={e => setQuestion(e.target.value)} maxLength={240} placeholder="Ej. ¿Qué mes tuvo más ingresos?" className="min-w-0 flex-1 rounded-xl border border-hairline bg-[#faf7f5] px-3 py-3 text-sm text-ink"/>
          <button disabled={loading || !question.trim()} className="inline-flex items-center gap-2 rounded-xl bg-wine px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{loading ? 'Analizando…' : 'Preguntar'}<ArrowUpRight className="h-4 w-4"/></button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">{[...(preset==='day'?['¿Cómo van los ingresos hoy?']:preset==='week'?['¿Cómo variaron los ingresos esta semana?']:[]), 'Resumen de asistencia', 'Comparar primaria y secundaria', '¿Qué mes tuvo más ingresos?', 'Tendencia de tardanzas'].map(q => <button type="button" key={q} disabled={loading} onClick={() => void ask(q)} className="rounded-full border border-wine/15 px-3 py-1.5 text-xs text-wine hover:bg-wine/5 disabled:opacity-50">{q}</button>)}</div>
        <p className="mt-3 text-xs text-ink-muted">Consultas generales de Puerta, sin nombres ni DNI. La respuesta puede contener errores.</p>
      </div>
      <div className="rounded-xl bg-[#f7f0eb] p-5" aria-live="polite">
        {error ? <p role="alert" className="text-sm text-rose-800">{error}</p> : data ? <>
          <p className="text-xs font-semibold uppercase tracking-wider text-wine">Lectura del período</p>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">{data.answer}</p>
        </> : <div className="flex min-h-36 flex-col justify-center"><BarChart3 className="h-7 w-7 text-wine/50"/><p className="mt-3 font-serif text-xl text-ink">Un vistazo a tus datos</p><p className="mt-2 text-sm text-ink-secondary">Elige un período y haz una pregunta para ver el análisis y el gráfico mensual.</p></div>}
        {statsError && <p role="alert" className="mt-3 text-xs text-rose-800">{statsError}</p>}
        {stats && stats.months.length === 0 && <p className="mt-3 text-xs text-ink-muted">No hay jornadas registradas en el período.</p>}
        {stats && bars.length > 0 && <div className="mt-5 border-t border-wine/10 pt-4"><p className="flex items-center gap-2 text-xs font-semibold text-ink"><BarChart3 className="h-4 w-4 text-wine"/>{dayChart?'Ingresos por día':'Ingresos por mes'}</p><TrendChart points={bars} daily={dayChart}/><p className="mt-3 text-xs text-ink-muted">Solo se muestran jornadas registradas; los espacios indican fechas sin datos. Los ingresos no son estudiantes únicos.</p></div>}
        {stats && stats.months.length > 0 && <div className="mt-4 border-t border-wine/10 pt-4"><p className="text-xs font-semibold text-ink">Cantidad de ingresos por nivel</p><div className="mt-3 space-y-2">{[['Primaria', stats.levels.primary], ['Secundaria', stats.levels.secondary], ...(stats.levels.other ? [['Otros niveles', stats.levels.other] as [string, number]] : [])].map(([label, value]) => <div key={label} className="grid grid-cols-[5.5rem_1fr_3rem] items-center gap-2 text-xs"><span>{label}</span><span className="h-2 overflow-hidden rounded-full bg-wine/10"><span className="block h-full rounded-full bg-wine" style={{ width: `${100 * Number(value) / maxLevel}%` }}/></span><span className="text-right tabular-nums">{value}</span></div>)}</div><p className="mt-3 text-xs text-ink-muted">Cantidades, no porcentajes de asistencia.</p></div>}
      </div>
    </div>
  </section>;
}
