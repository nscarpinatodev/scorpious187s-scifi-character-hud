/*
 * Run-through of the interface under a device or look, for text that cannot be read: every tab of
 * the sidebar and a tab popped out of it (tools/harness-sidebar.html), and the game view with its
 * controls, players, scene list, chat, turn order, macro bar and the projection on each of its
 * tabs (tools/harness-device.html). Every piece of text, every icon drawn as a glyph and every
 * field is measured against what is really behind it: the page is photographed with its text
 * hidden, and the color under each piece is read from the photograph, so paper grain, gradients,
 * see-through panels and the map behind them all count. The text's own color is its computed one,
 * thinned by any opacity above it. The measuring itself is tools/contrast-kit.mjs.
 *
 * Lists what falls under WCAG's 4.5:1 (3:1 for large text), worst first, the same text in the same
 * place on many views once. Exits 1 if anything is under 3:1, which nobody can read. Lettering over
 * a picture (a pack's banner, a token's art) is listed apart and not counted: its shadow and the
 * picture's own darks carry it, and a ratio against the picture's middle color says little.
 * What it cannot see: anything only shown on hover or focus, and anything the harnesses do not
 * stand in for (tooltips, menus, the scene bar, the carousel). Pathfinder 2e's chat cards have a
 * scan of their own, tools/scan-chat-contrast.mjs; other systems' cards have none.
 *
 *   node tools/scan-contrast.mjs [device ...] [--dark] [--min 4.5] [--shots <folder>]
 *
 * With no device it scans the Journal as it comes: on paper.
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import fs from 'fs';
import path from 'path';
import { measureView, hex } from './contrast-kit.mjs';

const require = createRequire('C:/Users/djsco/OneDrive/Documents/GitHub/mass-effect-sf2e-conversion/package.json');
const puppeteer = require('puppeteer-core');
const dir = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, '/');

const argv = process.argv.slice(2);
const take = (flag, hasValue) => {
	const at = argv.indexOf(flag);
	if (at < 0) return null;
	return hasValue ? argv.splice(at, 2)[1] : argv.splice(at, 1)[0];
};
const shotsTo = take('--shots', true);
const min = Number(take('--min', true) ?? 4.5);
const dark = !!take('--dark', false);
const devices = argv.length ? argv : ['journal'];
if (shotsTo) fs.mkdirSync(shotsTo, { recursive: true });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--allow-file-access-from-files'] });
let unreadable = 0;

async function scanView(page, view, found) {
	const measured = await measureView(page, shotsTo ? path.join(shotsTo, `${view.replace(/[^\w-]+/g, '-')}.png`) : null);
	for (const it of measured) found.push({ ...it, view });
}

for (const device of devices) {
	const found = [];
	const tag = `${device}${dark ? ' in the dark' : ''}`;

	/* the sidebar, every tab, and one popped out */
	{
		const page = await browser.newPage();
		await page.setViewport({ width: 1500, height: 1000, deviceScaleFactor: 1 });
		await page.goto(`file:///${dir}/harness-sidebar.html`);
		await page.waitForFunction('globalThis.SFH?.ready');
		await page.evaluate((d, isDark) => { SFH.wear(d); SFH.dark(isDark); }, device, dark);
		// Foundry eases a faded control over a second: let it settle before looking
		await wait(1300);
		const tabs = await page.evaluate(() => [...document.querySelectorAll('#sidebar-content > .tab')].map((t) => t.dataset.tab));
		for (const tab of tabs) {
			await page.evaluate((t) => SFH.show(t), tab);
			await wait(250);
			await scanView(page, `${tag} sidebar ${tab}`, found);
		}
		for (const tab of tabs.filter((t) => t !== 'chat').slice(0, 2)) {
			await page.evaluate((t) => { document.querySelectorAll('.sidebar-popout').forEach((w) => w.remove()); SFH.popout(t); }, tab);
			await wait(250);
			await scanView(page, `${tag} popout ${tab}`, found);
		}
		await page.close();
	}

	/* the game view: the interface, then the projection on each of its tabs */
	{
		const page = await browser.newPage();
		await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1 });
		await page.goto(`file:///${dir}/harness-device.html`);
		await wait(900);
		await page.evaluate(async (d, isDark) => {
			SFH.store.sequences = false;
			await game.settings.set(null, 'device', d);
			document.body.dataset.sfhDark = isDark ? 'on' : 'off';
		}, device, dark);
		await wait(1300);
		const tabs = await page.evaluate(() => [...document.querySelectorAll('#sidebar-content > .tab')].map((t) => t.dataset.tab));
		for (const tab of tabs) {
			await page.evaluate((t) => {
				for (const el of document.querySelectorAll('#sidebar-content > .tab')) el.classList.toggle('active', el.dataset.tab === t);
				for (const b of document.querySelectorAll('#sidebar-tabs [data-action="tab"]')) b.setAttribute('aria-pressed', String(b.dataset.tab === t));
			}, tab);
			await wait(250);
			await scanView(page, `${tag} game ${tab}`, found);
		}
		await page.evaluate(async () => {
			SFH.DeviceChrome.setPower(true, { silent: true });
			await new Promise((r) => setTimeout(r, 100));
			await SFH.Projection.open();
		});
		await wait(400);
		const sheetTabs = await page.evaluate(() => [...document.querySelectorAll('#sfh-projection .sfh-stage [data-act="tab"]')].map((t) => t.dataset.k));
		for (const t of sheetTabs) {
			await page.evaluate((k) => document.querySelector(`#sfh-projection .sfh-stage [data-act="tab"][data-k="${k}"]`).click(), t);
			await wait(200);
			await scanView(page, `${tag} projection ${t}`, found);
		}
		await page.close();
	}

	// the same words in the same place on many views are one finding
	const groups = new Map();
	const pictures = new Set();
	for (const f of found) {
		const need = f.large ? Math.min(3, min) : min;
		if (f.ratio >= need) continue;
		if (f.picture) { pictures.add(`${f.text} (${f.ratio.toFixed(1)})`); continue; }
		const key = `${f.kind}|${f.text}|${f.at}`;
		const g = groups.get(key) ?? { ...f, on: [] };
		if (f.ratio < g.ratio) Object.assign(g, { ratio: f.ratio, fg: f.fg, bg: f.bg });
		g.on.push(f.view.replace(`${tag} `, ''));
		groups.set(key, g);
	}
	const list = [...groups.values()].sort((a, b) => a.ratio - b.ratio);
	const bad = list.filter((g) => g.ratio < 3);
	unreadable += bad.length;
	console.log(`\n=== ${tag}: ${found.length} pieces measured, ${bad.length} unreadable (under 3:1), ${list.length - bad.length} weak (under ${min}:1)`);
	if (pictures.size) console.log(`over a picture, to be judged by eye: ${[...pictures].join(', ')}`);
	for (const g of list) {
		const on = [...new Set(g.on)];
		console.log(`${g.ratio.toFixed(2)}  ${g.kind} "${g.text}"  ${hex(g.fg)} on ${hex(g.bg)}  ${Math.round(g.size)}px\n      at ${g.at}\n      on ${on.length > 5 ? `${on.slice(0, 5).join(', ')} … (${on.length})` : on.join(', ')}`);
	}
}
await browser.close();
process.exit(unreadable ? 1 : 0);
