/** The sky mood as drawn right now (-1 cold .. +1 warm), eased by RoomDirector, read by SkyGradient. */
export const skyLive = { mood: 0 }

/** Higher = faster. 1.0 covers 95% of the distance in ln(20) / 1.0 = 3.0 s. */
export const SKY_RATE = 1.0
