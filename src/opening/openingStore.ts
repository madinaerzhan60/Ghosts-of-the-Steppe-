import { useSyncExternalStore } from 'react'

/**
 * Üki's welcome, as a state machine (forward only):
 *  title  – 0–20% of the opening walk: the title glows, then fades; the whisper line
 *  name   – at 20% the walk waits: Üki asks what the animals should call the visitor (Enter or Skip)
 *  walk   – 20–60%: walking toward the museum through the grass
 *  arrive – at 60% the walk stops; two amber eyes open above the doors and Üki gathers
 *  speak  – Üki speaks three lines (click / scroll / key / Next for the next line)
 *  fly    – after the last line Üki flies down to the doors
 *  open   – the doors creak open by themselves
 *  enter  – scrolling again carries the visitor into the hall (60–100%)
 *  hall   – the museum walk (cases) takes over
 */
export const STAGES = ['title', 'name', 'walk', 'arrive', 'speak', 'fly', 'open', 'enter', 'hall'] as const
export type Stage = (typeof STAGES)[number]

const state = {
  stage: 'title' as Stage,
  /** Text currently shown in 3D, mirrored for screen readers. */
  announce: '',
  /** The visitor chose to go in (the Enter button or the door). Only then does the walk carry them inside. */
  entered: false,
}

/** Per-frame values shared between scene components (not reactive). */
export const openingLive = {
  /** Smoothed camera position along the walk, pages (written by CameraRig). */
  cameraPages: 0,
  /** Same, as a fraction of the opening walk, 0..1. */
  opening: 0,
  /** Door opening, 0 closed .. 1 fully open (written by the doors). */
  doorOpen: 0,
  /** Camera z in the hall, metres (written by CameraRig; Üki uses it to pick its spot). */
  cameraZ: 22,
}

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function getStage(): Stage {
  return state.stage
}

/** Stages only move forward. */
export function advanceStage(next: Stage) {
  if (STAGES.indexOf(next) <= STAGES.indexOf(state.stage)) return
  state.stage = next
  notify()
}

/** Has the visitor chosen to enter the hall? */
export function getEntered(): boolean {
  return state.entered
}

/** The visitor pressed Enter (or clicked the open door). Only possible once the doors are open. */
export function requestEnter() {
  if (state.entered || STAGES.indexOf(state.stage) < STAGES.indexOf('enter')) return
  state.entered = true
  notify()
}

export function useEntered(): boolean {
  return useSyncExternalStore(subscribe, () => state.entered)
}

export function stageAtLeast(stage: Stage, min: Stage) {
  return STAGES.indexOf(stage) >= STAGES.indexOf(min)
}

export function setAnnouncement(text: string) {
  if (state.announce === text) return
  state.announce = text
  notify()
}

export function useStage(): Stage {
  return useSyncExternalStore(subscribe, () => state.stage)
}

export function useAnnouncement(): string {
  return useSyncExternalStore(subscribe, () => state.announce)
}
