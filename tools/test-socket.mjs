/*
 * Who the GM's client believes a request to give an item away is from.
 *
 * A player who cannot change someone else's character asks the active GM's client, through the
 * module's socket, to move the item for them (D&D 5e and D35E). A player can write anything into
 * a message from the browser's console, so the only proof of who is asking is the second argument
 * of the listener, which Foundry's server fills in from the sender's own login. The module's own
 * listener is run here, in each system: a request naming the owner in the message is judged as
 * its real sender's, one whose sender is unknown does nothing, and an owner's own still works.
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

	const gm = { id: 'gm', isGM: true };
	const alice = { id: 'alice', isGM: false };
	const mallory = { id: 'mallory', isGM: false };
	const users = Object.assign([gm, alice, mallory], { get: (id) => users.find((u) => u.id === id), activeGM: gm });
	Object.defineProperty(game, 'users', { configurable: true, get: () => users });
	Object.defineProperty(game, 'user', { configurable: true, get: () => gm });

	// Alice's character with a ring, and Mallory's with nothing
	let did = [];
	const actor = (id, owner) => ({
		id, name: id, type: 'character', items: new Map(),
		testUserPermission: (user, level) => level === 'OWNER' && (user.isGM || user.id === owner),
		createEmbeddedDocuments: async (type, [data]) => { did.push(`${id} gets ${data.name}`); },
	});
	const hero = actor('hero', 'alice');
	const thief = actor('thief', 'mallory');
	hero.items.set('ring', { id: 'ring', name: 'Ring', toObject: () => ({ _id: 'ring', name: 'Ring' }), delete: async () => { did.push('hero loses Ring'); } });
	Object.defineProperty(game, 'actors', { configurable: true, get: () => Object.assign([hero, thief], { get: (id) => [hero, thief].find((a) => a.id === id) }) });
	CONFIG.Item = { documentClass: { createWithContents: async ([item]) => [item.toObject()] } };

	globalThis.canvas = { tokens: { controlled: [] } };

	// the module itself, started as Foundry starts it, as far as listening on its socket
	let listener = null;
	game.socket = { on: (name, fn) => { if (name === 'module.scorpious187s-scifi-character-hud') listener = fn; }, emit() {} };
	const ready = [];
	const { on, once } = Hooks;
	Hooks.on = () => {};
	Hooks.once = (name, fn) => { if (name === 'ready') ready.push(fn); };
	await import('../scripts/module.mjs');
	Object.assign(Hooks, { on, once });
	// what it starts after that wants more of Foundry than there is here, and is other tests' business
	for (const fn of ready) try { fn(); } catch (err) { if (!listener) throw err; }
	check('the module listens on its socket', typeof listener === 'function');

	const receive = async (msg, senderId) => {
		did = [];
		listener(msg, senderId);
		await new Promise((r) => setTimeout(r, 10));
		return did;
	};
	const give = { type: 'give', actorId: 'hero', itemId: 'ring', targetId: 'thief' };
	for (const system of ['dnd5e', 'D35E']) {
		game.system.id = system;
		const moved = (r) => r.join() === 'thief gets Ring,hero loses Ring';
		let r = await receive(give, 'alice');
		check(`${system}: the owner's own request works`, moved(r), r);
		r = await receive({ ...give, userId: 'mallory' }, 'alice');
		check(`${system}: whatever user the message names is ignored`, moved(r), r);
		r = await receive(give, 'mallory');
		check(`${system}: not for someone who does not own the item`, !r.length, r);
		for (const faked of ['alice', 'gm', 'nobody']) {
			r = await receive({ ...give, userId: faked, senderId: faked }, 'mallory');
			check(`${system}: not by naming ${faked} in the message`, !r.length, r);
		}
		for (const sender of [undefined, 'nobody']) {
			r = await receive({ ...give, userId: 'alice' }, sender);
			check(`${system}: not when the sender is ${sender}`, !r.length, r);
		}
		users.activeGM = { id: 'other-gm' };
		r = await receive(give, 'alice');
		check(`${system}: only the active GM's client acts`, !r.length, r);
		users.activeGM = gm;
	}
	return out;
});

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
