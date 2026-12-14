/*
 * The High-rise, a device of its own: a tower whose floors are the tabs. Run on the real projection
 * in the harness, first on an Outgunned Hero (the system it was made for), then on the stand-in
 * Pathfinder character, which has eight tabs and the Mass Effect dossier.
 *
 * Checks that the device is offered and is where a world of Outgunned starts; that there is a
 * floor for each tab, numbered from thirty at the foot; that pressing a floor shows its tab, sends
 * the elevator there from where it was and says so on the indicator; that the panels carry their
 * plates; that no panel stands on another, with or without the dossier; and that it opens and
 * shuts with its own sequence. Screenshots for looking at are written to a folder if one is given.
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

/* The checks both characters share, run inside the page. */
const inPage = async (who) => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name: `${who}: ${name}`, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { DeviceChrome: hud, Projection, store } = SFH;
	const { DEVICES, SYSTEM_DEVICE, seqMs } = await import('../scripts/constants.mjs');
	const { BOARD, HIGHRISE, layout } = await import('../scripts/projection/layout.mjs');
	const { currentChoice } = await import('../scripts/settings.mjs');
	store.sequences = false;
	const stage = () => document.querySelector('#sfh-projection .sfh-stage');
	const press = async (el) => { el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await wait(120); };

	check('the High-rise is a device of its own, under Action', DEVICES.highrise && !DEVICES.highrise.base && DEVICES.highrise.genre === 'action' && BOARD.highrise);
	check('its sequence has its own length', seqMs('on', 'highrise') === 1150 && seqMs('off', 'highrise') === 820, [seqMs('on', 'highrise'), seqMs('off', 'highrise')]);
	// with nothing chosen and nothing usable set for the world, a user gets the device the world starts on
	{
		const kept = [store.device, store.worldDevice];
		store.device = '';
		store.worldDevice = 'no-such-device';
		const starts = currentChoice();
		[store.device, store.worldDevice] = kept;
		if (who === 'outgunned') check('a world of Outgunned starts on it', SYSTEM_DEVICE.outgunned === 'highrise' && starts === 'highrise', starts);
		else check('a world of another system starts on the omni-tool, as before', starts === 'omni', starts);
	}

	game.settings.set(null, 'device', 'highrise');
	await wait(150);
	if (!Projection.isOpen) hud.toggle();
	await wait(400);
	const st = stage();
	check('the projection wears it', st?.dataset.device === 'highrise' && !st.dataset.look && document.body.dataset.sfhDevice === 'highrise');
	check('the tower is drawn, on the board', (() => {
		const t = st.querySelector('.ornlayer .hr-tower');
		return t && t.getAttribute('width') === '300' && t.getAttribute('height') === String(BOARD.highrise.h);
	})());

	/* ---- the floors ---- */
	const tabs = [...st.querySelectorAll('.hr-floors .hr-floor')];
	const names = tabs.map((b) => b.getAttribute('aria-label'));
	check('there is a floor for each tab', tabs.length >= 4 && tabs.length === st.querySelectorAll('.navb').length, names);
	check('numbered from thirty, the first tab at the foot', tabs.map((b) => b.querySelector('.hr-no').textContent).join() === tabs.map((_, i) => HIGHRISE.first + i).join()
		&& tabs[0].getBoundingClientRect().top > tabs.at(-1).getBoundingClientRect().top, tabs.map((b) => b.querySelector('.hr-no').textContent));
	check('each floor is named and none is cut short', tabs.every((b) => { const n = b.querySelector('.hr-name'); return n.textContent === b.getAttribute('aria-label') && n.scrollWidth <= n.clientWidth + 1; }),
		tabs.filter((b) => b.querySelector('.hr-name').scrollWidth > b.querySelector('.hr-name').clientWidth + 1).map((b) => b.getAttribute('aria-label')));
	const k = st.getBoundingClientRect().width / st.offsetWidth;
	const floorsBox = st.querySelector('.hr-floors').getBoundingClientRect();
	check('the floors fill the tower between the sign and the lobby', Math.abs(tabs.at(-1).getBoundingClientRect().top - floorsBox.top) < 1 && Math.abs(tabs[0].getBoundingClientRect().bottom - floorsBox.bottom) < 1
		&& Math.abs(floorsBox.height / k - HIGHRISE.floors.h) < 1);

	const shaft = () => stage().querySelector('.hr-shaft');
	const car = () => stage().querySelector('.hr-car');
	const level = (el) => Math.round(el.getBoundingClientRect().top);
	const settle = () => stage().querySelector('.hr-car').getAnimations().forEach((a) => a.finish());
	check('the first tab is lit and the elevator stands at it', tabs[0].classList.contains('on') && shaft().style.getPropertyValue('--at') === '0'
		&& Math.abs(level(car()) - level(tabs[0])) <= 1, [level(car()), level(tabs[0])]);
	check('the indicator and the heading say thirty', stage().querySelector('.hr-ind b').textContent === String(HIGHRISE.first) && stage().querySelector('.proj-h .hr-at').textContent === String(HIGHRISE.first));

	const up = tabs.length - 2;
	await press(tabs[up]);
	let floors = [...stage().querySelectorAll('.hr-floor')];
	check('pressing a floor shows its tab', floors[up].classList.contains('on') && floors.filter((b) => b.classList.contains('on')).length === 1
		&& stage().querySelector('.proj-t').textContent === names[up], stage().querySelector('.proj-t').textContent);
	check('the elevator sets out from the floor it was on', shaft().style.getPropertyValue('--from') === '0' && shaft().style.getPropertyValue('--at') === String(up)
		&& car().getAnimations().some((a) => a.animationName === 'sfh-hr-ride'), [shaft().style.getPropertyValue('--from'), shaft().style.getPropertyValue('--at')]);
	settle();
	check('and arrives level with the one chosen', Math.abs(level(car()) - level(floors[up])) <= 1 && Math.abs(car().getBoundingClientRect().height - floors[up].getBoundingClientRect().height) <= 1,
		[level(car()), level(floors[up])]);
	check('the indicator and the heading say which', stage().querySelector('.hr-ind b').textContent === String(HIGHRISE.first + up)
		&& stage().querySelector('.proj-h .hr-at').textContent === String(HIGHRISE.first + up) && !stage().querySelector('.hr-ind').classList.contains('down'));
	// drawn again without a change of tab, it does not ride again
	SFH.Projection.render();
	await wait(80);
	check('drawn again, it stays where it is', shaft().style.getPropertyValue('--from') === String(up) && shaft().style.getPropertyValue('--at') === String(up));
	floors = [...stage().querySelectorAll('.hr-floor')];
	await press(floors[1]);
	check('going down, the indicator points down', stage().querySelector('.hr-ind').classList.contains('down') && shaft().style.getPropertyValue('--from') === String(up) && shaft().style.getPropertyValue('--at') === '1');

	/* ---- the panels ---- */
	const cap = (slot) => stage().querySelector(`[data-slot="${slot}"] > .cap`)?.textContent;
	const effects = who === 'outgunned' ? 'You Look' : 'Effects';
	check('the panels carry their plates', cap('vitals') === 'Security Desk' && cap('effects') === effects && cap('readout') === 'Intel', [cap('vitals'), cap('effects'), cap('readout')]);
	const ident = stage().querySelector('[data-slot="identity"]');
	check('the name plate has the sign, the name and what the character is', ident.querySelector('.hr-sign')?.textContent === 'Plaza Tower' && ident.querySelector('.nm')?.textContent === globalThis.__who
		&& ident.querySelector('.st')?.textContent.length > 3 && ident.querySelector('[data-act="sheet"]') && ident.querySelector('[data-act="settings"]'), ident.textContent.trim().slice(0, 80));
	const slots = [...stage().querySelectorAll('.foldwrap > [data-slot], .foldwrap > .hr-floors, .foldwrap > .hr-shaft, .foldwrap > .hr-ind')];
	const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
	const hits = [];
	for (let i = 0; i < slots.length; i += 1) {
		for (let j = i + 1; j < slots.length; j += 1) {
			const [a, b] = [rect(slots[i]), rect(slots[j])];
			if (a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1) hits.push(`${slots[i].dataset.slot ?? slots[i].className} × ${slots[j].dataset.slot ?? slots[j].className}`);
		}
	}
	check('no panel stands on another', hits.length === 0, hits);
	const board = stage().getBoundingClientRect();
	const out2 = slots.filter((el) => { const r = rect(el); return r[0] < board.left - 1 || r[1] < board.top - 1 || r[2] > board.right + 1 || r[3] > board.bottom + 1; });
	check('and none leaves the board', out2.length === 0, out2.map((el) => el.dataset.slot ?? el.className));
	const L = layout('highrise', 120);
	check('with a dossier, the readout gives up the room for it', L.extras[1] === 518 && L.extras[3] === 120 && L.readout[1] === L.extras[1] + L.extras[3] + 12 && L.readout[1] + L.readout[3] === 840
		&& layout('highrise', 0).readout[3] === 322, L);

	/* ---- every tab fits ---- */
	const overruns = [];
	for (const b of [...stage().querySelectorAll('.hr-floor')].map((x) => x.dataset.k)) {
		await press(stage().querySelector(`.hr-floor[data-k="${b}"]`));
		await wait(120);
		const body = stage().querySelector('.proj-b');
		if (body.scrollWidth > body.clientWidth + 1) overruns.push(`${b}: body ${body.scrollWidth} > ${body.clientWidth}`);
		for (const el of stage().querySelectorAll('[data-slot="vitals"] .cell, [data-slot="defenses"] .cell, [data-slot="identity"] .hr-who')) {
			if (el.scrollWidth > el.clientWidth + 1) overruns.push(`${b}: ${el.textContent.trim().slice(0, 24)}`);
		}
	}
	check('nothing overruns its panel on any floor', overruns.length === 0, overruns.slice(0, 8));

	/* ---- its own sequence ---- */
	hud.toggle();
	await wait(200);
	store.sequences = true;
	hud.toggle();
	await wait(60);
	const opening = stage();
	check('opening, the tower rises and its floors light from the street up', opening.classList.contains('sfh-seq-on')
		&& getComputedStyle(opening.querySelector('.hr-tower')).animationName === 'sfh-hr-rise'
		&& getComputedStyle(opening.querySelector('.hr-floor')).animationName === 'sfh-hr-lit'
		&& parseFloat(getComputedStyle(opening.querySelectorAll('.hr-floor')[1]).animationDelay) > parseFloat(getComputedStyle(opening.querySelectorAll('.hr-floor')[0]).animationDelay)
		&& getComputedStyle(opening.querySelector('[data-slot="vitals"]')).animationName === 'sfh-evaWake',
		[getComputedStyle(opening.querySelector('.hr-tower')).animationName, getComputedStyle(opening.querySelector('.hr-floor')).animationName]);
	await wait(seqMs('on', 'highrise') + 150);
	check('once open the sequence is over', !stage().classList.contains('sfh-seq-on') && Projection.isOpen);
	hud.toggle();
	await wait(60);
	check('shutting, the floors go dark from the roof down and the tower sinks', stage().classList.contains('sfh-seq-off')
		&& getComputedStyle(stage().querySelector('.hr-tower')).animationName === 'sfh-hr-sink'
		&& getComputedStyle(stage().querySelector('.hr-floor')).animationName === 'sfh-hr-dark'
		&& parseFloat(getComputedStyle(stage().querySelectorAll('.hr-floor')[0]).animationDelay) > parseFloat(getComputedStyle(stage().querySelectorAll('.hr-floor')[1]).animationDelay));
	await wait(seqMs('off', 'highrise') + 200);
	check('and it is shut', !Projection.isOpen);
	store.sequences = false;
	hud.toggle();
	await wait(300);
	return out;
};

for (const [who, query, name] of [['outgunned', '?system=outgunned', 'Jack Malone'], ['pf2e', '', null]]) {
	const page = await browser.newPage();
	await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.25 });
	page.on('pageerror', (e) => errors.push(`${who}: ${e}`));
	await page.goto(`file:///${dir}/harness-device.html${query}`);
	await new Promise((r) => setTimeout(r, 900));
	await page.evaluate((n) => { globalThis.__who = n ?? SFH.actor?.name ?? game.user.character?.name; }, name);
	results.push(...await page.evaluate(inPage, who));
	if (shotsTo) await page.screenshot({ path: `${shotsTo}/highrise-${who}.png` });
	await page.close();
}
await browser.close();

let failed = 0;
for (const r of results) {
	if (!r.ok) failed += 1;
	console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `  ${r.detail}`}`);
}
if (errors.length) console.log('page errors:', errors);
console.log(failed || errors.length ? `FAIL: ${failed} of ${results.length} checks failed` : `PASS: ${results.length} checks`);
process.exit(failed || errors.length ? 1 : 0);
