/**
 * Single source of truth for the 4 signature Filipino New Year paputok,
 * authentic Bocaue wrapper specs, and street scene tuning.
 */

export const FIREWORKS = Object.freeze([
  {
    id: 'miss-ko-na-sya',
    hotkey: '1',
    name: 'Miss ko na sya',
    price: '₱143',
    accent: '#ff7aa8',
    toastClass: 'toast-item--hugot',
    tagline: 'Broken-heart rose rain at unsent 2:14 AM vibes',
    stamp: 'UNSENT • 2:14 AM',
    type: 'Hugot Kwitis',
    shortType: 'Kwitis',
    sfxProfile: 'Soft sighing whistle, music-box hugot chord at blush crackle',
    dangerLevel: 'Emotional (10/10)',
    fuseDurationMs: 650,
    cooldownMs: 700,
    description:
      'Sinindihan nang may konting pag-asa, sumabog sa langit bilang pusong basag. Hahatiin sa dalawa ng slow-motion rose-gold rain at may ghost notification pang lumulutang bago mawala.',
    warning: 'Paalala: Hindi nakakabalik ng ex ang paputok. Para sa puso lang, hindi sa kamay.',
    toasts: [
      'Seen ✓ 2:14 AM — “typing...” pero wala palang reply.',
      'Happy New Year daw sa lahat… pwera sa kanya.',
      'Sana pagputok nito, mawala na rin ‘yung feelings.',
      'Miss ko na sya… pero mas miss ko ang tulog ko.',
    ],
    ghostTexts: ['Seen ✓ 2:14 AM', 'typing...', 'read na lang', 'miss ko na sya'],
    palette: ['#ff6fa5', '#ffd6e6', '#b892ff', '#ffe29a', '#ff3d7f'],
  },
  {
    id: 'goodbye-baltazar',
    hotkey: '2',
    name: 'Goodbye Baltazar',
    price: '₱690',
    accent: '#ff5247',
    toastClass: 'toast-item--bomb',
    tagline: 'Mega trianggulo bomba • triple Mach shockwave',
    stamp: 'BANNED SA BARANGAY',
    type: 'Trianggulo Bomba',
    shortType: 'Tri-Bomba',
    sfxProfile: 'Double sub-bass punch, yero reverb at car alarm sa kanto',
    dangerLevel: 'Yumanig ang Yero (11/10)',
    fuseDurationMs: 850,
    cooldownMs: 1100,
    description:
      'Inspired sa classic Bocaue red-and-yellow trianggulo legend. May spinning trompilyo flare, saglit na implosion silence, bago ang dambuhalang Mach ring blast, lumilipad na newsprint scraps, at delayed na Sinturon ni Hudas echo.',
    warning: 'Babala: Pwedeng magpa-vibrate ng aparador at magpa-alarma ng kapitbahay.',
    toasts: [
      'BREAKING: Tumagilid ‘yung electric fan sa kanto!',
      'GOODBYE BALTAZAR — pati bubong namin nagising!',
      'Hala, lumipad ‘yung tabo sa banyo dahil sa shockwave!',
      'May nagtanong sa GC: “Lindol ba ‘yun o si Baltazar?”',
    ],
    palette: ['#ff3b2f', '#ff9b1a', '#ffe36b', '#fff6dc', '#d91e2b'],
  },
  {
    id: 'swarm-it',
    hotkey: '3',
    name: 'Swarm It',
    price: '₱420',
    accent: '#ffd23f',
    toastClass: 'toast-item--swarm',
    tagline: '64-shot buzzing hornet cluster at crackle web',
    stamp: 'HIVE BATTERY • 64x',
    type: 'Cluster Swarm Box',
    shortType: 'Hive Box',
    sfxProfile: 'Stereo hornet buzz, 3-tube rapid salvo at crackle web',
    dangerLevel: 'Magulong Bubuyog (9/10)',
    fuseDurationMs: 700,
    cooldownMs: 950,
    description:
      'Golden honeycomb cake box na bumabaril ng tatlong sunod-sunod na tube bago pakawalan ang pugad ng autonomous neon-amber sparks. Naghahabulan sila sa langit bago pumutok sa electric crackle web.',
    warning: 'Paalala: Mas magulo pa sa family group chat tuwing handaan.',
    toasts: [
      'BZZZZT! Naglabasan na ‘yung buong barangay ng sparks!',
      'SWARM IT activated — takpan ang sinampay!',
      'Parang galit na putakti na naka-turbo sa langit!',
      'Combo crackle web — pati stars nag-panic!',
    ],
    palette: ['#ffd23f', '#fff3a1', '#ff9100', '#c8ff3d', '#ffffff'],
  },
  {
    id: 'goodbye-etivac',
    hotkey: '4',
    name: 'Goodbye Etivac',
    price: '₱1,337',
    accent: '#38e8ff',
    toastClass: 'toast-item--etivac',
    tagline: '4-act Cavite warzone salvo • 80,000 dB finale',
    stamp: 'NO SIGNAL • KALYE MODE',
    type: 'Tri-Barrel Bazooka',
    shortType: 'Bazooka',
    sfxProfile: 'Jeepney airhorn, siren sweep, 3x mortars at plasma willow',
    dangerLevel: 'BAKA MAY SUMAGOT (99/10)',
    fuseDurationMs: 950,
    cooldownMs: 1450,
    description:
      'Pinagtagpi-tagping duct tape, jeepney chrome, at purong Cavite lore. May jeepney airhorn fake-out, strobing red/blue sky siren, triple staggered mortar salvo, plasma crossette glitch, at dambuhalang golden willow finale.',
    warning: 'Paalala: 80,000 dB virtual energy. Baka pati si Kuya guard sa kabilang subdivision sumigaw.',
    toasts: [
      '80,000 dB WARNING — GOODBYE ETIVAC MODE ON!',
      'SKRRT! Tatlong kanyon ang sumagot sa langit!',
      'Red-blue flash sa yero… relax, paputok lang ‘yan!',
      'ETIVAC FINALE — nawala ‘yung Wi-Fi sa tindi ng bass!',
    ],
    memeCallouts: ['80,000 dB', 'BOOM!', 'SKRRT!', 'ETIVAC MODE'],
    palette: ['#38e8ff', '#ff2d55', '#ffd60a', '#ffffff', '#725cff'],
  },
]);

export const FIREWORK_MAP = Object.freeze(
  Object.fromEntries(FIREWORKS.map((item) => [item.id, item]))
);

export const LIMITS = Object.freeze({
  MAX_PARTICLES: 2400,
  MAX_SMOKE: 90,
  MAX_DEBRIS: 140,
  MAX_FLASH_TEXTS: 16,
  MAX_SWARM_AGENTS: 42,
  MAX_ROCKETS: 28,
  FIXED_DT_CAP: 0.05,
});
