import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { MathUtils, type Material, type Mesh } from 'three'
import { lanternLevel } from '../lantern/lanternStore'
import { useIsLit } from '../lantern/useLantern'
import { MODELS, type ModelId } from './models'
import { fitStatue } from './statueFit'
import { getStoneMaterial } from './stoneMaterial'

type Props = {
  model: ModelId
  caseId: string
  /** Visible silhouette width of the statue, metres (see statueFit). */
  fill: number
  /** Unit x/z axis across the visitor's line of sight. */
  viewAxis: { x: number; z: number }
  maxHeight: number
  /** Max world x/z extent (keeps the statue off the glass). */
  maxFootprint: number
  /** Yaw for a head-along-+x animal (the case decides where it should face). */
  yaw: number
  /** Reports the statue's size so the case can fit its glass around it. */
  onFit?: (size: { x: number; z: number; height: number }) => void
}

/**
 * The animal in its case, in whichever of the three states it is in:
 * a blue-slate stone statue (forgotten) that fades out once its lantern is lit, leaving the
 * glowing ghost picture in its own color (see CaseGhost, drawn by the case).
 */
export function CaseAnimal({ model, caseId, fill, viewAxis, maxHeight, maxFootprint, yaw, onFit }: Props) {
  const cfg = MODELS[model]
  const gltf = useGLTF(cfg.url)
  const woken = useIsLit(caseId)

  const fitted = useMemo(
    () => fitStatue(gltf.scene, { fill, viewAxis, maxHeight, maxFootprint, yaw, headToMinusX: cfg.headToMinusX }),
    [gltf, fill, viewAxis, maxHeight, maxFootprint, yaw, cfg.headToMinusX],
  )

  useEffect(() => {
    onFit?.({ ...fitted.footprint, height: fitted.height })
  }, [fitted, onFit])

  // The statue's own material, copied once the lantern is lit so it can fade out
  // (the stone material is shared by every statue, so it must not be touched).
  const fadeMaterial = useMemo(() => {
    if (!woken) return null
    const m = getStoneMaterial().clone()
    m.transparent = true
    fitted.object.traverse((o) => {
      const mesh = o as Mesh
      if (mesh.isMesh) mesh.material = m as Material
    })
    return m
  }, [woken, fitted])

  useFrame(() => {
    if (!fadeMaterial) return
    // The solid statue crossfades into the ghost as the case fills with light.
    const solid = 1 - MathUtils.smoothstep(lanternLevel(caseId), 0.1, 0.9)
    fadeMaterial.opacity = solid
    fitted.object.visible = solid > 0.01
  })

  return <primitive object={fitted.object} />
}
