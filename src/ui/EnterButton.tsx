import { useEffect, useRef } from 'react'
import { LANG } from '../content/lang'
import opening from '../content/opening.json' with { type: 'json' }
import { requestEnter, useEntered, useStage } from '../opening/openingStore'
import './enterButton.css'

/**
 * "Enter": the only button that takes the visitor from the open doors into the hall
 * (the open doorway itself works too). It appears once Üki has finished and the doors are open.
 */
export function EnterButton() {
  const stage = useStage()
  const entered = useEntered()
  const visible = stage === 'enter' && !entered
  const button = useRef<HTMLButtonElement>(null)

  // Keyboard visitors land on it, so Enter / Space go in.
  useEffect(() => {
    if (visible) button.current?.focus({ preventScroll: true })
  }, [visible])

  if (!visible) return null
  return (
    <button ref={button} type="button" className="enter-button" onClick={requestEnter}>
      {opening.enter[LANG]}
    </button>
  )
}
