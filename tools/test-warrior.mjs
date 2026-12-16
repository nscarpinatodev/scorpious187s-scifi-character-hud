/*
 * The Warrior's two sheets, each a device of its own: the Raised Shield and the War Banner. Run on
 * the real projection in the harness, on the stand-in Pathfinder character (eight tabs and the Mass
 * Effect dossier), then on an Outgunned Hero, who has no level and other vitals.
 *
 * Checks that each is a fantasy device in the Warrior group with its own board, layout and art;
 * that its backdrop is drawn; that there is a tab for each of the character's, in one row under
 * the name, each named and none cut short; that pressing one shows it; that the panels carry their
 * names; that no panel stands on another or leaves the board, with or without the dossier; that
 * nothing overruns on any tab; that the buckle or seal is the switch and no button is added to the
 * macro bar; that nothing is projected; that on the banner the writing is black on the cloth at
 * WCAG's 4.5:1 or better; that each is raised and lowered with its own sequence; and that at several
 * sizes of window nothing drawn behind the panels is off the top of the screen or wider than the board.
 * Screenshots for looking at are written to a folder if one is given.
 */
import { createRequire } from 'module';
import { fileURLToPath } from 'url';
import path from 'path';

// puppeteer lives in the sibling conversion repo; this tool is dev-only
const require = createRequire('C:/Users/djsco/OneDrive/Documents/GitHub/mass-effect-sf2e-conversion/package.json');
const puppeteer = require('puppeteer-core');
const dir = path.dirname(fileURLToPath(import.meta.url)).replace(/\\/g, '/');
const shotsTo = process.argv[2];

const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--allow-file-access-from-files'] });
const errors = [];
const results = [];

/* The checks, run inside the page for one device. */
const inPage = async (who, id, full) => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name: `${who}, ${id}: ${name}`, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { DeviceChrome: hud, Projection, store } = SFH;
	const { DEVICES, GROUPS, SEQ_LONG, seqMs } = await import('../scripts/constants.mjs');
	const { BOARD, WARRIOR, layout, captions } = await import('../scripts/projection/layout.mjs');
	const { currentDevice, currentLook } = await import('../scripts/settings.mjs');
	store.sequences = false;
	const stage = () => document.querySelector('#sfh-projection .sfh-stage');
	const press = async (el) => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await wait(120); };
	const def = DEVICES[id];

	check('a device of its own, under Fantasy, in the Warrior group', def && !def.base && def.genre === 'fantasy' && def.group === 'warrior' && GROUPS.warrior && WARRIOR.has(id) && BOARD[id]);
	check('raised by its own sequence, of its own length', def.sequence === 'raise' && seqMs('on', id) === SEQ_LONG.raise.on && seqMs('off', id) === SEQ_LONG.raise.off, [seqMs('on', id), seqMs('off', id)]);
	check('its name and hint are in the language file', game.i18n.localize(def.label) !== def.label && game.i18n.localize(def.hint) !== def.hint);

	if (hud.power) hud.setPower(false, { silent: true });
	await game.settings.set(null, 'device', id);
	await wait(300);
	hud.setPower(true, { silent: true });
	await wait(500);
	const st = stage();
	check('the projection wears it, and no look', currentDevice() === id && currentLook() === null && st?.dataset.device === id && !st.dataset.look && document.body.dataset.sfhDevice === id && !document.body.dataset.sfhLook);
	const back = st.querySelector(`.ornlayer .wr-back.wr-${id}back`);
	check('its backdrop is drawn behind the panels', back && back.getBoundingClientRect().width > st.getBoundingClientRect().width * 0.95 && getComputedStyle(back).pointerEvents === 'none');
	const art = document.querySelector('#sfh-device svg.sfh-art');
	check('its own art at the foot of the screen, with a plate and a switch', art?.dataset.art === def.art && art.querySelector('#sfh-arm') && art.querySelector('#sfh-band[role="button"]'), art?.dataset.art);
	check('the switch is on the art: no button is added to the macro bar', def.switch === 'band' && !document.querySelector('#sfh-power:not([hidden])'));
	check('nothing is projected: there is no beam', (() => { const b = document.getElementById('sfh-beam'); return !b || getComputedStyle(b).display === 'none'; })());
	check('the interface around it is in its colors and faces', getComputedStyle(document.body).getPropertyValue('--sfh-hot').trim() !== '' && /Alegreya/.test(getComputedStyle(document.body).getPropertyValue('--sfh-face')));

	/* ---- the tabs ---- */
	const row = st.querySelector('.wr-tabs');
	const tabs = [...st.querySelectorAll('.wr-tabs .wr-tab')];
	const names = tabs.map((b) => b.getAttribute('aria-label'));
	check('there is a tab for each of the character\'s', tabs.length >= 4 && tabs.length === st.querySelectorAll('.navb').length, names);
	check('in one row under the name', (() => {
		const tops = tabs.map((b) => Math.round(b.getBoundingClientRect().top));
		const lefts = tabs.map((b) => b.getBoundingClientRect().left);
		return new Set(tops).size === 1 && lefts.every((x, i) => i === 0 || x > lefts[i - 1]) && row.getBoundingClientRect().top >= st.querySelector('[data-slot="identity"]').getBoundingClientRect().bottom - 1;
	})());
	check('each is named and none is cut short', tabs.every((b) => { const n = b.querySelector('span'); return n && n.textContent === b.getAttribute('aria-label') && n.scrollWidth <= n.clientWidth + 1; }),
		tabs.filter((b) => { const n = b.querySelector('span'); return !n || n.scrollWidth > n.clientWidth + 1; }).map((b) => b.getAttribute('aria-label')));
	check('the first is the one chosen', tabs[0].classList.contains('on') && tabs[0].getAttribute('aria-current') === 'true' && tabs.filter((b) => b.classList.contains('on')).length === 1);
	await press(tabs[2]);
	const now = [...stage().querySelectorAll('.wr-tab')];
	check('pressing one shows its tab', now[2].classList.contains('on') && !now[0].classList.contains('on') && stage().querySelector('.proj-t').textContent === names[2], stage().querySelector('.proj-t').textContent);
	await press(now[0]);

	/* ---- the name bar and the panels ---- */
	const ident = stage().querySelector('[data-slot="identity"]');
	check('the name stands at the head of the sheet', ident.querySelector('.wr-who .nm')?.textContent.length > 0 && ident.querySelector('.wr-who .nm').scrollWidth <= ident.querySelector('.wr-who .nm').clientWidth + 1
		&& ident.querySelector('[data-act="settings"]') && ident.querySelector('[data-act="sheet"]'));
	check('nothing in the name bar is pushed out of it', [...ident.children].every((el) => { const r = el.getBoundingClientRect(); const b = ident.getBoundingClientRect(); return !r.width || (r.left >= b.left - 1 && r.right <= b.right + 1); }),
		[...ident.children].map((el) => el.className));
	const caps = Object.fromEntries([...stage().querySelectorAll('[data-slot] > .cap')].map((el) => [el.parentElement.dataset.slot, el.textContent]));
	const want = captions(id, { tabs: [] });
	check('the panels carry their names', caps.vitals === want.vitals && caps.readout === want.readout && !!caps.effects, caps);
	check('the defenses are one strip under the sheet', (() => {
		const d = stage().querySelector('[data-slot="defenses"]').getBoundingClientRect();
		const p = stage().querySelector('[data-slot="projection"]').getBoundingClientRect();
		const cells = [...stage().querySelectorAll('[data-slot="defenses"] .cell')];
		return d.top >= p.bottom - 1 && Math.abs(d.left - p.left) < 2 && cells.length > 1 && new Set(cells.map((c) => Math.round(c.getBoundingClientRect().top))).size === 1;
	})());

	/* ---- nothing on anything else ---- */
	const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
	const slots = [...stage().querySelectorAll('.foldwrap > .slot')];
	const hits = [];
	for (let i = 0; i < slots.length; i++) {
		for (let j = i + 1; j < slots.length; j++) {
			const [a, b] = [rect(slots[i]), rect(slots[j])];
			// the latest roll lies over the head of the sheet by design
			if ([slots[i], slots[j]].some((el) => el.dataset.slot === 'latest')) continue;
			if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) hits.push(`${slots[i].dataset.slot ?? slots[i].className} × ${slots[j].dataset.slot ?? slots[j].className}`);
		}
	}
	check('no panel stands on another', hits.length === 0, hits);
	const board = stage().getBoundingClientRect();
	const gone = slots.filter((el) => { const r = rect(el); return r[0] < board.left - 1 || r[1] < board.top - 1 || r[2] > board.right + 1 || r[3] > board.bottom + 1; });
	check('and none leaves the board', gone.length === 0, gone.map((el) => el.dataset.slot ?? el.className));
	const [L0, L1] = [layout(id, 0), layout(id, 120)];
	check('with a dossier, the readout gives up the foot of its column for it', L1.extras[3] === 120 && L1.extras[0] === L1.readout[0] && L1.readout[1] + L1.readout[3] < L1.extras[1]
		&& L1.extras[1] + L1.extras[3] === L0.readout[1] + L0.readout[3] && L1.effects.join() === L0.effects.join(), [L0.readout, L1.readout, L1.extras]);
	check('every panel has its place, with and without', ['identity', 'nav', 'vitals', 'effects', 'projection', 'defenses', 'readout', 'extras'].every((k) => L0[k]?.length === 4 && L1[k]?.length === 4));

	/* ---- every tab fits ---- */
	if (full) {
		const overruns = [];
		for (const k of [...stage().querySelectorAll('.wr-tab')].map((x) => x.dataset.k)) {
			await press(stage().querySelector(`.wr-tab[data-k="${k}"]`));
			await wait(120);
			const body = stage().querySelector('.proj-b');
			if (body.scrollWidth > body.clientWidth + 1) overruns.push(`${k}: body ${body.scrollWidth} > ${body.clientWidth}`);
			for (const el of stage().querySelectorAll('[data-slot="vitals"] .cell, [data-slot="defenses"] .cell')) {
				if (el.scrollWidth > el.clientWidth + 1) overruns.push(`${k}: ${el.textContent.trim().slice(0, 24)}`);
			}
		}
		check('nothing overruns its panel on any tab', overruns.length === 0, overruns.slice(0, 8));
		await press(stage().querySelector('.wr-tab'));
	}

	/* ---- black on the cloth ---- */
	if (id === 'banner') {
		const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
		const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
		const rgb = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
		const cloth = rgb(getComputedStyle(stage()).getPropertyValue('--pnl').trim().replace(/^#(..)(..)(..)$/, (_, r, g, b) => `rgb(${parseInt(r, 16)},${parseInt(g, 16)},${parseInt(b, 16)})`));
		const inks = ['.proj-b .cell .lbl', '.proj-b .cell', '.proj-t', '[data-slot="vitals"] .lbl', '[data-slot="defenses"] .v', '.wr-tab:not(.on)', '.wr-who .nm', '.wr-who .st']
			.map((sel) => [sel, stage().querySelector(sel)]).filter(([, el]) => el).map(([sel, el]) => [sel, +ratio(rgb(getComputedStyle(el).color), cloth).toFixed(2)]);
		check('the writing is black on the cloth, at 4.5:1 or better', inks.length >= 6 && inks.every(([, r]) => r >= 4.5), inks);
		const chosen = stage().querySelector('.wr-tab.on');
		check('what is chosen is printed the other way about', ratio(rgb(getComputedStyle(chosen).color), rgb(getComputedStyle(chosen).backgroundColor)) >= 4.5 && lum(rgb(getComputedStyle(chosen).backgroundColor)) < 0.02,
			[getComputedStyle(chosen).color, getComputedStyle(chosen).backgroundColor]);
	}

	/* ---- its own sequence ---- */
	hud.toggle();
	await wait(200);
	store.sequences = true;
	hud.toggle();
	await wait(60);
	check('opening, the sheet is raised from the foot of the screen and what is on it comes after', stage().classList.contains('sfh-seq-on')
		&& getComputedStyle(stage()).animationName === 'sfh-wr-raise' && getComputedStyle(stage().querySelector('[data-slot="vitals"]')).animationName === 'sfh-evaWake',
		[getComputedStyle(stage()).animationName, getComputedStyle(stage().querySelector('[data-slot="vitals"]')).animationName]);
	await wait(seqMs('on', id) + 150);
	check('once open the sequence is over', !stage().classList.contains('sfh-seq-on') && Projection.isOpen);
	hud.toggle();
	await wait(60);
	check('shutting, it is lowered again', stage().classList.contains('sfh-seq-off') && getComputedStyle(stage()).animationName === 'sfh-wr-lower', getComputedStyle(stage()).animationName);
	await wait(seqMs('off', id) + 200);
	check('and it is shut', !Projection.isOpen);
	store.sequences = false;
	return out;
};

for (const [who, query, full] of [['pf2e', '', true], ['outgunned', '?system=outgunned', true]]) {
	const page = await browser.newPage();
	await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.25 });
	page.on('pageerror', (e) => errors.push(`${who}: ${e}`));
	await page.goto(`file:///${dir}/harness-device.html${query}`);
	await new Promise((r) => setTimeout(r, 900));
	for (const id of ['shield', 'banner']) {
		results.push(...await page.evaluate(inPage, who, id, full));
		if (shotsTo) {
			await page.evaluate(() => SFH.DeviceChrome.setPower(true, { silent: true }));
			await new Promise((r) => setTimeout(r, 500));
			await page.screenshot({ path: `${shotsTo}/warrior-${id}-${who}.png` });
		}
	}
	await page.close();
}

/*
 * What is drawn behind the panels stays on the screen and no wider than the board: the banner's spar
 * is above the board's head, and the fit has to leave it its room at every size of window, also
 * where the height is what limits it.
 */
for (const [w, h] of [[1600, 900], [1920, 1080], [2560, 1080], [1280, 720], [3440, 900]]) {
	const page = await browser.newPage();
	await page.setViewport({ width: w, height: h });
	page.on('pageerror', (e) => errors.push(`${w}x${h}: ${e}`));
	await page.goto(`file:///${dir}/harness-device.html`);
	await new Promise((r) => setTimeout(r, 900));
	results.push(...await page.evaluate(async (size) => {
		const out = [];
		const wait = (ms) => new Promise((r) => setTimeout(r, ms));
		const { DeviceChrome: hud, Projection, store } = SFH;
		store.sequences = false;
		for (const id of ['shield', 'banner']) {
			if (hud.power) hud.setPower(false, { silent: true });
			await game.settings.set(null, 'device', id);
			await wait(300);
			hud.setPower(true, { silent: true });
			await wait(500);
			hud.fit();
			Projection.fit();
			const stage = document.querySelector('#sfh-projection .sfh-stage');
			const board = stage.getBoundingClientRect();
			const drawn = [...stage.querySelectorAll('.wr-back :is(path, rect, circle)')].filter((el) => !el.closest('defs')).map((el) => el.getBoundingClientRect()).filter((r) => r.width || r.height);
			const top = Math.min(...drawn.map((r) => r.top));
			const [left, right] = [Math.min(...drawn.map((r) => r.left)), Math.max(...drawn.map((r) => r.right))];
			const by = Projection.lastFit.limitedBy;
			out.push({ name: `${size}, ${id}: nothing drawn is off the top of the screen (limited by ${by})`, ok: drawn.length > 4 && top >= 0, detail: JSON.stringify({ top: Math.round(top), board: Math.round(board.top) }) });
			out.push({ name: `${size}, ${id}: and nothing is wider than the board`, ok: left >= board.left - 1 && right <= board.right + 1, detail: JSON.stringify([Math.round(left), Math.round(board.left), Math.round(right), Math.round(board.right)]) });
		}
		return out;
	}, `${w}x${h}`));
	await page.close();
}
// one of those sizes has to have been limited by its height, or the room over the board was never tried
results.push({ name: 'the banner was tried where the height limits it', ok: results.some((r) => /banner: nothing drawn is off the top.*limited by height/.test(r.name)), detail: JSON.stringify(results.filter((r) => /off the top/.test(r.name)).map((r) => r.name)) });

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
