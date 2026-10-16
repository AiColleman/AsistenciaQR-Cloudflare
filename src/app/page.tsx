'use client';

import React, { useState } from 'react';
import Image from 'next/image';

interface RoleCard {
  id: string;
  role: string;
  badge: string;
  badgeClass: string;
  icon: string;
  title: string;
  description: string;
  features: string[];
  sampleCredentials: { email: string; roleName: string };
}

const ROLES: RoleCard[] = [
  {
    id: 'gate',
    role: 'GATE_OPERATOR',
    badge: 'CONTROL DE PUERTA',
    badgeClass: 'badge-pill',
    icon: '⚡',
    title: 'Operador de Puerta',
    description:
      'Escaneo óptico ultrarrápido (<200ms) de credenciales QR con celulares modestos, soporte para dos turnos (mañana y tarde) y teclado numérico de contingencia.',
    features: [
      'Escaneo QR < 200 ms sin lag de cámara',
      'Ingreso manual por DNI con teclado numérico rápido',
      'Doble turno configurable (Primaria mañana / Secundaria tarde)',
      'Modo nocturno y alto contraste para exteriores (WCAG 2.2 AA)',
    ],
    sampleCredentials: {
      email: 'operador.puerta@colegio.edu.pe',
      roleName: 'Operador de Control de Ingreso',
    },
  },
  {
    id: 'teacher',
    role: 'TEACHER',
    badge: 'CONTROL DE AULA',
    badgeClass: 'badge-cyan',
    icon: '📝',
    title: 'Docente y Tutor de Sección',
    description:
      'Toma de lista diaria en un solo toque, organizada por sección anual (no por salón físico). Sin cierres automáticos ni falsas ausencias generadas por el sistema.',
    features: [
      'Pase de lista con 1 toque por estudiante',
      'Sección anual independiente del aula física rotativa',
      'Sin ausencias automáticas: sesiones pendientes permanecen abiertas',
      'Rectificación auditada de asistencia durante la jornada lectiva',
    ],
    sampleCredentials: {
      email: 'tutor.4a@colegio.edu.pe',
      roleName: 'Tutor de 4° Grado A Primaria',
    },
  },
  {
    id: 'guardian',
    role: 'GUARDIAN',
    badge: 'PORTAL FAMILIAR',
    badgeClass: 'badge-indigo',
    icon: '👨‍👩‍👧',
    title: 'Portal de Familias',
    description:
      'Tranquilidad y transparencia inmediata para los apoderados. Consulta de ingresos, tardanzas y constancias sin spam ni cobros de WhatsApp.',
    features: [
      'Notificaciones Push nativas al celular a costo $0',
      'Historial de asistencia y constancias de puntualidad',
      'Aislamiento estricto: cada apoderado ve únicamente a sus hijos (Anti-IDOR)',
      'Cero exposición de números telefónicos o datos a Meta / WhatsApp',
    ],
    sampleCredentials: {
      email: 'familia.rios@correo.pe',
      roleName: 'Apoderado Acreditado',
    },
  },
  {
    id: 'admin',
    role: 'ADMIN',
    badge: 'SUPERVISIÓN Y DIRECCIÓN',
    badgeClass: 'badge-pill',
    icon: '🛡️',
    title: 'Dirección y Administración',
    description:
      'Monitoreo en vivo de asistencia institucional para 800+ estudiantes, detección instantánea de discrepancias puerta vs aula y exportación oficial.',
    features: [
      'Detección de discrepancias en vivo (Ingresó a puerta pero falta en aula)',
      'Exportación oficial a formatos normativos (CSV y PDF ministerial)',
      'Gestión de matrículas, vacantes, carnets y credenciales con foto',
      'Auditoría inmutable append-only con PostgreSQL 18.6 real',
    ],
    sampleCredentials: {
      email: 'direccion@colegio.edu.pe',
      roleName: 'Director Institucional / Administrador',
    },
  },
];

const FAQS = [
  {
    q: '¿Por qué no usamos WhatsApp para enviar avisos de asistencia?',
    a: 'WhatsApp Business API cobra por cada conversación iniciada. Para un colegio de 800 alumnos con 200 días lectivos, enviar avisos diarios por WhatsApp cuesta entre $5,000 y $8,000 USD al año. AsisControl v3 utiliza Web Push nativo en la app escolar, entregando notificaciones instantáneas al celular del padre o docente a costo $0.00 y sin exponer los números a Meta.',
  },
  {
    q: '¿Qué pasa si un estudiante olvida su carnet o QR físico?',
    a: 'El operador de puerta cuenta con teclado numérico rápido para ingresar los 8 dígitos del DNI. El sistema valida la identidad con la foto oficial en menos de 200ms y registra el ingreso legítimo sin retrasar la fila.',
  },
  {
    q: '¿Cómo se maneja que un mismo salón físico albergue dos secciones distintas?',
    a: 'El sistema asocia la asistencia a la sección académica (ej. "4° Grado A - Mañana" y "2° Año B - Tarde"), nunca al aula de ladrillo. Esto garantiza que las rotaciones de talleres, laboratorios o turnos jamás corrompan el padrón.',
  },
  {
    q: '¿Qué ocurre si se interrumpe la conexión a internet en la puerta?',
    a: 'AsisControl v3 está diseñado con resiliencia operativa: no inventa colas locales corruptibles. Cuenta con un flujo de contingencia institucional auditado y consulta de operaciones inciertas al reanudar la red.',
  },
];

export default function LandingPage() {
  const [selectedRole, setSelectedRole] = useState<RoleCard | null>(null);
  const [faqOpen, setFaqOpen] = useState<number | null>(0);
  const [studentSimCount, setStudentSimCount] = useState<number>(800);

  // Calculadora de ahorro frente a WhatsApp
  const annualMessages = studentSimCount * 200; // 200 días
  const whatsappAnnualCost = (annualMessages * 0.035).toLocaleString('es-PE', {
    maximumFractionDigits: 0,
  });

  return (
    <div className="bg-grid-pattern relative min-h-screen text-slate-100 selection:bg-emerald-500 selection:text-slate-950">
      {/* Ambient Radial Lights */}
      <div className="radial-glow-top" />
      <div className="radial-glow-cyan" style={{ top: '650px', right: '-150px' }} />

      {/* Top Banner */}
      <div className="relative z-10 border-b border-white/5 bg-slate-950/70 px-4 py-2 text-center text-xs backdrop-blur-md">
        <span className="font-semibold text-emerald-400">FASE 1 CERTIFICADA</span>
        <span className="mx-2 text-slate-600">|</span>
        <span className="text-slate-400">
          Arquitectura ODD/TDD · 71 pruebas passing · PostgreSQL 18.6 Real · WCAG 2.2 AA
        </span>
      </div>

      {/* Header / Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 shadow-lg shadow-emerald-500/25">
              <span className="text-xl font-black text-slate-950">A</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-tight text-white text-lg font-heading">
                  AsisControl
                </span>
                <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-400 border border-emerald-500/30">
                  v3
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium hidden sm:block">
                Control Escolar & Asistencia en Tiempo Real
              </p>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            <a href="#modulos" className="transition hover:text-emerald-400">
              Módulos
            </a>
            <a href="#roles" className="transition hover:text-emerald-400">
              Roles y Accesos
            </a>
            <a href="#ahorro" className="transition hover:text-emerald-400 flex items-center gap-1.5">
              <span className="text-emerald-400">Ahorro $0 WhatsApp</span>
              <span className="rounded-full bg-emerald-500/20 px-1.5 py-0.2 text-[10px] font-bold text-emerald-300">
                100%
              </span>
            </a>
            <a href="#arquitectura" className="transition hover:text-emerald-400">
              Garantías RNF
            </a>
            <a href="#faq" className="transition hover:text-emerald-400">
              Preguntas
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setSelectedRole(ROLES[0])}
              className="btn-primary text-xs sm:text-sm py-2 px-4 sm:py-2.5 sm:px-5"
            >
              <span className="live-dot" />
              <span>Acceso al Sistema</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* HERO SECTION */}
        <section className="pt-16 pb-20 text-center sm:pt-24 lg:pt-28">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-semibold text-emerald-300 shadow-sm shadow-emerald-500/20 mb-8 animate-fade-in">
            <span className="live-dot" />
            <span>Tiempo Real a Costo $0 · Sin Pagar WhatsApp API · Primaria y Secundaria</span>
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight sm:text-6xl lg:text-7xl font-heading">
            Control de Asistencia Escolar en Tiempo Real.{' '}
            <span className="gradient-text-emerald">Cero Burocracia. Cero Costo de Mensajería.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-slate-400 sm:text-lg lg:text-xl">
            La plataforma institucional que independiza el control de ingreso en puerta y el pase
            de lista en aula para más de 800 estudiantes. Notificaciones instantáneas al docente y
            a la familia mediante Web Push nativo.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => setSelectedRole(ROLES[0])}
              className="btn-primary text-base py-3.5 px-8 shadow-xl shadow-emerald-500/20"
            >
              <span>Explorar Demo por Rol</span>
              <span>→</span>
            </button>
            <a href="#ahorro" className="btn-secondary text-base py-3.5 px-8">
              <span>Comparar Ahorro vs WhatsApp</span>
            </a>
          </div>

          {/* Live Activity Counter Badges */}
          <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 border border-white/5 px-3 py-1.5">
              <span className="font-bold text-white">800+</span> Estudiantes en 2 Turnos
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 border border-white/5 px-3 py-1.5">
              <span className="font-bold text-emerald-400">&lt; 200 ms</span> Tiempo de Escaneo
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 border border-white/5 px-3 py-1.5">
              <span className="font-bold text-cyan-400">100%</span> Privacidad de Menores (HMAC)
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 border border-white/5 px-3 py-1.5">
              <span className="font-bold text-amber-400">$0 USD</span> Gasto de Notificaciones
            </div>
          </div>

          {/* HERO VISUAL MOCKUP */}
          <div className="mt-16 relative mx-auto max-w-5xl rounded-2xl border border-white/10 bg-slate-950/80 p-2 sm:p-4 shadow-2xl shadow-emerald-950/40">
            <div className="overflow-hidden rounded-xl border border-white/10 relative group">
              <Image
                src="/images/hero-dashboard.jpg"
                alt="Panel de Control de Asistencia y Escáner AsisControl v3"
                width={1920}
                height={1080}
                className="w-full h-auto object-cover transition-transform duration-700 group-hover:scale-[1.01]"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
              
              {/* Floating Live Ticker on Top of Dashboard */}
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-xl border border-white/15 bg-slate-900/90 p-3 sm:p-4 backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <span className="live-dot" />
                  <div className="text-left">
                    <p className="text-xs font-bold text-white flex items-center gap-2">
                      <span>Último Ingreso Verificado en Vivo</span>
                      <span className="rounded bg-emerald-500/20 px-1.5 py-0.2 text-[10px] text-emerald-300 font-mono">
                        CONFIRMADO
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-300 font-mono mt-0.5">
                      14:32:05 · Mateo Ríos · 4° Primaria A · Puerta Principal
                    </p>
                  </div>
                </div>
                <div className="text-right hidden sm:block">
                  <p className="text-[11px] text-slate-400">RPO: 24h · RTO: 4h</p>
                  <p className="text-xs font-semibold text-emerald-400">PostgreSQL 18.6 Sincronizado</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: ROLES & INTERACTIVE DEMO SELECTOR */}
        <section id="roles" className="py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="badge-pill mb-3">EXPERIENCIA POR PERFIL</span>
            <h2 className="text-3xl font-extrabold sm:text-4xl lg:text-5xl font-heading">
              Una Experiencia Diseñada a la Medida de Cada Rol Escolar
            </h2>
            <p className="mt-4 text-slate-400 text-base sm:text-lg">
              Selecciona cualquier perfil para simular el flujo operativo con las reglas
              institucionales y permisos de seguridad verificados.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {ROLES.map((r) => (
              <div
                key={r.id}
                onClick={() => setSelectedRole(r)}
                className="glass-panel p-6 sm:p-8 cursor-pointer text-left relative overflow-hidden group"
              >
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{r.icon}</span>
                    <div>
                      <span className={r.badgeClass}>{r.badge}</span>
                      <h3 className="text-xl font-bold text-white mt-1 group-hover:text-emerald-300 transition">
                        {r.title}
                      </h3>
                    </div>
                  </div>
                  <span className="text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-1 transition text-lg">
                    →
                  </span>
                </div>

                <p className="text-sm text-slate-300 leading-relaxed mb-6">{r.description}</p>

                <div className="space-y-2 border-t border-white/5 pt-4">
                  {r.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-400">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-6 flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-white/5">
                  <span>Acceso simulado: <code className="text-slate-400">{r.sampleCredentials.email}</code></span>
                  <span className="text-emerald-400 font-semibold">Simular Entrada</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION: AHORRO $0 WHATSAPP VS META */}
        <section id="ahorro" className="py-20 border-t border-white/5">
          <div className="glass-panel p-8 sm:p-12 relative overflow-hidden">
            <div className="radial-glow-cyan" style={{ left: '-100px', top: '-100px' }} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 text-left">
                <span className="badge-pill mb-3">FINANZAS SOSTENIBLES (RNF-09)</span>
                <h2 className="text-3xl font-extrabold sm:text-4xl font-heading text-white">
                  ¿Por qué pagar a WhatsApp si la app propia es 100% gratuita?
                </h2>
                <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
                  Meta cobra entre <strong className="text-amber-400">$0.035 USD</strong> por cada
                  conversación de notificación escolar iniciada. Para un colegio de 800 alumnos, eso
                  representa un drenaje presupuestario insostenible.
                </p>
                <p className="mt-3 text-slate-400 text-sm leading-relaxed">
                  Con <strong>AsisControl v3</strong>, las notificaciones se transmiten mediante
                  el protocolo nativo <strong>Web Push (VAPID / FCM)</strong> directamente a los
                  teléfonos de los docentes y apoderados a <strong className="text-emerald-400">costo cero absoluto</strong>.
                </p>

                <div className="mt-8 space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span>Simulador de Población Estudiantil:</span>
                      <span className="text-emerald-400 font-bold">{studentSimCount} Estudiantes</span>
                    </div>
                    <input
                      type="range"
                      min="200"
                      max="1500"
                      step="50"
                      value={studentSimCount}
                      onChange={(e) => setStudentSimCount(Number(e.target.value))}
                      className="w-full accent-emerald-500 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Comparison Card */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-5 text-left">
                  <div className="flex justify-between items-center text-xs text-rose-300 font-bold mb-1">
                    <span>CON WHATSAPP CLOUD API</span>
                    <span className="text-rose-400">COSTO RECURRENTE</span>
                  </div>
                  <p className="text-2xl font-black text-rose-200">
                    ~${whatsappAnnualCost} USD / año
                  </p>
                  <p className="text-xs text-slate-400 mt-2">
                    Cálculo para {annualMessages.toLocaleString()} avisos anuales. Riesgo de bloqueos por spam
                    y contratos mensuales con Meta.
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/30 p-5 text-left relative overflow-hidden shadow-lg shadow-emerald-950/50">
                  <div className="flex justify-between items-center text-xs text-emerald-300 font-bold mb-1">
                    <span>CON ASISCONTROL WEB PUSH</span>
                    <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-emerald-300 text-[10px]">
                      100% GRATUITO
                    </span>
                  </div>
                  <p className="text-3xl font-black text-emerald-300">
                    $0.00 USD / año
                  </p>
                  <p className="text-xs text-slate-300 mt-2 font-medium">
                    Notificaciones nativas ilimitadas al celular del tutor y apoderado. Cero intermediarios
                    comerciales y 100% de ahorro garantizado.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION: ARCHITECTURAL PILLARS (RNF GUARANTEES) */}
        <section id="arquitectura" className="py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="badge-cyan mb-3">ARQUITECTURA DE MISIÓN CRÍTICA</span>
            <h2 className="text-3xl font-extrabold sm:text-4xl font-heading">
              Garantías Técnicas y Normativas Certificadas
            </h2>
            <p className="mt-4 text-slate-400 text-base">
              A diferencia de sistemas genéricos improvisados, AsisControl v3 respeta estrictamente
              las reglas de negocio escolares y la legislación de protección de datos de menores.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-left">
            <div className="glass-panel p-6">
              <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold mb-4">
                RN-01
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Puerta y Aula Independientes</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ningún control exige ni fabrica el registro del otro. Evita ausencias injustas en aula
                si el alumno llegó tarde a puerta, y respeta la autoridad pedagógica del tutor.
              </p>
            </div>

            <div className="glass-panel p-6">
              <div className="h-10 w-10 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400 font-bold mb-4">
                RNF-06
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Privacidad Estricta de Menores</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Fotos de estudiantes accesibles únicamente mediante URLs firmadas privadas con expiración
                corta (TTL &le; 300s). QR transmitido exclusivamente en body POST bajo HTTPS.
              </p>
            </div>

            <div className="glass-panel p-6">
              <div className="h-10 w-10 rounded-lg bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold mb-4">
                RNF-01
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Integridad Transaccional Real</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Ejecutado sobre PostgreSQL 18.6 real con nivel de aislamiento auditable. Sin mocks ni
                cargas parciales: cero ausencias huérfanas ante interrupciones de servidor.
              </p>
            </div>

            <div className="glass-panel p-6">
              <div className="h-10 w-10 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold mb-4">
                RNF-05
              </div>
              <h3 className="font-bold text-white text-lg mb-2">Resiliencia y Reconciliación</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Objetivos normativos RPO 24h y RTO 4h ensayados. Reconciliación de operaciones inciertas
                mediante idempotencia determinista sin duplicar asistencias.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION: FAQ */}
        <section id="faq" className="py-20 border-t border-white/5">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="badge-pill mb-3">RESOLUCIÓN DE DUDAS</span>
            <h2 className="text-3xl font-extrabold sm:text-4xl font-heading">
              Preguntas Frecuentes de la Comunidad Escolar
            </h2>
          </div>

          <div className="max-w-3xl mx-auto space-y-4 text-left">
            {FAQS.map((faq, i) => (
              <div
                key={i}
                className="glass-panel p-6 cursor-pointer"
                onClick={() => setFaqOpen(faqOpen === i ? null : i)}
              >
                <div className="flex justify-between items-center gap-4">
                  <h3 className="font-bold text-white text-base sm:text-lg">{faq.q}</h3>
                  <span className="text-emerald-400 font-bold text-xl">
                    {faqOpen === i ? '−' : '+'}
                  </span>
                </div>
                {faqOpen === i && (
                  <p className="mt-4 text-sm text-slate-300 leading-relaxed pt-3 border-t border-white/5 animate-fade-in">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* CTA FOOTER */}
        <section className="py-20 border-t border-white/10 text-center">
          <div className="glass-panel p-8 sm:p-14 max-w-4xl mx-auto relative overflow-hidden">
            <h2 className="text-3xl font-extrabold sm:text-5xl font-heading text-white">
              ¿Listo para modernizar la asistencia de tu institución?
            </h2>
            <p className="mt-4 text-slate-400 max-w-xl mx-auto text-base">
              Comprueba de primera mano la rapidez de escaneo, la precisión del padrón escolar
              y el ahorro total en mensajería.
            </p>
            <div className="mt-8 flex justify-center gap-4">
              <button
                onClick={() => setSelectedRole(ROLES[0])}
                className="btn-primary text-base py-3 px-8"
              >
                Ingresar al Demo Interactivo
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-white/5 bg-slate-950 py-10 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 AsisControl v3 · Sistema de Asistencia Escolar y Control de Ingreso Diaria.</p>
          <div className="flex items-center gap-6 text-slate-400">
            <span>PostgreSQL 18.6</span>
            <span>·</span>
            <span>Next.js 15 PWA</span>
            <span>·</span>
            <span>WCAG 2.2 AA</span>
          </div>
        </div>
      </footer>

      {/* ROLE MODAL SIMULATOR */}
      {selectedRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-lg p-6 sm:p-8 border border-emerald-500/40 relative shadow-2xl shadow-emerald-950/60 text-left">
            <button
              onClick={() => setSelectedRole(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-xl font-bold p-1"
            >
              ✕
            </button>

            <div className="flex items-center gap-3 mb-4">
              <span className="text-4xl">{selectedRole.icon}</span>
              <div>
                <span className={selectedRole.badgeClass}>{selectedRole.badge}</span>
                <h3 className="text-xl font-bold text-white mt-1">{selectedRole.title}</h3>
              </div>
            </div>

            <p className="text-sm text-slate-300 mb-6">{selectedRole.description}</p>

            <div className="rounded-lg bg-slate-900/80 border border-white/10 p-4 mb-6 space-y-2">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Credenciales de Acceso Simulado:
              </p>
              <div className="flex justify-between text-xs text-slate-300">
                <span className="text-slate-500">Usuario / Correo:</span>
                <code className="text-emerald-400 font-bold">{selectedRole.sampleCredentials.email}</code>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span className="text-slate-500">Rol Asignado:</span>
                <span className="text-white font-medium">{selectedRole.sampleCredentials.roleName}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-300">
                <span className="text-slate-500">Estado de Sesión:</span>
                <span className="text-emerald-400 font-medium">Activa (Epoch 1)</span>
              </div>
            </div>

            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setSelectedRole(null)}
                className="btn-secondary text-xs py-2 px-4"
              >
                Cerrar
              </button>
              <button
                onClick={() => {
                  alert(
                    `Simulación iniciada para [${selectedRole.title}]. En la fase de integración visual (Bloque 14) este botón redirige a la pantalla autenticada correspondiente.`
                  );
                  setSelectedRole(null);
                }}
                className="btn-primary text-xs py-2 px-5"
              >
                Entrar como {selectedRole.title}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
