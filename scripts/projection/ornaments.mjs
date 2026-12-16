import { esc, lbl, pct } from './helpers.mjs';
import { HIGHRISE } from './layout.mjs';

/**
 * The housing each device draws around its own screen, ported from the mock-up
 * (design/6-app.js, `ornBack`). Everything is in board coordinates, so it scales with the
 * rest of the projection.
 *
 * The omni-tool has none: its arm is part of the interface now, and its panels are light
 * in the air. TRON's are the same, on a square grid. The wrist unit has a case; the EVA has
 * a bezel and its own readout bays; the High-rise is a building.
 */

/**
 * The Adventurer's Journal: the book the sheet is written in. The boards and pages stand
 * behind the writing; the cover is a leaf hinged on the spine, which the power sequence
 * swings open (design/1-head.html). At rest the book lies open and the leaf is put away.
 */
function journalBook(c) {
	const rose = `<svg viewBox="-60 -60 120 120" aria-hidden="true"><g fill="none" stroke="#c9a227" stroke-width="1.5"><circle r="54"/><circle r="46" stroke-dasharray="2 4"/><circle r="12"/></g>
		<g fill="#c9a227"><path d="M0 -52 L7 -7 L0 0 L-7 -7 Z"/><path d="M0 52 L7 7 L0 0 L-7 7 Z" opacity=".7"/><path d="M52 0 L7 7 L0 0 L7 -7 Z" opacity=".7"/><path d="M-52 0 L-7 7 L0 0 L-7 -7 Z" opacity=".7"/></g></svg>`;
	return `<div class="jb">
		<div class="jb-board l"></div><div class="jb-board r"></div>
		<div class="jb-edges l"></div><div class="jb-edges r"></div>
		<div class="jb-page l"></div><div class="jb-page r"></div>
		<div class="jb-gutter"></div>
		<div class="jb-leaf">
			<div class="jb-front"><div class="jb-title">${rose}${esc(c?.name ?? '')}<small>${esc(game.i18n.localize('SFH.Projection.Journal.Cover'))}</small></div></div>
			<div class="jb-back"></div>
		</div>
	</div>`;
}

/**
 * The Vambrace's sigil: rings, two crossed triangles and the elder futhark around them. It turns
 * open behind the board when the bracer wakes, then rests there faintly.
 */
function vambraceSigil() {
	const futhark = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'.split('');
	const letters = futhark.map((g, i) => {
		const a = (i / futhark.length) * Math.PI * 2;
		return `<text x="${(Math.cos(a) * 316).toFixed(1)}" y="${(Math.sin(a) * 316 + 8).toFixed(1)}" text-anchor="middle">${g}</text>`;
	}).join('');
	return `<svg class="vb-sigil" width="1280" height="740" viewBox="0 0 1280 740" style="position:absolute;inset:0" aria-hidden="true">
		<g transform="translate(640 380)"><g class="vb-turn">
			<circle r="350" stroke-width="2"/><circle r="292" stroke-width="1" stroke-dasharray="4 10"/><circle r="200" stroke-width="2"/>
			<path d="M0 -350 L303 175 L-303 175 Z" stroke-width="1.5"/><path d="M0 350 L303 -175 L-303 -175 Z" stroke-width="1.5"/>
			${letters}</g></g></svg>`;
}

/**
 * The Retro terminal's housing, in place of the EVA's bezel: a chunky monitor case in painted
 * olive steel, worn at the edges, screwed together at the corners and with a blank maker's plate
 * under the screen; a deep recess; and in it a rounded screen of dark green glass, brightest in
 * the middle where the phosphor glows. The panels sit inside the screen (the stage's .sfh-inset),
 * and the glass, its scanlines and its glare are laid over them there (styles/looks.css), so none
 * of that crosses the case.
 */
const RETRO_SCREEN = { x: 46, y: 34, w: 1188, h: 792, r: 44 };
function retroTerminal() {
	const s = RETRO_SCREEN;
	const screw = (x, y) => `<g transform="translate(${x} ${y})"><circle r="6.5" fill="url(#sfh-rt-screw)" stroke="#1d1c15" stroke-width="1"/><path d="M-4 -1.2 L 4 1.2" stroke="#2a2920" stroke-width="1.6"/></g>`;
	return `<svg width="1280" height="860" viewBox="0 0 1280 860" style="position:absolute;inset:0" aria-hidden="true">
		<defs>
			<linearGradient id="sfh-rt-case" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#7d7a5e"/><stop offset=".08" stop-color="#6a6750"/><stop offset=".55" stop-color="#55533f"/><stop offset="1" stop-color="#3a3929"/>
			</linearGradient>
			<filter id="sfh-rt-paint" x="0" y="0" width="100%" height="100%">
				<feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
				<feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0" result="grain"/>
				<feComposite in="grain" in2="SourceGraphic" operator="in" result="g"/>
				<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>
			</filter>
			<radialGradient id="sfh-rt-glass" cx=".5" cy=".46" r=".7">
				<stop offset="0" stop-color="#0d2b16"/><stop offset=".55" stop-color="#071a0d"/><stop offset="1" stop-color="#020703"/>
			</radialGradient>
			<radialGradient id="sfh-rt-screw" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#b8b39a"/><stop offset="1" stop-color="#55523f"/></radialGradient>
			<linearGradient id="sfh-rt-plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b496"/><stop offset="1" stop-color="#7d785e"/></linearGradient>
		</defs>
		<rect width="1280" height="860" rx="34" fill="url(#sfh-rt-case)" filter="url(#sfh-rt-paint)"/>
		<rect x="4" y="4" width="1272" height="852" rx="31" fill="none" stroke="#a9a487" stroke-opacity=".45" stroke-width="2"/>
		<rect x="1.5" y="1.5" width="1277" height="857" rx="33" fill="none" stroke="#14130d" stroke-width="3"/>
		<rect x="${s.x - 16}" y="${s.y - 14}" width="${s.w + 32}" height="${s.h + 28}" rx="${s.r + 12}" fill="#1b1a13" stroke="#0c0b07" stroke-width="2"/>
		<rect x="${s.x - 16}" y="${s.y - 14}" width="${s.w + 32}" height="${s.h + 28}" rx="${s.r + 12}" fill="none" stroke="#8d8869" stroke-opacity=".35" stroke-width="1.5" transform="translate(0 2)"/>
		<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="url(#sfh-rt-glass)"/>
		<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="${s.r}" fill="none" stroke="#000" stroke-width="6" stroke-opacity=".7"/>
		${screw(16, 16)}${screw(1264, 16)}${screw(16, 844)}${screw(1264, 844)}
		<g transform="translate(640 843)">
			<rect x="-74" y="-6.5" width="148" height="13" rx="2" fill="url(#sfh-rt-plate)" stroke="#3a3828" stroke-width="1"/>
			<path d="M-62 -1.5 H 22 M-62 2.5 H -8 M34 -2 h 26 v4 h -26 z" stroke="#4a4734" stroke-width="1.1" fill="none"/>
		</g>
	</svg>`;
}

/**
 * The High-rise: a tower at night, the whole height of the board. Its floors are the tabs and its
 * elevator rides between them (panels.mjs draws both, over the body left dark for them here); this
 * is the building itself: the mast and its beacon, the crown, the sign, the shaft, and at the foot
 * a lit lobby on Christmas Eve with a patrol car drawn up outside.
 */
function highriseTower() {
	const { floors: F, shaft: S, indicator: I } = HIGHRISE;
	const bulbs = [[161, 786, '#ff4b3c'], [173, 798, '#ffd633'], [158, 808, '#4d86ff'], [181, 812, '#ff4b3c'], [168, 818, '#63d68a'], [170, 780, '#ffd633']]
		.map(([x, y, c]) => `<circle class="hr-bulb" cx="${x}" cy="${y}" r="2.2" fill="${c}"/>`).join('');
	const mullions = Array.from({ length: 6 }, (_, i) => `<path d="M${40 + i * 30} 724V826"/>`).join('');
	const lobby = F.y + F.h + 8;
	return `<svg class="hr-tower" width="300" height="860" viewBox="0 0 300 860" style="position:absolute;left:0;top:0" aria-hidden="true">
		<defs>
			<linearGradient id="sfh-hr-body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#18243e"/><stop offset=".12" stop-color="#0c1426"/><stop offset=".9" stop-color="#080d1a"/><stop offset="1" stop-color="#05080f"/></linearGradient>
			<linearGradient id="sfh-hr-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e4a6"/><stop offset=".5" stop-color="#c9a04c"/><stop offset="1" stop-color="#8c6722"/></linearGradient>
			<linearGradient id="sfh-hr-lobby" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a0"/><stop offset="1" stop-color="#c98a2e"/></linearGradient>
		</defs>
		<path d="M150 14V64M138 32h24M142 46h16" stroke="#3a4866" stroke-width="3" fill="none"/>
		<circle class="hr-beacon" cx="150" cy="13" r="5" fill="#ff3b2c" style="filter:drop-shadow(0 0 6px rgb(255 59 44 / 95%))"/>
		<rect x="104" y="62" width="92" height="32" fill="url(#sfh-hr-body)" stroke="#26324d"/>
		<rect x="64" y="92" width="172" height="34" fill="url(#sfh-hr-body)" stroke="#26324d"/>
		<rect x="50" y="120" width="200" height="8" fill="#26324d"/>
		<rect x="24" y="126" width="252" height="708" fill="url(#sfh-hr-body)" stroke="#26324d" stroke-width="1.5"/>
		<path d="M24 126V834" stroke="#3d4f78" stroke-width="2"/>
		<text x="140" y="166" text-anchor="middle" font-family="Michroma, sans-serif" font-size="21" letter-spacing="9" fill="#ffe9b0" style="filter:drop-shadow(0 0 8px rgb(255 214 120 / 85%))">PLAZA</text>
		<path d="M40 178H240" stroke="#c9a04c" stroke-width="1.5"/>
		<rect x="${S.x}" y="${S.y}" width="${S.w}" height="${S.h}" fill="#020408" stroke="#26324d"/>
		<path d="M${S.x + S.w / 2} ${S.y}V${S.y + S.h}" stroke="#1a2338" stroke-width="1" stroke-dasharray="2 5"/>
		<rect x="24" y="${lobby}" width="252" height="${834 - lobby}" fill="#131b2e" stroke="#26324d"/>
		<rect x="34" y="710" width="162" height="10" fill="url(#sfh-hr-brass)" stroke="#3a2a08" stroke-width=".8"/>
		<rect x="40" y="724" width="150" height="102" fill="url(#sfh-hr-lobby)" fill-opacity=".9"/>
		<g stroke="#3a2a08" stroke-width="2" fill="none">${mullions}<path d="M40 752H190"/></g>
		<path d="M168 822 L171 774 L174 822 Z M150 822 L171 776 L192 822 Z" fill="#1d5a32" stroke="#0e3319" stroke-width="1"/>
		<path d="M171 766 l2 5 5 0 -4 3 2 5 -5 -3 -5 3 2 -5 -4 -3 5 0 z" fill="#ffe873"/>
		<g>${bulbs}</g>
		<rect x="${I.x}" y="${I.y}" width="${I.w}" height="${I.h}" rx="2" fill="#000" stroke="url(#sfh-hr-brass)" stroke-width="2"/>
		<rect x="${I.x}" y="742" width="${I.w}" height="84" fill="#0a0f1c" stroke="#26324d"/>
		<path d="M${I.x + I.w / 2} 746V824" stroke="url(#sfh-hr-brass)" stroke-width="2"/>
		<g>
			<path d="M46 833 v-9 q0 -5 6 -6 l13 -2 q9 -12 17 -12 h28 q8 0 17 12 l15 3 q6 1 6 6 v8 z" fill="#0b0f18" stroke="#4a5d8c" stroke-width="1.2"/>
			<path d="M70 816 q7 -9 13 -9 h26 q6 0 13 9 z" fill="#1b2a4a"/>
			<path d="M52 823 H147" stroke="#e9edf5" stroke-width="2.5"/>
			<circle cx="70" cy="833" r="6.5" fill="#05070b" stroke="#4a5d8c"/><circle cx="128" cy="833" r="6.5" fill="#05070b" stroke="#4a5d8c"/>
			<rect class="hr-red" x="84" y="798" width="12" height="6" rx="1.5" fill="#ff3b3b" style="filter:drop-shadow(0 0 9px rgb(255 50 50 / 95%))"/>
			<rect class="hr-blue" x="97" y="798" width="12" height="6" rx="1.5" fill="#4d86ff" style="filter:drop-shadow(0 0 9px rgb(70 130 255 / 95%))"/>
		</g>
		<rect x="0" y="834" width="300" height="6" fill="#0a0d14"/>
	</svg>`;
}

/*
 * The two Warrior sheets (layout.mjs). The Raised Shield is the inside of a shield held up before
 * the face: its arched top and iron rim frame the board, and its oak boards run down behind
 * everything and off the foot of the screen. The War Banner is one cloth hung from a black spar,
 * its foot cut into tails.
 */
const range = (n) => Array.from({ length: n }, (_, i) => i);
const IRON = (id) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3d9e0"/><stop offset=".45" stop-color="#7c8590"/><stop offset="1" stop-color="#2b3037"/></linearGradient>`;

/** The inside of the shield, behind the panels: drawn on the board and on past its foot. */
function shieldBack() {
	const arch = (t) => [(1 - t) ** 2 * 96 + 2 * t * (1 - t) * 640 + t * t * 1184, (1 - t) ** 2 * 70 + 2 * t * (1 - t) * -34 + t * t * 70];
	const rivets = [...range(19).map((i) => arch(0.05 + i * 0.05)), ...range(13).flatMap((i) => [[26, 190 + i * 70], [1254, 190 + i * 70]])];
	const outline = 'M26 1070 V 150 Q 26 84 96 70 Q 640 -34 1184 70 Q 1254 84 1254 150 V 1070 Z';
	const seams = [186, 346, 506, 666, 826, 986, 1146];
	return `<svg class="wr-back wr-shieldback" width="1280" height="1070" viewBox="0 0 1280 1070" style="position:absolute;left:0;top:0;overflow:visible;pointer-events:none" aria-hidden="true">
		<defs>
			<linearGradient id="sfh-fy-sb-oak" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#76522e"/><stop offset=".35" stop-color="#4a3219"/><stop offset="1" stop-color="#24160a"/></linearGradient>
			<linearGradient id="sfh-fy-sb-hide" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a4e2c"/><stop offset=".5" stop-color="#673519"/><stop offset="1" stop-color="#42200f"/></linearGradient>
			${IRON('sfh-fy-sb-iron')}
			<clipPath id="sfh-fy-sb-clip"><path d="${outline}"/></clipPath>
			<filter id="sfh-fy-sb-grain" x="0" y="0" width="100%" height="100%">
				<feTurbulence type="fractalNoise" baseFrequency=".2 .006" numOctaves="3" seed="7" result="n"/>
				<feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 .8" result="a"/>
				<feComposite in="a" in2="SourceAlpha" operator="in" result="g"/>
				<feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="g"/></feMerge>
			</filter>
		</defs>
		<path d="${outline}" fill="url(#sfh-fy-sb-oak)" filter="url(#sfh-fy-sb-grain)"/>
		<g clip-path="url(#sfh-fy-sb-clip)">
			<g stroke="#120a04" stroke-width="3" stroke-opacity=".85">${seams.map((x) => `<path d="M${x} 0 V 1070"/>`).join('')}</g>
			<g stroke="#b88a54" stroke-width="1.2" stroke-opacity=".25">${seams.map((x) => `<path d="M${x + 2.5} 0 V 1070"/>`).join('')}</g>
			<path d="${outline}" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="70"/>
			<!-- the arm strap, from rim to rim: the tabs are on it -->
			<rect x="26" y="112" width="1228" height="74" fill="url(#sfh-fy-sb-hide)" stroke="#1e0c06" stroke-width="1.5"/>
			<path d="M26 120 H 1254 M26 178 H 1254" stroke="#e8c496" stroke-opacity=".45" stroke-width="1.3" stroke-dasharray="7 6"/>
			${[38, 1202].map((x) => `<rect x="${x}" y="106" width="40" height="86" rx="2" fill="url(#sfh-fy-sb-iron)" stroke="#15181c" stroke-width="1.2"/>
			<g fill="#eef1f4" stroke="#2b3037" stroke-width=".8"><circle cx="${x + 20}" cy="122" r="3.4"/><circle cx="${x + 20}" cy="176" r="3.4"/></g>`).join('')}
		</g>
		<path d="${outline}" fill="none" stroke="url(#sfh-fy-sb-iron)" stroke-width="22"/>
		<path d="${outline}" fill="none" stroke="#f4f7fa" stroke-opacity=".5" stroke-width="1.5" transform="translate(0 -6)"/>
		<path d="M38 1070 V 152 Q 38 96 98 82 Q 640 -20 1182 82 Q 1242 96 1242 152 V 1070" fill="none" stroke="#08090b" stroke-opacity=".8" stroke-width="2"/>
		<g fill="#eef1f4" stroke="#2b3037" stroke-width="1">${rivets.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2"/>`).join('')}</g>
	</svg>`;
}

/** The cloth and the spar it hangs from, behind the panels. */
function bannerBack() {
	const tails = range(6).map((i) => `L ${1246 - i * 202 - 101} 934 L ${1246 - (i + 1) * 202} 850`).join(' ');
	const cloth = `M34 12 H 1246 V 850 ${tails} Z`;
	return `<svg class="wr-back wr-bannerback" width="1440" height="1010" viewBox="-80 -50 1440 1010" style="position:absolute;left:-80px;top:-50px;overflow:visible;pointer-events:none" aria-hidden="true">
		<defs>
			<linearGradient id="sfh-fy-bb-cloth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6604a"/><stop offset="1" stop-color="#e15a44"/></linearGradient>
			<linearGradient id="sfh-fy-bb-folds" x1="0" y1="0" x2="202" y2="0" gradientUnits="userSpaceOnUse" spreadMethod="repeat">
				<stop offset="0" stop-color="#000" stop-opacity=".03"/><stop offset=".5" stop-color="#fff" stop-opacity=".07"/><stop offset="1" stop-color="#000" stop-opacity=".03"/>
			</linearGradient>
			<linearGradient id="sfh-fy-bb-lacquer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a5a62"/><stop offset=".3" stop-color="#1a1a1e"/><stop offset="1" stop-color="#040405"/></linearGradient>
			${IRON('sfh-fy-bb-iron')}
			<clipPath id="sfh-fy-bb-clip"><path d="${cloth}"/></clipPath>
			<filter id="sfh-fy-bb-drop" x="-5%" y="-5%" width="110%" height="115%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-opacity=".55"/></filter>
		</defs>
		<path d="${cloth}" fill="url(#sfh-fy-bb-cloth)" filter="url(#sfh-fy-bb-drop)"/>
		<g clip-path="url(#sfh-fy-bb-clip)">
			<rect x="34" y="12" width="1212" height="930" fill="url(#sfh-fy-bb-folds)"/>
			<path d="${cloth}" fill="none" stroke="#0a0403" stroke-width="12"/>
			<path d="M52 30 H 1228 V 842" fill="none" stroke="#0a0403" stroke-width="1.5" transform="translate(0 0)"/>
			<path d="M52 842 V 30" fill="none" stroke="#0a0403" stroke-width="1.5"/>
		</g>
		<g fill="#0a0403">${range(6).map((i) => `<circle cx="${1246 - i * 202 - 101}" cy="940" r="7"/>`).join('')}</g>
		<!-- the ties, the spar and its two heads: no wider than the board, for what stands beside it is not kept clear of more -->
		<g stroke="#0a0403" stroke-width="7" stroke-linecap="round">${range(9).map((i) => `<path d="M${80 + i * 140} 18 V -26"/>`).join('')}</g>
		<rect x="28" y="-30" width="1224" height="18" rx="9" fill="url(#sfh-fy-bb-lacquer)" stroke="#000"/>
		<path d="M30 -37 L 2 -21 L 30 -5 Z M1250 -37 L 1278 -21 L 1250 -5 Z" fill="url(#sfh-fy-bb-iron)" stroke="#0a0a0c"/>
		<g fill="url(#sfh-fy-bb-iron)" stroke="#0a0a0c">${[34, 1226].map((x) => `<rect x="${x}" y="-33" width="20" height="24" rx="2"/>`).join('')}</g>
	</svg>`;
}

/** Behind the panels, and outside the fold: housing that stays put. A look may bring its own. */
export function ornBack(device, c, look = null) {
	if (look === 'retro') return retroTerminal();
	if (device === 'journal') return journalBook(c);
	if (device === 'vambrace') return vambraceSigil();
	if (device === 'highrise') return highriseTower();
	if (device === 'shield') return shieldBack();
	if (device === 'banner') return bannerBack();
	if (device === 'omni') {
		return `<svg width="1280" height="740" viewBox="0 0 1280 740" style="position:absolute;inset:0" aria-hidden="true">
			<defs><pattern id="sfh-hx" width="28" height="48.5" patternUnits="userSpaceOnUse">
				<path d="M14 0l14 8v16l-14 8L0 24V8zM14 32v16.5" fill="none" stroke="#ff8c2a" stroke-opacity=".07"/>
			</pattern></defs>
			<rect class="hexbg" width="1280" height="740" fill="url(#sfh-hx)"/></svg>`;
	}
	if (device === 'tron') {
		return `<svg width="1280" height="740" viewBox="0 0 1280 740" style="position:absolute;inset:0" aria-hidden="true">
			<defs><pattern id="sfh-gridlines" width="40" height="40" patternUnits="userSpaceOnUse">
				<path d="M40 0H0V40" fill="none" stroke="#6fe9ff" stroke-opacity=".1"/>
			</pattern></defs>
			<rect class="hexbg" width="1280" height="740" fill="url(#sfh-gridlines)"/></svg>`;
	}
	// The wrist unit's housing folds with the screen, so it is drawn in ornDev, not here.
	if (device === 'wrist') return '';

	// EVA: a console has a back panel, so the space between its bays is not thin air
	const bezel = device === 'gdi' ? '#3a3d2c' : '#3a2020';
	const back = device === 'gdi'
		? 'radial-gradient(ellipse at 50% 38%, #0d1509 0%, #050803 78%)'
		: 'radial-gradient(ellipse at 50% 38%, #170808 0%, #080303 78%)';
	const backing = `<div style="position:absolute;inset:14px;background:${back};box-shadow:inset 0 0 60px rgb(0 0 0 / 70%);pointer-events:none"></div>`;
	const screws = ['left:2px;top:2px', 'right:2px;top:2px', 'left:2px;bottom:2px', 'right:2px;bottom:2px']
		.map((p) => `<span style="position:absolute;${p};width:10px;height:10px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#9a9a8a,#2a2a24);z-index:6"></span>`)
		.join('');
	return `${backing}<div style="position:absolute;inset:0;border:14px solid ${bezel};box-shadow:inset 0 0 0 2px #000,inset 0 0 0 4px var(--line);pointer-events:none;z-index:5"></div>${screws}`;
}

/**
 * The EVA console's own readouts: the link dish, the credit strip, the unit card and the
 * hit-point ladder. They are part of the picture, so they live inside the fold and open
 * with everything else.
 */
export function evaReadouts(c) {
	const hp = pct(c.hp.value, c.hp.max);
	const segments = 24;
	const lit = Math.round((segments * hp) / 100);
	const bars = [16, 32, 48, 24, 60, 36, 52, 20, 40, 12]
		.map((h, i) => `<rect x="${92 + i * 8}" y="${66 - h / 2}" width="5" height="${h}" fill="var(--hot)">
			<animate attributeName="height" values="${h};${h / 3};${h}" dur="${0.6 + i * 0.07}s" repeatCount="indefinite"/>
			<animate attributeName="y" values="${66 - h / 2};${66 - h / 6};${66 - h / 2}" dur="${0.6 + i * 0.07}s" repeatCount="indefinite"/></rect>`)
		.join('');
	const ladder = Array.from({ length: segments }, (_, i) =>
		`<div style="flex:1;background:${i < lit ? (i < 5 ? 'var(--bad)' : i < 10 ? 'var(--acc)' : 'var(--hot)') : 'rgba(255,255,255,.05)'}"></div>`).join('');
	const status = hp < 35 ? 'CRITICAL' : hp < 70 ? 'DAMAGED' : 'OPERATIONAL';

	return `<div class="slot pnl" style="left:26px;top:86px;width:262px;height:160px">
			<div class="cap">EVA Link</div>
			<svg viewBox="0 0 260 134" width="260" height="134" aria-hidden="true">
				<circle cx="130" cy="66" r="56" fill="none" stroke="var(--hot)" stroke-opacity=".3"/>
				<circle cx="130" cy="66" r="44" fill="none" stroke="var(--hot)" stroke-opacity=".5" stroke-dasharray="3 5"/>
				<circle cx="130" cy="66" r="30" fill="var(--hot)" fill-opacity=".08" stroke="var(--hot)"/>${bars}</svg></div>
		<div class="slot pnl" style="left:976px;top:86px;width:278px;height:52px;flex-direction:row;align-items:center;justify-content:space-between;padding:0 14px;background:#000">
			${lbl('Level')}<span class="big hot" style="font-size:28px">${c.level ?? '—'}</span></div>
		<div class="slot pnl" style="left:976px;top:150px;width:278px;height:160px;background:#000;overflow:hidden">
			<svg width="276" height="158" style="position:absolute;inset:0" aria-hidden="true">
				<g stroke="var(--hot)" stroke-opacity=".18"><path d="M0 31H276M0 62H276M0 94H276M0 125H276M46 0V158M92 0V158M138 0V158M184 0V158M230 0V158"/></g>
				<circle cx="138" cy="79" r="70" fill="none" stroke="var(--hot)" stroke-opacity=".35"/>
				<path d="M138 79 L 204 50 A 70 70 0 0 0 184 26 Z" fill="var(--hot)" fill-opacity=".2">
					<animateTransform attributeName="transform" type="rotate" from="0 138 79" to="360 138 79" dur="6s" repeatCount="indefinite"/></path></svg>
			<div style="position:absolute;left:120px;top:14px;right:10px;display:flex;flex-direction:column;gap:3px">
				${lbl('Unit')}<b class="acc" style="font-size:15px">${esc(c.name)}</b>
				${lbl('Status')}<b style="font-size:13px;color:${hp < 35 ? 'var(--bad)' : 'var(--hot)'}">${status}</b></div></div>
		<div class="slot" style="left:976px;top:534px;width:24px;height:302px;box-sizing:border-box;border:1px solid var(--line);background:#000;display:flex;flex-direction:column-reverse;padding:3px;gap:2px"
			role="img" aria-label="Hit points ${c.hp.value} of ${c.hp.max}">${ladder}</div>`;
}


/**
 * Housing that belongs to the screen rather than behind it.
 *
 * The wrist unit's case hinges at its base and takes the whole display with it, so it is
 * drawn inside the fold — with every panel inside the case, not floating over it.
 */
export function ornDev(device, look = null) {
	// the Retro terminal keeps the wrist unit's layout but stands in its own monitor case (retroTerminal)
	if (device !== 'wrist' || look === 'retro') return '';
	/*
	 * The mock-up's case, expanded rather than redrawn: the same double edge, the same pink
	 * indicator on the top rail, the same cyan lamp and the same two feet — only the shell is
	 * large enough now to hold every panel instead of three of them floating above it.
	 *
	 * Mock-up:  case 136,206 1008x640  ·  here: 14,4 1252x842
	 */
	return `<svg width="1280" height="860" viewBox="0 0 1280 860" style="position:absolute;inset:0" aria-hidden="true">
			<defs><linearGradient id="sfh-case" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stop-color="#2d1a52"/><stop offset=".5" stop-color="#1a0e33"/><stop offset="1" stop-color="#0f0820"/>
			</linearGradient></defs>
			<rect x="14" y="4" width="1252" height="842" rx="54" fill="url(#sfh-case)" stroke="#8a55d6" stroke-width="2"/>
			<rect x="20" y="10" width="1240" height="830" rx="50" fill="none" stroke="#35ecf2" stroke-opacity=".5"/>
			<rect x="580" y="16" width="120" height="6" rx="3" fill="#ff3ea5" fill-opacity=".85"/>
			<circle cx="1222" cy="34" r="6" fill="#35ecf2"/>
			<path d="M300 846 v14 M980 846 v14" stroke="#8a55d6" stroke-width="10"/></svg>
		<div style="position:absolute;left:44px;top:40px;width:1192px;height:772px;box-sizing:border-box;border-radius:34px;
			border:3px solid #05020c;box-shadow:inset 0 0 60px rgba(255,62,165,.18),0 0 0 1px #8a55d6;
			background:radial-gradient(ellipse at 50% 40%,#1d0f3a 0%,#0d0620 75%)"></div>`;
}
