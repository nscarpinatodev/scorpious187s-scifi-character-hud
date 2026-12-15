/*
 * The fantasy devices and looks added with the Magician, Adventurer and Warrior groups: what each
 * puts at the foot of the screen. Three are drawings of their own (the hand strap of the Raised
 * Shield, the spar of the War Banner, the Lantern on its flagstones); the rest are colors and
 * fittings for the Vambrace's bracer and the Journal's satchel, which art.mjs draws.
 *
 * Their colors on the screen are in styles/looks.css and styles/warrior.css.
 */

/** The same window on the board as the omni-tool's arm (art.mjs). */
const VIEW = '276 728 728 132';
const POWER = 'role="button" tabindex="0" aria-label="SFH.Power.Toggle"';
const range = (n) => Array.from({ length: n }, (_, i) => i);
const IRON = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3d9e0"/><stop offset=".45" stop-color="#7c8590"/><stop offset="1" stop-color="#2b3037"/></linearGradient>`;

/* ---------------------------------------------------------------- Warrior: the Raised Shield */

/*
 * The sheet is the inside of a shield held up before the face. Its arched top and iron rim frame
 * the board, its oak boards run down behind everything and off the foot of the screen, and what
 * the sheet shows is fastened to them: iron plates at the sides, a hide nailed up in the middle,
 * and the arm strap across the boards carries the tabs. At the foot of the screen is the hand's
 * own strap with the macro bar on it, and its buckle is the switch.
 */
export const STRAP = {
	viewBox: VIEW,
	deck: { bottom: 0.1, width: 0.7 },
	svg: `
	<defs>
		<linearGradient id="sfh-fy-hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a5a36"/><stop offset=".5" stop-color="#6e3a20"/><stop offset="1" stop-color="#3e1d10"/></linearGradient>
		${IRON('sfh-fy-iron')}
		<filter id="sfh-fy-brand" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
		<filter id="sfh-fy-lift" x="-5%" y="-40%" width="110%" height="200%"><feDropShadow dx="0" dy="-3" stdDeviation="6" flood-opacity=".65"/></filter>
	</defs>
	<path id="sfh-arm" d="M276 768 H 1004 V 852 H 276 Z" fill="url(#sfh-fy-hide)" stroke="#1e0c06" stroke-width="1.5" filter="url(#sfh-fy-lift)"/>
	<path d="M276 770 H 1004" stroke="#f0c8a0" stroke-opacity=".35"/>
	<path d="M276 777 H 1004 M276 843 H 1004" stroke="#e8c496" stroke-opacity=".5" stroke-width="1.3" stroke-dasharray="6 5"/>
	${[276, 968].map((x) => `<rect x="${x}" y="764" width="36" height="92" rx="2" fill="url(#sfh-fy-iron)" stroke="#15181c" stroke-width="1.2"/>
	<g fill="#eef1f4" stroke="#2b3037" stroke-width=".8"><circle cx="${x + 18}" cy="778" r="3"/><circle cx="${x + 18}" cy="810" r="3"/><circle cx="${x + 18}" cy="842" r="3"/></g>`).join('')}
	<circle class="sfh-fy-glow" cx="640" cy="766" r="26" fill="#ff7a3c" filter="url(#sfh-fy-brand)"/>
	<g id="sfh-band" ${POWER}>
		<rect x="608" y="742" width="64" height="48" rx="6" fill="url(#sfh-fy-iron)" stroke="#15181c" stroke-width="1.5"/>
		<rect x="616" y="750" width="48" height="32" rx="2" fill="#1b1410" stroke="#0a0b0d"/>
		<path class="sfh-fy-lit" d="M628 776 L 640 759 L 652 776 M634 779 L 640 770 L 646 779" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
		<path d="M672 766 H 690" stroke="url(#sfh-fy-iron)" stroke-width="5" stroke-linecap="round"/>
	</g>`,
};

/* ---------------------------------------------------------------- Warrior: the War Banner */

/*
 * The sheet is one cloth, printed in black on red and hung from a black spar: everything on it is
 * ruled off in black, the tabs are a row of blocks under its head, and its foot is cut into tails.
 * At the foot of the screen lies the other spar, the macro bar on it, and its seal is the switch.
 */
export const SPAR = {
	viewBox: VIEW,
	deck: { bottom: 0.1, width: 0.7 },
	svg: `
	<defs>
		<linearGradient id="sfh-fy-lacquer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#56565e"/><stop offset=".16" stop-color="#1e1e23"/><stop offset="1" stop-color="#050506"/></linearGradient>
		${IRON('sfh-fy-iron')}
		<filter id="sfh-fy-brand" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="7"/></filter>
		<filter id="sfh-fy-lift" x="-5%" y="-40%" width="110%" height="200%"><feDropShadow dx="0" dy="-3" stdDeviation="6" flood-opacity=".65"/></filter>
	</defs>
	<path id="sfh-arm" d="M276 768 H 1004 V 852 H 276 Z" fill="url(#sfh-fy-lacquer)" stroke="#000" stroke-width="1.5" filter="url(#sfh-fy-lift)"/>
	<path d="M276 771 H 1004" stroke="#fff" stroke-opacity=".3"/>
	${[292, 962].map((x) => `<rect x="${x}" y="764" width="26" height="92" fill="url(#sfh-fy-iron)" stroke="#0a0a0c"/>`).join('')}
	<g stroke="#e05540" stroke-width="4.5" stroke-linecap="round">${[336, 348, 360, 372, 916, 928, 940, 952].map((x) => `<path d="M${x} 768 l-9 84"/>`).join('')}</g>
	<circle class="sfh-fy-glow" cx="640" cy="768" r="26" fill="#ff4a30" filter="url(#sfh-fy-brand)"/>
	<g id="sfh-band" ${POWER}>
		<circle cx="640" cy="768" r="23" fill="#0a0a0c" stroke="url(#sfh-fy-iron)" stroke-width="3"/>
		<circle class="sfh-fy-seal" cx="640" cy="768" r="16"/>
		<path d="M640 755 L 647.5 771 H 643 V 781 H 637 V 771 H 632.5 Z" fill="#0a0a0c"/>
	</g>`,
};

/* ---------------------------------------------------------------- Magician: the Scrying Orb */

/*
 * A crystal ball on its silver claw, set on a band of violet velvet sewn with moons and stars: the
 * Vambrace's bracer cut from cloth, its gem the orb, which fills with light when it wakes.
 */
const SKY_GLYPHS = ['M6 1 A7 7 0 1 0 6 13 A5 5 0 1 1 6 1', 'M4 0 L5 5 L8 7 L5 9 L4 14 L3 9 L0 7 L3 5 Z', 'M4 3 a4 4 0 1 0 .01 0', 'M4 0 L5 5 L8 7 L5 9 L4 14 L3 9 L0 7 L3 5 Z',
	'M2 1 A7 7 0 1 1 2 13 A5 5 0 1 0 2 1', 'M4 2 v10 M0 7 h8 M1 4 l6 6 M7 4 l-6 6', 'M4 3 a4 4 0 1 0 .01 0 M4 6.5 a.5 .5 0 1 0 .01 0', 'M4 0 L5 5 L8 7 L5 9 L4 14 L3 9 L0 7 L3 5 Z'];
export const ORB = {
	metal: ['#5b3684', '#2c1746', '#100820'], edge: ['#a79bc0', '#ece6f7'], ridge: '#8a6ab8', groove: '#0a0514',
	dark: ['#6a5a8c', '#150c26'], lit: ['#ffffff', '#c9a8ff', '#5a2aa8'], glow: '#c9a8ff',
	setting: ['#2a2040', '#b9c0cc'], gemEdge: '#d8d0ea', glyphs: SKY_GLYPHS,
	trim: '<path d="M300 850 C 470 840 810 840 980 850" fill="none" stroke="#d9b44a" stroke-width="2" stroke-dasharray="2 5"/>',
	gem: (p) => `
		<path d="M612 797 Q 640 808 668 797 L 663 789 Q 640 797 617 789 Z" fill="#b9c0cc" stroke="#4a5060"/>
		<path d="M619 791 Q 609 773 621 759 M661 791 Q 671 773 659 759 M640 798 V 790" stroke="#d3d8e2" stroke-width="3.2" fill="none" stroke-linecap="round"/>
		<circle class="sfh-gem" cx="640" cy="765" r="24" fill="url(#sfh-gem-dark)" stroke="${p.gemEdge}" stroke-width="1.5"/>
		<path d="M625 754 q8 -10 21 -7" stroke="#fff" stroke-opacity=".75" stroke-width="2.4" fill="none" stroke-linecap="round"/>
		<path d="M624 772 q8 -8 16 0 t16 0 M630 779 q5 -5 10 0 t10 0" stroke="#fff" stroke-opacity=".3" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
};

/* ---------------------------------------------------------------- Magician: the Astrolabe */

/*
 * A star-reader's instrument in brass: the bracer's band engraved with the signs of the planets
 * and marked off in degrees, its gem a ring with a rule across a field of night.
 */
const PLANET_GLYPHS = ['M4 3 a4 4 0 1 0 .01 0 M4 6.5 a.5 .5 0 1 0 .01 0', 'M6 1 A7 7 0 1 0 6 13 A5 5 0 1 1 6 1', 'M4 0 a4 4 0 1 0 .01 0 M4 8 V 14 M1 11 H 7', 'M3.5 6 a3.5 3.5 0 1 0 .01 0 M6 7 L 8 2 M8 2 h-3 M8 2 v3',
	'M0 3 q4 -3 4 2 q0 4 -4 5 h8 M6 4 v10', 'M2 0 v12 M0 3 h5 M2 7 q5 -3 5 2 q0 3 -2 5', 'M4 4 a3 3 0 1 0 .01 0 M4 10 V 14 M2 12 H 6 M1 0 q3 4 6 0', 'M4 0 L5 5 L8 7 L5 9 L4 14 L3 9 L0 7 L3 5 Z'];
export const ASTROLABE = {
	metal: ['#c9a24a', '#7a5a1c', '#2c2008'], edge: ['#e8cf8a', '#fff2c0'], ridge: '#f2dc9a', groove: '#1c1404',
	dark: ['#2a3a78', '#060a1c'], lit: ['#ffffff', '#9cc4ff', '#1c2f78'], glow: '#f0d27a',
	setting: ['#1a1406', '#e8cf8a'], gemEdge: '#fff2c0', glyphs: PLANET_GLYPHS,
	trim: `<g stroke="#2c2008" stroke-opacity=".7">${range(69).map((i) => { const x = 300 + i * 10; const t = (x - 300) / 680; const y = 794 - 44 * t * (1 - t); return `<path d="M${x} ${y.toFixed(1)} v${i % 5 ? 4 : 8}"/>`; }).join('')}</g>`,
	gem: (p) => `
		<circle cx="640" cy="770" r="26" fill="#1a1406" stroke="url(#sfh-steeledge)" stroke-width="3.4"/>
		<circle class="sfh-gem" cx="640" cy="770" r="19.5" fill="url(#sfh-gem-dark)" stroke="${p.gemEdge}" stroke-width="1.2"/>
		<ellipse cx="640" cy="770" rx="19" ry="7" fill="none" stroke="#f2dc9a" stroke-width="1.2" transform="rotate(-24 640 770)"/>
		<path d="M640 751 V 789 M621 770 H 659" stroke="#f2dc9a" stroke-opacity=".55" stroke-width=".8"/>
		<path d="M626 782 L 654 758" stroke="#fff2c0" stroke-width="1.8" stroke-linecap="round"/>
		<g fill="#fff"><circle cx="632" cy="761" r="1.1"/><circle cx="650" cy="777" r="1.1"/><circle cx="647" cy="763" r=".9"/><circle cx="630" cy="775" r=".8"/></g>
		<circle cx="640" cy="770" r="2.4" fill="#fff2c0" stroke="#2c2008" stroke-width=".8"/>`,
};

/* ---------------------------------------------------------------- Adventurer: the Chart Case */

/*
 * The Journal as a navigator's atlas, carried in a case of waxed blue canvas with a compass rose
 * worked on its flap.
 */
const rose = (cx, cy, r) => `<g fill="none" stroke="#e6d9b0" stroke-opacity=".7">
	<circle cx="${cx}" cy="${cy}" r="${r}" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" stroke-width=".7"/>
	<path d="M${cx} ${cy - r - 5} L ${cx + 3.5} ${cy} L ${cx} ${cy + r + 5} L ${cx - 3.5} ${cy} Z M${cx - r - 5} ${cy} L ${cx} ${cy - 3.5} L ${cx + r + 5} ${cy} L ${cx} ${cy + 3.5} Z" fill="#e6d9b0" fill-opacity=".18" stroke-width="1"/>
	<path d="M${cx - r * 0.7} ${cy - r * 0.7} L ${cx + r * 0.7} ${cy + r * 0.7} M${cx + r * 0.7} ${cy - r * 0.7} L ${cx - r * 0.7} ${cy + r * 0.7}" stroke-width=".8"/></g>`;
export const CHART = {
	front: ['#35546a', '#1f3848', '#11212b'],
	flap: ['#40657e', '#223c4c'],
	inside: ['#263c4c', '#101c26', '#05090c'],
	seam: '#0b151b', dark: '#060c10', wing: '#11212b', stitch: '#e6d9b0',
	emboss: rose(640, 750, 13),
};

/* ---------------------------------------------------------------- Adventurer: the Lantern */

/*
 * A lantern set down on the dungeon's flagstones, with a coil of rope and a key beside it. The
 * lantern is the switch: unshuttered, its light is the beam the sheet is read by.
 */
export const LANTERN = {
	viewBox: VIEW,
	deck: { bottom: 0.05, width: 0.7 },
	svg: `
	<defs>
		<linearGradient id="sfh-fy-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e6a62"/><stop offset=".12" stop-color="#4a4741"/><stop offset="1" stop-color="#181714"/></linearGradient>
		<linearGradient id="sfh-fy-lbrass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d27a"/><stop offset=".5" stop-color="#b98a26"/><stop offset="1" stop-color="#5a4410"/></linearGradient>
		<radialGradient id="sfh-fy-flame" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#fffbe6"/><stop offset=".4" stop-color="#ffc24a"/><stop offset="1" stop-color="#b3560c"/></radialGradient>
		<radialGradient id="sfh-fy-pool"><stop offset="0" stop-color="#ffc24a" stop-opacity=".55"/><stop offset="1" stop-color="#ffc24a" stop-opacity="0"/></radialGradient>
		<filter id="sfh-fy-rough" x="0" y="0" width="100%" height="100%">
			<feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="5" result="n"/>
			<feDiffuseLighting in="n" surfaceScale="2" diffuseConstant="1.1" lighting-color="#ffffff" result="l"><feDistantLight azimuth="250" elevation="52"/></feDiffuseLighting>
			<feComposite in="l" in2="SourceGraphic" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="m"/>
			<feComposite in="m" in2="SourceAlpha" operator="in"/>
		</filter>
	</defs>
	<path id="sfh-arm" d="M280 758 H 1000 L 1004 860 H 276 Z" fill="url(#sfh-fy-stone)" filter="url(#sfh-fy-rough)"/>
	<path d="M280 758 H 1000" stroke="#b8b2a6" stroke-opacity=".6" stroke-width="1.4"/>
	<g stroke="#0b0a09" stroke-width="2.4" stroke-opacity=".8" fill="none"><path d="M276 806 H 1004 M398 758 V 806 M556 758 V 806 M724 758 V 806 M882 758 V 806 M330 806 V 860 M480 806 V 860 M800 806 V 860 M950 806 V 860"/></g>
	<ellipse class="sfh-fy-glow" cx="640" cy="800" rx="210" ry="34" fill="url(#sfh-fy-pool)"/>
	<!-- a coil of rope -->
	<g fill="none" stroke="#b09462" stroke-width="5"><ellipse cx="338" cy="786" rx="30" ry="9"/><ellipse cx="338" cy="780" rx="27" ry="8"/><ellipse cx="338" cy="774" rx="23" ry="7"/></g>
	<g fill="none" stroke="#5a4a2c" stroke-width="1" stroke-dasharray="2 4"><ellipse cx="338" cy="786" rx="30" ry="9"/><ellipse cx="338" cy="780" rx="27" ry="8"/><ellipse cx="338" cy="774" rx="23" ry="7"/></g>
	<!-- a key -->
	<g transform="rotate(-14 940 784)" fill="none" stroke="#8a8f98" stroke-width="3" stroke-linecap="round"><circle cx="918" cy="784" r="7"/><path d="M925 784 H 962 M950 784 v8 M958 784 v6"/></g>
	<g id="sfh-band" ${POWER}>
		<path d="M640 738 a7 7 0 1 0 .01 0" fill="none" stroke="url(#sfh-fy-lbrass)" stroke-width="2.4"/>
		<path d="M624 758 L 630 749 H 650 L 656 758 Z" fill="url(#sfh-fy-lbrass)" stroke="#3a2a06"/>
		<rect class="sfh-fy-glass" x="622" y="758" width="36" height="38" fill="#1a130a" stroke="#3a2a06"/>
		<path class="sfh-fy-flame" d="M640 764 C 632 776 632 786 640 791 C 648 786 648 776 640 764 Z" fill="url(#sfh-fy-flame)"/>
		<path d="M622 758 V 796 M634 758 V 796 M646 758 V 796 M658 758 V 796" stroke="url(#sfh-fy-lbrass)" stroke-width="2.2"/>
		<path d="M616 796 H 664 L 668 804 H 612 Z" fill="url(#sfh-fy-lbrass)" stroke="#3a2a06"/>
	</g>`,
};

/* ---------------------------------------------------------------- Magician: the Fortune Cards */

/*
 * Every panel a card from a fortune-teller's deck: black ink on violet card, a double rule round
 * its edge and a star in each corner. The bracer is black lacquer with an amethyst.
 */
export const CARDS = {
	metal: ['#3c3c44', '#15151a', '#050507'], edge: ['#6a6a74', '#c9c9d4'], ridge: '#5a5a64', groove: '#000000',
	dark: ['#5a3a8a', '#150a26'], lit: ['#ffffff', '#c9a8ff', '#6a3ac8'], glow: '#b48cff',
	setting: ['#0c0c10', '#8a8a96'], gemEdge: '#d8c8ff', glyphs: SKY_GLYPHS,
};

/* ---------------------------------------------------------------- Adventurer: the Smuggler's Log */

/*
 * The Journal kept by someone with reason to hide it: black oilskin for a cover and a satchel,
 * and black ink on pages dyed sea green.
 */
export const LOGBOOK = {
	front: ['#2e3133', '#191b1c', '#0a0b0c'],
	flap: ['#383b3e', '#1b1d1f'],
	inside: ['#1e2022', '#0c0d0e', '#030303'],
	seam: '#000000', dark: '#000000', wing: '#0a0b0c', stitch: '#5fc4b4',
	emboss: '',
};
