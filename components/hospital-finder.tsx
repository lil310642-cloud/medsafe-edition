'use client'

import { useState } from 'react'
import { rankHospitals } from '@/lib/engine'
import { useStore } from '@/lib/store'
import { SPECIALTIES, type Specialty } from '@/lib/types'

export function HospitalFinder() {
  const { state } = useStore()
  const [type, setType] = useState<Specialty>('cardiac')
  const ranked = rankHospitals(state.hospitals, state.patient, type)

  return (
    <section className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4">
      <p className="rounded-md bg-amber-500/10 px-3 py-2 text-xs text-amber-800">Illustrative hospital directory and capacity figures. No live hospital bed or acceptance system is connected.</p>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nearest suitable hospital</h3>
          <p className="font-mono text-xs text-muted-foreground">
            From patient at {state.patient.lat.toFixed(4)}, {state.patient.lng.toFixed(4)} (move the pin on the Dispatch map)
          </p>
        </div>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Emergency type
          <select
            value={type}
            onChange={(e) => setType(e.target.value as Specialty)}
            className="rounded-md border border-input bg-background px-2 py-1.5 text-sm capitalize text-foreground"
          >
            {SPECIALTIES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p className="rounded-md bg-secondary p-2 font-mono text-xs leading-relaxed text-muted-foreground">
        {'score = 100 − distance×2 + ICU×3 + (blood bank ? 10 : 0) + doctors×2 + (type match ? 25 : 0)'}
      </p>

      <ol className="flex flex-col gap-2">
        {ranked.map((r, i) => (
          <li
            key={r.hospital.id}
            className={`flex flex-wrap items-center justify-between gap-3 rounded-md border p-3 ${i === 0 ? 'border-primary bg-primary/10' : 'border-border'}`}
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                {r.hospital.name}
                {i === 0 && (
                  <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">Best match</span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">
                {r.hospital.area} &middot; {r.distanceKm.toFixed(1)} km &middot; ICU {r.hospital.icuBeds}/{r.hospital.totalIcu} &middot;{' '}
                {r.hospital.doctors} doctors &middot; blood bank {r.hospital.bloodBank ? 'yes' : 'no'}
                {r.matches ? ` · ${type} unit` : ''}
              </span>
            </div>
            <span className="font-mono text-lg font-semibold text-accent">{r.score.toFixed(1)}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
