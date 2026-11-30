import opening from '../content/opening.json' with { type: 'json' }

type Lang = 'en' | 'ru'

/** True on phones and tablets (the main pointer is a finger): there is no wheel to scroll with. */
export function isTouchDevice(): boolean {
  return typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false)
}

/** The small hint at the start: "scroll to walk" with a wheel, "swipe or tap Next" on touch. */
export function walkHintText(touch: boolean, lang: Lang): string {
  return touch ? opening.hintTouch[lang] : opening.hint[lang]
}

/** What the screen reader adds while a line waits for the visitor. */
export function continueHintText(touch: boolean, lang: Lang): string {
  return touch ? opening.continueTouch[lang] : opening.continue[lang]
}
