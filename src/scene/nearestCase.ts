// Mutable, non-reactive store: which case is in front of the visitor right now (ahead of the camera, closest first).
// Written every frame by CameraRig (see facingCase), read every frame by the lamps and the "Awaken" button.
export const nearestCase = { id: '', /** metres from the camera to that case (x/z plane) */ distance: Infinity }
