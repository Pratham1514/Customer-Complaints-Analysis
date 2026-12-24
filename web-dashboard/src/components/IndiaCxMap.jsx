import { useMemo, useState } from 'react'
import indiaMap from '@svg-maps/india'
import { formatINRCompact } from '../lib/cx'

const MIN_X = 0.0, MAX_X = 611.9, MIN_Y = 0.0, MAX_Y = 667.8
const LON_MIN = 68.18, LON_MAX = 97.40
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
const MY_TOP = mercY(37.09), MY_BOT = mercY(8.07)
const proj = (lat, lon) => [
  MIN_X + ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * (MAX_X - MIN_X),
  MIN_Y + ((MY_TOP - mercY(lat)) / (MY_TOP - MY_BOT)) * (MAX_Y - MIN_Y),
]

const CITY_TO_STATE = {
  Mumbai: 'mh', 'Navi Mumbai': 'mh', Pune: 'mh', Nagpur: 'mh',
  'Delhi NCR': 'dl', Bengaluru: 'ka', Hyderabad: 'tg', Chennai: 'tn',
  Kolkata: 'wb', Ahmedabad: 'gj', Surat: 'gj', Jaipur: 'rj', Lucknow: 'up', Kochi: 'kl',
}
const LABELS = {
  Mumbai: { dy: 4, anchor: 'end' },
  'Delhi NCR': { dy: 3, anchor: 'start' },
  Bengaluru: { dy: 4, anchor: 'end' },
  Hyderabad: { dy: 4, anchor: 'start' },
}
const NUDGE = { 'Navi Mumbai': { dx: 12, dy: 8 } }

export default function IndiaCxMap({ byCity, selectedCityIdx, onSelectCity }) {
  const [hovered, setHovered] = useState(null)

  const { maxTot, stateTot, maxStateTot, selState } = useMemo(() => {
    let m = 1, sel = null
    const st = new Map()
    for (const c of byCity) {
      if (c.tot > m) m = c.tot
      const sid = CITY_TO_STATE[c.name]
      if (sid) st.set(sid, (st.get(sid) || 0) + c.tot)
      if (c.idx === selectedCityIdx) sel = sid
    }
    return { maxTot: m, stateTot: st, maxStateTot: Math.max(1, ...Array.from(st.values())), selState: sel }
  }, [byCity, selectedCityIdx])

  const stateFill = (val, isSel) => {
    if (isSel) return 'rgba(20, 184, 166, 0.28)'
    if (!val) return '#10172A'
    const t = Math.pow(val / maxStateTot, 0.55)
    return `rgb(${Math.round(20 + t * 42)}, ${Math.round(26 + t * 22)}, ${Math.round(48 + t * 65)})`
  }

  return (
    <div className="flex flex-col h-full">
      <div className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#080C17]">
        <svg viewBox="-16 -14 644 724" className="block w-full h-[318px] select-none" role="img" aria-label="Official 36-state India complaint hotspots map">
          <defs>
            <filter id="cx-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#6366F1" floodOpacity="0.65" />
            </filter>
          </defs>
          <g>
            {indiaMap.locations.map((loc) => {
              const isSel = loc.id === selState
              return (
                <path
                  key={loc.id}
                  d={loc.path}
                  fill={stateFill(stateTot.get(loc.id) || 0, isSel)}
                  stroke={isSel ? 'rgba(20,184,166,0.85)' : 'rgba(148,163,184,0.28)'}
                  strokeWidth={isSel ? 1.6 : 0.75}
                  strokeLinejoin="round"
                >
                  <title>{loc.name}</title>
                </path>
              )
            })}
          </g>
          <g>
            {[...byCity].sort((a, b) => b.tot - a.tot).map((c) => {
              const [rx, ry] = proj(c.lat, c.lon)
              const n = NUDGE[c.name] || { dx: 0, dy: 0 }
              const cx = rx + n.dx, cy = ry + n.dy
              const r = 6.5 + Math.sqrt(c.tot / maxTot) * 19
              const isSel = c.idx === selectedCityIdx
              const isHov = hovered?.idx === c.idx
              const slaGood = c.slaPct >= 74
              return (
                <g key={c.idx} className="cursor-pointer" onMouseEnter={() => setHovered({ ...c, cx })} onMouseLeave={() => setHovered(null)} onClick={() => onSelectCity(c.idx)}>
                  {(isSel || isHov) && <circle cx={cx} cy={cy} r={r + 6} fill="none" stroke={isSel ? '#14B8A6' : '#FFFFFF'} strokeWidth={2} />}
                  <circle
                    cx={cx} cy={cy} r={r}
                    fill={isSel ? 'rgba(20,184,166,0.86)' : slaGood ? 'rgba(99,102,241,0.82)' : 'rgba(251,146,60,0.82)'}
                    stroke={isSel ? '#CCFBF1' : slaGood ? '#C7D2FE' : '#FFEDD5'}
                    strokeWidth={isSel ? 2.2 : 1.3}
                    filter={isSel ? undefined : 'url(#cx-glow)'}
                  />
                </g>
              )
            })}
          </g>
          <g className="pointer-events-none">
            {byCity.map((c) => {
              const lbl = LABELS[c.name]
              if (!lbl) return null
              const [rx, ry] = proj(c.lat, c.lon)
              const n = NUDGE[c.name] || { dx: 0, dy: 0 }
              const r = 6.5 + Math.sqrt(c.tot / maxTot) * 19
              return (
                <text key={`l-${c.idx}`} x={rx + n.dx + (lbl.anchor === 'end' ? -r - 6 : r + 6)} y={ry + n.dy + lbl.dy} textAnchor={lbl.anchor} fontSize={16} fontWeight={700} fill="#F8FAFC" stroke="#080C17" strokeWidth={5.5} paintOrder="stroke">
                  {c.name}
                </text>
              )
            })}
          </g>
        </svg>

        {hovered && (
          <div className="pointer-events-none absolute z-20 min-w-[172px] rounded-xl border border-white/15 bg-[#0A1020]/96 px-3 py-2 shadow-2xl text-[11px]" style={{ left: hovered.cx > 310 ? '12px' : undefined, right: hovered.cx <= 310 ? '12px' : undefined, top: '12px' }}>
            <div className="font-semibold text-white text-xs">{hovered.name}</div>
            <div className="mt-1 space-y-0.5">
              <div className="flex justify-between gap-3"><span className="text-slate-400">Complaints</span><span className="font-bold text-indigo-300 tabular-nums">{hovered.tot.toLocaleString()}</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-400">SLA Met</span><span className={`font-semibold tabular-nums ${hovered.slaPct >= 74 ? 'text-teal-400' : 'text-orange-400'}`}>{hovered.slaPct.toFixed(1)}%</span></div>
              <div className="flex justify-between gap-3"><span className="text-slate-400">Avg CSAT</span><span className="text-white tabular-nums">{hovered.avgCsat.toFixed(2)} ★</span></div>
              <div className="flex justify-between gap-3 border-t border-white/10 pt-1"><span className="text-slate-400">Refunds</span><span className="text-violet-300 tabular-nums">{formatINRCompact(hovered.rf)}</span></div>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute bottom-2.5 left-3 flex items-center gap-3 rounded-lg border border-white/10 bg-[#080C17]/90 px-2.5 py-1 text-[10px] text-slate-400">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-indigo-500" /> SLA ≥74%</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-400" /> &lt;74%</span>
          <span>Size = Volume</span>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5">
        {byCity.slice(0, 4).map((c) => {
          const active = c.idx === selectedCityIdx
          return (
            <button key={c.idx} onClick={() => onSelectCity(c.idx)} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] cursor-pointer transition-all ${active ? 'border-teal-400/60 bg-teal-500/15 text-white font-semibold' : 'border-white/[0.08] bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'}`}>
              <span>{c.name}</span>
              <span className="text-indigo-300 font-semibold tabular-nums">{c.tot.toLocaleString()}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
