/*
 * A player's own settings are kept with their user in the world, so each world has its own.
 * They used to be kept in the browser, under the module's name alone, where every world played
 * at one Foundry address shared them: a device chosen in one game was worn in the other. What
 * the browser kept is carried into each world once, and from then on the worlds go their own way.
 *
 * Foundry's settings are stood in for here as client/helpers/client-settings.mjs keeps them: a
 * "client" setting in the browser's localStorage under "module.key", a "world" or "user" one as
 * a document in the world, a "user" one with the user's id, which can only be written once the
 * game is ready. And as client/documents/setting.mjs tells of a change: when a document is made
 * or changed, every client at the table runs the setting's onChange with the new value, whoever
 * the setting belongs to. A player's change must not reach the others' screens through that.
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
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`file:///${dir}/harness-device.html`);
await new Promise((r) => setTimeout(r, 900));

const results = await page.evaluate(async () => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
	const { MOD, S } = await import('../scripts/constants.mjs');
	const { registerSettings, carrySettings } = await import('../scripts/settings.mjs');
	if (SFH.DeviceChrome.power) SFH.DeviceChrome.setPower(false, { silent: true });

	const SCOPES = { CLIENT: 'client', USER: 'user', WORLD: 'world' };
	globalThis.CONST = { SETTING_SCOPES: SCOPES };
	const real = game.settings;

	// what a setting's onChange can do to the page itself, which every client here shares
	const marks = { grid: 'data-sfh-grid', dark: 'data-sfh-dark', chat: 'data-sfh-chat', calendaria: 'data-sfh-calendaria' };
	const page = Object.fromEntries(Object.values(marks).map((attr) => [attr, document.body.getAttribute(attr)]));

	/** A world's settings, as Foundry keeps them, for whoever is signed in to it. */
	const world = (docs = []) => {
		const clients = [];
		const find = (id, user) => docs.find((d) => d.key === id && d.user === user);
		/** Tell every client at the table of a document made or changed, as Foundry does. */
		const tell = (id, value, userId, back) => {
			for (const client of clients) {
				if (!client.ready) continue;
				game.settings = client;
				for (const attr of Object.values(marks)) document.body.setAttribute(attr, 'untouched');
				client.settings.get(id)?.onChange?.(value, {}, userId);
				client.told.push(Object.fromEntries(Object.entries(marks).map(([k, attr]) => [k, document.body.getAttribute(attr)])));
			}
			game.settings = back;
		};
		/** A GM changes a setting of someone else's. */
		const setFor = (user, key, value) => {
			const id = `${MOD}.${key}`;
			const doc = find(id, user);
			if (doc) doc.value = value;
			else docs.push({ _id: `s${docs.length + 1}`, key: id, user, value });
			tell(id, value, 'gm', game.settings);
		};
		const signIn = (userId, { failOn = null } = {}) => {
			const settings = new Map();
			const api = {
				settings,
				docs,
				ready: false,
				written: [],
				told: [],
				userId,
				register(namespace, key, data) {
					data.key = key;
					data.namespace = namespace;
					data.scope = Object.values(globalThis.CONST.SETTING_SCOPES).includes(data.scope) ? data.scope : SCOPES.CLIENT;
					data.id = `${namespace}.${key}`;
					data.default ??= null;
					settings.set(data.id, data);
				},
				get(namespace, key, { document = false } = {}) {
					const setting = settings.get(`${namespace}.${key}`);
					if (!setting) throw new Error(`"${namespace}.${key}" is not a registered game setting`);
					let doc;
					if (setting.scope === SCOPES.CLIENT) {
						const raw = localStorage.getItem(setting.id);
						doc = { key: setting.id, value: raw === null ? setting.default : JSON.parse(raw) };
					} else {
						const user = setting.scope === SCOPES.USER ? userId : null;
						doc = find(setting.id, user) ?? { key: setting.id, user, value: setting.default };
					}
					return document ? doc : doc.value;
				},
				async set(namespace, key, value) {
					const setting = settings.get(`${namespace}.${key}`);
					if (!setting) throw new Error(`"${namespace}.${key}" is not a registered game setting`);
					if (setting.scope === SCOPES.CLIENT) {
						localStorage.setItem(setting.id, JSON.stringify(value));
						setting.onChange?.(value, {});
					} else {
						if (!api.ready) throw new Error('You may not set a World-level Setting before the Game is ready.');
						if (key === failOn) throw new Error('the server said no');
						await new Promise((r) => setTimeout(r, 1));
						const user = setting.scope === SCOPES.USER ? userId : null;
						const doc = find(setting.id, user);
						if (doc) doc.value = value;
						else docs.push({ _id: `s${docs.length + 1}`, key: setting.id, user, value });
						api.written.push(key);
						tell(setting.id, value, userId, game.settings);
					}
					return value;
				},
				sheet: { render: () => {} },
			};
			return api;
		};
		return { docs, clients, signIn, setFor };
	};
	/**
	 * Load a world as Foundry does: the settings are registered, then the game is ready. Each
	 * browser at the table has its own copy of the module, so a second player at once is given
	 * a second copy; loading again with a copy is that browser reloading.
	 */
	const main = { registerSettings, carrySettings };
	const seats = new Map();
	const load = async (w, userId, { mod = main, calls = {}, ...options } = {}) => {
		const was = seats.get(mod);
		if (was) was.w.clients.splice(was.w.clients.indexOf(was.api), 1);
		const api = w.signIn(userId, options);
		w.clients.push(api);
		seats.set(mod, { w, api });
		game.settings = api;
		mod.registerSettings(() => { calls.device = (calls.device ?? 0) + 1; });
		const before = Object.fromEntries([S.device, S.deckSize, S.sequences, S.grid, S.chatCards].map((k) => [k, api.get(MOD, k)]));
		api.ready = true;
		await mod.carrySettings();
		const told = () => api.told.at(-1) ?? {};
		return { api, before, calls, told, get: (k) => api.get(MOD, k), set: (k, v) => { game.settings = api; return api.set(MOD, k, v); } };
	};
	const keep = (key, value) => localStorage.setItem(`${MOD}.${key}`, JSON.stringify(value));
	const forget = () => Object.keys(localStorage).filter((k) => k.startsWith(`${MOD}.`)).forEach((k) => localStorage.removeItem(k));
	const own = (docs, user) => Object.fromEntries(docs.filter((d) => d.user === user).map((d) => [d.key.slice(MOD.length + 1), d.value]));

	try {
		/* ---- what the browser kept, from when the settings were the browser's ---- */
		forget();
		keep(S.device, 'tron');
		keep(S.deckSize, 48);
		keep(S.sequences, false);
		keep(S.chatCards, true); // as it is by default
		keep(S.grid, 'hexagons'); // not a choice the setting has
		keep(S.headingColor, '#ff8800');
		const browserKept = JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith(`${MOD}.`)).sort());

		/* ---- the first world ---- */
		const worldA = world();
		let a = await load(worldA, 'ann');
		const scopes = [...a.api.settings.values()].map((s) => [s.key, s.scope]);
		check("every setting of the player's own is the user's, in the world", scopes.filter(([k]) => k !== S.worldDevice).every(([, s]) => s === 'user') && scopes.length > 20, scopes.filter(([k, s]) => k !== S.worldDevice && s !== 'user'));
		check("and the world's default device is still the world's", scopes.find(([k]) => k === S.worldDevice)?.[1] === 'world');
		check('none is kept in the browser any more', !scopes.some(([, s]) => s === 'client'));
		check('the first load looks as the last one did, before anything is written', a.before[S.device] === 'tron' && a.before[S.deckSize] === 48 && a.before[S.sequences] === false, a.before);
		check('something the setting cannot take is not carried', a.before[S.grid] === 'panels' && a.get(S.grid) === 'panels', a.before[S.grid]);
		const carriedA = own(worldA.docs, 'ann');
		check('what the browser kept is written to the world, for the user', carriedA[S.device] === 'tron' && carriedA[S.deckSize] === 48 && carriedA[S.sequences] === false && carriedA[S.headingColor] === '#ff8800', carriedA);
		check('only what differs from the default', !(S.chatCards in carriedA) && !(S.grid in carriedA), Object.keys(carriedA));
		check('and that it was carried is noted', carriedA[S.carried] === true);
		check("the browser's copy is left for the other worlds", JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith(`${MOD}.`)).sort()) === browserKept);

		/* ---- a change in one world is not a change in the other ---- */
		await a.set(S.device, 'journal');
		await a.set(S.deckSize, 30);
		const worldB = world();
		let b = await load(worldB, 'ann');
		check('a second world starts from what the browser kept, not from the first world', b.get(S.device) === 'tron' && b.get(S.deckSize) === 48, [b.get(S.device), b.get(S.deckSize)]);
		await b.set(S.device, 'vambrace');
		await b.set(S.sequences, true);
		check('changing a setting in one world leaves the other as it was', a.get(S.device) === 'journal' && a.get(S.deckSize) === 30 && a.get(S.sequences) === false, [a.get(S.device), a.get(S.deckSize), a.get(S.sequences)]);
		check('and the other way', b.get(S.device) === 'vambrace' && b.get(S.deckSize) === 48 && b.get(S.sequences) === true, [b.get(S.device), b.get(S.deckSize), b.get(S.sequences)]);
		check('nothing is written to the browser', JSON.stringify(Object.entries(localStorage).filter(([k]) => k.startsWith(`${MOD}.`)).sort()) === browserKept);

		/* ---- coming back to a world ---- */
		a = await load(worldA, 'ann');
		check('coming back, the world has what was chosen in it', a.get(S.device) === 'journal' && a.get(S.deckSize) === 30, [a.get(S.device), a.get(S.deckSize)]);
		check('nothing is carried a second time', a.api.written.length === 0, a.api.written);
		check("and the defaults are the settings' own again", a.api.settings.get(`${MOD}.${S.device}`).default === '' && a.api.settings.get(`${MOD}.${S.deckSize}`).default === 40);
		await a.set(S.device, '');
		a = await load(worldA, 'ann');
		check("back on the world's device, it stays there", a.get(S.device) === '' && a.api.written.length === 0, a.get(S.device));

		/* ---- two people at one browser ---- */
		const bo = await load(worldA, 'bo');
		check('another user at the same browser gets the same start', bo.get(S.device) === 'tron' && own(worldA.docs, 'bo')[S.device] === 'tron', own(worldA.docs, 'bo'));
		await bo.set(S.device, 'omni');
		a = await load(worldA, 'ann');
		check("and their choice is not the first user's", a.get(S.device) === '' && own(worldA.docs, 'bo')[S.device] === 'omni', [a.get(S.device), own(worldA.docs, 'bo')[S.device]]);

		/* ---- what was already chosen in a world is not written over ---- */
		const worldC = world([{ _id: 'c1', key: `${MOD}.${S.device}`, user: 'ann', value: 'omni' }]);
		const c = await load(worldC, 'ann');
		check('a choice already made in a world is not written over', c.get(S.device) === 'omni' && c.get(S.deckSize) === 48, [c.get(S.device), c.get(S.deckSize)]);

		/* ---- a browser that kept nothing ---- */
		forget();
		const worldD = world();
		const d = await load(worldD, 'ann');
		check('a browser that kept nothing writes nothing', worldD.docs.length === 0 && d.get(S.device) === '' && d.get(S.deckSize) === 40, worldD.docs);

		/* ---- two players at the table at once: one's change is not the other's ---- */
		const second = await import('../scripts/settings.mjs?browser=2');
		const table = world();
		const p1 = await load(table, 'ann');
		const p2 = await load(table, 'bo', { mod: second });
		p1.calls.device = p2.calls.device = 0;
		await p1.set(S.grid, 'off');
		check('a player who changes a setting sees it change', p1.told().grid === 'off' && p1.get(S.grid) === 'off', p1.told());
		check('and nobody else does', Object.values(p2.told()).every((v) => v === 'untouched') && p2.get(S.grid) === 'panels', [p2.told(), p2.get(S.grid)]);
		await p2.set(S.journalDark, true);
		await p2.set(S.chatCards, false);
		check('the other way round', p2.told().chat === 'off' && Object.values(p1.told()).every((v) => v === 'untouched') && p1.get(S.journalDark) === false && p1.get(S.chatCards) === true, [p2.told(), p1.told()]);
		await p1.set(S.device, 'tron');
		await p1.set(S.deckSize, 52);
		check("a change of device redraws the player's own screen", p1.calls.device === 2, p1.calls.device);
		check("and not the others'", p2.calls.device === 0 && p2.get(S.device) === '' && p2.get(S.deckSize) === 40, [p2.calls.device, p2.get(S.device), p2.get(S.deckSize)]);
		await p2.set(S.grid, 'full');
		check("after someone else's change, a player's own is still taken", p2.told().grid === 'full' && p1.get(S.grid) === 'off', [p2.told(), p1.get(S.grid)]);
		await p1.set(S.grid, 'panels');
		check('back to the default is a change too', p1.told().grid === 'panels', p1.told());
		table.setFor('bo', S.chatCards, true);
		check("a setting of a player's that the GM changes reaches that player, and only them", p2.told().chat === 'on' && Object.values(p1.told()).every((v) => v === 'untouched'), [p2.told(), p1.told()]);
		check('what is applied is the player own value, not the one handed over', (() => {
			// Foundry hands every client the changed value: here, a value that is not this player's
			game.settings = p2.api;
			document.body.setAttribute(marks.grid, 'untouched');
			p2.api.settings.get(`${MOD}.${S.grid}`).onChange('off', {}, 'ann');
			return document.body.getAttribute(marks.grid) === 'untouched';
		})());
		table.clients.length = 0;

		/* ---- a write the server refuses ---- */
		keep(S.device, 'tron');
		keep(S.deckSize, 48);
		const worldE = world();
		const warn = console.warn;
		const warned = [];
		console.warn = (...args) => warned.push(args.join(' '));
		let e = await load(worldE, 'ann', { failOn: S.deckSize });
		console.warn = warn;
		check('a setting that cannot be written is left for the next load, and said', own(worldE.docs, 'ann')[S.device] === 'tron' && !(S.carried in own(worldE.docs, 'ann')) && warned.length === 1, [own(worldE.docs, 'ann'), warned]);
		check('and still looks as it did', e.get(S.deckSize) === 48);
		e = await load(worldE, 'ann');
		check('the next load carries the rest', own(worldE.docs, 'ann')[S.deckSize] === 48 && own(worldE.docs, 'ann')[S.carried] === true, own(worldE.docs, 'ann'));

		/* ---- a Foundry without settings of the user's ---- */
		globalThis.CONST = { SETTING_SCOPES: { CLIENT: 'client', WORLD: 'world' } };
		const worldF = world();
		const f = await load(worldF, 'ann');
		const old = [...f.api.settings.values()].filter((s) => s.key !== S.worldDevice).map((s) => s.scope);
		check('where Foundry has no settings of the user, they stay in the browser', old.every((s) => s === 'client') && worldF.docs.length === 0 && f.get(S.device) === 'tron', [...new Set(old)]);
	} finally {
		forget();
		game.settings = real;
		for (const [attr, value] of Object.entries(page)) value === null ? document.body.removeAttribute(attr) : document.body.setAttribute(attr, value);
		delete globalThis.CONST;
	}
	return out;
});

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
