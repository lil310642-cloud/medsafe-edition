import { detourPoint, etaMinutes, haversineKm, playbackSeconds, rankAmbulances, rankHospitals, remainingPath, trafficFactor } from './engine'
import { fetchRoute } from './routing'
import { ruleTriage } from './triage-rules'
import type { State } from './store'
import type { Incident, Leg, PatientInfo, Triage, Zone } from './types'

export type PipelineStep = 'triage' | 'hospitals' | 'ambulances' | 'routing' | 'done'

export async function runTriage(patient: PatientInfo): Promise<Triage> {
  try {
    const res = await fetch('/api/triage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description: patient.description, age: patient.age }),
    })
    if (!res.ok) throw new Error('Triage service unavailable')
    return await res.json() as Triage
  } catch {
    // Local rules keep incident intake available when the network or API is unavailable.
    return { ...ruleTriage(patient.description), source: 'rules' }
  }
}

function buildLeg(kind: Leg['kind'], route: Awaited<ReturnType<typeof fetchRoute>>, zones: Zone[]): Leg {
  const etaMin = etaMinutes(route.km, trafficFactor(route.path, zones))
  return { kind, path: route.path, km: route.km, etaMin, durationSec: playbackSeconds(etaMin), elapsedSec: 0, source: route.source }
}

export async function planIncident(state: State, patient: PatientInfo, triage: Triage, onStep: (step: PipelineStep) => void): Promise<Incident> {
  onStep('hospitals')
  const hospitalRanking = rankHospitals(state.hospitals, state.patient, triage.category)
  const hospital = hospitalRanking[0].hospital
  onStep('ambulances')
  const ambulanceRanking = rankAmbulances(state.ambulances, state.patient, triage.requiredAmbulance, triage.severity, state.zones)
  const best = ambulanceRanking[0]
  if (!best) throw new Error('No ambulances are available right now. Free one up in Resources.')
  onStep('routing')
  const [toPatient, toHospital] = await Promise.all([
    fetchRoute([best.ambulance.location, state.patient]),
    fetchRoute([state.patient, hospital.location]),
  ])
  const legs = [buildLeg('to-patient', toPatient, state.zones), buildLeg('to-hospital', toHospital, state.zones)]
  const now = Date.now()
  return {
    id: `INC-${String(now).slice(-5)}`, createdAt: now, patient, location: state.patient, triage,
    hospitalRanking, ambulanceRanking, hospitalId: hospital.id, ambulanceId: best.ambulance.id,
    legs, legIndex: 0, status: 'en-route', position: best.ambulance.location, reroutes: 0,
    log: [
      { t: now, msg: `AI triage: ${triage.severity.toUpperCase()} ${triage.category} (${triage.source === 'ai' ? 'model' : 'rules'}).` },
      { t: now, msg: `${best.ambulance.callSign} dispatched, ETA ${legs[0].etaMin.toFixed(1)} min.` },
      { t: now, msg: `Destination: ${hospital.name} (score ${hospitalRanking[0].score.toFixed(1)}).` },
    ],
  }
}

export async function planReroute(incident: Incident, zones: Zone[]) {
  const leg = incident.legs[incident.legIndex]
  const fraction = leg.elapsedSec / leg.durationSec
  const ahead = remainingPath(leg.path, fraction)
  const target = ahead[ahead.length - 1]
  const current = ahead[0]
  const blockPoint = ahead[Math.floor(ahead.length * 0.45)] ?? current
  const zone: Zone = { id: `blk-${Date.now()}`, name: 'Reported road blockage', center: blockPoint, radiusKm: 0.5, factor: 3.5, kind: 'blockage' }
  const offsetKm = Math.max(1, Math.min(2.5, haversineKm(current, target) * 0.35))
  const route = await fetchRoute([current, detourPoint(current, target, offsetKm), target])
  const allZones = [...zones, zone]
  const etaMin = etaMinutes(route.km, trafficFactor(route.path, allZones.filter((z) => z.kind === 'congestion')))
  const newLeg: Leg = { ...leg, path: route.path, km: route.km, etaMin, durationSec: playbackSeconds(etaMin), elapsedSec: 0, source: route.source }
  return { zone, leg: newLeg, msg: `Blockage detected ahead. Rerouted via detour, new ETA ${etaMin.toFixed(1)} min.` }
}
