// In a real product this would be a vector store (Pinecone / pgvector / FAISS).
// For a prototype we ship a small corpus of real-world-style code snippets
// and do lightweight keyword retrieval before sending them as context to the LLM.

export const BUILDING_CODES = [
  {
    id: 'IBC-1607',
    title: 'IBC 1607 — Live Loads on Floors',
    category: 'Structural',
    region: 'International',
    keywords: ['live load', 'floor', 'occupancy', 'psf', 'kpa', 'residential', 'office', 'assembly'],
    content: `Table 1607.1 (IBC) — Minimum uniformly distributed live loads, L, and minimum concentrated live loads:

  • Residential dwellings (one- and two-family): 40 psf (1.92 kPa) — sleeping rooms,
    40 psf — all other rooms except balconies (60 psf / 2.87 kPa) and stairs (300 lbf / 1.33 kN concentrated).
  • Hotels and multifamily: 40 psf sleeping rooms, public corridors 100 psf (4.79 kPa).
  • Offices: 50 psf (2.40 kPa) lobbies and first-floor corridors 100 psf.
  • Assembly areas (fixed seats): 60 psf (2.87 kPa); movable seats 100 psf.
  • Light storage: 125 psf (6.00 kPa); heavy storage 250 psf (12.00 kPa).
  • Vehicle barriers in parking garages: 6,000 lb (26.7 kN) at 24 in. above floor.

Loads must be applied so they produce the maximum load effects in the member.`,
  },
  {
    id: 'IBC-1807',
    title: 'IBC 1807 — Foundation Walls, Retaining Walls & Grade',
    category: 'Foundation',
    region: 'International',
    keywords: ['foundation', 'footing', 'retaining', 'drainage', 'backfill', 'waterproofing', 'grade'],
    content: `1807.2 — Foundations shall be designed and constructed to sustain all loads without detrimental settlement.
  • 1807.2.3 — Footings shall extend below frost line (per Table 1807.2 or local climate data).
  • 1807.3.3 — Foundation walls retaining earth and enclosing interior spaces below grade:
      - 8 in. masonry or solid concrete: max 7 ft 4 in. unbalanced backfill height
      - 10 in. plain concrete: max 6 ft 9 in.
      - Reinforced concrete design required when backfill exceeds those heights.
  • 1807.4 — Drainage: a drain system (perforated pipe + gravel + filter fabric) shall be placed
    around foundations retaining earth, discharging to daylight or a sump.
  • 1807.5 — Waterproofing/dampproofing is required for walls enclosing interior space below grade.`,
  },
  {
    id: 'OSHA-1926-501',
    title: 'OSHA 1926.501 — Fall Protection (Construction)',
    category: 'Safety',
    region: 'US Federal',
    keywords: ['fall protection', 'guardrail', 'safety net', 'pfas', 'personal fall arrest', '6 feet', 'leading edge'],
    content: `1926.501(b) — "Unprotected sides and edges." Each employee on a walking/working surface
  (with an unprotected side or edge 6 ft or more above a lower level) shall be protected by:
      (1) Guardrail systems,
      (2) Safety net systems, or
      (3) Personal Fall Arrest Systems (PFAS).

  1926.501(b)(4)(i) — Unprotected sides along leading edges: PFAS, guardrails, or safety nets required.
  1926.501(b)(4)(ii) — Each employee constructing a leading edge 6 ft+ above lower levels must use PFAS.
  1926.501(b)(9) — Hoist areas: PFAS required when guardrails are removed for hoisting.
  1926.501(b)(10) — Holes: covers or PFAS around any hole >2 in. in least dimension.
  1926.501(b)(11) — Form and rebar: PFAS for work on formwork/rebar >6 ft above lower levels.`,
  },
  {
    id: 'OSHA-1926-451',
    title: 'OSHA 1926.451 — Scaffolding General Requirements',
    category: 'Safety',
    region: 'US Federal',
    keywords: ['scaffolding', 'scaffold', 'plank', 'mud sill', 'base plate', 'guardrail', 'cross brace', 'ties'],
    content: `1926.451(a) — Capacity: each scaffold and scaffold component shall support, without failure,
  its own weight plus at least 4× the maximum intended load.
  1926.451(b) — Scaffold platform construction: fully planked with no more than 1-in. gap between planks.
  1926.451(c) — Supported scaffolds: footing (mud sills, base plates), plumb, braced, and tied to building.
  1926.451(e) — Access: ladder, ramp, or direct built-in access; cross-braces not to be used as climb.
  1926.451(g) — Fall protection at 10 ft (scaffolds) — guardrails on all open sides/ends of platforms >10 ft.
  1926.451(h) — Falling object protection: toeboards, screens, or canopies where tools/debris can fall.`,
  },
  {
    id: 'OSHA-1926-95',
    title: 'OSHA 1926.95 — PPE — Hard Hats (Head Protection)',
    category: 'Safety',
    region: 'US Federal',
    keywords: ['hard hat', 'helmet', 'head protection', 'class g', 'class e', 'type i', 'type ii', 'ansi z89.1'],
    content: `1926.95(a) — "Protective equipment ... shall be provided, used, and maintained ... whenever
  it is necessary by reason of hazards of processes or environment, chemical hazards, radiological hazards,
  or mechanical irritants ..."

  1926.100(a) — Employees working in areas where there is a possible danger of head injury from
  impact, or from falling or flying objects, or from electrical shock and burns, shall be protected
  by protective helmets (hard hats).

  Helmets shall comply with ANSI Z89.1-2014 (or later). Class G (general, up to 2,200 V) and
  Class E (electrical, up to 20,000 V) are the most common on residential and commercial sites.`,
  },
  {
    id: 'ACI-318-25',
    title: 'ACI 318-25 — Reinforced Concrete Cover & Spacing',
    category: 'Structural',
    region: 'US',
    keywords: ['rebar', 'concrete cover', 'spacing', 'clear cover', 'aci 318', 'slab', 'beam', 'column'],
    content: `ACI 318-25 Chapter 25 covers minimum concrete cover and rebar spacing.
  Typical clear cover for cast-in-place concrete (non-prestressed):
    • Concrete cast against earth: 3 in. (76 mm)
    • Formed concrete exposed to earth or weather:
        - No. 6 bar and larger: 2 in. (51 mm)
        - No. 5 bar and smaller: 1.5 in. (38 mm)
    • Slabs, joists, beams (not exposed to weather): 0.75 in. (19 mm) for #11 and smaller.
    • Beams, columns (primary reinforcement, stirrups/ties): 1.5 in. (38 mm).

  Maximum aggregate size shall not exceed ¾ of the clear cover or ¾ of the clear spacing
  between bars (whichever is smaller).`,
  },
  {
    id: 'NFPA-241',
    title: 'NFPA 241 — Safeguarding Construction, Alteration, and Demolition Operations',
    category: 'Fire Safety',
    region: 'US',
    keywords: ['fire', 'nfpa 241', 'impairment', 'hot work', 'fire watch', 'sprinkler', 'temporary'],
    content: `NFPA 241 standardizes fire-prevention practices during construction, alteration, and demolition.

  Key requirements:
  • A Fire Prevention Program must be in place before any operation begins.
  • Temporary fire-protection (e.g., standpipes, sprinklers) must be placed in service as soon as
    practicable; if a system is impaired, an Impairment Coordinator must be designated.
  • Hot work (welding, cutting, soldering) requires a hot-work permit, removal of combustibles
    within 35 ft, and a fire watch that continues for at least 30 minutes after work stops.
  • Site security: fencing, controlled access, and 24-hr fire watch when sprinklers are out of service.`,
  },
  {
    id: 'OSHA-1926-652',
    title: 'OSHA 1926.652 — Excavations — Requirements for Protective Systems',
    category: 'Safety',
    region: 'US Federal',
    keywords: ['excavation', 'trench', 'sloping', 'benching', 'shoring', 'shield', 'cave-in', 'spoil'],
    content: `1926.652(a) — Each employee in an excavation shall be protected from cave-ins by an
  adequate protective system designed in accordance with 1926.652(b) (sloping/benching),
  1926.652(c) (timber shoring), 1926.652(d) (aluminum hydraulic shoring), or
  1926.652(e) (alternatives such as trench boxes / shields).

  • Protective systems are required for excavations >5 ft deep unless the excavation is in
    stable rock.
  • Means of egress (ladder, ramp, or stair) must be provided within 25 ft of any worker in
    a trench >4 ft deep.
  • Spoil piles must be kept at least 2 ft back from the edge of the excavation.
  • A competent person must inspect the excavation and protective system daily and after
    any change in conditions.`,
  },
  {
    id: 'IECC-2024',
    title: 'IECC 2024 — Commercial Energy Envelope (R-Values)',
    category: 'Energy',
    region: 'US',
    keywords: ['iecc', 'energy code', 'r-value', 'insulation', 'u-factor', 'envelope', 'thermal'],
    content: `IECC 2024, Table C402.4.0 — Assembly U-factors / R-values for opaque assemblies (Climate Zone 4 example):
  • Roof, insulation entirely above deck: U-0.039 (R-30 ci).
  • Mass wall (≥35 pcf): U-0.104.
  • Metal building roof: U-0.041.
  • Floor over unconditioned space: U-0.033 (R-30).

  Continuous air barrier required; visual inspection at all penetrations. Blower-door testing
  per C402.5.1.1 (or C402.5.2 for groups R & I).`,
  },
  {
    id: 'BS-EN-1992',
    title: 'Eurocode 2 (EN 1992) — Concrete Cover & Durability',
    category: 'Structural',
    region: 'EU',
    keywords: ['eurocode', 'en 1992', 'concrete cover', 'durability', 'exposure class', 'xc', 'xd', 'xf'],
    content: `EN 1992-1-1 §4.4 — Cover to reinforcement.
  Nominal cover = min cover (c_min,dur from exposure class) + Δc_dev (typically 10 mm).

  Indicative structural class S4 minimum cover c_min,dur:
    • XC1 (dry, internal): 10 mm
    • XC2 (wet, rarely dry, e.g. foundations): 20 mm
    • XC3 (moderate humidity): 25 mm
    • XC4 (cyclic wet/dry): 30 mm
    • XD1 / XS1: 30–35 mm
    • XD3 / XS3: 40–45 mm

  Maximum aggregate size shall not exceed c_min + bar diameter.`,
  },
];

// Lightweight TF-style scoring. Good enough for a small prototype corpus.
export function retrieveRelevantCodes(query, topK = 4) {
  const q = (query || '').toLowerCase();
  if (!q.trim()) return BUILDING_CODES.slice(0, topK);
  const tokens = q.split(/[^a-z0-9]+/).filter(Boolean);
  const scored = BUILDING_CODES.map((doc) => {
    const haystack = (doc.title + ' ' + doc.keywords.join(' ') + ' ' + doc.content).toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (!t) continue;
      // word-boundary friendly: just count occurrences, weighted by length
      const matches = haystack.split(t).length - 1;
      score += matches * t.length;
    }
    return { doc, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.doc);
}
