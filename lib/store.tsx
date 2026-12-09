'use client'

import { createContext, useContext, useEffect, useReducer, useState, type Dispatch, type ReactNode } from 'react'
import { CITY_CENTER, INITIAL_AMBULANCES, INITIAL_HOSPITALS, INITIAL_ZONES } from './data'
import { loadOfflineState, saveOfflineState } from './offline-storage'
import { pointAlong } from './engine'
import type { Ambulance, AmbulanceStatus, Hospital, Incident, LatLng, Leg, Zone } from './types'

export interface State {
  hospitals: Hospital[]
  ambulances: Ambulance[]
  zones: Zone[]
  incidents: Incident[]
  selectedId: string | null
  patient: LatLng
}

export type Action =
  | { type: 'RESTORE'; saved: Partial<State> }
  | { type: 'SET_PATIENT'; location: LatLng }
  | { type: 'ADD_INCIDENT'; incident: Incident }
  | { type: 'SELECT'; id: string }
  | { type: 'TICK'; dt: number }
  | { type: 'UPDATE_HOSPITAL'; id: string; patch: Partial<Hospital> }
  | { type: 'SET_AMBULANCE_STATUS'; id: string; status: AmbulanceStatus }
  | { type: 'ADD_ZONE'; zone: Zone }
  | { type: 'REMOVE_ZONE'; id: string }
  | { type: 'REROUTE'; id: string; leg: Leg; zone: Zone; msg: string }

const initialState: State = {
  hospitals: INITIAL_HOSPITALS,
  ambulances: INITIAL_AMBULANCES,
  zones: INITIAL_ZONES,
  incidents: [],
  selectedId: null,
  patient: { lat: CITY_CENTER.lat + 0.01, lng: CITY_CENTER.lng + 0.03 },
}

function tick(state: State, dt: number): State {
  if (!state.incidents.some((i) => i.status !== 'completed')) return state
  let hospitals = state.hospitals
  const ambulances = state.ambulances.map((a) => ({ ...a }))
  const now = Date.now()
  const incidents = state.incidents.map((inc) => {
    if (inc.status === 'completed') return inc
    const legs = inc.legs.map((l) => ({ ...l }))
    const leg = legs[inc.legIndex]
    leg.elapsedSec = Math.min(leg.durationSec, leg.elapsedSec + dt)
    const position = pointAlong(leg.path, leg.elapsedSec / leg.durationSec)
    const amb = ambulances.find((a) => a.id === inc.ambulanceId)
    if (amb) amb.location = position
    const next: Incident = { ...inc, legs, position }
    if (leg.elapsedSec >= leg.durationSec) {
      if (inc.legIndex === 0) {
        next.legIndex = 1
        next.status = 'transporting'
        next.log = [...inc.log, { t: now, msg: 'Arrived on scene. Patient loaded, transporting to hospital.' }]
        if (amb) amb.status = 'transporting'
      } else {
        next.status = 'completed'
        const hospital = hospitals.find((h) => h.id === inc.hospitalId)
        const needsIcu = inc.triage.severity === 'critical' || inc.triage.severity === 'high'
        next.log = [...inc.log, { t: now, msg: `Patient handed over at ${hospital?.name}.${needsIcu ? ' ICU bed allocated.' : ''}` }]
        if (needsIcu) hospitals = hospitals.map((h) => h.id === inc.hospitalId ? { ...h, icuBeds: Math.max(0, h.icuBeds - 1) } : h)
        if (amb) amb.status = 'available'
      }
    }
    return next
  })
  return { ...state, incidents, ambulances, hospitals }
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'RESTORE':
      return { ...state, ...action.saved }
    case 'SET_PATIENT':
      return { ...state, patient: action.location }
    case 'ADD_INCIDENT':
      return { ...state, incidents: [action.incident, ...state.incidents], selectedId: action.incident.id,
        ambulances: state.ambulances.map((a) => a.id === action.incident.ambulanceId ? { ...a, status: 'dispatched' } : a) }
    case 'SELECT':
      return { ...state, selectedId: action.id }
    case 'TICK':
      return tick(state, action.dt)
    case 'UPDATE_HOSPITAL':
      return { ...state, hospitals: state.hospitals.map((h) => h.id === action.id ? { ...h, ...action.patch } : h) }
    case 'SET_AMBULANCE_STATUS':
      return { ...state, ambulances: state.ambulances.map((a) => a.id === action.id ? { ...a, status: action.status } : a) }
    case 'ADD_ZONE':
      return { ...state, zones: [...state.zones, action.zone] }
    case 'REMOVE_ZONE':
      return { ...state, zones: state.zones.filter((z) => z.id !== action.id) }
    case 'REROUTE':
      return { ...state, zones: [...state.zones, action.zone], incidents: state.incidents.map((inc) => {
        if (inc.id !== action.id) return inc
        const legs = inc.legs.map((l, i) => i === inc.legIndex ? action.leg : l)
        return { ...inc, legs, reroutes: inc.reroutes + 1, log: [...inc.log, { t: Date.now(), msg: action.msg }] }
      }) }
  }
}

const StoreContext = createContext<{ state: State; dispatch: Dispatch<Action> } | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [restored, setRestored] = useState(false)

  useEffect(() => {
    let active = true
    loadOfflineState()
      .then((saved) => { if (active && saved) dispatch({ type: 'RESTORE', saved }) })
      .catch(() => { /* The app remains usable if browser storage is unavailable. */ })
      .finally(() => { if (active) setRestored(true) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!restored) return
    const timeout = window.setTimeout(() => {
      saveOfflineState(state).catch(() => { /* Keep the current session usable if storage is full. */ })
    }, 400)
    return () => window.clearTimeout(timeout)
  }, [state, restored])

  useEffect(() => {
    const interval = setInterval(() => dispatch({ type: 'TICK', dt: 0.25 }), 250)
    return () => clearInterval(interval)
  }, [])

  return <StoreContext.Provider value={{ state, dispatch }}>{children}</StoreContext.Provider>
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
