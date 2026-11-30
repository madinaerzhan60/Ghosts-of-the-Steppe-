/**
 * The scenes on screen during a crossfade, newest last. A scene's layer (its picture and its <video>)
 * is keyed by the scene id: it is created when the scene first shows and is never replaced or restarted
 * while the scene stays, however often the captions, the cards or any other state change.
 * Pure, so the tests can check it.
 */
export type Layer = {
  /** The scene id: also the React key of the layer and of its <video>. */
  id: string
  /** The very first scene: it appears without a crossfade. */
  instant: boolean
}

/** At most this many scenes are kept while crossfading. */
const MAX_LAYERS = 3

export function firstLayer(id: string): readonly Layer[] {
  return [{ id, instant: true }]
}

/**
 * Shows scene `id` on top. If it is already the top scene, the very same array comes back (nothing
 * changes, nothing remounts). A scene that is already lower in the stack is moved to the top.
 */
export function pushScene(layers: readonly Layer[], id: string): readonly Layer[] {
  if (layers[layers.length - 1]?.id === id) return layers
  return [...layers.filter((l) => l.id !== id), { id, instant: false }].slice(-MAX_LAYERS)
}

/** Scene `id` has fully faded in: the layers below it can go. */
export function settleScene(layers: readonly Layer[], id: string): readonly Layer[] {
  const at = layers.findIndex((l) => l.id === id)
  return at <= 0 ? layers : layers.slice(at)
}
