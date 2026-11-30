import { LANG } from './lang'
import en from './script.en.json' with { type: 'json' }
import ru from './script.ru.json' with { type: 'json' }

/** One spoken line. `audio` is reserved for the voice recording (added later). */
export type ScriptLine = {
  id?: string
  text: string
  /** Required when the line states a fact (facts.md); unsourced facts are never shown. */
  source?: string
  audio?: string
}

type Script = {
  whisper: ScriptLine
  welcome: ScriptLine[]
  end: ScriptLine
}

/** All spoken / whispered lines, in the visitor's language (English by default). */
export const SCRIPT: Script = (LANG === 'ru' ? ru : en) as Script

export type ScriptLineId = 'end'

/** Short things Üki says when the visitor clicks him. English only (Russian is optional). */
export const POKE_LINES: readonly ScriptLine[] = en.poke

/** What Üki says about one animal when he stops at its case. English only. */
export type CaseHook = { name: string; hook: string; source: string }

export const CASE_HOOKS: Readonly<Record<string, CaseHook>> = en.cases

/** Üki at a case: "This is the Turan tiger. He has been gone since 1948. Shall we listen?" */
export function caseIntroLine(animalId: string): ScriptLine | null {
  const entry = CASE_HOOKS[animalId]
  if (!entry) return null
  const text = en.caseIntro.replace('{name}', entry.name).replace('{hook}', entry.hook)
  return { id: `case-${animalId}`, text, source: entry.source }
}

/** The finale's lines and buttons. English only. */
export const FINALE = en.finale

/** The name question at the start (Üki asks what the animals should call the visitor). English only. */
export const NAME_UI = en.name

/** Üki's "Come." and "Come, {name}." in the hall. English only. */
export const HALL_LINES = en.hall

/** The postcard: titles, the cub's letters, button words. English only. */
export const POSTCARD = en.postcard

/** Hall buttons. English only. */
export const HALL_UI = en.ui
