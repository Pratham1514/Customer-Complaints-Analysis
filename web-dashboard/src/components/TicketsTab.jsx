import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Search, Ticket } from 'lucide-react'
import { formatINR } from '../lib/cx'

const ST_STYLE = {
  Resolved: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  'Closed - Refunded': 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  Open: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  'In Progress': 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  Escalated: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
}

export default function TicketsTab({ tickets, onInspect }) {
  const [status, setStatus] = useState('All')
  const [priority, setPriority] = useState('All')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(0)
  const size = 15

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return tickets.filter((t) => {
      if (status !== 'All' && t.status !== status) return false
      if (priority !== 'All' && t.pri !== priority) return false
      if (s && !t.id.toLowerCase().includes(s) && !t.cat.toLowerCase().includes(s) && !t.sub.toLowerCase().includes(s) && !t.city.toLowerCase().includes(s)) return false
      return true
    })
  }, [tickets, status, priority, q])

  const pages = Math.max(1, Math.ceil(filtered.length / size))
  const cur = Math.min(page, pages - 1)
  const rows = filtered.slice(cur * size, cur * size + size)

  return (
    <div className="cx-card rounded-2xl overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-white flex items-center gap-2"><Ticket className="h-4 w-4 text-indigo-400" /> Complaint Ticket Explorer</h3>
          <p className="text-xs text-slate-400">Curated sample of {tickets.length} tickets · Click row for SLA &amp; CSAT details <span className="md:hidden text-indigo-300">· Swipe table →</span></p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative col-span-2 sm:col-span-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input value={q} onChange={(e) => { setQ(e.target.value); setPage(0) }} placeholder="Search CMP ID, issue, city..." className="w-full sm:w-56 rounded-xl border border-slate-700/80 bg-[#0A1020] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none" />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#0A1020] px-2.5 py-1.5 text-xs text-slate-200">
            <option value="All">All Statuses</option>
            {['Resolved', 'Closed - Refunded', 'Open', 'In Progress', 'Escalated'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <select value={priority} onChange={(e) => { setPriority(e.target.value); setPage(0) }} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#0A1020] px-2.5 py-1.5 text-xs text-slate-200">
            <option value="All">All Priorities</option>
            {['Critical', 'High', 'Medium', 'Low'].map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
          <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1.5 text-xs text-slate-300 tabular-nums">
            <button disabled={cur === 0} onClick={() => setPage((p) => p - 1)} className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-30 cursor-pointer"><ChevronLeft className="h-3.5 w-3.5" /></button>
            <span>{cur + 1}/{pages}</span>
            <button disabled={cur >= pages - 1} onClick={() => setPage((p) => p + 1)} className="rounded-lg border border-white/10 bg-white/5 p-1.5 disabled:opacity-30 cursor-pointer"><ChevronRight className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left text-xs">
          <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-5 py-3">Ticket ID</th>
              <th className="px-3 py-3">Category / Issue</th>
              <th className="px-3 py-3">Channel</th>
              <th className="px-3 py-3">Priority</th>
              <th className="px-3 py-3">City</th>
              <th className="px-3 py-3 text-right">Res Hrs</th>
              <th className="px-3 py-3 text-center">SLA</th>
              <th className="px-3 py-3 text-center">CSAT</th>
              <th className="px-3 py-3 text-right">Refund</th>
              <th className="px-5 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {rows.map((t) => (
              <tr key={t.id} onClick={() => onInspect(t)} className="hover:bg-white/[0.04] cursor-pointer transition-colors">
                <td className="px-5 py-3 font-mono font-semibold text-indigo-300">{t.id}</td>
                <td className="px-3 py-3 max-w-[200px]"><div className="font-medium text-white truncate">{t.cat}</div><div className="text-[11px] text-slate-400 truncate">{t.sub}</div></td>
                <td className="px-3 py-3 text-slate-300 whitespace-nowrap">{t.ch}</td>
                <td className="px-3 py-3"><span className={`font-semibold ${t.pri === 'Critical' ? 'text-rose-400' : t.pri === 'High' ? 'text-amber-300' : 'text-slate-300'}`}>{t.pri}</span></td>
                <td className="px-3 py-3 text-slate-300">{t.city}</td>
                <td className="px-3 py-3 text-right tabular-nums text-slate-200">{t.resHrs != null ? `${t.resHrs.toFixed(1)}h` : '—'}</td>
                <td className="px-3 py-3 text-center font-semibold">{t.slaMet === 1 ? <span className="text-teal-400">Met</span> : t.slaMet === 0 ? <span className="text-rose-400">Breach</span> : <span className="text-slate-500">Pending</span>}</td>
                <td className="px-3 py-3 text-center text-amber-300 tabular-nums">{t.csat != null ? `${t.csat} ★` : '—'}</td>
                <td className="px-3 py-3 text-right text-violet-300 tabular-nums whitespace-nowrap">{t.refund > 0 ? formatINR(t.refund) : '—'}</td>
                <td className="px-5 py-3 whitespace-nowrap"><span className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-semibold ${ST_STYLE[t.status] || ''}`}>{t.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
