import { percent, type Asset } from './preloadPlan.ts' // with extension: the tests run it in Node

export type Loader = (asset: Asset) => Promise<unknown>

export type PreloadResult = { /** The deadline came first: the opening starts with whatever is loaded. */ timedOut: boolean }

/**
 * Loads `assets` a few at a time and reports the whole percent of the bar after each one. An asset
 * that fails counts as done (the opening must not hang on one missing file). When `deadlineMs` has
 * passed the result is returned anyway; the rest keeps loading quietly and no more progress is reported.
 */
export function runPreload(
  assets: readonly Asset[],
  load: Loader,
  onProgress: (percent: number) => void,
  deadlineMs: number,
  concurrency = 6,
): Promise<PreloadResult> {
  const total = assets.reduce((sum, a) => sum + a.weight, 0)
  return new Promise((resolve) => {
    let finished = false
    let doneWeight = 0
    let next = 0
    const finish = (timedOut: boolean) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      if (!timedOut) onProgress(100)
      resolve({ timedOut })
    }
    const timer = setTimeout(() => finish(true), deadlineMs)
    if (assets.length === 0) return finish(false)

    const worker = async () => {
      while (next < assets.length) {
        const asset = assets[next++]!
        try {
          await load(asset)
        } catch {
          /* a missing file is not fatal */
        }
        doneWeight += asset.weight
        if (!finished) onProgress(percent(doneWeight, total))
        if (doneWeight >= total) finish(false)
      }
    }
    for (let i = 0; i < Math.min(concurrency, assets.length); i++) void worker()
  })
}
