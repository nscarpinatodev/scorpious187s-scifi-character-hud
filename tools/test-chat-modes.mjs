/*
 * A private message says so, on its card in the chat and on the projection's Latest strip: a
 * private GM roll, a blind roll, a self roll, or a whisper and between whom, for whoever is
 * looking. A message the whole table sees is left as it is.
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
await new Promise((r) => setTimeout(r, 900));
// a folder given on the command line gets a picture of the links card on a few devices
const shotsTo = process.argv[2];
if (shotsTo) await page.exposeFunction('__shot', (name, clip) => page.screenshot({ path: `${shotsTo}/chat-${name}.png`, clip }));

const results = await page.evaluate(async () => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { messageMode, markMessage } = await import('../scripts/interface/chat-modes.mjs');
	const { Projection, actor } = SFH;

	// the table: a GM, and two players
	const people = {
		gm: { id: 'gm', name: 'Nick', isGM: true },
		ann: { id: 'ann', name: 'Ann', isGM: false, character: actor },
		bo: { id: 'bo', name: 'Bo', isGM: false },
		gm2: { id: 'gm2', name: 'Cass', isGM: true },
	};
	let me = people.gm;
	game.users = Object.assign(Object.values(people), { get: (id) => people[id] ?? null });
	Object.defineProperty(game, 'user', { configurable: true, get: () => me });
	const msg = (author, whisper = [], extra = {}) => ({ author: people[author], whisper, blind: false, isRoll: false, ...extra });
	const label = (m) => messageMode(m)?.label ?? null;
	const kind = (m) => messageMode(m)?.kind ?? null;

	/* ---- what each is ---- */
	check('one the whole table sees is left alone', messageMode(msg('ann')) === null && messageMode(msg('ann', [], { isRoll: true })) === null);
	const gmRoll = msg('ann', ['gm'], { isRoll: true });
	check("a player's private GM roll, to the GM", kind(gmRoll) === 'private' && label(gmRoll) === 'Private roll by Ann: GM only', label(gmRoll));
	me = people.ann;
	check('and to the player who rolled it', label(gmRoll) === 'Private roll: GM only', label(gmRoll));
	me = people.bo;
	check('and to another player, who sees that something was rolled', label(gmRoll) === 'Private roll by Ann: GM only', label(gmRoll));
	me = people.gm;
	// with one GM, Foundry stores the GM's private roll as it does a self roll: to the GM alone
	check("the GM's own private roll, with another GM at the table", label(msg('gm', ['gm', 'gm2'], { isRoll: true })) === 'Private roll: GM only', label(msg('gm', ['gm', 'gm2'], { isRoll: true })));
	check('a whisper between GMs is a whisper, not a roll', label(msg('gm', ['gm2'])) === 'Whisper to Cass');
	const blind = msg('ann', ['gm'], { isRoll: true, blind: true });
	check('a blind roll, to the GM', kind(blind) === 'blind' && label(blind) === 'Blind roll: the player cannot see it', label(blind));
	me = people.ann;
	check('and to the player who rolled it', label(blind) === 'Blind roll: only the GM sees the result', label(blind));
	check('a self roll, to whoever rolled it', kind(msg('ann', ['ann'], { isRoll: true })) === 'self' && label(msg('ann', ['ann'], { isRoll: true })) === 'Self roll');
	me = people.gm;
	check('and to the GM, with whose it is', label(msg('ann', ['ann'], { isRoll: true })) === 'Self roll · Ann', label(msg('ann', ['ann'], { isRoll: true })));
	const whisper = msg('ann', ['bo']);
	me = people.ann;
	check('a whisper, to whoever sent it', kind(whisper) === 'whisper' && label(whisper) === 'Whisper to Bo', label(whisper));
	me = people.bo;
	check('to whoever it is for', label(whisper) === 'Whisper from Ann', label(whisper));
	me = people.gm;
	check('and to the GM, between whom', label(whisper) === 'Whisper from Ann to Bo', label(whisper));
	me = people.ann;
	check('a whisper to the GM is from whom, to whoever it is for', (() => { me = people.gm; return label(msg('ann', ['gm'])) === 'Whisper from Ann'; })());
	check('one to several names them all', (() => { me = people.gm; return label(msg('gm', ['ann', 'bo'])) === 'Whisper to Ann, Bo'; })(), label(msg('gm', ['ann', 'bo'])));
	me = people.gm;

	/* ---- on the card ---- */
	const card = () => {
		const li = document.createElement('li');
		li.className = 'chat-message message flexcol whisper';
		li.innerHTML = `<header class="message-header flexrow"><h4 class="message-sender">Ann</h4><span class="message-metadata"><time>now</time></span>
			<span class="whisper-to">To: Nick</span><span class="flavor-text">Stealth check</span></header><div class="message-content">17</div>`;
		document.getElementById('chat-log-test')?.remove();
		const log = document.createElement('ol');
		log.id = 'chat-log-test';
		log.className = 'chat-log';
		log.append(li);
		document.body.append(log);
		return li;
	};
	let li = card();
	markMessage(gmRoll, li);
	const tag = li.querySelector('.sfh-mode');
	check('the card says what it is', tag?.textContent.trim() === 'Private roll by Ann: GM only' && li.classList.contains('sfh-mode-private'), li.outerHTML.slice(0, 200));
	check('in its header, before the flavor', tag?.parentElement === li.querySelector('.message-header') && tag.nextElementSibling?.matches('.whisper-to'));
	check("and Foundry's own To: line, which says less, is not shown as well", getComputedStyle(li.querySelector('.whisper-to')).display === 'none');
	check('it can be read: a label, not a tint alone', tag.getBoundingClientRect().height > 10 && getComputedStyle(tag).display !== 'none');
	markMessage(gmRoll, li);
	check('drawn again, it is marked once', li.querySelectorAll('.sfh-mode').length === 1);
	li = card();
	markMessage(msg('ann'), li);
	check('one everyone sees has no label', !li.querySelector('.sfh-mode') && !li.classList.contains('sfh-moded') && getComputedStyle(li.querySelector('.whisper-to')).display !== 'none');
	li = card();
	markMessage(blind, li);
	const blindTag = li.querySelector('.sfh-mode');
	li = card();
	markMessage(msg('ann', ['bo']), li);
	const whisperTag = li.querySelector('.sfh-mode');
	check('a blind roll and a whisper are told apart by color too', getComputedStyle(blindTag).borderTopColor !== getComputedStyle(whisperTag).borderTopColor);

	/* ---- the Latest strip ---- */
	await game.settings.set(null, 'device', 'omni');
	await wait(150);
	SFH.DeviceChrome.setPower(true, { silent: true });
	await wait(500);
	const roll = (id, extra) => ({ id, rolls: [{ formula: '1d20 + 9', total: 21 }], isContentVisible: true, visible: true, actor, flags: {}, flavor: '<h4>Stealth</h4>', whisper: [], blind: false, isRoll: true, author: people.ann, ...extra });
	const strip = () => document.querySelector('#sfh-projection [data-slot="latest"]');
	Projection.noteRoll(roll('r1', { whisper: ['gm'] }));
	await wait(80);
	const mark = strip()?.querySelector('.l-m');
	check('a private roll says so on the Latest strip', !!mark && mark.classList.contains('sfh-mode-private') && mark.dataset.tooltip === 'Private roll by Ann: GM only', strip()?.innerHTML.slice(0, 200));
	Projection.noteRoll(roll('r2'));
	await wait(80);
	check('one the table saw has no mark', /Stealth/.test(strip()?.textContent ?? '') && !strip().querySelector('.l-m'));
	SFH.DeviceChrome.setPower(false, { silent: true });

	/* ---- PF2e's header with a portrait: a grid of named places ---- */
	{
		const sheet = document.head.appendChild(document.createElement('link'));
		sheet.rel = 'stylesheet';
		sheet.href = 'file:///C:/Users/djsco/AppData/Local/FoundryVTT/Data/systems/pf2e/styles/pf2e.css';
		await new Promise((r) => { sheet.onload = r; sheet.onerror = r; setTimeout(r, 3000); });
		// the damage-taken card, with its Undo, whispered by the GM to the GM alone
		const li = document.createElement('li');
		li.className = 'chat-message message flexcol whisper';
		li.style.cssText = 'width:300px;list-style:none';
		li.innerHTML = `<header class="message-header with-image"><div class="portrait token-image"><img src="" width="36" height="36" alt=""></div>
			<h4 class="message-sender">Wolf</h4><span class="user">Gamemaster</span>
			<span class="message-metadata"><time class="message-timestamp">17s ago</time></span><span class="whisper-to">To: Gamemaster</span></header>
			<div class="message-content"><section class="damage-taken"><span>Wolf takes 11 damage.</span><button type="button" data-action="revert-damage">Undo</button></section></div>`;
		document.getElementById('chat-log-test')?.remove();
		const log = document.createElement('ol');
		log.id = 'chat-log-test';
		log.append(li);
		document.body.append(log);
		check('the PF2e stylesheet is in, and lays the header out as a grid', getComputedStyle(li.querySelector('.message-header')).display === 'grid');
		markMessage(msg('gm', ['gm']), li);
		const tag = li.querySelector('.sfh-mode');
		const box = (el) => el.getBoundingClientRect();
		const [t, img, name, content] = [tag, li.querySelector('.portrait'), li.querySelector('.message-sender'), li.querySelector('.message-content')].map(box);
		check('PF2e: the label is under the portrait and the name, not beside the portrait', t.top >= Math.max(img.bottom, name.bottom) - 0.5, [Math.round(t.top), Math.round(img.bottom), Math.round(name.bottom)]);
		check('PF2e: on one line, from the header\'s left edge', t.height < 24 && Math.abs(t.left - box(li.querySelector('.message-header')).left) < 1, [Math.round(t.height), Math.round(t.left)]);
		check('PF2e: and over the message, not on it', t.bottom <= content.top + 0.5, [Math.round(t.bottom), Math.round(content.top)]);

		/* ---- a label longer than the card is wide: it wraps, in the card ---- */
		people.darth = { id: 'darth', name: 'Darth', isGM: false };
		people.mcp = { id: 'mcp', name: 'Master Control Program', isGM: false };
		people.run = { id: 'run', name: 'MasterControlProgramOfTheWholeGrid', isGM: false };
		const long = (to, html) => {
			const card = document.createElement('li');
			card.className = 'chat-message message flexcol whisper';
			card.style.cssText = 'width:270px;list-style:none;overflow:hidden';
			card.innerHTML = html;
			log.append(card);
			markMessage(msg('darth', [to]), card);
			const [label, header, body] = [card.querySelector('.sfh-mode'), card.querySelector('.message-header'), card.querySelector('.message-content')];
			return {
				text: label.textContent.trim(),
				inside: box(label).right <= box(header).right + 0.5 && header.scrollWidth <= header.clientWidth + 1,
				lines: Math.round(box(label).height / parseFloat(getComputedStyle(label).lineHeight)),
				clear: box(label).bottom <= box(body).top + 0.5,
				at: [Math.round(box(label).right), Math.round(box(header).right), header.scrollWidth, header.clientWidth, Math.round(box(label).height)],
			};
		};
		const grid = `<header class="message-header with-image"><div class="portrait token-image"><img src="" width="36" height="36" alt=""></div>
			<h4 class="message-sender">SERPH-07 (Seraph)</h4><span class="user">Darth</span>
			<span class="message-metadata"><time class="message-timestamp">17s ago</time></span><span class="whisper-to">To: Master Control Program</span></header>
			<div class="message-content">Character created.</div>`;
		const row = `<header class="message-header flexrow"><h4 class="message-sender">Darth</h4><span class="message-metadata"><time>now</time></span>
			<span class="whisper-to">To: Master Control Program</span></header><div class="message-content">Character created.</div>`;
		let wide = long('mcp', grid);
		check('PF2e: a long label says it all', wide.text === 'Whisper from Darth to Master Control Program', wide.text);
		check('PF2e: a label longer than the card stays in the card', wide.inside, wide.at);
		check('PF2e: on a second line', wide.lines >= 2, wide.at);
		check('PF2e: and still over the message', wide.clear, wide.at);
		wide = long('run', grid);
		check('PF2e: a name with no spaces to break at stays in the card too', wide.inside && wide.clear, wide.at);
		wide = long('mcp', row);
		check("in Foundry's own header, a long label stays in the card", wide.inside && wide.lines >= 2 && wide.clear, wide.at);
		wide = long('run', row);
		check('and a name with no spaces', wide.inside && wide.clear, wide.at);
		log.remove();

		/* ---- PF2e's Undo on a damage-taken card: the system paints it a light tan of its own ---- */
		const { DEVICES } = await import('../scripts/constants.mjs');
		const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
		const rgba = (c) => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = '#000'; ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
		const lum = (c) => { const [r, g, b] = rgba(c).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
		const over = (top, under) => { const [t, u] = [rgba(top), rgba(under)]; const k = t[3] / 255; return `rgb(${[0, 1, 2].map((i) => Math.round(t[i] * k + u[i] * (1 - k))).join(' ')})`; };
		const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
		const chatLog = document.querySelector('#chat .chat-log');
		// templates/chat/damage/damage-taken.hbs, in a message as PF2e posts it
		chatLog.insertAdjacentHTML('beforeend', `<li class="chat-message message flexcol" id="undo-card"><header class="message-header flexrow"><h4 class="message-sender">Artoria</h4><span class="message-metadata"><time>19s ago</time></span></header>
			<div class="message-content"><section class="damage-taken"><span class="statements">Artoria is healed for 50 damage.</span>
			<button type="button" class="revert-damage" data-action="revertDamage"><i class="fa-solid fa-rotate-left"></i></button></section></div></li>`);
		const card = document.getElementById('undo-card');
		const undo = card.querySelector('button.revert-damage');
		/** How well the Undo's arrow reads on its button, the button as it lands on the card. */
		const reads = () => {
			const css = (el) => getComputedStyle(el);
			const ground = over(css(card).backgroundColor, over(css(document.getElementById('chat')).backgroundColor, '#10141a'));
			return contrast(css(undo.querySelector('i')).color, over(css(undo).backgroundColor, ground));
		};
		// an action's card as PF2e posts it: a link to an item, the box that asks for a check, an
		// action, an inline roll, a link to an effect, and the secret and private kinds of each
		chatLog.insertAdjacentHTML('beforeend', `<li class="chat-message message flexcol" id="links-card"><header class="message-header flexrow"><h4 class="message-sender">Renfrie</h4><span class="message-metadata"><time>31s ago</time></span></header>
			<div class="message-content"><div class="pf2e chat-card action-card"><section class="card-content">
			<p><strong>Requirements</strong> You're wearing or holding a <a class="content-link" data-link data-uuid="Compendium.pf2e.equipment-srd.Item.x"><i class="fa-solid fa-suitcase"></i>Healer's Toolkit</a></p>
			<p>Attempt a <a class="inline-check with-repost" data-pf2-check="medicine" data-pf2-dc="20"><i class="fa-solid fa-dice-d20"></i><span class="label">Medicine</span><i class="fa-solid fa-comment-alt repost" data-pf2-repost></i></a> check, or <span data-pf2-action="treat-disease" data-pf2-glyph="A">Treat Disease</span>.</p>
			<p>A secret <a class="inline-check" data-pf2-check="perception" data-pf2-traits="secret"><i class="fa-solid fa-dice-d20"></i><span class="label">Perception</span></a> check, and rolls:
			<a class="inline-roll roll"><i class="fa-solid fa-dice-d20"></i>2d8+4</a> <a class="inline-roll roll blindroll"><i class="fa-solid fa-dice-d20"></i>1d20</a> <a class="inline-roll roll gmroll"><i class="fa-solid fa-dice-d20"></i>1d6</a></p>
			<p><a class="content-link" data-link data-uuid="Compendium.pf2e.equipment-effects.Item.y"><i class="fa-solid fa-person-rays"></i>Effect: Treat Disease (Success)</a></p>
			</section></div></div></li>`);
		const linksCard = document.getElementById('links-card');
		/** Each link and box in the card whose words, or whose icon, cannot be read on it as it lands on the card. */
		const lost = () => {
			const css = (el) => getComputedStyle(el);
			const ground = over(css(linksCard).backgroundColor, over(css(document.getElementById('chat')).backgroundColor, '#10141a'));
			const bad = [];
			for (const el of linksCard.querySelectorAll('.message-content :is(a, span[data-pf2-action])')) {
				const on = over(css(el).backgroundColor, ground);
				const words = contrast(css(el.querySelector('.label') ?? el).color, on);
				const icon = el.querySelector('i') ? contrast(css(el.querySelector('i')).color, on) : 9;
				const said = `${el.className || 'action'}${el.dataset.pf2Traits ? ' secret' : ''}`;
				if (words < 4.5) bad.push(`${said}: ${words.toFixed(2)}`);
				if (icon < 3) bad.push(`${said} icon: ${icon.toFixed(2)}`);
			}
			return bad;
		};
		const unread = { on: [], off: [] };
		const faint = { on: [], off: [] };
		for (const id of Object.keys(DEVICES)) {
			if (SFH.DeviceChrome.power) SFH.DeviceChrome.setPower(false, { silent: true });
			await game.settings.set(null, 'device', id);
			await wait(150);
			SFH.DeviceChrome.setPower(true, { silent: true });
			for (const chat of ['on', 'off']) {
				document.body.dataset.sfhChat = chat;
				await wait(600); // Foundry's buttons fade their colors in
				if (reads() < 3) faint[chat].push(`${id}: ${reads().toFixed(2)}`);
				if (lost().length) unread[chat].push(`${id}: ${lost().join(', ')}`);
				// the Journal's interface in the dark: its paper is leather, and its ink light
				if (id === 'journal') {
					document.body.dataset.sfhDark = 'on';
					await wait(600);
					if (lost().length) unread[chat].push(`${id} in the dark: ${lost().join(', ')}`);
					if (globalThis.__shot && chat === 'on') await globalThis.__shot('links-journal-dark', linksCard.getBoundingClientRect().toJSON());
					document.body.dataset.sfhDark = 'off';
				}
				if (globalThis.__shot && chat === 'on' && ['omni', 'crystal'].includes(id)) await globalThis.__shot(`links-${id}`, linksCard.getBoundingClientRect().toJSON());
			}
		}
		check('PF2e: a link, a check box, an action and an inline roll can each be read in a card, on every device', !unread.on.length, unread.on);
		check('PF2e: and with the chat left as the system draws it', !unread.off.length, unread.off);
		linksCard.remove();
		check("PF2e: the Undo's arrow reads on its button, on every device", !faint.on.length, faint.on);
		check('PF2e: and with the chat left as the system draws it', !faint.off.length, faint.off);
		const size = undo.getBoundingClientRect();
		check('PF2e: the Undo is still the small square the system makes it', Math.abs(size.width - size.height) < 2 && size.width < 34, [size.width, size.height]);
		SFH.DeviceChrome.setPower(false, { silent: true });
		card.remove();
		sheet.remove();
	}
	return out;
});

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
