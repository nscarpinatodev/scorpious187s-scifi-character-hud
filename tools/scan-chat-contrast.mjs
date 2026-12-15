/*
 * Run-through of Pathfinder 2e's chat cards under a device or look, for text that cannot be read:
 * tools/harness-chat-pf2e.html, which is the sidebar's chat log with PF2e's own cards in it (attack
 * rolls at each degree of success, damage in every type with the buttons that apply it, a spell, an
 * action, a condition, an effect, saving throws, links and inline checks, a whisper, a blind roll,
 * damage taken) under Foundry's stylesheet, PF2e's from the local install, and the module's. The
 * log is read from top to bottom in the sidebar, then popped out into a window of its own, 300px wide.
 * The measuring is tools/contrast-kit.mjs, the same as tools/scan-contrast.mjs uses.
 *
 * Lists what falls under WCAG's 4.5:1 (3:1 for large text and for icons), worst first, the same text
 * in the same place once. Exits 1 if anything is under 3:1. If Foundry or PF2e is not installed here there is
 * nothing to measure against: it says so and exits 0.
 * What it cannot see: anything only shown on hover or focus, tooltips, pictures (an item's art, the
 * drawn icons on the double and triple damage buttons), a glyph stacked on another glyph (the plus
 * on the healing heart), and cards from modules.
 *
 *   node tools/scan-chat-contrast.mjs [device ...] [--dark] [--min 4.5] [--shots <folder>] [--json <file>] [--try <file.css>]
 *
 * --try lays a file of rules over the module's, to measure a change before it is made.
 *
 * With no device it scans every device and look a PF2e world can wear, and the ones on paper a
 * second time with their interface in the dark.
 */
import { createRequire } from 'module';
import { fileURLToPath, pathToFileURL } from 'url';
import fs from 'fs';
import path from 'path';
import { measureView, hex } from './contrast-kit.mjs';
import { DEVICES } from '../scripts/constants.mjs';

const require = createRequire('C:/Users/djsco/OneDrive/Documents/GitHub/mass-effect-sf2e-conversion/package.json');
const puppeteer = require('puppeteer-core');
const dir = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, '/');

/* ---- where Foundry and PF2e are, if they are here at all ---- */
export const FOUNDRY_CSS = 'C:/Program Files/Foundry Virtual Tabletop/resources/app/public/css/foundry2.css';
export const PF2E_CSS = path.join(process.env.SFH_FOUNDRY_DATA ?? path.join(process.env.LOCALAPPDATA ?? '', 'FoundryVTT/Data'), 'systems/pf2e/styles/pf2e.css');
export const missing = () => [[FOUNDRY_CSS, 'Foundry\'s stylesheet'], [PF2E_CSS, 'PF2e\'s stylesheet']].filter(([file]) => !fs.existsSync(file)).map(([file, what]) => `${what} (${file})`);
export const harnessUrl = (device = 'omni') => `file:///${dir}/harness-chat-pf2e.html?pf2e=${encodeURIComponent(pathToFileURL(PF2E_CSS).href)}&device=${device}`;
export const PAPER = ['journal', 'grove', 'chart', 'logbook'];
/** Every device and look a PF2e world can wear. */
export const wearable = () => Object.values(DEVICES).filter((d) => !d.system || d.system === 'pf2e').map((d) => d.id);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the half-damage button's heart is a gradient clipped to the glyph, which hiding the text does not hide:
// left in the photograph, the glyph would be measured against itself. Its color is the button's lettering.
const HALF_HEART = ' .damage-application button.half-damage > i { background-image: none !important; }';

/**
 * The chat log under one device, read from top to bottom, then popped out. Every piece measured,
 * each with the view it was on.
 */
export async function scanChat(browser, device, { dark = false, shotsTo = null, popout = true, height = 2600, tryCss = '' } = {}) {
	const found = [];
	const tag = `${device}${dark ? ' in the dark' : ''}`;
	const page = await browser.newPage();
	// a tall window, so the log is read in a few long views: the sidebar is as tall as the window
	await page.setViewport({ width: 1500, height, deviceScaleFactor: 1 });
	await page.goto(harnessUrl(device));
	await page.waitForFunction('globalThis.SFH?.ready');
	if (!(await page.evaluate('SFH.pf2e'))) { await page.close(); return null; }
	await page.evaluate((d, isDark) => { SFH.wear(d); SFH.dark(isDark); }, device, dark);
	// rules being tried out, laid over the module's own as if they were the last of them
	if (tryCss) await page.addStyleTag({ content: `@layer modules { ${tryCss} }` });
	// Foundry eases a faded control over a second: let it settle before looking
	await wait(1200);
	const readLog = async (rootSel, name) => {
		// whatever scrolls the log: the log itself or what holds it
		const steps = await page.evaluate((sel) => {
			const log = document.querySelector(`${sel} .chat-log`);
			let s = log;
			while (s && !(s.scrollHeight > s.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement;
			globalThis.__scroller = s ?? log;
			__scroller.style.scrollBehavior = 'auto';
			__scroller.scrollTop = 0;
			return Math.max(1, Math.ceil((__scroller.scrollHeight - __scroller.clientHeight) / Math.max(100, __scroller.clientHeight - 90)) + 1);
		}, rootSel);
		for (let i = 0; i < steps; i++) {
			await page.evaluate((k) => { __scroller.scrollTop = k * Math.max(100, __scroller.clientHeight - 90); }, i);
			await wait(120);
			const view = `${name} ${i + 1}`;
			const measured = await measureView(page, shotsTo ? path.join(shotsTo, `${tag} ${view}`.replace(/[^\w-]+/g, '-') + '.png') : null, HALF_HEART);
			for (const it of measured) found.push({ ...it, view });
		}
	};
	await readLog('#sidebar', 'sidebar');
	if (popout) {
		// the sidebar's own log is taken away, not hidden: a control that sets its own visibility would still be read
		await page.evaluate(() => { SFH.popout(); document.getElementById('sidebar').style.display = 'none'; });
		await wait(250);
		await readLog('.sidebar-popout', 'popout');
	}
	await page.close();
	return found;
}

/** The same words in the same place on many views are one finding: the worst of them. */
export function findings(found, min = 4.5) {
	const groups = new Map();
	for (const f of found) {
		// WCAG asks 3:1 of large text and of an icon that means something, 4.5:1 of the rest
		const need = f.large || f.kind === 'icon' ? Math.min(3, min) : min;
		if (f.ratio >= need || f.picture) continue;
		// the tab strip beside the chat and a popped-out window's title bar are the interface's, and
		// tools/scan-contrast.mjs reads those
		if (/sidebar-tabs|header\.window-header/.test(f.at)) continue;
		// a glyph stacked on another (the plus on the healing heart) is drawn on that glyph, which the
		// photograph has hidden with the rest of the text: tools/test-chat-pf2e.mjs holds it to the heart
		if (/fa-inverse/.test(f.text)) continue;
		// which window it is in does not make it another piece of text
		const at = f.at.replace(/^.*(li\.chat-message)/, '$1');
		const key = `${f.kind}|${f.text}|${at}`;
		const g = groups.get(key) ?? { ...f, at, on: [] };
		if (f.ratio < g.ratio) Object.assign(g, { ratio: f.ratio, fg: f.fg, bg: f.bg });
		g.on.push(f.view);
		groups.set(key, g);
	}
	return [...groups.values()].sort((a, b) => a.ratio - b.ratio);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	const argv = process.argv.slice(2);
	const take = (flag, hasValue) => {
		const at = argv.indexOf(flag);
		if (at < 0) return null;
		return hasValue ? argv.splice(at, 2)[1] : argv.splice(at, 1)[0];
	};
	const shotsTo = take('--shots', true);
	const jsonTo = take('--json', true);
	const tryFile = take('--try', true);
	const tryCss = tryFile ? fs.readFileSync(tryFile, 'utf8') : '';
	const min = Number(take('--min', true) ?? 4.5);
	const dark = !!take('--dark', false);
	const runs = argv.length ? argv.map((d) => [d, dark]) : [...wearable().map((d) => [d, false]), ...PAPER.map((d) => [d, true])];
	if (shotsTo) fs.mkdirSync(shotsTo, { recursive: true });

	const gone = missing();
	if (gone.length) {
		console.log(`SKIP: nothing to measure PF2e's chat against; not installed here: ${gone.join(', ')}`);
		process.exit(0);
	}

	const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--allow-file-access-from-files'] });
	let unreadable = 0;
	const all = {};
	for (const [device, isDark] of runs) {
		const tag = `${device}${isDark ? ' in the dark' : ''}`;
		const found = await scanChat(browser, device, { dark: isDark, shotsTo, tryCss });
		if (!found) { console.log(`SKIP ${tag}: PF2e's stylesheet did not load`); continue; }
		const list = findings(found, min);
		const bad = list.filter((g) => g.ratio < 3);
		unreadable += bad.length;
		all[tag] = { measured: found.length, unreadable: bad.length, weak: list.length - bad.length,
			list: list.map((g) => ({ ratio: Number(g.ratio.toFixed(2)), kind: g.kind, text: g.text, fg: hex(g.fg), bg: hex(g.bg), size: Math.round(g.size), at: g.at })) };
		console.log(`\n=== ${tag}: ${found.length} pieces measured, ${bad.length} unreadable (under 3:1), ${list.length - bad.length} weak (text under ${min}:1)`);
		for (const g of list) {
			const on = [...new Set(g.on)];
			console.log(`${g.ratio.toFixed(2)}  ${g.kind} "${g.text}"  ${hex(g.fg)} on ${hex(g.bg)}  ${Math.round(g.size)}px\n      at ${g.at}\n      on ${on.length > 4 ? `${on.slice(0, 4).join(', ')} … (${on.length})` : on.join(', ')}`);
		}
	}
	await browser.close();
	if (jsonTo) fs.writeFileSync(jsonTo, JSON.stringify(all, null, '\t'));
	const tags = Object.keys(all);
	console.log(`\n${tags.length} scanned: ${tags.reduce((n, t) => n + all[t].unreadable, 0)} unreadable, ${tags.reduce((n, t) => n + all[t].weak, 0)} weak in all`);
	process.exit(unreadable ? 1 : 0);
}
