import type { Epilogue } from '../room/decisions.ts' // with extension: the tests run it in Node

/**
 * How the snow leopard's story ended for this visitor. Plain module state, set when the epilogue
 * starts, read by the postcard. Nobody told the leopard's story yet = the middle ending.
 */
let ending: Epilogue = 'middle'

export function setLeopardEnding(next: Epilogue): void {
  ending = next
}

export function getLeopardEnding(): Epilogue {
  return ending
}

/** Did the visitor set the camera trap in the leopard's autumn (the photo goes on the postcard)? */
let trapPhoto = false

export function setTrapPhotoTaken(taken: boolean): void {
  trapPhoto = taken
}

export function trapPhotoTaken(): boolean {
  return trapPhoto
}
