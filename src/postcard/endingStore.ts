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
