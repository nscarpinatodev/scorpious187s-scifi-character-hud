/*
 * A redraw keeps everything where it was scrolled to.
 *
 * The projection is redrawn whole whenever the character changes, and anything can change it:
 * a roll, the GM, a condition gained from someone's aura as they walk past. The main panel kept
 * its place through that; the lists in the panels to either side (the conditions and effects)
 * went back to the top each time. Everything scrolled keeps its place now, on every device,
 * through a redraw and through a change of tab, and a tab's own body still starts at its top
 * when it is another tab's.
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

// puppeteer lives in the sibling conversion repo; this tool is dev-only
const require = createRequire('C:/Users/djsco/OneDrive/Documents/GitHub/mass-effect-sf2e-conversion/package.json');
const puppeteer = require('puppeteer-core');
const dir = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, '/');

const browser = await puppeteer.launch({
	executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe',
	args: ['--allow-file-access-from-files'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 900 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`file:///${dir}/harness-device.html`);
await new Promise((r) => setTimeout(r, 1200));

const results = await page.evaluate(async () => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { DeviceChrome: hud, Projection, store } = SFH;
	store.sequences = false;
	store.journalTurn = false;
	const stage = () => document.querySelector('#sfh-projection .sfh-stage');
	const name = (el) => `${el.closest('[data-slot]')?.dataset.slot ?? '?'}:${[...el.classList].slice(0, 3).join('.')}`;
	// everything in the projection that can be scrolled
	const scrollers = () => [...stage().querySelectorAll('.foldwrap *')].filter((el) => el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY));
	const tabBtn = (k) => stage().querySelector(`.navb[data-act="tab"][data-k="${k}"]`);
	const lost = (before) => {
		const now = new Map(scrollers().map((el) => [name(el), el.scrollTop]));
		return before.filter(([n, top]) => (now.get(n) ?? 0) < top - 1).map(([n, top]) => `${n} was ${top}, now ${now.get(n) ?? 'gone'}`);
	};

	for (const device of ['omni', 'wrist', 'journal', 'vambrace', 'highrise']) {
		await game.settings.set(null, 'device', device);
		await wait(250);
		hud.setPower(true, { silent: true });
		await wait(500);
		const tabs = [...stage().querySelectorAll('.navb[data-act="tab"]')].map((b) => b.dataset.k);
		// the Journal has its side panels on its first spread only
		const tab = device === 'journal' ? tabs[0] : tabs.find((k) => k === 'feats') ?? tabs[1];
		tabBtn(tab).click();
		await wait(300);
		const down = () => scrollers().map((el) => { el.scrollTop = 1e6; return [name(el), el.scrollTop]; }).filter(([, top]) => top > 0);
		const before = down();
		const side = before.filter(([n]) => !n.startsWith('projection:'));
		check(`${device}: there is a list beside the main panel to scroll`, side.length > 0, before.map(([n]) => n));

		Projection.render();
		await wait(350);
		check(`${device}: a redraw leaves everything where it was scrolled to`, lost(before).length === 0, lost(before));

		// the way a change to the character comes in
		Projection.refreshFor(Projection.actor());
		Projection.refreshFor(Projection.actor());
		await wait(350);
		check(`${device}: and so do two in a row, as a change to the character brings`, lost(before).length === 0, lost(before));

		if (device !== 'journal') {
			const other = tabs.find((k) => k !== tab && k !== tabs[0]);
			tabBtn(other).click();
			await wait(350);
			check(`${device}: the lists to the side keep their place on another tab`, lost(side).length === 0, lost(side));
			const body = stage().querySelector('.proj-b');
			check(`${device}: and the other tab starts at its own top`, body.scrollTop === 0, body.scrollTop);
		}
		hud.setPower(false, { silent: true });
		await wait(200);
	}
	return out;
});

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
