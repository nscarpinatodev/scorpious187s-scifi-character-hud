/*
 * The Journal's spreads and its page turn, run on the real projection in the harness with the
 * stand-in Pathfinder character (eight tabs, and the Mass Effect dossier).
 *
 * Checks that the first tab keeps the character's own page on the right and every other has a
 * running head over a page for reading; that the index tabs stand on both edges, those already
 * turned on the left, and never past the cover; that pointing at a row writes it out on the
 * facing page and marks the row, and that each spread keeps its own reading; that hit points can
 * still be typed and right-clicked in the running head; that the leaves lie thicker on the side
 * already read; and that going to another tab turns the pages between them: as many leaves as
 * the jump (four at most), each on the right side of the pile for the whole of its turn, carrying
 * the tabs that change sides, with nothing live on them, and nothing left behind when they are
 * down. It is not turned for the other devices, with the setting off, or for someone who asks for
 * less motion. Screenshots for looking at are written to a folder if one is given.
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

/* What every part of the test uses, set up once in the page. */
const setUp = async () => {
	const { DeviceChrome: hud, Projection, store } = SFH;
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const out = [];
	const stage = () => document.querySelector('#sfh-projection .sfh-stage');
	const tabBtn = (id) => stage().querySelector(`.foldwrap > .navb.idx[data-k="${id}"]`);
	globalThis.T = {
		out, wait, stage, tabBtn, Projection, store,
		check: (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) }),
		press: (el) => el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })),
		/** Go to a tab and wait until any pages are down. */
		go: async (id) => {
			tabBtn(id).dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
			await Projection.turning;
			await wait(60);
		},
		title: () => stage().querySelector('.foldwrap .proj-t')?.textContent,
		slots: () => [...stage().querySelectorAll('.foldwrap > .slot')].map((s) => s.dataset.slot).sort(),
		sides: () => [...stage().querySelectorAll('.foldwrap > .navb.idx')].map((b) => (b.classList.contains('r') ? 'r' : 'l')).join(''),
		/** Point at a row of the list, as the pointer does, and wait for the readout to take it. */
		read: async (name) => {
			const row = [...stage().querySelectorAll('.foldwrap .proj-b [data-ro]')].find((n) => n.textContent.trim().startsWith(name));
			row?.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
			await wait(260);
			return row;
		},
	};
	store.sequences = false;
	store.journalTurn = false;
	// the stand-in character only knows its effects by id: let it find the rest, with something written about them
	const actor = Projection.actor() ?? game.user.character;
	const all = () => Object.values(actor.itemTypes).flat();
	actor.items.get = (id) => {
		const found = all().find((e) => e.id === id) ?? null;
		if (found) {
			found.type ??= 'feat';
			found.isOwner = true;
			found.system.description ??= { value: '<p>It is steadier than it looks, and twice as loud.</p><p>The second paragraph says when it cannot be used.</p>' };
		}
		return found;
	};
	actor.effects.get = () => null;
	game.settings.set(null, 'device', 'journal');
	await wait(150);
	if (!Projection.isOpen) hud.toggle();
	await wait(400);
	return true;
};

/* The spreads, with the page turn off: what is on each, and what can be done there. */
const spreads = async () => {
	const { check, wait, stage, tabBtn, Projection, go, title, slots, sides, read, press } = T;
	const { layout, JOURNAL, BOARD } = await import('../scripts/projection/layout.mjs');
	const { S } = await import('../scripts/constants.mjs');
	const st = stage();
	const tabs = [...st.querySelectorAll('.foldwrap > .navb.idx')].map((b) => b.dataset.k);
	check('there is a setting for the page turn, on unless it is turned off', S.journalTurn === 'journalTurn' && game.i18n.localize('SFH.Settings.JournalTurn') !== 'SFH.Settings.JournalTurn');

	/* ---- the first spread ---- */
	check('the first tab opens on the character\'s own spread', st.dataset.device === 'journal' && st.dataset.spread === 'home' && title() === 'Character', [st.dataset.spread, title()]);
	check('with the page the book has always had on the right', ['identity', 'vitals', 'defenses', 'effects', 'readout', 'projection'].every((s) => slots().includes(s)) && !slots().includes('running'), slots());
	check('its own tab is on the left edge, and every other on the right', sides() === `l${'r'.repeat(tabs.length - 1)}`, sides());
	// in the board's own measure, whatever size the book is drawn at
	const scale = st.getBoundingClientRect().width / st.offsetWidth;
	const at = (el) => {
		const [r, s] = [el.getBoundingClientRect(), st.getBoundingClientRect()];
		return { l: (r.left - s.left) / scale, r: (r.right - s.left) / scale, t: (r.top - s.top) / scale, b: (r.bottom - s.top) / scale };
	};
	const near = (a, b, by = 0.6) => Math.abs(a - b) <= by;
	{
		const cover = [at(st.querySelector('.jb-board.l')).l, at(st.querySelector('.jb-board.r')).r];
		const pages = [at(st.querySelector('.jb-page.l')).l, at(st.querySelector('.jb-page.r')).r];
		const boxes = [...st.querySelectorAll('.foldwrap > .navb.idx')].map((b) => ({ ...at(b), right: b.classList.contains('r'), on: b.classList.contains('on') }));
		// a tab stands out from its page's edge; the open one is drawn out five more
		check('each tab lies flush with its page\'s edge', boxes.every((b) => (b.right ? near(b.l, pages[1] + (b.on ? 5 : 0)) : near(b.r, pages[0] - (b.on ? 5 : 0)))), boxes.map((b) => [Math.round(b.l), Math.round(b.r)]));
		check('and none stands out past the cover', boxes.every((b) => b.l >= cover[0] - 0.6 && b.r <= cover[1] + 0.6), [cover, boxes.map((b) => [Math.round(b.l), Math.round(b.r)])]);
		check('or off the board', boxes.every((b) => b.l >= 0 && b.r <= BOARD.journal.w));
		const tints = new Set(boxes.map((_, i) => getComputedStyle(st.querySelectorAll('.foldwrap > .navb.idx')[i]).backgroundColor));
		check('the tabs are cards of different colors', tints.size >= Math.min(6, tabs.length), [...tints]);
	}
	check('the leaves lie thin on the left and thick on the right', st.style.getPropertyValue('--jb-wl') === '6.0px' && st.style.getPropertyValue('--jb-wr') === '18.0px', [st.style.getPropertyValue('--jb-wl'), st.style.getPropertyValue('--jb-wr')]);
	check('and the stacks are drawn that thick', near(parseFloat(getComputedStyle(st.querySelector('.jb-edges.l'), '::before').width), 6) && near(parseFloat(getComputedStyle(st.querySelector('.jb-edges.r'), '::before').width), 18),
		[getComputedStyle(st.querySelector('.jb-edges.l'), '::before').width, getComputedStyle(st.querySelector('.jb-edges.r'), '::before').width]);

	/* ---- a reading spread ---- */
	await go('actions');
	check('with the setting off, another tab is simply there', title() === 'Actions' && !st.querySelector('.jb-turn') && Projection.turning === null, title());
	check('it is a reading spread: a running head, a page to read on, and the list', st.dataset.spread === 'read' && slots().join() === 'projection,readout,running', slots());
	check('its tab has come over to the left with the first', sides() === `ll${'r'.repeat(tabs.length - 2)}`, sides());
	{
		const L = layout('journal', 120, { reading: true });
		const page = JOURNAL.page.r;
		const inPage = (r) => r[0] >= page[0] && r[1] >= page[1] && r[0] + r[2] <= page[0] + page[2] && r[1] + r[3] <= page[1] + page[3];
		check('the head and the reading page are on the right-hand page, one under the other', inPage(L.running) && inPage(L.readout) && L.running[1] + L.running[3] <= L.readout[1] && !L.vitals && !L.identity, L);
		check('and the list is where it was, on the left', L.projection.join() === layout('journal', 120).projection.join());
	}
	const head = st.querySelector('[data-slot="running"]');
	const words = head.textContent.replace(/\s+/g, ' ');
	check('the running head says who, their level and how many conditions are on them', /Asha Rourke/.test(words) && /Level 6/.test(words) && /5 conditions/.test(words), words);
	{
		const stats = [...head.querySelectorAll('.jn-stat')];
		const labels = stats.map((s) => s.querySelector('.lbl').textContent);
		check('with their hit points, their armor and their saves', labels.join() === 'Hit Points,AC,Fort,Ref,Will', labels);
		const box = head.getBoundingClientRect();
		check('all of it inside the head, none cut off', stats.every((s) => s.getBoundingClientRect().right <= box.right + 0.5 && s.getBoundingClientRect().left >= box.left - 0.5) && head.scrollWidth <= head.clientWidth + 1,
			[head.scrollWidth, head.clientWidth]);
		check('a save in it is rolled from there', stats.some((s) => s.dataset.act === 'save' && s.dataset.k === 'will'));
		check('and nothing in it takes the reading page', !head.querySelector('[data-ro]'));
	}
	{
		const hp = head.querySelector('[data-menu="hp"] input[data-commit="hp"]');
		check('hit points are typed in the head', hp && Number(hp.value) === 71, hp?.value);
		hp.value = '64';
		hp.dispatchEvent(new Event('change', { bubbles: true }));
		await wait(200);
		check('and what is typed is kept', Number(stage().querySelector('[data-slot="running"] input[data-commit="hp"]')?.value) === 64, stage().querySelector('[data-slot="running"] input[data-commit="hp"]')?.value);
		stage().querySelector('[data-slot="running"] input[data-commit="hp"]').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
		await wait(120);
		const menu = document.querySelector('#sfh-projection .sfh-menu');
		check('a right-click on them opens the maximum and the temporary pool', !!menu?.querySelector('[data-commit="max"]') && !!menu.querySelector('[data-commit="temp"]'), menu?.textContent.replace(/\s+/g, ' ').slice(0, 80));
		menu?.remove();
		const back = stage().querySelector('[data-slot="running"] input[data-commit="hp"]');
		back.value = '71';
		back.dispatchEvent(new Event('change', { bubbles: true }));
		await wait(200);
	}

	/* ---- reading ---- */
	const page = () => stage().querySelector('[data-slot="readout"]');
	check('the reading page starts by saying what it is for', !!page().querySelector('.jn-blank') && !page().querySelector('.jn-card'), page().textContent.trim());
	{
		const cs = getComputedStyle(page());
		check('it is the page itself, not a card taped to it', cs.transform === 'none' && cs.boxShadow === 'none' && cs.backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(page(), '::before').content === 'none', [cs.transform, cs.boxShadow, cs.backgroundColor]);
	}
	const row = await read('Biotic Charge');
	check('pointing at a row writes it out there', page().querySelector('h3')?.textContent === 'Biotic Charge' && /steadier than it looks/.test(page().textContent), page().textContent.replace(/\s+/g, ' ').slice(0, 120));
	check('in type to be read: the name large, the text at seventeen', parseFloat(getComputedStyle(page().querySelector('h3')).fontSize) === 30 && parseFloat(getComputedStyle(page().querySelector('.ro-text p')).fontSize) === 17,
		[getComputedStyle(page().querySelector('h3')).fontSize, getComputedStyle(page().querySelector('.ro-text p')).fontSize]);
	check('and its row is marked on the list', row?.closest('.li')?.classList.contains('jn-reading') && stage().querySelectorAll('.jn-reading').length === 1);
	check('a marked row is tinted, with a rule down its edge', getComputedStyle(row.closest('.li')).boxShadow !== 'none' && getComputedStyle(row.closest('.li')).backgroundColor !== 'rgba(0, 0, 0, 0)');
	{
		const [slot, body] = [page(), page().querySelector('.ro')];
		check('nothing written there runs off the page', body.scrollWidth <= body.clientWidth + 1 && slot.scrollWidth <= slot.clientWidth + 1, [body.scrollWidth, body.clientWidth]);
	}
	// the page is redrawn by any change to the character: the reading and its mark must come back with it
	Projection.render();
	await wait(120);
	check('it is all still there after the page is redrawn', page().querySelector('h3')?.textContent === 'Biotic Charge' && stage().querySelector('.jn-reading .nm')?.textContent.trim() === 'Biotic Charge');

	/* ---- each spread reads its own ---- */
	await go('feats');
	check('another spread starts with its own page blank', title() === 'Feats' && !!page().querySelector('.jn-blank') && !stage().querySelector('.jn-reading'), page().textContent.trim().slice(0, 60));
	await read('Battle-Hardened');
	check('and reads what is pointed at on it', page().querySelector('h3')?.textContent === 'Battle-Hardened');
	await go('actions');
	check('turning back finds the first as it was left', page().querySelector('h3')?.textContent === 'Biotic Charge' && stage().querySelector('.jn-reading .nm')?.textContent.trim() === 'Biotic Charge', page().querySelector('h3')?.textContent);
	await go('feats');
	check('and the other as it was left', page().querySelector('h3')?.textContent === 'Battle-Hardened');
	check('the leaves have come over with the tabs', parseFloat(st.style.getPropertyValue('--jb-wl')) > 12 && near(parseFloat(st.style.getPropertyValue('--jb-wl')) + parseFloat(st.style.getPropertyValue('--jb-wr')), 24, 0.11),
		[st.style.getPropertyValue('--jb-wl'), st.style.getPropertyValue('--jb-wr')]);
	await go(tabs.at(-1));
	check('at the last tab every tab is on the left and the leaves lie there', sides() === 'l'.repeat(tabs.length) && st.style.getPropertyValue('--jb-wl') === '18.0px', [sides(), st.style.getPropertyValue('--jb-wl')]);

	/* ---- the way home ---- */
	press(stage().querySelector('[data-slot="running"] .jn-rwho'));
	await wait(150);
	check('the name in the head turns back to the first spread', st.dataset.spread === 'home' && title() === 'Character', [st.dataset.spread, title()]);
	check('where the card has kept its own reading too', !!page().querySelector('.jn-card') && !page().querySelector('h3'));
	return T.out.splice(0);
};

/* The page turn. */
const turns = async () => {
	const { check, wait, stage, tabBtn, Projection, store, go, title, press } = T;
	const { JOURNAL } = await import('../scripts/projection/layout.mjs');
	const st = stage();
	const tabs = [...st.querySelectorAll('.foldwrap > .navb.idx')].map((b) => b.dataset.k);
	store.journalTurn = true;

	/** Start a turn and watch every frame of it: how many leaves, and whether any was ever on the wrong side of the pile. */
	const watch = async (to) => {
		const from = tabs.indexOf(st.querySelector('.foldwrap > .navb.idx.on').dataset.k);
		const began = performance.now();
		press(tabBtn(to));
		const first = {
			layer: !!st.querySelector(':scope > .jb-turn'),
			leaves: st.querySelectorAll('.jb-tleaf').length,
			dir: st.querySelector('.jb-tleaf')?.classList.contains('fwd') ? 'fwd' : 'rev',
			title: title(),
			promise: typeof Projection.turning?.then === 'function',
			riding: [...st.querySelectorAll('.foldwrap > .navb.idx.riding')].map((b) => b.dataset.k),
			stubs: [...st.querySelectorAll('.jb-tleaf')].map((leaf) => [...leaf.querySelectorAll('.jb-face.front .jb-stubs .navb')].map((s) => s.textContent.trim())),
			backs: [...st.querySelectorAll('.jb-tleaf')].map((leaf) => leaf.querySelectorAll('.jb-face.back .jb-stubs .navb').length),
			live: st.querySelectorAll('.jb-turn [id], .jb-turn [name]').length,
			inert: [...st.querySelectorAll('.jb-tleaf, .jb-under')].every((n) => n.inert),
			overflow: getComputedStyle(st).overflow,
			// what a click on the middle of each page would land on
			hit: ['l', 'r'].map((side) => {
				const r = st.querySelector(`.jb-page.${side}`).getBoundingClientRect();
				return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.className;
			}),
			tabHit: (() => {
				const r = tabBtn(tabs[0]).getBoundingClientRect();
				return document.elementFromPoint(r.left + 4, r.top + r.height / 2) === tabBtn(tabs[0]);
			})(),
		};
		let [frames, wrong, under, most] = [0, 0, 0, 0];
		const seen = new Set();
		let going = true;
		const look = () => {
			if (!going) return;
			frames += 1;
			for (const leaf of st.querySelectorAll('.jb-tleaf')) {
				const cs = getComputedStyle(leaf);
				const m = new DOMMatrixReadOnly(cs.transform);
				// how far round it has gone: flat on the side it left is 0, on its edge 90, down on the other 180
				const deg = Math.abs(Math.atan2(m.m13, m.m11) * 180 / Math.PI);
				const z = Number(cs.zIndex);
				most = Math.max(most, deg);
				seen.add(Math.round(deg / 30));
				if ((deg > 91 && z < 200) || (deg < 89 && z >= 200)) wrong += 1;
				if (!(z > 60)) under += 1;
			}
			requestAnimationFrame(look);
		};
		requestAnimationFrame(look);
		await Projection.turning;
		going = false;
		return { from, first, frames, wrong, under, most, steps: seen.size, ms: Math.round(performance.now() - began) };
	};
	const clean = () => !st.querySelector('.jb-turn') && !st.classList.contains('jb-turning') && !st.querySelector('.navb.idx.riding') && Projection.turning === null;

	/* ---- one leaf on ---- */
	let t = await watch('actions');
	check('going on one tab lifts one leaf from the right', t.first.layer && t.first.leaves === 1 && t.first.dir === 'fwd' && t.first.promise, t.first);
	check('the pages under it are already the new ones', t.first.title === 'Actions');
	check('it carries the tab that changes sides, on both its faces', t.first.riding.join() === 'actions' && t.first.stubs[0].join() === 'Actions' && t.first.backs[0] === 1, [t.first.riding, t.first.stubs, t.first.backs]);
	check('nothing on it is live: no ids, no names, and it cannot be reached', t.first.live === 0 && t.first.inert, [t.first.live, t.first.inert]);
	check('a click on a page in the air lands on the layer, not on what is under it', t.first.hit.every((c) => c === 'jb-turn'), t.first.hit);
	check('but a tab can still be pressed', t.first.tabHit);
	check('the leaf may stand above the book while it turns', t.first.overflow === 'visible', t.first.overflow);
	check('it goes all the way over, through every part of the turn', t.most > 175 && t.steps >= 6 && t.frames > 20, [t.most, t.steps, t.frames]);
	check('and is never on the wrong side of the pile, or under the tabs', t.wrong === 0 && t.under === 0, [t.wrong, t.under]);
	check('it takes as long as a leaf takes', Math.abs(t.ms - JOURNAL.turn) < 220, t.ms);
	check('and leaves nothing behind', clean() && title() === 'Actions' && st.dataset.spread === 'read');

	/* ---- a jump on ---- */
	t = await watch('feats');
	const span = tabs.indexOf('feats') - tabs.indexOf('actions');
	check('a jump on lifts a leaf for each tab passed', t.first.leaves === Math.min(span, JOURNAL.leaves) && t.first.dir === 'fwd', [t.first.leaves, span]);
	check('each carrying its own tabs, the last one the tab being opened', t.first.riding.length === span && t.first.stubs.flat().length === span && t.first.stubs.at(-1).at(-1) === 'Feats', t.first.stubs);
	check('a beat apart, none ever on the wrong side', t.wrong === 0 && t.under === 0 && Math.abs(t.ms - (JOURNAL.turn + (t.first.leaves - 1) * JOURNAL.beat)) < 260, [t.wrong, t.under, t.ms]);
	check('and it ends on the tab asked for', clean() && title() === 'Feats', title());

	/* ---- back ---- */
	t = await watch('spellcasting');
	check('going back one tab lifts one leaf from the left', t.first.leaves === 1 && t.first.dir === 'rev' && t.first.riding.join() === 'feats', t.first);
	check('never on the wrong side', t.wrong === 0 && t.under === 0 && t.most > 175, [t.wrong, t.under, t.most]);
	check('and it ends there', clean() && title() === 'Spells', title());
	await go(tabs.at(-1));
	t = await watch(tabs[0]);
	check('a long jump back lifts four leaves and no more', t.first.leaves === JOURNAL.leaves && t.first.dir === 'rev', t.first.leaves);
	check('which between them carry every tab that changes sides', t.first.riding.length === tabs.length - 1 && t.first.stubs.flat().length === tabs.length - 1, t.first.stubs);
	check('none ever on the wrong side', t.wrong === 0 && t.under === 0, [t.wrong, t.under]);
	check('and it ends on the first spread, with nothing left behind', clean() && title() === 'Character' && st.dataset.spread === 'home');

	/* ---- what is on the leaves ---- */
	await go('actions');
	await T.read('Biotic Charge');
	press(tabBtn('inventory'));
	await wait(60);
	{
		const leaf = st.querySelector('.jb-tleaf');
		const front = leaf.querySelector('.jb-face.front');
		const under = st.querySelector('.jb-under');
		check('the leaf\'s face is the page being left, with what was read on it', front.querySelector('[data-slot="readout"] h3')?.textContent === 'Biotic Charge' && !!front.querySelector('[data-slot="running"]'));
		check('and the page it will come down on is still the old one until it does', under.classList.contains('l') && under.querySelector('.proj-t')?.textContent === 'Actions', under.querySelector('.proj-t')?.textContent);
		const paper = (el) => getComputedStyle(el).backgroundColor;
		check('the leaves are of the book\'s own paper', paper(front.querySelector('.jb-sheet')) === paper(st.querySelector('.jb-page.r')) && paper(under.querySelector('.jb-sheet')) === paper(st.querySelector('.jb-page.l')), [paper(front.querySelector('.jb-sheet')), paper(st.querySelector('.jb-page.r'))]);
	}
	await wait(JOURNAL.turn / 2 + 120);
	check('its back is the page being opened', st.querySelector('.jb-tleaf .jb-face.back .proj-t')?.textContent === 'Inventory', st.querySelector('.jb-tleaf .jb-face.back .proj-t')?.textContent);
	await Projection.turning;
	check('and the pages are down', clean() && title() === 'Inventory');

	/* ---- a page in the air keeps the dress of its own spread, not of the one being opened ---- */
	{
		// the card of field notes is a pasted slip with a shadow under it; a reading page is bare paper
		const slip = (el) => getComputedStyle(el).boxShadow !== 'none';
		const readoutIn = (root) => root.querySelector('.jb-print [data-slot="readout"]');
		const live = () => st.querySelector('.foldwrap [data-slot="readout"]');
		const spreadsOf = () => [...st.querySelectorAll('.jb-turn .jb-print:not(.jb-stubs)')].map((n) => n.dataset.spread);
		await go(tabs[0]);
		const home = getComputedStyle(live());
		const homeSlip = [home.boxShadow, home.backgroundColor, home.padding];
		press(tabBtn('actions'));
		await wait(60);
		const front = readoutIn(st.querySelector('.jb-tleaf .jb-face.front'));
		const frontNow = getComputedStyle(front);
		check('leaving the first page, the card on the lifting leaf is still the card', st.querySelector('.foldwrap').dataset.spread === 'read' && !slip(live()) && slip(front)
			&& [frontNow.boxShadow, frontNow.backgroundColor, frontNow.padding].join() === homeSlip.join(), { now: [frontNow.boxShadow, frontNow.backgroundColor, frontNow.padding], home: homeSlip });
		check('every page in the air says which spread it is of', spreadsOf().length >= 3 && spreadsOf().every((k) => k === 'home' || k === 'read') && spreadsOf().includes('home'), spreadsOf());
		await Projection.turning;
		await T.read('Biotic Charge');
		const reading = getComputedStyle(live());
		const page = [reading.boxShadow, reading.backgroundColor, reading.padding, getComputedStyle(live().querySelector('h3')).fontSize];
		press(tabBtn(tabs[0]));
		await wait(60);
		const under = readoutIn(st.querySelector('.jb-under.r'));
		const underNow = getComputedStyle(under);
		check('turning back to the first page, the reading page under the leaves does not become a great card', st.querySelector('.foldwrap').dataset.spread === 'home' && slip(live()) && !slip(under)
			&& [underNow.boxShadow, underNow.backgroundColor, underNow.padding, getComputedStyle(under.querySelector('h3')).fontSize].join() === page.join(), { now: [underNow.boxShadow, underNow.backgroundColor, underNow.padding], page });
		await wait(JOURNAL.turn / 2 + 120);
		const back = st.querySelector('.jb-tleaf .jb-face.back .jb-sheet .jb-print');
		check('and the page coming down is the first page, card and all', back?.dataset.spread === 'home' && !!readoutIn(back.parentElement) && slip(readoutIn(back.parentElement)), back?.dataset.spread);
		await Projection.turning;
		check('with nothing left behind', clean() && title() !== 'Actions');
		await go('inventory');
	}

	/* ---- interrupted ---- */
	press(tabBtn('skills'));
	await wait(200);
	press(tabBtn('actions'));
	await wait(40);
	check('another tab pressed while pages are in the air starts again from where they were going', st.querySelectorAll(':scope > .jb-turn').length === 1 && st.querySelector('.jb-tleaf').classList.contains('rev') && title() === 'Actions',
		[st.querySelectorAll(':scope > .jb-turn').length, title()]);
	await Projection.turning;
	await wait(JOURNAL.turn + 3 * JOURNAL.beat);
	check('and ends where it was last sent, with nothing left behind', clean() && title() === 'Actions', [title(), !!st.querySelector('.jb-turn'), st.classList.contains('jb-turning')]);
	press(tabBtn('inventory'));
	await wait(150);
	Projection.render();
	await wait(60);
	check('a page redrawn while a leaf is in the air just shows itself', !st.querySelector('.jb-turn') && title() === 'Inventory' && !st.querySelector('.navb.idx.riding'));
	await Projection.turning;
	await wait(60);
	check('and the turn it cut short leaves nothing behind', clean());

	/* ---- the book's shadow is never cut off at the board's edge ---- */
	{
		await Projection.turning;
		const board = st.querySelector('.jb-board.l');
		const edge = st.getBoundingClientRect(), cover = board.getBoundingClientRect();
		const shadow = getComputedStyle(board).boxShadow;
		// how far the shadow is thrown: the largest length in it, to the board's own scale
		const reach = Math.max(...(shadow.match(/-?[\d.]+px/g) ?? ['0']).map(parseFloat)) * (edge.width / 1280);
		check('at rest the book\'s shadow runs past the board, and the stage does not cut it off', !st.querySelector('.jb-turn') && !st.classList.contains('jb-turning') && getComputedStyle(st).overflow === 'visible'
			&& shadow !== 'none' && cover.left - reach < edge.left, { overflow: getComputedStyle(st).overflow, shadow, cover: cover.left, edge: edge.left, reach });
	}

	/* ---- the Journal's looks, and the other devices ---- */
	for (const look of ['grove', 'chart', 'logbook']) {
		game.settings.set(null, 'device', look);
		await wait(250);
		const now = stage();
		// two tabs on from wherever the last look left it, round to the start again
		const here = [...now.querySelectorAll('.foldwrap > .navb.idx')].map((b) => b.dataset.k);
		const next = here[(here.indexOf(now.querySelector('.foldwrap > .navb.idx.on').dataset.k) + 2) % here.length];
		press(now.querySelector(`.foldwrap > .navb.idx[data-k="${next}"]`));
		await wait(40);
		const paper = (el) => getComputedStyle(el).backgroundColor;
		check(`${look}: its shadow is not cut off either`, getComputedStyle(now).overflow === 'visible', getComputedStyle(now).overflow);
		check(`${look}: its pages turn too, in its own paper`, now.dataset.look === look && !!now.querySelector('.jb-tleaf') && paper(now.querySelector('.jb-tleaf .jb-sheet')) === paper(now.querySelector('.jb-page.r')),
			[now.dataset.look, !!now.querySelector('.jb-tleaf')]);
		await Projection.turning;
		await wait(60);
	}
	for (const other of ['omni', 'vambrace', 'shield']) {
		game.settings.set(null, 'device', other);
		await wait(250);
		const now = stage();
		const second = now.querySelectorAll('.navb')[1];
		press(second);
		await wait(60);
		// the Raised Shield stands past its board by its own rules
		if (other !== 'shield') check(`${other}: and the stage still cuts it off at the board's edge`, getComputedStyle(now).overflow === 'hidden', getComputedStyle(now).overflow);
		check(`${other}: no pages to turn, and no spread`, !now.querySelector('.jb-turn') && Projection.turning === null && now.dataset.spread === undefined && !now.style.getPropertyValue('--jb-wl') && second.dataset.k === now.querySelector('.navb.on')?.dataset.k,
			[now.dataset.spread, now.style.getPropertyValue('--jb-wl')]);
	}
	game.settings.set(null, 'device', 'journal');
	await wait(250);
	return T.out.splice(0);
};

/*
 * Opening: the writing blooms out from the spine as one mask over all of it. A mask to each panel,
 * each laid about the spine, is drawn by the browser onto a small panel it lies wholly outside of,
 * so the index tabs flashed as the bloom began.
 */
const opening = async () => {
	const { check, wait, stage } = T;
	const { DeviceChrome: hud, store } = SFH;
	hud.setPower(false, { silent: true });
	await wait(300);
	store.sequences = true;
	hud.setPower(true);
	await wait(3650);
	const st = stage();
	const fold = st.querySelector(':scope > .foldwrap');
	const f = getComputedStyle(fold);
	const size = parseFloat(f.maskSize);
	const [x, y] = f.maskPosition.split(' ').map(parseFloat);
	check('opening: the writing blooms in as the book lies open', st.classList.contains('sfh-seq-on') && f.animationName === 'sfh-jbBloom' && f.maskRepeat === 'no-repeat' && size > 20 && size < 900, { cls: st.className, name: f.animationName, size });
	check('opening: one bloom over all of it, about the spine', Math.abs(x + size / 2 - 640) < 1 && Math.abs(y + size / 2 - 434) < 1, { x, y, size });
	const own = [...st.querySelectorAll('.foldwrap .slot, .foldwrap .navb')].filter((el) => { const c = getComputedStyle(el); return c.animationName !== 'none' || c.maskImage !== 'none'; });
	check('opening: no panel or tab has a mask of its own, to flash where the bloom has not reached', st.querySelectorAll('.foldwrap .navb.idx').length > 3 && !own.length, own.map((el) => el.className));
	await wait(2600);
	store.sequences = false;
	const after = getComputedStyle(stage().querySelector(':scope > .foldwrap'));
	check('opening: and once it is in, nothing is left over the pages', !stage().classList.contains('sfh-seq-on') && after.maskImage === 'none' && after.filter === 'none', { cls: stage().className, mask: after.maskImage, filter: after.filter });
	return T.out.splice(0);
};

/* For someone who asks for less motion (set from outside the page). */
const still = async () => {
	const { check, wait, stage, tabBtn, Projection, title, press } = T;
	const st = stage();
	const to = [...st.querySelectorAll('.foldwrap > .navb.idx')].map((b) => b.dataset.k).find((k) => k !== st.querySelector('.foldwrap > .navb.idx.on').dataset.k && k !== 'character');
	press(tabBtn(to));
	await wait(60);
	check('for someone who asks for less motion the pages are simply there', matchMedia('(prefers-reduced-motion: reduce)').matches && !st.querySelector('.jb-turn') && Projection.turning === null && st.querySelector('.foldwrap > .navb.idx.on').dataset.k === to, title());
	return T.out.splice(0);
};

const page = await browser.newPage();
await page.setViewport({ width: 1600, height: 900, deviceScaleFactor: 1.25 });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`file:///${dir}/harness-device.html`);
await new Promise((r) => setTimeout(r, 900));
await page.evaluate(setUp);
results.push(...await page.evaluate(spreads));
if (shotsTo) {
	await page.evaluate(async () => { await T.go('feats'); await T.read('Battle-Hardened'); });
	await page.screenshot({ path: `${shotsTo}/journal-spread-reading.png` });
	await page.evaluate(() => T.go('character'));
}
results.push(...await page.evaluate(turns));
if (shotsTo) {
	await page.evaluate(async () => {
		await T.go('actions');
		T.press(T.tabBtn('feats'));
		await T.wait(360);
		document.getAnimations().forEach((a) => a.pause());
	});
	await page.screenshot({ path: `${shotsTo}/journal-spread-turning.png` });
	await page.evaluate(async () => { document.getAnimations().forEach((a) => a.play()); await T.Projection.turning; await T.wait(1400); });
}
results.push(...await page.evaluate(opening));
await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
results.push(...await page.evaluate(still));
await page.close();
await browser.close();

let failed = 0;
for (const r of results) {
	if (!r.ok) failed += 1;
	console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.ok ? '' : `  ${r.detail}`}`);
}
if (errors.length) console.log('page errors:', errors);
console.log(failed || errors.length ? `FAIL: ${failed} of ${results.length} checks failed` : `PASS: ${results.length} checks`);
process.exit(failed || errors.length ? 1 : 0);
