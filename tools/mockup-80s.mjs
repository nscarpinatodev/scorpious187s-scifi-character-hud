/*
 * MOCK-UPS, not part of the module: looks from 1980s action pictures, played on the real
 * projection in the harness (harness-device.html?mockup=80s, or ?mockup=80s&look=vault to open
 * wearing one). This file adds them to the harness's devices and draws what a stylesheet cannot.
 *
 * Three are looks over a device the module has already (design/action80s-mockup.css): the
 * Enforcer visor, the Case file and the Corporate mainframe. Two are concepts for a device of
 * its own, with its own arrangement of the panels (design/action-layouts-mockup.css): the Vault and the
 * Newscast. Those two borrow the EVA console's panels and move them, so what is in each panel is
 * the module's own; built for real each would have a layout of its own (projection/layout.mjs),
 * as the third concept, the High-rise, now has: it is a device of the module's
 * (styles/highrise.css), and this page opens wearing it.
 *
 * The harness brings this in before the settings are registered, so each can be picked like any
 * other look.
 */
import { DEVICES } from '../scripts/constants.mjs';

const LOOKS = {
	vault: { label: 'Vault', base: 'gdi', art: null, sequence: 'crt', switch: 'bar' },
	newscast: { label: 'Newscast', base: 'gdi', art: null, sequence: 'crt', switch: 'bar' },
	visor: { label: 'Enforcer visor', base: 'omni', art: 'gauntlet', sequence: 'rise', switch: 'band' },
	casefile: { label: 'Case file', base: 'journal', art: 'satchel', sequence: 'book', switch: 'band', projects: false, genre: 'scifi' },
	mainframe: { label: 'Corporate mainframe', base: 'wrist', art: null, sequence: 'fold', switch: 'bar' },
};
for (const [id, look] of Object.entries(LOOKS)) DEVICES[id] = { id, genre: 'scifi', hint: '', ...look };

const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = new URL('../design/action80s-mockup.css', import.meta.url).href;
const link2 = document.createElement('link');
link2.rel = 'stylesheet';
link2.href = new URL('../design/action-layouts-mockup.css', import.meta.url).href;
document.head.append(link, link2);
document.getElementById('rigDevice')?.insertAdjacentHTML('beforeend',
	Object.entries(LOOKS).map(([id, l]) => `<option value="${id}">${l.label} (mock-up)</option>`).join(''));

/* ---------------------------------------------------------------- the visor: what is laid over the scene */

function aim() {
	const ticks = (y, dir) => Array.from({ length: 63 }, (_, i) => `<path d="M${20 + i * 20} ${y} v${(i % 5 ? 5 : 11) * dir}"/>`).join('');
	return `<svg class="visor-aim" viewBox="0 0 1280 740" aria-hidden="true">
		<defs><linearGradient id="va-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5dff86" stop-opacity="0"/><stop offset=".8" stop-color="#5dff86" stop-opacity=".16"/><stop offset="1" stop-color="#e9fff0" stop-opacity=".5"/></linearGradient></defs>
		<g fill="none" stroke="#5dff86">
			<g stroke-opacity=".1"><path d="M0 185H1280M0 370H1280M0 555H1280M320 0V740M640 0V740M960 0V740"/></g>
			<g stroke-opacity=".55" stroke-width="1.5">${ticks(2, 1)}${ticks(738, -1)}</g>
			<g stroke-opacity=".9" stroke-width="3"><path d="M2 40V2H40M1240 2H1278V40M1278 700V738H1240M40 738H2V700"/></g>
		</g>
		<rect class="scanbar" width="1280" height="20" fill="url(#va-bar)"/>
	</svg>`;
}

/* ---------------------------------------------------------------- the mainframe: its monitor, menu and key line */

function monitor() {
	return `<div class="mf-screen">
		<div class="case"></div>
		<div class="glass">
			<div class="menu"><span>≡</span><span class="pick"><b>P</b>ersonnel</span><span><b>S</b>ecurity</span><span><b>V</b>ault</span><span><b>F</b>loors</span><span><b>W</b>indow</span><span><b>H</b>elp</span><span class="clock">12-24-88  <i class="mock-clock" style="font-style:normal">21:47:08</i></span></div>
			<div class="keys"><span><b>F1</b> Help</span><span><b>F2</b> Save</span><span><b>F5</b> Roll</span><span><b>F9</b> Rest</span><span><b>F10</b> Menu</span><span><b>Alt-X</b> Exit</span></div>
		</div>
	</div>`;
}

/* ---------------------------------------------------------------- the Vault: its frame, its seven locks, its door */

/**
 * The vault's steel frame around what is kept in it, the seven locks along its head, and the round
 * door. The door is drawn shut, across the opening, and turned back on its hinge by the stylesheet,
 * so the same drawing closes it again.
 */
function vaultArt() {
	const lamp = 44, gap = 10, start = 634 - (7 * lamp + 6 * gap + 16) / 2;
	const locks = Array.from({ length: 7 }, (_, i) => {
		const x = start + i * (lamp + gap) + (i === 6 ? 16 : 0);
		return `<rect x="${x - 1.5}" y="73.5" width="${lamp + 3}" height="9" rx="1.5" fill="#050607"/><rect class="vault-lock${i === 6 ? ' last' : ''}" style="--i:${i}" x="${x}" y="75" width="${lamp}" height="6" rx="1"/>`;
	}).join('');
	// the door: shut, it stands over the middle of the opening
	const cx = 574, cy = 372, R = 280;
	const bolts = Array.from({ length: 16 }, (_, i) => {
		const a = (i / 16) * Math.PI * 2;
		return `<circle cx="${(cx + Math.cos(a) * (R - 13)).toFixed(1)}" cy="${(cy + Math.sin(a) * (R - 13)).toFixed(1)}" r="7.5" fill="url(#vt-bolt)" stroke="#0c0e10"/>`;
	}).join('');
	const spokes = Array.from({ length: 6 }, (_, i) => `<path d="M${cx} ${cy} L${(cx + Math.cos(i * Math.PI / 3) * 74).toFixed(1)} ${(cy + Math.sin(i * Math.PI / 3) * 74).toFixed(1)}"/>`).join('');
	return `<svg class="dh-orn vault-art" viewBox="0 0 1280 860" aria-hidden="true">
		<defs>
			<linearGradient id="vt-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7b858e"/><stop offset=".35" stop-color="#434a51"/><stop offset=".7" stop-color="#5d666e"/><stop offset="1" stop-color="#2a2f34"/></linearGradient>
			<radialGradient id="vt-door" cx=".38" cy=".3" r=".9"><stop offset="0" stop-color="#9aa4ad"/><stop offset=".45" stop-color="#5a636b"/><stop offset="1" stop-color="#24282c"/></radialGradient>
			<radialGradient id="vt-plate" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#5d666e"/><stop offset="1" stop-color="#2a2f34"/></radialGradient>
			<radialGradient id="vt-bolt" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#d5dce2"/><stop offset="1" stop-color="#4a5158"/></radialGradient>
			<linearGradient id="vt-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e4a6"/><stop offset="1" stop-color="#8c6722"/></linearGradient>
		</defs>
		<rect x="282" y="68" width="704" height="676" rx="9" fill="url(#vt-steel)" stroke="#0c0e10" stroke-width="2"/>
		<rect x="284.5" y="70.5" width="699" height="671" rx="7" fill="none" stroke="#fff" stroke-opacity=".22"/>
		<rect x="297" y="84" width="674" height="645" rx="2" fill="#0a0c0e"/>
		${locks}
		<g fill="url(#vt-steel)" stroke="#0c0e10" stroke-width="1.5"><rect x="270" y="${cy - 160}" width="24" height="58" rx="4"/><rect x="270" y="${cy + 102}" width="24" height="58" rx="4"/></g>
		<g class="vault-door">
			<circle cx="${cx}" cy="${cy}" r="${R}" fill="url(#vt-door)" stroke="#0c0e10" stroke-width="3"/>
			<circle cx="${cx}" cy="${cy}" r="${R - 27}" fill="none" stroke="#0c0e10" stroke-opacity=".7" stroke-width="2"/>
			<circle cx="${cx}" cy="${cy}" r="${R - 29}" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="1.5"/>
			${bolts}
			<circle cx="${cx}" cy="${cy}" r="${R - 78}" fill="url(#vt-plate)" stroke="#0c0e10" stroke-width="2"/>
			<g fill="url(#vt-steel)" stroke="#0c0e10" stroke-width="1.5">
				<rect x="${cx - 15}" y="${cy - R + 47}" width="30" height="${2 * R - 94}" rx="6" transform="rotate(45 ${cx} ${cy})"/><rect x="${cx - 15}" y="${cy - R + 47}" width="30" height="${2 * R - 94}" rx="6" transform="rotate(-45 ${cx} ${cy})"/>
			</g>
			<circle cx="${cx}" cy="${cy}" r="104" fill="url(#vt-door)" stroke="#0c0e10" stroke-width="2"/>
			<g class="vault-wheel" stroke="#dfe5ea" stroke-width="11" fill="none" stroke-linecap="round">
				<circle cx="${cx}" cy="${cy}" r="78"/>${spokes}
				<circle cx="${cx}" cy="${cy}" r="21" fill="url(#vt-brass)" stroke="#3a2a08" stroke-width="2"/>
			</g>
		</g>
	</svg>`;
}

/* ---------------------------------------------------------------- the Newscast: the corner box */

function liveBox() {
	return '<div class="dh-orn nc-live"><b>LIVE</b><span>SKYCAM <i>5</i></span><span class="mock-clock">21:47:08</span><em>12-24-88 · DOWNTOWN</em></div>';
}

/* ---------------------------------------------------------------- putting them on */

let busy = false;
function dress() {
	if (busy) return;
	busy = true;
	try {
				const stage = document.querySelector('#sfh-projection .sfh-stage[data-look]');
		const worn = stage?.dataset.look;
		const back = stage?.querySelector(':scope > .ornlayer');
		if (worn === 'visor' && back && !back.querySelector('.visor-aim')) back.insertAdjacentHTML('beforeend', aim());
		if (worn === 'vault' && back && !back.querySelector('.vault-art')) back.insertAdjacentHTML('beforeend', vaultArt());
		if (worn === 'newscast' && back && !back.querySelector('.nc-live')) back.insertAdjacentHTML('beforeend', liveBox());
		const fold = stage?.querySelector('.foldwrap > .ornlayer');
		if (worn === 'mainframe' && fold && !fold.querySelector('.mf-screen')) fold.insertAdjacentHTML('beforeend', monitor());

	} finally {
		busy = false;
	}
}
new MutationObserver(dress).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-sfh-look', 'data-look'] });
setInterval(() => {
	const t = new Date().toTimeString().slice(0, 8);
	for (const el of document.querySelectorAll('.mock-clock')) el.textContent = t;
}, 1000);

// the page opens wearing one of them (?look=, or the first), once the harness has finished setting itself up
const first = new URLSearchParams(location.search).get('look');
const worn = setInterval(() => {
	if (!globalThis.SFH) return;
	clearInterval(worn);
	const id = LOOKS[first] ? first : DEVICES[first] ? first : 'highrise';
	game.settings.set(null, 'device', id);
	const pick = document.getElementById('rigDevice');
	if (pick) pick.value = id;
}, 100);
