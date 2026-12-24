import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts'
import { formatINRCompact } from '../lib/cx'

const INDIGO = '#6366F1', TEAL = '#14B8A6', AMBER = '#F59E0B', CORAL = '#FB7185', VIOLET = '#8B5CF6'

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

function Tip({ active, payload, label, suffix = '' }) {
  if (!active || !payload?.length) return null
  const full = payload[0]?.payload?.name || label
  return (
    <div className="rounded-xl border border-slate-700/80 bg-[#0A1020]/96 px-3 py-2 shadow-2xl text-xs">
      <div className="mb-1 font-semibold text-white">{full}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex justify-between gap-4 py-0.5">
          <span className="text-slate-300">{p.name}</span>
          <span className="font-semibold text-white tabular-nums">{p.name.includes('Refund') ? formatINRCompact(p.value) : `${Number(p.value).toLocaleString()}${suffix}`}</span>
        </div>
      ))}
    </div>
  )
}

export default function OperationsTab({ data, agg }) {
  return (
    <div className="space-y-5">
      {/* Channel Scorecard */}
      <div className="cx-card rounded-2xl overflow-hidden">
        <div className="border-b border-white/[0.08] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-semibold text-white">Intake Channel Performance Scorecard</h3>
            <p className="text-xs text-slate-400">Social Media / X carries the highest escalation risk &amp; lowest CSAT across channels</p>
          </div>
          <span className="sm:hidden text-[10px] text-indigo-300 font-medium">Swipe table →</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs sm:text-[13px]">
            <thead className="bg-white/[0.03] text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-5 py-3 whitespace-nowrap">Channel</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Volume</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">SLA Met %</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Avg Res</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Escalation %</th>
                <th className="px-3 py-3 text-right whitespace-nowrap">Avg CSAT</th>
                <th className="px-5 py-3 text-right whitespace-nowrap">Refunds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {agg.byChannel.map((c) => (
                <tr key={c.name} className="hover:bg-white/[0.03]">
                  <td className="px-5 py-3 font-semibold text-white whitespace-nowrap">{c.name}</td>
                  <td className="px-3 py-3 text-right text-slate-300 tabular-nums">{c.tot.toLocaleString()}</td>
                  <td className={`px-3 py-3 text-right font-semibold tabular-nums ${c.slaPct >= 75 ? 'text-teal-400' : c.slaPct >= 68 ? 'text-amber-300' : 'text-rose-400'}`}>{c.slaPct.toFixed(1)}%</td>
                  <td className="px-3 py-3 text-right text-slate-300 tabular-nums">{c.avgRes.toFixed(1)} hrs</td>
                  <td className={`px-3 py-3 text-right font-semibold tabular-nums ${c.escPct >= 20 ? 'text-rose-400' : 'text-slate-300'}`}>{c.escPct.toFixed(1)}%</td>
                  <td className="px-3 py-3 text-right text-amber-300 font-semibold tabular-nums">{c.avgCsat.toFixed(2)} ★</td>
                  <td className="px-5 py-3 text-right text-violet-300 tabular-nums">{formatINRCompact(c.rf)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Row 2: Priority SLA vs Target + CSAT SLA Impact */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <div className="cx-card rounded-2xl p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">SLA Target vs. Actual Resolution (hrs)</h3>
              <p className="text-xs text-slate-400">Critical 4h tickets average slightly above target — staffing bottleneck</p>
            </div>
            <div className="flex gap-3 text-[11px] text-slate-300">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-indigo-500" /> Target</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-amber-400" /> Actual</span>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={agg.byPriority} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#CBD5E1' }} axisLine={false} tickLine={false} />
                <YAxis unit="h" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip suffix=" hrs" />} />
                <Bar isAnimationActive={false} dataKey="target" name="SLA Target" fill={INDIGO} radius={[5, 5, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="avgRes" name="Actual Avg" fill={AMBER} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cx-card rounded-2xl p-5">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-white">CSAT Impact: SLA Met vs. Breached</h3>
              <p className="text-xs text-slate-400">Meeting SLA dramatically shifts ratings from 1–2★ to 4–5★</p>
            </div>
            <div className="flex gap-3 text-[11px] text-slate-300">
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-teal-400" /> Met</span>
              <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-sm bg-rose-400" /> Breached</span>
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.csatDist} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" vertical={false} />
                <XAxis dataKey="score" tick={{ fontSize: 11, fill: '#CBD5E1' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Bar isAnimationActive={false} dataKey="slaMet" name="SLA Met" fill={TEAL} radius={[5, 5, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="slaBreached" name="SLA Breached" fill={CORAL} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 3: Support Teams + Refunds by Category + Day of Week */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="cx-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Support Team SLA %</h3>
          <p className="mb-3 text-xs text-slate-400">Executive Grievance &amp; Billing Ops handle toughest load</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.teams} layout="vertical" margin={{ top: 4, right: 14, left: 6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" horizontal={false} />
                <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="support_team" width={120} tick={{ fontSize: 10, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip suffix="%" />} />
                <Bar isAnimationActive={false} dataKey="sla_pct" name="SLA Met" fill={TEAL} radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cx-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Refund Cost by Category</h3>
          <p className="mb-3 text-xs text-slate-400">Direct compensation exposure in INR</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[...agg.byCategory].sort((a, b) => b.rf - a.rf)} layout="vertical" margin={{ top: 4, right: 14, left: 2, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `₹${(v / 1e5).toFixed(0)}L`} tick={{ fontSize: 10, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tickFormatter={(v) => SHORT_CAT[v] || v} width={68} tick={{ fontSize: 10.5, fill: '#E2E8F0' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Bar isAnimationActive={false} dataKey="rf" name="Refunds" fill={VIOLET} radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="cx-card rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">Intake Volume by Day of Week</h3>
          <p className="mb-3 text-xs text-slate-400">Monday peak backlog vs. lighter weekends</p>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dow} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2942" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#CBD5E1' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10.5, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
                <Tooltip content={<Tip />} />
                <Bar isAnimationActive={false} dataKey="count" name="Complaints" fill={INDIGO} radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  )
}
