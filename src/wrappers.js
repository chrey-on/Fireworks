/**
 * Procedural inline SVG Bocaue wrapper illustrations for the 4 signature paputok.
 * Each SVG accepts a unique `prefix` so gradient/clip IDs never collide when
 * rendered both on the stall rack and inside the close-up Inspector modal.
 */

export function renderWrapperSVG(id, prefix = 'w') {
  const uid = `${prefix}_${id}`;
  switch (id) {
    case 'miss-ko-na-sya':
      return `
        <svg viewBox="0 0 120 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Miss ko na sya hugot kwitis wrapper">
          <defs>
            <linearGradient id="${uid}_body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3c2258" />
              <stop offset="48%" stop-color="#7c2e6b" />
              <stop offset="100%" stop-color="#f289b0" />
            </linearGradient>
            <linearGradient id="${uid}_cone" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#ff8fb6" />
              <stop offset="55%" stop-color="#ffdbe8" />
              <stop offset="100%" stop-color="#d45588" />
            </linearGradient>
            <linearGradient id="${uid}_stick" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#9c7246" />
              <stop offset="50%" stop-color="#d1a671" />
              <stop offset="100%" stop-color="#73512d" />
            </linearGradient>
          </defs>
          <!-- Bamboo kwitis guide stick -->
          <rect x="64" y="64" width="5.5" height="88" rx="2" transform="rotate(-7 66 108)" fill="url(#${uid}_stick)" />
          <!-- Curled fuse string -->
          <path d="M56 30 C52 14, 34 14, 31 24" fill="none" stroke="#c8b08a" stroke-width="2.8" stroke-linecap="round" />
          <circle cx="31" cy="24" r="3" fill="#ff9f43" />
          <!-- Rocket nose cone -->
          <polygon points="56,28 36,60 78,56" fill="url(#${uid}_cone)" stroke="#3e1b37" stroke-width="2" stroke-linejoin="round" />
          <!-- Love-letter tube body -->
          <g transform="rotate(-4 57 90)">
            <rect x="37" y="56" width="42" height="66" rx="5" fill="url(#${uid}_body)" stroke="#240f26" stroke-width="2.2" />
            <!-- Cream love letter paper wrap -->
            <rect x="39" y="66" width="38" height="44" fill="#fff1ec" opacity="0.95" />
            <!-- Tiny blue-ruled notebook lines -->
            <line x1="41" y1="74" x2="75" y2="74" stroke="#b9c6e8" stroke-width="1" />
            <line x1="41" y1="82" x2="75" y2="82" stroke="#b9c6e8" stroke-width="1" />
            <line x1="41" y1="90" x2="75" y2="90" stroke="#b9c6e8" stroke-width="1" />
            <line x1="41" y1="98" x2="75" y2="98" stroke="#b9c6e8" stroke-width="1" />
            <!-- Broken heart emblem -->
            <path d="M58 88 C58 88 47 81 47 75 C47 71 51 69 54 71 C56 72 57 74 58 75 C59 74 60 72 62 71 C65 69 69 71 69 75 C69 81 58 88 58 88 Z" fill="#e6396b" />
            <path d="M58 74 L55 79 L60 82 L57 88" fill="none" stroke="#fff1ec" stroke-width="1.6" stroke-linejoin="round" />
            <!-- Label stamp -->
            <text x="58" y="99" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="8.4" fill="#3a1942" letter-spacing="0.3">MISS KO</text>
            <text x="58" y="106.5" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="6.8" fill="#d92b66" letter-spacing="0.3">NA SYA</text>
            <!-- Tiny red "2:14 AM" stamp -->
            <rect x="43" y="112" width="30" height="8" rx="1.5" fill="#2a153a" stroke="#ff7aa8" stroke-width="0.9" />
            <text x="58" y="118.2" text-anchor="middle" font-family="monospace" font-size="5.3" font-weight="bold" fill="#ffd6e6">2:14 AM</text>
            <!-- Ribbon tie & cute drooping bow -->
            <rect x="36" y="120" width="44" height="5" rx="2" fill="#ff7aa8" stroke="#240f26" stroke-width="1.3" />
            <path d="M56 125 L48 136 M60 125 L67 137" stroke="#ff7aa8" stroke-width="3" stroke-linecap="round" />
          </g>
          <!-- Little falling teardrop sparkles -->
          <path d="M24 72 C24 72 20 77 20 80 A4 4 0 0 0 28 80 C28 77 24 72 24 72 Z" fill="#a8d8ff" opacity="0.9" />
          <circle cx="94" cy="64" r="2.6" fill="#ffd6e6" />
          <circle cx="29" cy="108" r="2" fill="#ff7aa8" />
        </svg>
      `;

    case 'goodbye-baltazar':
      return `
        <svg viewBox="0 0 120 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Goodbye Baltazar mega triangle bomba wrapper">
          <defs>
            <linearGradient id="${uid}_tri" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#f02d2d" />
              <stop offset="60%" stop-color="#b8161a" />
              <stop offset="100%" stop-color="#760b0f" />
            </linearGradient>
            <linearGradient id="${uid}_gold" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#ffe77a" />
              <stop offset="100%" stop-color="#f59e0b" />
            </linearGradient>
          </defs>
          <!-- Thick braided safety fuse -->
          <path d="M60 36 C60 18, 40 12, 34 22 C30 28, 36 33, 27 32" fill="none" stroke="#c7b28e" stroke-width="4.5" stroke-linecap="round" />
          <path d="M60 36 C60 18, 40 12, 34 22 C30 28, 36 33, 27 32" fill="none" stroke="#7c6344" stroke-width="1.5" stroke-dasharray="3 3" stroke-linecap="round" />
          <circle cx="27" cy="32" r="4" fill="#ff7b00" />
          <circle cx="27" cy="32" r="1.8" fill="#fff4b8" />
          <!-- Ground shadow -->
          <ellipse cx="60" cy="138" rx="46" ry="7" fill="#000" opacity="0.42" />
          <!-- Classic Bocaue Mega Trianggulo (folded paper pyramid) -->
          <polygon points="60,28 10,132 110,132" fill="url(#${uid}_tri)" stroke="#1b0909" stroke-width="3" stroke-linejoin="round" />
          <!-- Kraft paper corner fold facet -->
          <polygon points="60,28 84,78 110,132 78,132" fill="#991015" opacity="0.58" />
          <polygon points="10,132 34,132 23,106" fill="#d9c3a3" opacity="0.85" stroke="#1b0909" stroke-width="1.5" />
          <!-- Diagonal hazard yellow stripes -->
          <polygon points="22,108 98,108 104,121 16,121" fill="url(#${uid}_gold)" stroke="#1b0909" stroke-width="1.8" />
          <path d="M24 121 L32 108 L40 108 L32 121 Z M46 121 L54 108 L62 108 L54 121 Z M68 121 L76 108 L84 108 L76 121 Z M90 121 L98 108 L101 114 L97 121 Z" fill="#181212" />
          <!-- Vintage cream center banner -->
          <rect x="28" y="76" width="64" height="30" rx="2" transform="rotate(-2 60 91)" fill="#f7e9c7" stroke="#1b0909" stroke-width="2" />
          <text x="60" y="88" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="9" fill="#b8161a" letter-spacing="0.8">GOODBYE</text>
          <text x="60" y="101.5" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="11.5" fill="#1a1212" letter-spacing="0.4">BALTAZAR</text>
          <!-- Shockwave starburst seal near top -->
          <polygon points="60,46 63.5,53 71,52 66,58 70,65 62,63 60,70 57,63 50,65 54,58 49,52 56.5,53" fill="#ffe77a" stroke="#1b0909" stroke-width="1.4" />
          <text x="60" y="61" text-anchor="middle" font-family="Arial Black, sans-serif" font-size="8.5" fill="#b8161a">!</text>
          <!-- Bottom warning tape text -->
          <text x="60" y="129" text-anchor="middle" font-family="monospace" font-size="5.6" font-weight="bold" fill="#fff6dc" letter-spacing="0.8">BOCAUE • MEGA BOMBA</text>
        </svg>
      `;

    case 'swarm-it':
      return `
        <svg viewBox="0 0 120 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Swarm It 64-shot honeycomb battery box wrapper">
          <defs>
            <linearGradient id="${uid}_box" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ffe156" />
              <stop offset="55%" stop-color="#f7a900" />
              <stop offset="100%" stop-color="#b85d00" />
            </linearGradient>
            <linearGradient id="${uid}_side" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#2b2416" />
              <stop offset="100%" stop-color="#141008" />
            </linearGradient>
          </defs>
          <!-- Fuse arcing from mortar bank -->
          <path d="M40 34 C34 15, 19 14, 18 26" fill="none" stroke="#c8b08a" stroke-width="3" stroke-linecap="round" />
          <circle cx="18" cy="26" r="3.4" fill="#d9ff3b" />
          <!-- Bundled mini kwitis mortar tubes peeking out of the cake box -->
          <g stroke="#1b1409" stroke-width="1.6">
            <rect x="26" y="34" width="12" height="26" rx="2" fill="#2c2418" />
            <rect x="40" y="29" width="12" height="31" rx="2" fill="#3a2f1e" />
            <rect x="54" y="26" width="12" height="34" rx="2" fill="#2c2418" />
            <rect x="68" y="30" width="12" height="30" rx="2" fill="#3a2f1e" />
            <rect x="82" y="35" width="12" height="25" rx="2" fill="#2c2418" />
            <!-- Glowing tube tips -->
            <ellipse cx="32" cy="34" rx="5.5" ry="2.5" fill="#ffd23f" />
            <ellipse cx="46" cy="29" rx="5.5" ry="2.5" fill="#c8ff3d" />
            <ellipse cx="60" cy="26" rx="5.5" ry="2.5" fill="#ff9f1c" />
            <ellipse cx="74" cy="30" rx="5.5" ry="2.5" fill="#ffd23f" />
            <ellipse cx="88" cy="35" rx="5.5" ry="2.5" fill="#c8ff3d" />
          </g>
          <!-- Cake box shadow -->
          <ellipse cx="60" cy="140" rx="44" ry="7" fill="#000" opacity="0.42" />
          <!-- Main isometric cake battery box -->
          <rect x="18" y="56" width="84" height="78" rx="6" fill="url(#${uid}_box)" stroke="#1b1409" stroke-width="2.8" />
          <!-- Top bevel lip -->
          <rect x="18" y="56" width="84" height="12" rx="4" fill="#1f1910" stroke="#1b1409" stroke-width="2" />
          <!-- Subtle honeycomb pattern -->
          <g fill="none" stroke="#854400" stroke-width="1.3" opacity="0.45">
            <polygon points="34,74 42,70 50,74 50,82 42,86 34,82" />
            <polygon points="50,74 58,70 66,74 66,82 58,86 50,82" />
            <polygon points="66,74 74,70 82,74 82,82 74,86 66,82" />
            <polygon points="42,86 50,82 58,86 58,94 50,98 42,94" />
            <polygon points="58,86 66,82 74,86 74,94 66,98 58,94" />
          </g>
          <!-- Bold black diagonal wasp band -->
          <rect x="20" y="96" width="80" height="24" fill="url(#${uid}_side)" />
          <text x="60" y="113" text-anchor="middle" font-family="Impact, Arial Black, sans-serif" font-size="14.5" fill="#ffe156" letter-spacing="0.8">SWARM IT</text>
          <!-- Stylized brass queen bee icon -->
          <g transform="translate(60 80)">
            <ellipse cx="-9" cy="-4" rx="8" ry="4" transform="rotate(-24 -9 -4)" fill="#fff8d6" opacity="0.88" stroke="#1b1409" stroke-width="1.2" />
            <ellipse cx="9" cy="-4" rx="8" ry="4" transform="rotate(24 9 -4)" fill="#fff8d6" opacity="0.88" stroke="#1b1409" stroke-width="1.2" />
            <ellipse cx="0" cy="1" rx="7" ry="10" fill="#ffd23f" stroke="#1b1409" stroke-width="1.8" />
            <line x1="-6" y1="-2" x2="6" y2="-2" stroke="#1b1409" stroke-width="2.4" />
            <line x1="-6.5" y1="3" x2="6.5" y2="3" stroke="#1b1409" stroke-width="2.4" />
            <circle cx="0" cy="-8" r="3.4" fill="#1b1409" />
          </g>
          <!-- Bottom shot badge -->
          <rect x="33" y="122" width="54" height="9" rx="2" fill="#c8ff3d" stroke="#1b1409" stroke-width="1.2" />
          <text x="60" y="128.6" text-anchor="middle" font-family="monospace" font-size="5.8" font-weight="bold" fill="#151208">64-SHOT HIVE</text>
        </svg>
      `;

    case 'goodbye-etivac':
    default:
      return `
        <svg viewBox="0 0 120 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Goodbye Etivac duct-taped tri-barrel bazooka wrapper">
          <defs>
            <linearGradient id="${uid}_metal" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="#192440" />
              <stop offset="50%" stop-color="#2e4d82" />
              <stop offset="100%" stop-color="#0f172a" />
            </linearGradient>
            <linearGradient id="${uid}_warn" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#ffef38" />
              <stop offset="100%" stop-color="#ff8c00" />
            </linearGradient>
          </defs>
          <!-- Wild coiled triple fuse -->
          <path d="M58 30 C44 10, 26 24, 20 14" fill="none" stroke="#ffd60a" stroke-width="3.6" stroke-linecap="round" />
          <path d="M74 34 C82 14, 98 18, 96 28" fill="none" stroke="#ff2d55" stroke-width="2.6" stroke-linecap="round" />
          <circle cx="20" cy="14" r="3.8" fill="#38e8ff" />
          <circle cx="96" cy="28" r="3.2" fill="#fff09a" />
          <!-- Ground shadow -->
          <ellipse cx="60" cy="141" rx="46" ry="7" fill="#000" opacity="0.48" />
          <!-- Three bundled heavy barrels (slightly crooked, pure kalye engineering) -->
          <rect x="20" y="34" width="24" height="100" rx="5" transform="rotate(-4 32 84)" fill="#8b1428" stroke="#0d0e1a" stroke-width="2.4" />
          <rect x="76" y="34" width="24" height="100" rx="5" transform="rotate(4 88 84)" fill="#15478a" stroke="#0d0e1a" stroke-width="2.4" />
          <rect x="43" y="24" width="34" height="114" rx="6" fill="url(#${uid}_metal)" stroke="#0d0e1a" stroke-width="2.8" />
          <!-- Rim highlights (jeepney chrome muzzle rings) -->
          <ellipse cx="60" cy="25" rx="16.5" ry="4.5" fill="#d9ecff" stroke="#0d0e1a" stroke-width="2" />
          <ellipse cx="60" cy="25" rx="10" ry="2.2" fill="#0b0f1f" />
          <!-- Glowing siren accent strips (red & cyan) -->
          <rect x="24" y="42" width="14" height="6" rx="1.5" transform="rotate(-4 31 45)" fill="#ff2d55" />
          <rect x="82" y="42" width="14" height="6" rx="1.5" transform="rotate(4 89 45)" fill="#38e8ff" />
          <!-- Heavy silver duct tape straps holding the monstrosity together -->
          <rect x="16" y="64" width="88" height="12" rx="1.5" transform="rotate(-3 60 70)" fill="#b9c3d0" stroke="#0f1522" stroke-width="1.8" />
          <rect x="16" y="109" width="88" height="11" rx="1.5" transform="rotate(2.5 60 114)" fill="#a6b2c2" stroke="#0f1522" stroke-width="1.8" />
          <!-- Electric yellow Cavite sticker slapped crooked across the tape -->
          <rect x="23" y="75" width="74" height="33" rx="3" transform="rotate(-3.5 60 91)" fill="url(#${uid}_warn)" stroke="#0d0e1a" stroke-width="2.3" />
          <text x="60" y="88.5" text-anchor="middle" transform="rotate(-3.5 60 91)" font-family="Impact, Arial Black, sans-serif" font-size="8.6" fill="#d6002f" letter-spacing="0.9">GOODBYE</text>
          <text x="60" y="102.5" text-anchor="middle" transform="rotate(-3.5 60 91)" font-family="Impact, Arial Black, sans-serif" font-size="14" fill="#0d1324" letter-spacing="0.6">ETIVAC</text>
          <!-- Mini badge: 80,000 dB -->
          <rect x="31" y="122" width="58" height="10" rx="2" fill="#0e1628" stroke="#38e8ff" stroke-width="1.2" />
          <text x="60" y="129.2" text-anchor="middle" font-family="monospace" font-size="5.8" font-weight="bold" fill="#38e8ff">80K dB • MAX</text>
          <!-- Painted flame accent -->
          <path d="M51 54 C54 44, 58 49, 60 39 C63 48, 67 45, 69 54 C64 59, 56 59, 51 54 Z" fill="#ff5e1a" stroke="#fff3a1" stroke-width="1" />
        </svg>
      `;
  }
}
