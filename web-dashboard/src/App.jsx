import { useEffect, useMemo, useState } from 'react'
import { AlertTriangle, BarChart3, ExternalLink, Github, Headphones, Layers, RotateCcw, Ticket } from 'lucide-react'
import { aggregateCx } from './lib/cx'
import OverviewTab from './components/OverviewTab'
import OperationsTab from './components/OperationsTab'
import TicketsTab from './components/TicketsTab'
import TicketModal from './components/TicketModal'

const DEF = { monthIdx: -1, catIdx: -1, chIdx: -1, priIdx: -1, cityIdx: -1 }
const TABS = [
  { id: 'overview', label: 'CX Executive Overview', short: 'Overview', icon: BarChart3 },
  { id: 'ops', label: 'SLA & Team Operations', short: 'SLA & Ops', icon: Layers },
  { id: 'tickets', label: 'Ticket Explorer', short: 'Tickets', icon: Ticket },
]

export default function App() {
  const [data, setData] = useState(null)
  const [tickets, setTickets] = useState([])
  const [tab, setTab] = useState('overview')
  const [filters, setFilters] = useState(DEF)
  const [selectedTicket, setSelectedTicket] = useState(null)
  const [err, setErr] = useState(null)

  useEffect(() => {
    Promise.all([
      fetch('/data/cx_cube.json').then((r) => r.json()),
      fetch('/data/cx_tickets.json').then((r) => r.json()),
    ])
      .then(([d, t]) => { setData(d); setTickets(t) })
      .catch((e) => setErr(e.message))
  }, [])

  const agg = useMemo(() => (data ? aggregateCx(data, filters) : null), [data, filters])
  const activeCount = Object.values(filters).filter((v) => v !== -1).length

  if (err) return <div className="p-10 text-center text-rose-400">Error: {err}</div>
  if (!data || !agg) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#080B14]">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-800 border-t-indigo-500" />
        <span className="text-xs uppercase tracking-widest text-slate-400">Loading 65,000-ticket CX cube…</span>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080B14] relative overflow-x-clip">
      <div className="cx-glow pointer-events-none absolute inset-x-0 top-0 h-[400px]" />
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-12">
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pt-6 pb-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
              <Headphones className="h-6 w-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
                  Customer Complaints <span className="text-indigo-400">CX Console</span>
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  <AlertTriangle className="h-3 w-3" /> Synthetic Dataset
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {data.meta.totalComplaints.toLocaleString()} Tickets • Jan 2025 – Dec 2026 • By Prathamesh Gite
              </p>
            </div>
          </div>

          <nav className="grid grid-cols-3 sm:flex items-center gap-1 rounded-2xl border border-white/[0.08] bg-[#101626]/90 p-1 w-full lg:w-auto">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = tab === t.id
              return (
                <button key={t.id} onClick={() => setTab(t.id)} className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 rounded-xl px-2 sm:px-3.5 py-2 text-[11px] sm:text-[13px] font-semibold transition-all cursor-pointer whitespace-nowrap ${active ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/25' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span className="sm:hidden">{t.short}</span>
                  <span className="hidden sm:inline">{t.label}</span>
                </button>
              )
            })}
          </nav>
        </header>

        {tab !== 'tickets' && (
          <section className="md:sticky md:top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#080B14]/92 md:backdrop-blur-xl border-b border-white/[0.06] mb-5">
            <div className="mx-auto max-w-[1440px] grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-2.5">
              <select value={filters.monthIdx} onChange={(e) => setFilters((f) => ({ ...f, monthIdx: Number(e.target.value) }))} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#101626] px-2.5 sm:px-3 py-1.5 text-xs text-slate-200"><option value={-1}>All Months (24)</option>{data.months.map((m, i) => <option key={m} value={i}>{m}</option>)}</select>
              <select value={filters.catIdx} onChange={(e) => setFilters((f) => ({ ...f, catIdx: Number(e.target.value) }))} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#101626] px-2.5 sm:px-3 py-1.5 text-xs text-slate-200"><option value={-1}>All Categories (8)</option>{data.categories.map((c, i) => <option key={c} value={i}>{c}</option>)}</select>
              <select value={filters.chIdx} onChange={(e) => setFilters((f) => ({ ...f, chIdx: Number(e.target.value) }))} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#101626] px-2.5 sm:px-3 py-1.5 text-xs text-slate-200"><option value={-1}>All Channels (5)</option>{data.channels.map((c, i) => <option key={c} value={i}>{c}</option>)}</select>
              <select value={filters.priIdx} onChange={(e) => setFilters((f) => ({ ...f, priIdx: Number(e.target.value) }))} className="w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#101626] px-2.5 sm:px-3 py-1.5 text-xs text-slate-200"><option value={-1}>All Priorities (4)</option>{data.priorities.map((p, i) => <option key={p} value={i}>{p}</option>)}</select>
              <select value={filters.cityIdx} onChange={(e) => setFilters((f) => ({ ...f, cityIdx: Number(e.target.value) }))} className="col-span-2 sm:col-span-1 w-full sm:w-auto rounded-xl border border-slate-700/80 bg-[#101626] px-2.5 sm:px-3 py-1.5 text-xs text-slate-200"><option value={-1}>All Cities (14)</option>{data.cities.map((c, i) => <option key={c.name} value={i}>{c.name}</option>)}</select>
              {activeCount > 0 && (
                <button onClick={() => setFilters(DEF)} className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/35 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/25 cursor-pointer"><RotateCcw className="h-3 w-3" /> Reset ({activeCount})</button>
              )}
              <span className="ml-auto text-[11px] text-slate-500 hidden xl:inline">Note: 110 missing-city rows retained in SQL/Python audits &amp; excluded from cube.</span>
            </div>
          </section>
        )}

        <main className={tab === 'tickets' ? 'mt-5' : ''}>
          {tab === 'overview' && (
            <OverviewTab
              data={data} agg={agg} filters={filters}
              onSelectCategory={(idx) => setFilters((f) => ({ ...f, catIdx: f.catIdx === idx ? -1 : idx }))}
              onSelectCity={(idx) => setFilters((f) => ({ ...f, cityIdx: f.cityIdx === idx ? -1 : idx }))}
            />
          )}
          {tab === 'ops' && <OperationsTab data={data} agg={agg} />}
          {tab === 'tickets' && <TicketsTab tickets={tickets} onInspect={setSelectedTicket} />}
        </main>

        <footer className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-white/[0.08] pt-5 text-xs text-slate-500">
          <div>Synthetic Dataset Disclosure: All 65,000 complaints, customers, teams, SLA times, CSAT ratings, and refunds are simulated solely for analytics demonstration.</div>
          <div className="flex items-center gap-4">
            <a href="https://github.com/Pratham1514" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white"><Github className="h-3.5 w-3.5" /> GitHub</a>
            <a href="https://prathameshgite-da.vercel.app" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 hover:text-white"><ExternalLink className="h-3.5 w-3.5" /> Portfolio</a>
          </div>
        </footer>
      </div>
      {selectedTicket && <TicketModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />}
    </div>
  )
}
