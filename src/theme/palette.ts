// Single source of truth for colors (see .kiro/steering/look.md): "blue hour night".
// Keep the first-paint background in src/index.css in sync with `background`.
// Each animal's own glow color lives in src/content/animals.json (see animalColor).
export const palette = {
  background: '#0f1136', // shadow: deep indigo, never pure black
  skyTop: '#1a1840', // sky gradient, top (deep indigo)
  skyMid: '#3b2a6b', // sky gradient, middle (violet)
  skyHorizon: '#1f6f78', // sky gradient, horizon (teal glow)
  ridgeFar: '#3d5a8a', // far mountain ridges (blue)
  ridgeNear: '#22305a', // near mountain ridges (deep blue)
  snow: '#dce9ff', // snow caps catching moonlight
  moon: '#bcd9ff', // big pale-blue moon
  fog: '#4fa3b0', // teal/blue fog and mist, always used at low opacity
  city: '#ffa24d', // city lights, warm orange
  cityHaze: '#ffc86b', // golden haze over the city
  uki: '#bfe3ec', // guide Üki, ice-blue
  ghost: '#f0b968', // Üki's amber eyes, lanterns and other warm accents
  stone: '#6f82b3', // statues (forgotten), blue slate
  lamp: '#ffe6c2', // warm-white ceiling spots
  cream: '#f6ead2', // chapter titles over the illustrated scenes (asked for explicitly)
  storyShade: 'rgba(10, 8, 30, 0.85)', // dark gradient under captions in the story scenes (asked for explicitly)
  // Outdoor object colors (requested explicitly for the museum, lanterns and grass).
  museumStone: '#5a6a9a', // museum facade, columns and steps: pale blue-grey stone
  doorGlow: '#ffb866', // warm light spilling from the door gap and window
  bronze: '#3b3550', // lantern posts and frames: dark bronze
  lanternGlass: '#ffc777', // lantern glass and the pools of light under it
  grassTeal: '#3f8f8f',
  grassSage: '#6d8f9c',
  grassViolet: '#6a5a9e',
  // The warm night museum (requested explicitly): dark wood, gold/brass trim and the velvet curtain.
  wood: '#3b2619', // wainscot panels: dark walnut, never black
  gold: '#c9a250', // picture frames, the wainscot trim line and the brass plaques
  velvet: '#5c1626', // heavy dark-red velvet over the finale window
} as const
