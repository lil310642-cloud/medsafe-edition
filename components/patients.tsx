'use client'

import { useState, type FormEvent } from 'react'
import { useStore } from '@/lib/store'

interface PatientRecord {
  id: string
  name: string
  age: string
  bloodGroup: string
  allergies: string
  conditions: string
  contact: string
}

const SEED: PatientRecord[] = []
const input =
  'w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring'

export function Patients() {
  const { state } = useStore()
  const [records, setRecords] = useState<PatientRecord[]>(SEED)
  const [query, setQuery] = useState('')

  const fromIncidents: PatientRecord[] = state.incidents.map((i) => ({
    id: i.id,
    name: i.patient.name || 'Unknown patient',
    age: i.patient.age || '-',
    bloodGroup: i.patient.bloodGroup || 'Unknown',
    allergies: '-',
    conditions: i.triage.summary,
    contact: '-',
  }))

  const all = [...fromIncidents, ...records].filter((r) =>
    `${r.name} ${r.id} ${r.conditions} ${r.bloodGroup}`.toLowerCase().includes(query.toLowerCase()),
  )

  function add(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    const name = String(f.get('name') ?? '').trim()
    if (!name) return
    setRecords((r) => [
      {
        id: `P-${1000 + r.length + 1}`,
        name,
        age: String(f.get('age') ?? ''),
        bloodGroup: String(f.get('bloodGroup') ?? 'Unknown'),
        allergies: String(f.get('allergies') ?? '') || 'None',
        conditions: String(f.get('conditions') ?? '') || 'None',
        contact: String(f.get('contact') ?? '') || '-',
      },
      ...r,
    ])
    e.currentTarget.reset()
  }

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <form onSubmit={add} className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Add patient record</h3>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Full name
          <input name="name" required className={input} />
        </label>
        <div className="flex gap-2">
          <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
            Age
            <input name="age" type="number" min={0} max={130} className={input} />
          </label>
          <label className="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
            Blood group
            <select name="bloodGroup" className={input} defaultValue="Unknown">
              {['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Allergies
          <input name="allergies" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Conditions
          <input name="conditions" className={input} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-muted-foreground">
          Emergency contact
          <input name="contact" type="tel" className={input} />
        </label>
        <button type="submit" className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
          Save record
        </button>
      </form>

      <section className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Patient medical records</h3><p className="mt-1 text-[11px] text-muted-foreground">Demo records are stored only in this browser session and are not connected to hospital systems.</p></div>
          <input
            type="search"
            placeholder="Search name, ID, condition"
            aria-label="Search patients"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-56 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-foreground"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-muted-foreground">
              <tr>
                <th className="py-1.5 pr-3 font-medium">ID</th>
                <th className="py-1.5 pr-3 font-medium">Name</th>
                <th className="py-1.5 pr-3 font-medium">Age</th>
                <th className="py-1.5 pr-3 font-medium">Blood</th>
                <th className="py-1.5 pr-3 font-medium">Allergies</th>
                <th className="py-1.5 pr-3 font-medium">Conditions</th>
                <th className="py-1.5 font-medium">Contact</th>
              </tr>
            </thead>
            <tbody>
              {all.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="py-1.5 pr-3 font-mono">{r.id}</td>
                  <td className="py-1.5 pr-3 font-medium">{r.name}</td>
                  <td className="py-1.5 pr-3">{r.age}</td>
                  <td className="py-1.5 pr-3 font-mono text-primary">{r.bloodGroup}</td>
                  <td className="py-1.5 pr-3">{r.allergies}</td>
                  <td className="py-1.5 pr-3 text-muted-foreground">{r.conditions}</td>
                  <td className="py-1.5 font-mono">{r.contact}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
