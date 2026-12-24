/** The colours of Strait Up: Port Angeles, taken from the place. Change them here and in the `.pav` block of theme.css (tests/pa_identity.test.ts checks that the two agree). */
export const C = {
  /** Deep water at dusk: text, dark panels. */ ink: '#0b2530', /** One step up from it. */ ink2: '#143a48',
  /** The Strait: buttons, links, sliders. */ sea: '#11596b', /** Shallow water over the shelf. */ tide: '#2f8f97',
  /** Wet Douglas fir: things that are fine. */ fir: '#6fae8d', /** The marine layer: quiet text on dark. */ fog: '#a9d3d6',
  /** A sockeye in the river: the one loud colour, for what matters now. */ sockeye: '#ff8a66',
  /** Snow on the ridge: page stock. */ snow: '#eef3ef', /** Driftwood in rain: the second page stock. */ drift: '#dbe5e0', /** Rules and edges. */ rule: '#b3c4be',
  /** A light on the end of the pier: stop, delete. */ beacon: '#a63a22', /** Fir in shade. */ firDark: '#2c6a4c',
} as const;
/** The original game's colours and the ones that stand in for them outside its campus. */
export const SWAP: Record<string, string> = { '#4b2e83': C.sea, '#e8c547': C.sockeye, '#1b1133': C.ink, '#2b1d4d': C.ink2, '#c9b8f2': C.fog, '#dcd3f3': '#cfe4e4', '#f4f2ee': C.snow, '#e9e4d8': C.drift, '#cfc6ad': C.rule, '#ffe9b0': '#ffd9c9', '#b79ae8': C.fog, '#f3f7fc': '#f0f6f5', '#14131a': C.ink, '#15131c': C.ink };
