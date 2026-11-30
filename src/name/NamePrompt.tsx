import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NAME_UI } from '../content/script'
import { UkiBuddy } from '../guide/UkiBuddy'
import { advanceStage, useStage } from '../opening/openingStore'
import { loadSavedName, NAME_MAX, sanitizeName, setVisitorName } from './visitorName'
import './namePrompt.css'

/** The panel fades out this long before the walk goes on. */
const LEAVE_MS = 700

/**
 * After the cold open, before the museum: Üki asks "what should the animals call you?".
 * A text box (up to 20 characters, optional), "Enter" and "Skip". The walk waits until one of them.
 */
export function NamePrompt() {
  const stage = useStage()
  const [value, setValue] = useState(() => loadSavedName())
  const [leaving, setLeaving] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const active = stage === 'name'

  useEffect(() => {
    if (active) input.current?.focus({ preventScroll: true })
  }, [active])

  if (!active) return null

  const finish = (name: string) => {
    if (leaving) return
    setLeaving(true)
    setVisitorName(name) // '' = no name (and forget a saved one)
    window.setTimeout(() => advanceStage('walk'), LEAVE_MS)
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    finish(sanitizeName(value))
  }

  return (
    <div className={leaving ? 'name-prompt is-leaving' : 'name-prompt'}>
      <UkiBuddy at={{ x: 0.5, y: 0.26 }} height={Math.min(window.innerHeight * 0.3, 260)} happy={leaving} />
      <form className="name-prompt__panel" onSubmit={onSubmit}>
        <p id="name-question" className="name-prompt__question">
          {NAME_UI.question}
        </p>
        <label className="visually-hidden" htmlFor="name-input">
          {NAME_UI.label}
        </label>
        <input
          ref={input}
          id="name-input"
          className="name-prompt__input"
          type="text"
          value={value}
          maxLength={NAME_MAX}
          placeholder={NAME_UI.placeholder}
          autoComplete="given-name"
          autoCapitalize="words"
          spellCheck={false}
          aria-describedby="name-question"
          onChange={(e) => setValue(e.target.value)}
        />
        <div className="name-prompt__buttons">
          <button type="submit" className="name-prompt__button name-prompt__button--primary" disabled={leaving}>
            {NAME_UI.enter}
          </button>
          <button type="button" className="name-prompt__button" disabled={leaving} onClick={() => finish('')}>
            {NAME_UI.skip}
          </button>
        </div>
      </form>
    </div>
  )
}
