/*
 * Run the real Outgunned adapter and projection against a stand-in Hero in the shapes read from
 * the "outgunned" system (14.5, on Foundry 14): Grit counted as boxes filled in, Adrenaline,
 * Spotlight, the Death Roulette, five Attributes with four Skills under each, the Conditions
 * under "You Look", Feats, Guns, Gear and a Ride. Checks what the panels and each tab show, that
 * a roll is handed to the system's own roll code with what its sheet would hand it, that every
 * other press changes what the sheet's own press changes, and that every tab fits on every
 * device. Screenshots for looking at are written to a folder if one is given.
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
const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.25 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`file:///${dir}/harness-device.html?system=outgunned`);
await new Promise((r) => setTimeout(r, 900));

const results = await page.evaluate(async () => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { DeviceChrome: hud, Projection, store } = SFH;
	store.sequences = false;
	const hero = globalThis.__ogHero;
	const notices = [];
	globalThis.ui.notifications = { info: (m) => notices.push(['info', m]), warn: (m) => notices.push(['warn', m]), error: (m) => notices.push(['error', m]) };
	const stage = () => document.querySelector('#sfh-projection .sfh-stage');
	const press = async (selector, init = {}) => {
		const el = stage().querySelector(selector);
		if (!el) return false;
		el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
		await wait(60);
		return true;
	};
	const tab = async (id) => { await press(`.navb[data-k="${id}"]`); await wait(60); return stage().querySelector('.proj-b'); };
	const byName = (type, name) => hero.items.find((i) => i.type === type && i.name === name);

	game.settings.set(null, 'device', 'omni');
	hud.toggle();
	await wait(400);
	check('the projection opens on an Outgunned Hero', Projection.isOpen && stage());

	/* ---- the panels ---- */
	const ident = stage().querySelector('[data-slot="identity"]');
	check('the Hero is named, with the Role, Trope and Job under the name', ident.querySelector('.nm')?.textContent === 'Jack Malone'
		&& ident.querySelector('.st')?.textContent === 'The Agent · Last Boy Scout · Police', ident.querySelector('.st')?.textContent);
	check('a Hero has no level, no experience and no rest to show', !ident.querySelector('.lvl') && !ident.querySelector('.sfh-xp') && !ident.querySelector('.sfh-rest'));
	const vitals = stage().querySelector('[data-slot="vitals"]');
	const grit = [...vitals.querySelectorAll('.seg.og-grit')];
	check('Grit is twelve boxes, as many filled in as have been lost', grit.length === 12 && grit.filter((b) => b.classList.contains('on')).length === 5);
	check('the eighth box is the Bad box and the last the Hot box', grit[7].classList.contains('badbox') && grit[11].classList.contains('hot')
		&& grit.filter((b) => b.classList.contains('badbox') || b.classList.contains('hot')).length === 2);
	check('the Grit left is written beside it', vitals.querySelector('.og-left')?.textContent === '7 / 12', vitals.querySelector('.og-left')?.textContent);
	check('there is no hit point box', !vitals.querySelector('.sfh-hp') && !vitals.querySelector('[data-commit="hp"]'));
	const lit = (act) => [vitals.querySelectorAll(`.seg[data-act="${act}"]`).length, vitals.querySelectorAll(`.seg.on[data-act="${act}"]`).length];
	check('Adrenaline, Spotlight and the Death Roulette are tracks', JSON.stringify([lit('adrenaline'), lit('spotlight'), lit('deathRoulette')]) === '[[6,3],[3,1],[6,2]]',
		[lit('adrenaline'), lit('spotlight'), lit('deathRoulette')]);
	const cells = [...stage().querySelectorAll('[data-slot="defenses"] .cell')].map((c) => [c.querySelector('.lbl').textContent, c.querySelector('.v').textContent]);
	check('the Attributes, the Cash and the Heat stand where the defenses do, a Condition marked on its Attribute',
		JSON.stringify(cells) === '[["Brawn","3 −1"],["Nerves","3"],["Smooth","2"],["Focus","2"],["Crime","2"],["Cash","1 / 5"],["Heat","4 / 12"]]', cells);
	const chips = [...stage().querySelectorAll('[data-slot="effects"] .chip')].map((c) => c.firstChild.textContent);
	check('the Conditions the Hero is under are the chips', JSON.stringify(chips) === '["Hurt","Tired"]', chips);
	const tabs = [...stage().querySelectorAll('.navb')].map((b) => b.getAttribute('aria-label'));
	check('the tabs are the Hero Sheet\'s own', JSON.stringify(tabs) === '["Skills","Feats","You Look","Gear","Rides","Hero"]', tabs);

	/* ---- the Skills, and rolling one ---- */
	let body = await tab('skills');
	const groups = [...body.querySelectorAll('.og-att')].map((g) => [g.querySelector('.og-att-h .n').textContent, g.querySelectorAll('.og-skill').length]);
	check('five Attributes, four Skills under each', JSON.stringify(groups) === '[["Brawn",4],["Nerves",4],["Smooth",4],["Focus",4],["Crime",4]]', groups);
	const dice = (name) => [...body.querySelectorAll('.og-skill')].find((b) => b.querySelector('.n').textContent === name)?.querySelector('.d').textContent;
	check('a Skill shows the dice it rolls: the Attribute and the Skill together', dice('Shoot') === '6' && dice('Flirt') === '3', [dice('Shoot'), dice('Flirt')]);
	check('a Condition on the Attribute takes a die off every Skill under it', dice('Stunt') === '5' && dice('Endure') === '4' && body.querySelector('.og-att.hurt .n')?.textContent === 'Brawn',
		[dice('Stunt'), dice('Endure')]);
	const shoot = byName('skill', 'Shoot');
	globalThis.__ogChecks = [];
	await press(`.og-skill[data-k="${shoot.id}"]`);
	await wait(150);
	const asked = globalThis.__ogChecks.at(-1);
	check('pressing a Skill hands the system\'s own roll code what its sheet does', asked && asked.rollType === 'roll' && asked.type === 'action' && asked.skillScore === 3 && asked.attScore === 3
		&& asked.skillLabel === 'Shoot' && asked.attLabel === 'Nerves' && asked.defaultAtt === 'nerves' && asked.itemId === shoot.id && asked.winTitle === 'Shoot'
		&& asked.partic.particId === 'hero' && asked.partic.particType === 'actor' && asked.shiftKey === false, asked);
	await press(`.og-skill[data-k="${shoot.id}"]`, { shiftKey: true });
	await wait(100);
	check('Shift is passed on, so the roll is made without its dialog', globalThis.__ogChecks.at(-1)?.shiftKey === true);

	/* ---- the tracks ---- */
	await press('[data-slot="vitals"] .seg.og-grit:nth-child(9)');
	check('pressing a Grit box fills in up to it', hero.system.grit.value === 9, hero.lastUpdate);
	await press('[data-slot="vitals"] .seg.og-grit:nth-child(9)');
	check('pressing the last box filled in empties it', hero.system.grit.value === 8, hero.system.grit.value);
	await press('[data-slot="vitals"] .seg.og-grit:nth-child(12)');
	check('with every box filled in, no Grit is left and the panel says so', stage().querySelector('.og-left')?.textContent === '0 / 12' && stage().querySelector('.og-gritcell.alert'));
	await press('[data-slot="vitals"] .seg[data-act="deathRoulette"]:nth-child(1)');
	await press('[data-slot="vitals"] .seg[data-act="deathRoulette"]:nth-child(1)');
	check('the Death Roulette is never emptied below its one bullet', hero.system.deathRoulette.value === 1, hero.system.deathRoulette.value);
	globalThis.__ogChecks = [];
	await press('[data-slot="vitals"] [data-act="deathRoll"]');
	await wait(100);
	const spin = globalThis.__ogChecks.at(-1);
	check('Spin takes the Death Roulette roll to the system', spin && spin.type === 'death' && spin.deathScore === 1 && spin.shiftKey === true, spin);
	check('there is no Spotlight to take until Adrenaline is full', !stage().querySelector('[data-act="takeSpotlight"]'));
	await press('[data-slot="vitals"] .seg[data-act="adrenaline"]:nth-child(6)');
	check('six Adrenaline offers the Spotlight', hero.system.adrenaline.value === 6 && stage().querySelector('[data-act="takeSpotlight"]'));
	await press('[data-slot="vitals"] [data-act="takeSpotlight"]');
	check('taking it spends all six for one Spotlight', hero.system.adrenaline.value === 0 && hero.system.spotlight.value === 2, [hero.system.adrenaline.value, hero.system.spotlight.value]);

	/* ---- You Look ---- */
	body = await tab('effects');
	const rows = [...body.querySelectorAll('.li')].map((r) => [r.querySelector('.nm').textContent, r.classList.contains('og-on')]);
	check('You Look lists every Condition on the sheet, the active ones marked', rows.length === 7 && rows.filter((r) => r[1]).map((r) => r[0]).join() === 'Hurt,Tired', rows);
	const broken = byName('condition', 'Broken');
	await press(`.proj-b [data-act="condToggle"][data-k="${broken.id}"]`);
	check('marking a Condition switches it on', broken.system.active === true);
	body = await tab('skills');
	check('Broken takes a die off every roll', [...body.querySelectorAll('.og-att.hurt')].length === 5 && stage().querySelector('.og-broken'));
	await press(`[data-slot="effects"] .chip [data-act="cond"][data-k="${broken.id}:0"]`);
	check('the × on a Condition\'s chip clears it', broken.system.active === false);
	const picker = stage().querySelector('[data-slot="effects"] [data-pick="condition"]');
	const nervous = byName('condition', 'Nervous');
	picker.value = nervous.id;
	picker.dispatchEvent(new Event('change', { bubbles: true }));
	await wait(80);
	check('the picker marks a Condition from the ones not yet active', nervous.system.active === true && [...picker.options].some((o) => o.textContent === 'Scared'));

	/* ---- Feats, Gear, Rides, Hero ---- */
	body = await tab('feats');
	const feats = [...body.querySelectorAll('.li')].map((r) => r.querySelector('.nm').textContent);
	check('the Feats are listed, what one costs and takes beside it', feats.length === 4 && body.querySelector('.og-cost')?.textContent.includes('1') && body.textContent.includes('Quick Action'), feats);
	body = await tab('inventory');
	const pistol = byName('gun', 'Service Pistol');
	const row = body.querySelector(`.li[data-ro="item:${pistol.id}"]`);
	check('a gun shows its four ranges and its magazines', [...row.querySelectorAll('.og-rng')].map((r) => r.lastChild.textContent).join() === '0,0,0,-2' && row.textContent.includes('2'));
	await press(`.proj-b [data-act="mags"][data-k="${pistol.id}:-1"]`);
	check('− spends a magazine', pistol.system.mags === 1);
	await press(`.proj-b [data-act="location"][data-k="${pistol.id}"]`);
	check('the location button moves a thing on: on person, bag, storage', pistol.system.location === 'bag');
	await press('.proj-b .og-segs .seg[data-act="cash"]:nth-child(3)');
	check('Cash is pressed like any other track', hero.system.cash === 3, hero.system.cash);
	body = await tab('rides');
	const car = byName('ride', 'Squad Car');
	check('a ride shows its kind, speed and armor', body.textContent.includes('Squad Car') && body.querySelectorAll('.seg.on[data-act="armour"]').length === 2);
	check('its armor is six shields, as on the Hero\'s sheet, whatever the ride gives as its most', body.querySelectorAll('.seg[data-act="armour"]').length === 6);
	await press(`.proj-b .seg[data-act="armour"][data-k="${car.id}:1"]`);
	check('its armor is pressed down as it is shot away', car.system.armour.value === 1);
	await tab('biography');
	await wait(150);
	body = stage().querySelector('.proj-b');
	check('the Hero tab has the Role, Trope and Age and the typed lines', body.textContent.includes('The Agent') && body.querySelector('[data-field="catchphrase"]')?.value === 'Not tonight.'
		&& body.querySelectorAll('.li').length === 2);
	const flaw = body.querySelector('[data-field="flaw"]');
	flaw.value = 'Hates heights';
	flaw.dispatchEvent(new Event('change', { bubbles: true }));
	await wait(80);
	check('a typed line is saved where the system keeps it', hero.system.flaw === 'Hates heights', hero.lastUpdate);

	/* ---- the latest roll, from a chat message as the system writes one (read from a live world, 14.5) ---- */
	{
		const { readRoll } = await import('../scripts/adapters/outgunned.mjs');
		const card = (config, extra = {}) => ({
			id: 'msg1', visible: true, isContentVisible: true, speaker: { actor: hero.id, alias: hero.name }, rolls: [],
			flags: { config: { chatTemplate: 'systems/outgunned/templates/chat/roll-result.html', partic: { particId: hero.id, particType: 'actor' }, ...config } }, ...extra,
		});
		const shot = readRoll(card({ type: 'action', rollType: 'roll', label: 'Action Roll: Nerves - Shoot', winTitle: 'Shoot', difficulty: 'critical', doubleDiff: 1, successLevel: 1,
			rolledDice: [6, 6, 4], rollResult: { roll: [4, 6, 6], pairsDice: [6, 6], restDice: [4], successes: { basic: 1, critical: 0, extreme: 0, impossible: 0, jackpot: 0, total: 1 } } }));
		check('an action roll is read off the system\'s card: its heading, its dice, what they made and how that stands', shot && shot.actorId === hero.id && shot.messageId === 'msg1'
			&& shot.name === 'Action Roll: Nerves - Shoot' && shot.formula === '4, 6, 6' && shot.total === 'Basic' && shot.dc === 'Critical'
			&& shot.outcome.label === 'Lower Success' && shot.outcome.tone === 'bad' && shot.damage === false, shot);
		const big = readRoll(card({ type: 'action', label: 'Action Roll: Brawn - Fight', difficulty: 'basic', doubleDiff: 2, successLevel: 3,
			rolledDice: [2, 2, 5, 5, 5], rollResult: { successes: { basic: 2, critical: 1, extreme: 0, impossible: 0, total: 5 } } }));
		check('several successes are worded as the card words them, against a doubled difficulty', big.total === 'Critical + 2 Basic' && big.dc === 'Double Basic'
			&& big.outcome.label === 'Higher Success' && big.outcome.tone === 'good', big);
		// a reroll's card, read from a live world: only the die rolled again is "rolled", and a reroll that is no better loses a success
		const again = readRoll(card({ type: 'action', rollType: 'reRoll', label: 'Action Reroll: Nerves - Shoot', difficulty: 'critical', doubleDiff: 1, successLevel: 0, keepDice: [4, 4],
			rolledDice: [5], rollResult: { roll: [5], pairsDice: [], restDice: [4, 4, 5], successes: { basic: 0, critical: 0, total: 0 } } }));
		check('a reroll shows the whole hand as it stands, not only the dice rolled again', again.name === 'Action Reroll: Nerves - Shoot' && again.formula === '4, 4, 5'
			&& again.total === '0' && again.outcome.label === 'Failure', again);
		const none = readRoll(card({ type: 'action', label: 'Action Roll: Focus - Know', difficulty: 'basic', doubleDiff: 1, successLevel: 0, rolledDice: [1, 3], rollResult: { successes: { basic: 0, total: 0 } } }));
		check('a roll that made nothing says so', none.total === '0' && none.outcome.label === 'Failure' && none.outcome.tone === 'bad', none);
		const death = readRoll(card({ type: 'death', label: 'Death Roulette', deathScore: 2, successLevel: 5, rolledDice: [6], rollResult: { pairsDice: [], restDice: [6] } }));
		check('the Death Roulette is the die against the bullets', death.total === '6' && death.dc === 2 && death.formula === '1d6' && death.outcome.label === 'Narrow Escape' && death.outcome.tone === 'good', death);
		check('a message that is not one of the system\'s rolls is left alone', readRoll({ id: 'm', visible: true, isContentVisible: true, speaker: { actor: hero.id }, flags: {} }) === null
			&& readRoll({ id: 'm', visible: true, isContentVisible: true, speaker: { actor: hero.id }, flags: { config: { rolledDice: [1], chatTemplate: 'modules/other/card.html' } } }) === null);
		check('nor is a roll this user may not see', readRoll(card({ type: 'action', label: 'x', successLevel: 2, rolledDice: [1, 1], rollResult: { successes: { basic: 1, total: 1 } } }, { isContentVisible: false })) === null);
	}

	/* ---- a short description written in the system's editor is read as text ---- */
	{
		const selfless = byName('feat', 'Selfless');
		const was = selfless.system.shortDesc;
		selfless.system.shortDesc = '<div class="page"><p>A re-roll when you defend or&nbsp;save others &amp; act selflessly&hellip;</p></div>';
		const feats = await tab('feats');
		const row = [...feats.querySelectorAll('.li')].find((r) => r.querySelector('.nm').textContent === 'Selfless');
		check('markup and entities in a short description are not shown as written', row && row.textContent.includes('defend or save others & act selflessly…')
			&& !/&nbsp;|&amp;|<p>|page/.test(row.textContent), row?.textContent.trim().slice(0, 120));
		selfless.system.shortDesc = was;
	}

	/* ---- every tab on every device ---- */
	const overruns = [];
	for (const device of ['omni', 'tron', 'wrist', 'gdi', 'nod', 'journal', 'vambrace', 'highrise']) {
		game.settings.set(null, 'device', device);
		await wait(120);
		for (const id of ['skills', 'feats', 'effects', 'inventory', 'rides', 'biography']) {
			await tab(id);
			await wait(80);
			const b = stage().querySelector('.proj-b');
			if (b.scrollWidth > b.clientWidth + 1) overruns.push(`${device}/${id}: body ${b.scrollWidth} > ${b.clientWidth}`);
			for (const el of stage().querySelectorAll('[data-slot="vitals"] .cell, [data-slot="defenses"] .cell')) {
				if (el.scrollWidth > el.clientWidth + 1) overruns.push(`${device}/${id}: ${el.textContent.trim().slice(0, 24)}`);
			}
		}
	}
	check('nothing overruns its panel on any device', overruns.length === 0, overruns.slice(0, 8));
	check('nothing was reported as failed', !notices.some((n) => n[0] === 'error'), notices);
	return out;
});

if (shotsTo) {
	for (const device of ['omni', 'gdi', 'journal', 'wrist']) {
		await page.evaluate((d) => game.settings.set(null, 'device', d), device);
		await new Promise((r) => setTimeout(r, 400));
		await page.screenshot({ path: `${shotsTo}/outgunned-${device}.png` });
	}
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
