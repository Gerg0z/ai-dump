// Camera moves. `prompt` goes to the model; `css` names the free preview in style.css.
export const MOVES = [
  { id: 'none', name: 'Let it decide', prompt: '' },
  { id: 'locked', name: 'Locked off', prompt: 'Camera: completely static on a tripod. Only the subject and surroundings move.' },
  { id: 'push', name: 'Push in', prompt: 'Camera: one slow, steady push in toward the subject, ending noticeably closer.' },
  { id: 'pull', name: 'Pull back', prompt: 'Camera: one slow, steady pull back that reveals more of the surroundings.' },
  { id: 'crash', name: 'Crash zoom', prompt: 'Camera: hold still for a beat, then a very fast zoom onto the subject that stops hard and holds.' },
  { id: 'vertigo', name: 'Vertigo', prompt: 'Camera: dolly backward while zooming in, so the subject stays the same size and the background swells behind it.' },
  { id: 'orbit', name: 'Orbit', prompt: 'Camera: a smooth arc around the subject at constant distance, keeping it centered, with clear background parallax.' },
  { id: 'track', name: 'Side track', prompt: 'Camera: glide sideways to the right at constant speed, with foreground objects passing faster than the background.' },
  { id: 'rise', name: 'Drone rise', prompt: 'Camera: lift off from ground level and climb smoothly into a high aerial view looking down.' },
  { id: 'tilt', name: 'Tilt up', prompt: 'Camera: from a fixed position, tilt slowly upward from the ground to the sky.' },
  { id: 'whip', name: 'Whip pan', prompt: 'Camera: a sudden, very fast horizontal pan with motion blur that lands cleanly on the subject.' },
  { id: 'roll', name: 'Slow roll', prompt: 'Camera: rotate slowly around the lens axis while drifting forward, tilting the horizon.' },
  { id: 'hand', name: 'Handheld', prompt: 'Camera: handheld, close and natural, with slight sway and small reframing, like documentary footage.' },
];
