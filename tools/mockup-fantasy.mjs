/*
 * MOCK-UPS, not part of the module: two Warrior drawings from the first round that were not built,
 * played on the real projection in the harness (harness-device.html?mockup=fantasy, or
 * ?mockup=fantasy&look=mk-blade to open wearing one). Their colors are in
 * design/fantasy-looks-mockup.css.
 *
 * The Guarded Blade and the Great Helm are foot-of-the-screen art over the omni-tool's layout. The
 * rest of that round was built: the Raised Shield and the War Banner as devices of their own
 * (styles/warrior.css), and the Scrying Orb, the Astrolabe, the Fortune Cards, the Chart Case, the
 * Smuggler's Log and the Lantern as looks (styles/looks.css, scripts/device/art-fantasy.mjs).
 *
 * The harness brings this in before the settings are registered, so each can be picked like any
 * other look.
 */
import { DEVICES } from '../scripts/constants.mjs';
import { ART, ARM } from '../scripts/device/art.mjs';

const POWER = 'role="button" tabindex="0" aria-label="SFH.Power.Toggle"';
const range = (n) => Array.from({ length: n }, (_, i) => i);

/* ---------------------------------------------------------------- Warrior: the Guarded Blade */

/*
 * A broad blade held across the body to turn a blow, seen along its flat: the ground edge above,
 * the fuller below with the macro keys set in it, a motto cut between them, and the cross and the
 * wrapped grip at the right hand. The brass roundel let into the flat is the switch.
 */
const BLADE = {
	viewBox: ARM.viewBox,
	deck: { bottom: 0.05, width: 0.7 },
	svg: `
	<defs>
		<linearGradient id="mk-steel" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#f4f7fa"/><stop offset=".07" stop-color="#b3bcc7"/><stop offset=".12" stop-color="#66717d"/><stop offset=".5" stop-color="#3b434d"/><stop offset="1" stop-color="#191d22"/>
		</linearGradient>
		<linearGradient id="mk-fuller" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1013"/><stop offset=".25" stop-color="#232930"/><stop offset="1" stop-color="#30373f"/></linearGradient>
		<linearGradient id="mk-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e2a0"/><stop offset=".5" stop-color="#c79a2c"/><stop offset="1" stop-color="#6a4e10"/></linearGradient>
		<linearGradient id="mk-gleam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
		<filter id="mk-inlay" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
	</defs>
	<path id="sfh-arm" d="M276 750 H 950 V 860 H 276 Z" fill="url(#mk-steel)"/>
	<path d="M276 762 H 950" stroke="#f4f7fa" stroke-opacity=".55" stroke-width="1"/>
	<path d="M276 764 H 950" stroke="#0c0e11" stroke-opacity=".6" stroke-width="1.4"/>
	<!-- nicks in the edge -->
	<path d="M410 750 l4 7 l5 -7 Z M704 750 l3 5 l4 -5 Z M851 750 l5 9 l4 -9 Z" fill="#07080a"/>
	<!-- the fuller -->
	<path d="M276 798 H 924 Q 936 829 924 860 H 276 Z" fill="url(#mk-fuller)"/>
	<path d="M276 798 H 924 Q 936 829 924 860" fill="none" stroke="#06080a" stroke-width="2"/>
	<path d="M276 800.5 H 922" stroke="#aab3be" stroke-opacity=".25"/>
	<!-- the motto, cut either side of the roundel -->
	<g font-family="Cinzel, Georgia, serif" font-size="13" letter-spacing="7" text-anchor="middle">
		<text x="455" y="786" fill="#f4f7fa" fill-opacity=".35">✠ STEEL ANSWERS</text><text x="455" y="785" fill="#0b0d10" fill-opacity=".85">✠ STEEL ANSWERS</text>
		<text x="818" y="786" fill="#f4f7fa" fill-opacity=".35">STEEL ✠</text><text x="818" y="785" fill="#0b0d10" fill-opacity=".85">STEEL ✠</text>
	</g>
	<path d="M300 750 L 420 860 H 520 L 400 750 Z" fill="url(#mk-gleam)"/>
	<!-- the cross and the grip -->
	<path d="M950 744 Q 964 738 978 744 V 860 H 950 Z" fill="url(#mk-brass)" stroke="#3a2a06" stroke-width="1.4"/>
	<path d="M956 750 V 860 M972 750 V 860" stroke="#fff2c0" stroke-opacity=".35"/>
	<path d="M978 772 H 1004 V 860 H 978 Z" fill="#3a1d12" stroke="#170a06"/>
	<path d="M978 784 l26 -10 M978 800 l26 -10 M978 816 l26 -10 M978 832 l26 -10 M978 848 l26 -10" stroke="#7a4a2c" stroke-width="2.4"/>
	<circle class="mk-glow" cx="640" cy="780" r="22" fill="#8fc0ff" filter="url(#mk-inlay)"/>
	<g id="sfh-band" ${POWER}>
		<circle cx="640" cy="780" r="16" fill="url(#mk-brass)" stroke="#3a2a06" stroke-width="1.5"/>
		<circle cx="640" cy="780" r="11.5" fill="#12161b" stroke="#0a0b0d"/>
		<path class="mk-lit" d="M640 771 V 789 M633 777 H 647" fill="none" stroke-width="2.6" stroke-linecap="round"/>
	</g>`,
};

/* ---------------------------------------------------------------- Warrior: the Great Helm */

/*
 * Seen from inside a helm: the lower lip of the eye-slit runs across the foot of the screen, its
 * breaths drilled at either side, and the brow of the helm closes the top of the view
 * (a strip laid over the screen: design/fantasy-looks-mockup.css). The cross cut in the middle of
 * the lip is the switch.
 */
const holes = (x0, y0, cols, rows) => range(cols * rows).map((i) => `<circle cx="${x0 + (i % cols) * 15}" cy="${y0 + Math.floor(i / cols) * 15 + (i % cols % 2) * 4}" r="3.6"/>`).join('');
const HELM = {
	viewBox: ARM.viewBox,
	deck: { bottom: 0.05, width: 0.66 },
	svg: `
	<defs>
		<linearGradient id="mk-black" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d939b"/><stop offset=".1" stop-color="#4a4f56"/><stop offset=".5" stop-color="#2a2d31"/><stop offset="1" stop-color="#101113"/></linearGradient>
		<filter id="mk-hammer" x="0" y="0" width="100%" height="100%">
			<feTurbulence type="fractalNoise" baseFrequency=".075" numOctaves="2" seed="11" result="n"/>
			<feDiffuseLighting in="n" surfaceScale="1.6" diffuseConstant="1.15" lighting-color="#ffffff" result="l"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>
			<feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="m"/>
			<feComposite in="m" in2="SourceAlpha" operator="in"/>
		</filter>
		<filter id="mk-plume" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
	</defs>
	<path id="sfh-arm" d="M276 860 V 778 Q 300 750 344 750 H 936 Q 980 750 1004 778 V 860 Z" fill="url(#mk-black)" filter="url(#mk-hammer)"/>
	<path d="M276 778 Q 300 750 344 750 H 936 Q 980 750 1004 778" fill="none" stroke="#e3e7ec" stroke-opacity=".7" stroke-width="1.6"/>
	<path d="M278 786 Q 302 759 344 759 H 936 Q 978 759 1002 786" fill="none" stroke="#050506" stroke-opacity=".7" stroke-width="2.2"/>
	<g fill="#c9ced5" stroke="#1a1c1f" stroke-width=".8">${range(13).map((i) => `<circle cx="${370 + i * 45}" cy="768" r="2.6"/>`).join('')}</g>
	<!-- the breaths -->
	<g fill="#030303" stroke="#6b7078" stroke-opacity=".5" stroke-width=".8">${holes(292, 800, 4, 4)}${holes(942, 800, 4, 4)}</g>
	<!-- the seam down the middle, where the two halves are riveted -->
	<path d="M640 808 V 860" stroke="#050506" stroke-width="2"/><path d="M642 808 V 860" stroke="#a9afb7" stroke-opacity=".3"/>
	<circle class="mk-glow" cx="640" cy="782" r="22" fill="#ff5a40" filter="url(#mk-plume)"/>
	<g id="sfh-band" ${POWER}>
		<path d="M612 760 H 668 L 662 802 H 618 Z" fill="url(#mk-black)" stroke="#d8dde3" stroke-width="1.5"/>
		${[[640, 781, 5.2], ...range(6).map((i) => [640 + 12.5 * Math.cos(i * Math.PI / 3 + Math.PI / 6), 781 + 12.5 * Math.sin(i * Math.PI / 3 + Math.PI / 6), 3.6])].map(([x, y, r]) => `<circle class="mk-lit mk-cut" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" stroke-width="1"/>`).join('')}
	</g>`,
};

/* ---------------------------------------------------------------- the looks */

Object.assign(ART, { 'mk-blade': BLADE, 'mk-helm': HELM });

export const LOOKS = {
	'mk-blade': { label: 'Guarded Blade', group: 'Warrior', base: 'omni', art: 'mk-blade', sequence: 'rise', switch: 'band' },
	'mk-helm': { label: 'Great Helm', group: 'Warrior', base: 'omni', art: 'mk-helm', sequence: 'rise', switch: 'band' },
};
for (const [id, look] of Object.entries(LOOKS)) DEVICES[id] = { id, genre: 'fantasy', hint: '', ...look, group: 'warrior' };

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = new URL('../design/fantasy-looks-mockup.css', import.meta.url).href;
document.head.append(link);
document.getElementById('rigDevice')?.insertAdjacentHTML('beforeend',
	Object.entries(LOOKS).map(([id, l]) => `<option value="${id}">${l.group} · ${l.label} (mock-up)</option>`).join(''));

// the page opens wearing one of them (?look=, or the first), once the harness has finished setting itself up
const first = new URLSearchParams(location.search).get('look');
const worn = setInterval(() => {
	if (!globalThis.SFH) return;
	clearInterval(worn);
	const id = DEVICES[first] ? first : 'mk-blade';
	game.settings.set(null, 'device', id);
	const pick = document.getElementById('rigDevice');
	if (pick) pick.value = id;
}, 100);
