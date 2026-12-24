import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, ReferenceLine,
} from 'recharts'
import { CheckCircle2, Clock, MessageSquareWarning, ShieldAlert, Star, Sparkles, TrendingUp } from 'lucide-react'
import { formatINRCompact } from '../lib/cx'
import IndiaCxMap from './IndiaCxMap'

const INDIGO = '#6366F1', VIOLET = '#8B5CF6', TEAL = '#14B8A6', AMBER = '#F59E0B', CORAL = '#FB7185', SKY = '#38BDF8'
const STATUS_COLORS = [TEAL, INDIGO, VIOLET, AMBER, CORAL]

const SHORT_CAT = {
  'Billing & Refunds': 'Billing',
  'Delivery / Service Delay': 'Delivery',
  'Payment Failure': 'Payment',
  'Product / Service Quality': 'Quality',
  'Account & Login': 'Account',
  'Cancellation & Returns': 'Returns',
  'Customer Support Experience': 'Support',
  'Hidden Fees / Pricing': 'Fees',
}

function Kpi({ label, value, sub, icon: Icon, tone }) {
  const tones = {
    indigo: 'text-indigo-300 bg-indigo-500/12 border-indigo-500/25',
    teal: 'text-teal-300 bg-teal-500/12 border-teal-500/25',
    amber: 'text-amber-300 bg-amber-500/12 border-amber-500/25',
    coral: 'text-rose-300 bg-rose-500/12 border-rose-500/25',
    violet: 'text-violet-300 bg-violet-500/12 border-violet-500/25',
  }
  return (
    <div className="cx-card rounded-2xl p-3.5 sm:p-5 transition-all hover:-translate-y-0.5 min-w-0">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10.5px] sm:text-[11px] font-semibold uppercase tracking-wider text-slate-400 leading-tight">{label}</span>
        <div className={`flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl border ${tones[tone]}`}><Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" /></div>
      </div>
      <div className="mt-2 text-xl sm:text-2xl font-bold text-white tabular-nums leading-none">{value}</div>
      <div className="mt-1.5 text-[11px] sm:text-xs text-slate-400 leading-snug">{sub}</div>
    </div>
  )
}

function CxTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const fullName = payload[0]?.payload?.name || label
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0A1020]/96 px-3.5 py-2.5 shadow-2xl text-xs">
      <div className="mb-1 font-semibold text-white">{fullName}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-slate-300"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: p.color }} />{p.name}</span>
          <span className="font-semibold text-white tabular-nums">{p.name.includes('%') ? `${Number(p.value).toFixed(1)}%` : Number(p.value).toLocaleString()}</span>
        </div>
      ))}
    </div>
  )
}

export default function OverviewTab({ data, agg, filters, onSelectCategory, onSelectCity }) {
  const { kpis, byMonth, byCategory, byCity } = agg
  const topCat = byCategory[0]
  const worstCh = [...agg.byChannel].sort((a, b) => a.slaPct - b.slaPct)[0]

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <Kpi label="Complaints" value={kpis.tot.toLocaleString()} sub={`Refunds: ${formatINRCompact(kpis.refundInr)}`} icon={MessageSquareWarning} tone="indigo" />
        <Kpi label="Resolution Rate" value={`${kpis.resRate.toFixed(1)}%`} sub={`${kpis.res.toLocaleString()} resolved tickets`} icon={CheckCircle2} tone="teal" />
        <Kpi label="SLA Compliance" value={`${kpis.slaPct.toFixed(1)}%`} sub={`FCR: ${kpis.fcrPct.toFixed(1)}%`} icon={TrendingUp} tone="teal" />
        <Kpi label="Avg Resolution" value={`${kpis.avgRes.toFixed(1)} hrs`} sub={`Reopen rate: ${kpis.reopenPct.toFixed(1)}%`} icon={Clock} tone="violet" />
        <Kpi label="Avg CSAT" value={`${kpis.avgCsat.toFixed(2)} / 5`} sub="Avg survey rating" icon={Star} tone="amber" />
        <Kpi label="Escalation Rate" value={`${kpis.escPct.toFixed(1)}%`} sub="Escalated / breached" icon={ShieldAlert} tone="coral" />
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/12 via-[#101628] to-teal-500/10 px-4 py-3.5">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300"><Sparkles className="h-4 w-4" /></div>
        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
          <span className="font-semibold text-white">Live CX Insight: </span>
          {kpis.tot === 0
            ? 'No tickets match this filter slice. Reset filters to restore all complaints.'
            : `Top driver is ${topCat?.name ?? '—'} (${topCat?.tot.toLocaleString() ?? 0} tickets, ${topCat?.slaPct.toFixed(1)}% SLA met). Lowest SLA channel is ${worstCh?.name ?? '—'} (${worstCh?.slaPct.toFixed(1)}% SLA, ${worstCh?.avgCsat.toFixed(2)}★ CSAT). Total refunds issued: ${formatINRCompact(kpis.refundInr)}.`}
        </p>
      </div>

      {/* Row 1: Monthly Volume vs SLA + Official India CX Map */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="cx-card rounded-2xl p-5 xl:col-span-7">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Monthly Complaint Volume vs. SLA Compliance %</h3>
              <p className="text-xs text-slate-400">24-month operations telemetry · Festive Q4 peaks drive backlog pressure</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" /> Complaints</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-teal-400" /> SLA %</span>
            </div>
          </div>
          <div className="h-[270px] sm:h-[310px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={byMonth} margin={{ top: 8, right: 2, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={22} />
                <YAxis yAxisId="left" width={42} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" width={36} orientation="right" domain={[40, 100]} unit="%" tick={{ fontSize: 10, fill: '#14B8A6' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CxTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar isAnimationActive={false} yAxisId="left" dataKey="tot" name="Complaints" fill={INDIGO} radius={[4, 4, 0, 0]} maxBarSize={24} />
                <Line isAnimationActive={false} yAxisId="right" type="monotone" dataKey="slaPct" name="SLA %" stroke={TEAL} strokeWidth={2.5} dot={{ r: 3, fill: TEAL }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cx-card rounded-2xl p-5 xl:col-span-5 flex flex-col">
          <div className="mb-3">
            <h3 className="text-sm sm:text-base font-semibold text-white">India City Complaint Hotspots</h3>
            <p className="text-xs text-slate-400">Official 36-state map · Click any city bubble to cross-filter</p>
          </div>
          <IndiaCxMap byCity={byCity} selectedCityIdx={filters.cityIdx} onSelectCity={onSelectCity} />
        </div>
      </div>

      {/* Row 2: Root-Cause Pareto + Ticket Status Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="cx-card rounded-2xl p-5 xl:col-span-8">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">Root-Cause Pareto Analysis (Complaint Categories)</h3>
              <p className="text-xs text-slate-400">Click any category bar to cross-filter · Dashed line = 80% Pareto threshold</p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-300">
              <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-violet-500" /> Tickets</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> Cumulative %</span>
            </div>
          </div>
          <div className="h-[275px] sm:h-[295px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={byCategory}
                margin={{ top: 8, right: 4, left: -12, bottom: 18 }}
                onClick={(s) => { const rec = s?.activePayload?.[0]?.payload; if (rec) onSelectCategory(rec.idx) }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" vertical={false} />
                <XAxis
                  dataKey="name"
                  tickFormatter={(v) => SHORT_CAT[v] || v}
                  tick={{ fontSize: 10, fill: '#CBD5E1' }}
                  angle={-25}
                  textAnchor="end"
                  interval={0}
                  axisLine={false}
                  tickLine={false}
                  height={44}
                />
                <YAxis yAxisId="left" width={46} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" width={36} orientation="right" domain={[0, 100]} unit="%" tick={{ fontSize: 10, fill: '#F59E0B' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CxTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <ReferenceLine yAxisId="right" y={80} stroke={CORAL} strokeDasharray="4 4" />
                <Bar isAnimationActive={false} yAxisId="left" dataKey="tot" name="Tickets" fill={VIOLET} radius={[5, 5, 0, 0]} className="cursor-pointer" />
                <Line isAnimationActive={false} yAxisId="right" type="monotone" dataKey="cumPct" name="Cumulative %" stroke={AMBER} strokeWidth={2.6} dot={{ r: 3.5, fill: AMBER }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cx-card rounded-2xl p-5 xl:col-span-4 flex flex-col">
          <h3 className="text-sm sm:text-base font-semibold text-white">Ticket Status Breakdown</h3>
          <p className="text-xs text-slate-400">Overall 65,000-ticket lifecycle distribution</p>
          <div className="relative h-[220px] min-h-[220px] w-full mt-2 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie isAnimationActive={false} data={data.statuses} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius="58%" outerRadius="82%" paddingAngle={2} stroke="none">
                  {data.statuses.map((s, i) => <Cell key={s.status} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />)}
                </Pie>
                <Tooltip content={<CxTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] uppercase tracking-wider text-slate-400">Total</span>
              <span className="text-xl font-bold text-white tabular-nums">{data.meta.totalComplaints.toLocaleString()}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-1.5 mt-3 text-xs">
            {data.statuses.map((s, i) => (
              <div key={s.status} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-3 py-1.5">
                <span className="flex items-center gap-2 text-slate-300"><span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: STATUS_COLORS[i % STATUS_COLORS.length] }} />{s.status}</span>
                <span className="font-semibold text-white tabular-nums">{s.count.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
