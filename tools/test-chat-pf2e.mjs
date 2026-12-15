/*
 * Pathfinder 2e's chat cards under the devices (tools/harness-chat-pf2e.html: PF2e's own markup
 * under Foundry's stylesheet, PF2e's from the local install, and the module's):
 *  - what PF2e inks for parchment can be read on the device's cards: the four degrees of success,
 *    a raised and a lowered DC, every type of damage and its icon, a note for the GM alone, a
 *    modifier's tag, a table, and the ordinary text, links and buttons around them. On dark
 *    devices, on a look with a light panel, and on the Journal on paper and in the dark;
 *  - the four degrees of success are still four colors, and the types of damage still differ;
 *  - chat is set a step larger than Foundry's, by one number, and nothing overruns the sidebar's
 *    300px for it, in the sidebar or popped out;
 *  - with the device's chat colors switched off, the colors and the sizes are PF2e's own.
 * Measured as tools/scan-chat-contrast.mjs measures: against what is really behind each piece.
 * If Foundry or PF2e is not installed here there is nothing to test against: it says so and passes.
 */
import { createRequire } from 'module';
import { missing, harnessUrl, scanChat } from './scan-chat-contrast.mjs';

// puppeteer lives in the sibling conversion repo; this tool is dev-only
const require = createRequire('C:/Users/djsco/OneDrive/Documents/GitHub/mass-effect-sf2e-conversion/package.json');
const puppeteer = require('puppeteer-core');

const gone = missing();
if (gone.length) {
	console.log(`SKIP: PF2e's chat cannot be tested here; not installed: ${gone.join(', ')}`);
	console.log('PASS: 0 checks (skipped)');
	process.exit(0);
}

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });

const browser = await puppeteer.launch({
	executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
	args: ['--allow-file-access-from-files'],
});

/* ---- what has to be read, and where it is in a message ---- */
const TYPES = ['acid', 'bleed', 'bludgeoning', 'piercing', 'slashing', 'chaotic', 'cold', 'electricity', 'evil', 'fire', 'force', 'good', 'lawful', 'mental', 'poison', 'sonic', 'spirit', 'vitality', 'void'];
const inDegree = (f) => /degree-of-success/.test(f.at);
const PROBES = {
	'a critical success': (f) => inDegree(f) && /^Critical (Hit|Success)$/.test(f.text),
	'a success': (f) => inDegree(f) && /^(Hit|Success)$/.test(f.text),
	'a failure': (f) => inDegree(f) && /^(Miss|Failure)$/.test(f.text),
	'a critical failure': (f) => inDegree(f) && /^Critical (Miss|Failure)$/.test(f.text),
	'a raised DC': (f) => /span\.adjusted\.increased$/.test(f.at),
	'a lowered DC': (f) => /span\.adjusted\.decreased$/.test(f.at),
	'the heading of a part of the damage': (f) => f.kind === 'text' && /section\.tooltip-part\.damage\.instance > header$/.test(f.at),
	'a note for the GM alone': (f) => f.text === 'GM: the wire is a decoy.',
	'a modifier only the GM sees': (f) => f.text === 'Off-Guard +2',
	'a DC only the GM sees': (f) => f.text === 'DC 21',
	'a modifier\'s tag': (f) => f.text === 'Strength +4',
	'a table': (f) => f.text === 'Alarm',
	'a table\'s heading': (f) => f.text === 'Ward',
	'a card\'s text': (f) => /^A made-up condition\./.test(f.text),
	'a card\'s heading': (f) => f.text === 'Frightened 2',
	'a card\'s footer': (f) => f.text === 'Range 120 feet',
	'a card\'s button': (f) => f.text === 'Strike +13',
	'a damage button': (f) => f.text === 'Critical' && /message-buttons/.test(f.at),
	'the label under an apply button': (f) => f.text === 'Double',
	'damage taken': (f) => /^takes 39 damage/.test(f.text),
	'effect applied': (f) => /^Effect applied/.test(f.text),
	'a roll\'s note': (f) => /^A made-up note about the blade/.test(f.text),
	'the target and its DC': (f) => /^Target: Goblin Warrior/.test(f.text),
	'the result line': (f) => /^Result:/.test(f.text),
	'the sender': (f) => f.text === 'Merisiel',
	'the user': (f) => f.text === 'Dana',
	'the time': (f) => f.text === '2m ago',
	'who a whisper is to': (f) => f.text === 'To: Dana',
	'a link to an item': (f) => f.text === 'Smoldering',
	'the box that asks for a check': (f) => f.text === 'Reflex' && /inline-check/.test(f.at),
	'an inline roll': (f) => f.text === '2d6 + 4',
	'a formula': (f) => f.text === '1d20 + 13',
	'a total': (f) => f.text === '29',
};
for (const t of TYPES) PROBES[`${t} damage`] = (f) => f.kind === 'text' && new RegExp(`span\\.${t}\\.damage\\.instance$`).test(f.at);
const ICONS = {
	'the mark on the damage button that fits the roll': (f) => /span\.cue > i$/.test(f.at),
	'the icons on the apply buttons': (f) => /section\.damage-application > button/.test(f.at),
};
for (const t of TYPES) ICONS[`${t} damage's icon`] = (f) => f.kind === 'icon' && new RegExp(`span\\.${t}\\.damage\\.instance > i`).test(f.at);

/* ---- read on dark devices, on a light look, and on the Journal on paper and in the dark ---- */
const RUNS = [['omni', false], ['tron', false], ['retro', false], ['vambrace', false], ['crystal', false], ['journal', false], ['journal', true]];
for (const [device, dark] of RUNS) {
	const tag = `${device}${dark ? ' in the dark' : ''}`;
	const found = await scanChat(browser, device, { dark, popout: false, height: 4200 });
	if (!found) { check(`${tag}: PF2e's stylesheet loaded`, false); continue; }
	// the chat's own controls, the tab strip and the box you type in are the sidebar's (tools/test-sidebar.mjs);
	// a glyph stacked on another (the plus on the healing heart) is held to that glyph further down
	const inMessage = found.filter((f) => !/chat-form|chat-controls|message-modes|sidebar-tabs|window-header|chat-input|prose-mirror/.test(f.at) && !/fa-inverse/.test(f.text) && !f.picture);
	for (const [name, is] of Object.entries(PROBES)) {
		const hits = inMessage.filter(is);
		const worst = hits.reduce((w, f) => (f.ratio < w.ratio ? f : w), { ratio: Infinity });
		check(`${tag}: ${name} is there to read`, hits.length, name);
		if (hits.length) check(`${tag}: ${name} reads at 4.5:1`, worst.ratio >= 4.5, `${worst.ratio.toFixed(2)} "${worst.text}" at ${worst.at}`);
	}
	for (const [name, is] of Object.entries(ICONS)) {
		const hits = inMessage.filter((f) => f.kind === 'icon' && is(f));
		const worst = hits.reduce((w, f) => (f.ratio < w.ratio ? f : w), { ratio: Infinity });
		check(`${tag}: ${name} is there to see`, hits.length, name);
		if (hits.length) check(`${tag}: ${name} shows at 3:1`, worst.ratio >= 3, `${worst.ratio.toFixed(2)} "${worst.text}" at ${worst.at}`);
	}
	// and nothing else in a message is lost: under 3:1 nobody can read it. Foundry's die faces are
	// pictures with the number on them, turned red or green by a filter the measuring cannot follow.
	const lost = inMessage.filter((f) => f.ratio < 3 && !/li\.roll\.die/.test(f.at)).map((f) => `${f.ratio.toFixed(2)} "${f.text}" at ${f.at}`);
	check(`${tag}: nothing in a message is under 3:1`, !lost.length, [...new Set(lost)].slice(0, 6));
}

/* ---- the colors still mean what they meant, the type is larger, the sidebar still holds it, and off is off ---- */
const page = await browser.newPage();
await page.setViewport({ width: 1500, height: 1000 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(harnessUrl('omni'));
await page.waitForFunction('globalThis.SFH?.ready');
// Foundry eases its buttons from one state to the next: read at once, a size or a color is still on its way
await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });

const inPage = await page.evaluate(async (TYPES) => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: typeof detail === 'string' ? detail : JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const log = document.getElementById('log');
	const one = (sel, root = log) => root.querySelector(sel);
	const px = (el, prop = 'fontSize') => parseFloat(getComputedStyle(el)[prop]);

	// any CSS color as the browser paints it, and how far apart two are (0..441 across sRGB)
	const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
	const rgb = (css) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = css; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
	const apart = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
	const hueOf = (css) => { const [r, g, b] = rgb(css).map((v) => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (!d) return null;
		return (60 * (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) + 360) % 360; };
	const hueGap = (a, b) => { const d = Math.abs(a - b); return Math.min(d, 360 - d); };

	const SIZED = { 'a card\'s text': '.card-content p', 'the user': '.message-header .user', 'the time': '.message-metadata', 'the flavor': '.flavor-text', 'a trait\'s tag': '.tags .tag', 'a modifier\'s tag': '.tag.tag_transparent',
		'a formula': '.dice-formula', 'a damage button': '.message-buttons button', 'a card\'s button': '.card-buttons button', 'a card\'s heading': '.card-header h3', 'a card\'s footer': '.chat-card footer span',
		'a link': 'a.content-link', 'damage taken': '.statements', 'who a whisper is to': '.whisper-to', 'a roll\'s note': '.roll-note', 'the label under an apply button': '.damage-application .label' };
	const sizes = () => Object.fromEntries(Object.entries(SIZED).map(([k, s]) => [k, px(one(s))]));

	/* PF2e's own, with no device at all: what "off" has to be */
	delete document.body.dataset.sfhDevice;
	delete document.body.dataset.sfhLook;
	await wait(50);
	const stock = { sizes: sizes(), sender: px(one('.message-sender')), box: px(document.getElementById('chat-message')),
		success: getComputedStyle(one('.degree-of-success .success')).color, fire: getComputedStyle(one('.damage.color.fire')).color,
		gm: getComputedStyle(one('p [data-visibility="gm"]')).backgroundColor };
	check('PF2e\'s own success is the blue it is known for, in this harness', stock.success === 'rgb(0, 0, 255)', stock.success);

	for (const device of ['omni', 'retro', 'crystal', 'journal']) {
		SFH.wear(device);
		SFH.dark(false);
		SFH.chat(true);
		await wait(80);

		/* a step larger, by one number */
		const scale = parseFloat(getComputedStyle(document.body).getPropertyValue('--sfh-chat-type'));
		check(`${device}: the chat's type is a step larger, 8% to 12%`, scale >= 1.08 && scale <= 1.12, scale);
		const now = sizes();
		const off = Object.entries(now).filter(([k, v]) => Math.abs(v / stock.sizes[k] - scale) > 0.02).map(([k, v]) => `${k}: ${stock.sizes[k]} -> ${v}`);
		check(`${device}: every part of a message is larger by it`, !off.length, off);
		check(`${device}: the sender's name is larger`, px(one('.message-sender')) >= stock.sender * scale - 0.3, [stock.sender, px(one('.message-sender'))]);
		check(`${device}: the box you type in is larger`, Math.abs(px(document.getElementById('chat-message')) / stock.box - scale) < 0.02, [stock.box, px(document.getElementById('chat-message'))]);
		check(`${device}: no chat text is under 10px, but PF2e's label under an apply button, which was 9`, Object.entries(now).every(([k, v]) => v >= (k === 'the label under an apply button' ? 9.8 : 10.9)), now);

		/* the plus on the healing heart is cut out of the heart, so it has to differ from the heart */
		const heart = getComputedStyle(one('.apply-healing .fa-heart'), '::before').color, plus = getComputedStyle(one('.apply-healing .fa-plus'), '::before').color;
		const lum = (css) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const [r, g, b] = rgb(css); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
		const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
		check(`${device}: the plus on the healing heart shows on the heart at 3:1`, ratio(heart, plus) >= 3, [heart, plus, ratio(heart, plus).toFixed(2)]);

		/* the colors still mean what they meant */
		const deg = Object.fromEntries(['criticalSuccess', 'success', 'failure', 'criticalFailure'].map((k) => [k, getComputedStyle(one(`.degree-of-success .${k}`)).color]));
		const pairs = Object.keys(deg).flatMap((a, i) => Object.keys(deg).slice(i + 1).map((b) => [a, b, Math.round(apart(deg[a], deg[b]))]));
		check(`${device}: the four degrees of success are four colors`, pairs.every(([, , d]) => d >= 40), pairs);
		const h = Object.fromEntries(Object.entries(deg).map(([k, c]) => [k, hueOf(c)]));
		check(`${device}: a critical success is green, a success blue, a failure orange, a critical failure red`,
			hueGap(h.criticalSuccess, 120) < 35 && hueGap(h.success, 235) < 35 && hueGap(h.failure, 25) < 25 && hueGap(h.criticalFailure, 355) < 20, h);
		const ink = Object.fromEntries(TYPES.map((t) => [t, getComputedStyle(one(`.dice-formula .damage.color.${t}`)).color]));
		const unlike = (list, by) => list.flatMap((a, i) => list.slice(i + 1).map((b) => [a, b, Math.round(apart(ink[a], ink[b]))])).filter(([, , d]) => d < by);
		check(`${device}: fire is not cold is not acid is not electricity is not void`, !unlike(['fire', 'cold', 'acid', 'electricity', 'void', 'chaotic'], 30).length, unlike(['fire', 'cold', 'acid', 'electricity', 'void', 'chaotic'], 30));
		// PF2e's own near neighbors (fire and bleed, cold and mental, evil and force) stay apart as far as it had them, give or take
		const types = [...new Set(TYPES.map((t) => (['bludgeoning', 'piercing', 'slashing'].includes(t) ? 'slashing' : t)))];
		check(`${device}: no two types of damage are the same color`, !unlike(types, 10).length, unlike(types, 10));
		check(`${device}: a type of damage keeps its hue`, hueGap(hueOf(ink.fire), 20) < 30 && hueGap(hueOf(ink.cold), 245) < 35 && hueGap(hueOf(ink.acid), 120) < 35, [ink.fire, ink.cold, ink.acid]);
		check(`${device}: the three physical types are one color`, ink.bludgeoning === ink.piercing && ink.piercing === ink.slashing, [ink.bludgeoning, ink.piercing, ink.slashing]);

		/* nothing overruns the sidebar's 300px, in the sidebar or popped out */
		for (const where of ['sidebar', 'popped out']) {
			const root = where === 'sidebar' ? document.getElementById('sidebar') : SFH.popout();
			await wait(60);
			const list = root.querySelector('.chat-log');
			check(`${device}, ${where}: the log does not scroll sideways`, list.scrollWidth <= list.clientWidth + 1, [list.scrollWidth, list.clientWidth]);
			const over = [];
			for (const li of list.querySelectorAll('.chat-message')) {
				const edge = li.getBoundingClientRect();
				for (const el of li.querySelectorAll('*')) {
					if (!el.checkVisibility() || el.closest('.dice-tooltip:not(.expanded .dice-tooltip)')) continue;
					const r = el.getBoundingClientRect();
					if (r.width && (r.right > edge.right + 0.5 || r.left < edge.left - 0.5)) over.push(`${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 24)}" ${Math.round(r.right - edge.right)}px`);
				}
			}
			check(`${device}, ${where}: nothing in a message runs past its card`, !over.length, over.slice(0, 5));
			const cut = [...list.querySelectorAll('button, .tag, .message-sender, .whisper-to, footer span')].filter((el) => el.checkVisibility() && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 2))
				.map((el) => `${el.tagName.toLowerCase()}.${el.className} "${el.textContent.trim().slice(0, 24)}" ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
			check(`${device}, ${where}: no button, tag or name is cut short`, !cut.length, cut.slice(0, 5));
			const rows = [...list.querySelectorAll('.target-dc-result')].filter((el) => {
				const [a, b] = [el.querySelector('.target-dc'), el.querySelector('.result')].map((x) => x.getBoundingClientRect());
				return b.top < a.bottom - 0.5;
			});
			check(`${device}, ${where}: the target line and the result line do not touch`, !rows.length, rows.length);
			document.querySelector('.sidebar-popout')?.remove();
		}
		check(`${device}: the sidebar is still 300px of chat`, Math.abs(document.getElementById('chat').getBoundingClientRect().width - 300) <= 24, document.getElementById('chat').getBoundingClientRect().width);

		/* the device's chat colors switched off: PF2e's own colors, Foundry's own sizes */
		SFH.chat(false);
		await wait(60);
		check(`${device}, chat colors off: a success is PF2e's blue`, getComputedStyle(one('.degree-of-success .success')).color === stock.success, getComputedStyle(one('.degree-of-success .success')).color);
		check(`${device}, chat colors off: fire is PF2e's own`, getComputedStyle(one('.damage.color.fire')).color === stock.fire, getComputedStyle(one('.damage.color.fire')).color);
		check(`${device}, chat colors off: a note for the GM is on PF2e's own ground`, getComputedStyle(one('p [data-visibility="gm"]')).backgroundColor === stock.gm, getComputedStyle(one('p [data-visibility="gm"]')).backgroundColor);
		const offNow = sizes();
		check(`${device}, chat colors off: a message is the size Foundry and PF2e set`, Object.keys(offNow).every((k) => offNow[k] === stock.sizes[k]), offNow);
		SFH.chat(true);
	}

	/* the way a light ink or a dark one is chosen: from the panel, with no look named */
	SFH.wear('omni');
	await wait(50);
	const pole = () => { const d = document.createElement('i'); d.style.color = 'var(--sfh-chat-pole)'; log.append(d); const c = getComputedStyle(d).color; d.remove(); return rgb(c); };
	check('on a dark panel the inks are mixed toward white', pole().every((v) => v > 250), pole());
	document.body.style.setProperty('--sfh-panel', 'rgb(240 236 220 / 95%)');
	await wait(50);
	check('on a light panel, whatever look it is, toward black', pole().every((v) => v < 5), pole());
	document.body.style.removeProperty('--sfh-panel');
	return out;
}, TYPES);
results.push(...inPage);

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
