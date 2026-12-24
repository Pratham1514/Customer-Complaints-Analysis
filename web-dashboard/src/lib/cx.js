export function formatINRCompact(val) {
  const n = Number(val || 0)
  if (Math.abs(n) >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`
  if (Math.abs(n) >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`
  if (Math.abs(n) >= 1e3) return `₹${(n / 1e3).toFixed(1)}K`
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

export function formatINR(val) {
  return `₹${Number(val || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

// Cube: [ym, cat, ch, pri, city, tot, res, sm, se, esc, reo, fcr, rs, cs, cc, rf]
export function aggregateCx(data, filters) {
  const { monthIdx, catIdx, chIdx, priIdx, cityIdx } = filters
  let tot = 0, res = 0, sm = 0, se = 0, esc = 0, reo = 0, fcr = 0, rs = 0, cs = 0, cc = 0, rf = 0

  const monthMap = new Map()
  const catMap = new Map()
  const chMap = new Map()
  const priMap = new Map()
  const cityMap = new Map()

  const { cube, months, categories, channels, priorities, cities } = data
  for (let i = 0; i < cube.length; i++) {
    const [ym, ca, ch, pr, ct, rTot, rRes, rSm, rSe, rEsc, rReo, rFcr, rRs, rCs, rCc, rRf] = cube[i]
    if (monthIdx !== -1 && ym !== monthIdx) continue
    if (catIdx !== -1 && ca !== catIdx) continue
    if (chIdx !== -1 && ch !== chIdx) continue
    if (priIdx !== -1 && pr !== priIdx) continue
    if (cityIdx !== -1 && ct !== cityIdx) continue

    tot += rTot; res += rRes; sm += rSm; se += rSe; esc += rEsc; reo += rReo; fcr += rFcr; rs += rRs; cs += rCs; cc += rCc; rf += rRf

    const add = (map, k, base) => {
      let o = map.get(k)
      if (!o) { o = { ...base, tot: 0, res: 0, sm: 0, se: 0, esc: 0, rs: 0, cs: 0, cc: 0, rf: 0 }; map.set(k, o) }
      o.tot += rTot; o.res += rRes; o.sm += rSm; o.se += rSe; o.esc += rEsc; o.rs += rRs; o.cs += rCs; o.cc += rCc; o.rf += rRf
    }
    add(monthMap, ym, { idx: ym, label: months[ym].slice(2) })
    add(catMap, ca, { idx: ca, name: categories[ca] })
    add(chMap, ch, { idx: ch, name: channels[ch] })
    add(priMap, pr, { idx: pr, name: priorities[pr], target: [48, 24, 12, 4][pr] })
    add(cityMap, ct, { idx: ct, name: cities[ct].name, lat: cities[ct].lat, lon: cities[ct].lon })
  }

  const enrich = (o) => ({
    ...o,
    slaPct: o.se ? Number(((o.sm / o.se) * 100).toFixed(1)) : 0,
    escPct: o.tot ? Number(((o.esc / o.tot) * 100).toFixed(1)) : 0,
    avgRes: o.se ? Number((o.rs / o.se).toFixed(1)) : 0,
    avgCsat: o.cc ? Number((o.cs / o.cc).toFixed(2)) : 0,
  })

  const byMonth = Array.from(monthMap.values()).sort((a, b) => a.idx - b.idx).map(enrich)
  const catsSorted = Array.from(catMap.values()).map(enrich).sort((a, b) => b.tot - a.tot)
  let cum = 0
  const byCategory = catsSorted.map((c) => {
    cum += c.tot
    return { ...c, cumPct: tot ? Number(((cum / tot) * 100).toFixed(1)) : 0 }
  })
  const byChannel = Array.from(chMap.values()).map(enrich).sort((a, b) => b.tot - a.tot)
  const byPriority = Array.from(priMap.values()).sort((a, b) => a.idx - b.idx).map(enrich)
  const byCity = Array.from(cityMap.values()).map(enrich).sort((a, b) => b.tot - a.tot)

  return {
    kpis: {
      tot, res,
      resRate: tot ? (res / tot) * 100 : 0,
      slaPct: se ? (sm / se) * 100 : 0,
      escPct: tot ? (esc / tot) * 100 : 0,
      fcrPct: res ? (fcr / res) * 100 : 0,
      reopenPct: tot ? (reo / tot) * 100 : 0,
      avgRes: se ? rs / se : 0,
      avgCsat: cc ? cs / cc : 0,
      refundInr: rf,
    },
    byMonth, byCategory, byChannel, byPriority, byCity,
  }
}
