import { useEffect } from 'react'
import { X, Clock, Star, ShieldAlert, CheckCircle2, Users, RefreshCcw } from 'lucide-react'
import { formatINR } from '../lib/cx'

export default function TicketModal({ ticket: t, onClose }) {
  useEffect(() => {
    const fn = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', fn)
    return () => window.removeEventListener('keydown', fn)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" onClick={onClose} role="dialog" aria-modal="true" aria-label={`Ticket ${t.id} details`}>
      <div className="w-full max-w-lg rounded-2xl border border-indigo-500/25 bg-[#0F1627] p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="font-mono text-xs font-bold text-indigo-300">{t.id}</span>
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${t.pri === 'Critical' ? 'bg-rose-500/20 text-rose-300' : t.pri === 'High' ? 'bg-amber-500/20 text-amber-300' : 'bg-white/10 text-slate-300'}`}>{t.pri}</span>
              <span className="text-[11px] text-slate-400">{t.status}</span>
            </div>
            <h2 className="text-xl font-bold text-white">{t.cat}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{t.sub} · {t.city} · {t.ch} · {t.ts}</p>
          </div>
          <button onClick={onClose} aria-label="Close ticket modal" className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white cursor-pointer"><X className="h-4 w-4" /></button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1"><Clock className="h-3.5 w-3.5 text-indigo-400" /> Resolution vs SLA</div>
            <div className="text-white font-semibold tabular-nums">{t.resHrs != null ? `${t.resHrs.toFixed(1)}h` : 'In Progress'} / {t.slaTarget}h target</div>
            <div className={`mt-1 text-[11px] font-semibold ${t.slaMet === 1 ? 'text-teal-400' : t.slaMet === 0 ? 'text-rose-400' : 'text-slate-400'}`}>{t.slaMet === 1 ? '✓ SLA Met' : t.slaMet === 0 ? '✕ SLA Breached' : 'Pending Resolution'}</div>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1"><Star className="h-3.5 w-3.5 text-amber-400" /> Customer Rating</div>
            <div className="text-amber-300 font-bold text-base tabular-nums">{t.csat != null ? `${t.csat} / 5 ★` : 'No Survey'}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">Refund: <span className="text-violet-300 font-semibold">{t.refund > 0 ? formatINR(t.refund) : '₹0.00'}</span></div>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1"><Users className="h-3.5 w-3.5 text-teal-400" /> Owner Queue</div>
            <div className="text-white font-semibold">{t.team}</div>
            <div className="text-[11px] text-slate-400 mt-0.5">{t.cust}</div>
          </div>
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3">
            <div className="flex items-center gap-1.5 text-slate-400 mb-1">{t.esc ? <ShieldAlert className="h-3.5 w-3.5 text-rose-400" /> : <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />} Quality Flags</div>
            <div className="text-white font-semibold">{t.esc ? 'Escalated' : 'Standard Handling'}</div>
            <div className="flex items-center gap-1 text-[11px] text-slate-400 mt-0.5"><RefreshCcw className="h-3 w-3" /> Reopened: {t.reo}×</div>
          </div>
        </div>
      </div>
    </div>
  )
}
