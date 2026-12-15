/*
 * Foundry's sidebar under every device and look (tools/harness-sidebar.html, Foundry 14's own markup
 * and stylesheet): the directories' folder rows read on the device's own folder color and on a color
 * the GM gave a folder; the folders' plus badge is lit in the device's color; Foundry's white
 * placeholder art has an ink tile behind it on a page, and nothing behind it on glass; entries read
 * on the panel; the Compendium's packs stay light on their banners; the Settings tab's headings fit
 * the sidebar; the chat's message modes keep their size and light the one in use; and a tab popped
 * out of the sidebar is the same panel in a window of its own.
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
await page.setViewport({ width: 1400, height: 820 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(`file:///${dir}/harness-sidebar.html`);
await page.waitForFunction(() => globalThis.SFH?.ready);

const results = await page.evaluate(async () => {
	const out = [];
	const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
	const wait = (ms) => new Promise((r) => setTimeout(r, ms));
	const { DEVICES } = await import('../scripts/constants.mjs');

	// any CSS color, as the browser paints it: [r, g, b, a] in 0..255
	const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
	const rgba = (css) => {
		ctx.clearRect(0, 0, 1, 1);
		ctx.fillStyle = '#000';
		ctx.fillStyle = css;
		ctx.fillRect(0, 0, 1, 1);
		return [...ctx.getImageData(0, 0, 1, 1).data];
	};
	const lum = (css) => {
		const [r, g, b] = rgba(css).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
		return 0.2126 * r + 0.7152 * g + 0.0722 * b;
	};
	// a translucent color as it lands on what is under it
	const over = (top, under) => {
		const [t, u] = [rgba(top), rgba(under)];
		const k = t[3] / 255;
		return `rgb(${[0, 1, 2].map((i) => Math.round(t[i] * k + u[i] * (1 - k))).join(' ')})`;
	};
	const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
	const same = (a, b) => rgba(a).slice(0, 3).every((v, i) => Math.abs(v - rgba(b)[i]) <= 2);
	const css = (el, prop, pseudo) => getComputedStyle(el, pseudo)[prop];
	const token = (name) => getComputedStyle(document.body).getPropertyValue(name).trim();

	// every device and look, and the two that have a dark interface, in the dark
	const wearing = [...Object.keys(DEVICES).map((id) => [id, false]), ['journal', true], ['grove', true], ['chart', true], ['logbook', true]];
	const fails = {};
	const note = (what, id, detail) => ((fails[what] ??= []).push(detail === undefined ? id : `${id}: ${detail}`));

	for (const [id, dark] of wearing) {
		const label = dark ? `${id} (dark)` : id;
		SFH.wear(id);
		SFH.dark(dark);
		SFH.show('actors');
		await wait(650); // Foundry's buttons fade their colors in

		const tab = document.getElementById('actors');
		const panel = over(css(tab, 'backgroundColor'), '#10141a'); // over the map
		const [plain, colored] = tab.querySelectorAll('.directory-list > .folder > .folder-header');
		const plainBg = over(css(plain, 'backgroundColor'), over(panel, '#10141a'));
		const coloredBg = colored.style.backgroundColor;

		if (contrast(css(plain, 'color'), plainBg) < 4.5) note('folder names read on the folder row', label, contrast(css(plain, 'color'), plainBg).toFixed(2));
		if (contrast(css(colored, 'color'), coloredBg) < 4.5) note("folder names read on a GM's folder color", label, contrast(css(colored, 'color'), coloredBg).toFixed(2));
		for (const b of colored.querySelectorAll('.create-button')) {
			if (contrast(css(b, 'color'), coloredBg) < 3) note("a colored folder's buttons read on it", label, contrast(css(b, 'color'), coloredBg).toFixed(2));
			if (rgba(css(b, 'backgroundColor'))[3] > 10) note("a colored folder's buttons are not filled boxes", label, css(b, 'backgroundColor'));
		}
		const badge = plain.querySelector('.icon-plus');
		if (!same(css(badge, 'backgroundColor', '::after'), token('--sfh-hot'))) note("the folders' plus badge is the device's color", label, css(badge, 'backgroundColor', '::after'));
		if (contrast(css(badge, 'color', '::after'), css(badge, 'backgroundColor', '::after')) < 3) note('the plus reads on its badge', label);

		// PF2e's party row, in the system's own dark red
		const party = tab.querySelector('ol.parties header.active');
		const partyBg = css(party, 'backgroundColor');
		if (contrast(css(party.querySelector('.folder-name'), 'color'), partyBg) < 4.5) note("PF2e's party row reads on its red", label, contrast(css(party.querySelector('.folder-name'), 'color'), partyBg).toFixed(2));
		for (const b of party.querySelectorAll('button')) {
			if (contrast(css(b, 'color'), partyBg) < 3 || rgba(css(b, 'backgroundColor'))[3] > 10) note("its buttons are its lettering, not boxes", label, [css(b, 'color'), css(b, 'backgroundColor')]);
		}

		const thumb = tab.querySelector('img.thumbnail');
		const tile = css(thumb, 'backgroundColor');
		// a page is written on in ink: pale paper, or a strong color under black (the Smuggler's Log's sea green)
		const page = lum(panel) > 0.4 || lum(token('--sfh-text')) < lum(panel);
		if (page && (rgba(tile)[3] < 200 || lum(tile) > 0.2)) note("white placeholder art has an ink tile on a page", label, tile);
		if (!page && rgba(tile)[3] > 10) note('and nothing behind it on glass', label, tile);

		const name = tab.querySelector('.directory-item.entry .entry-name');
		if (contrast(css(name, 'color'), panel) < 4.5) note('entry names read on the panel', label, contrast(css(name, 'color'), panel).toFixed(2));

		SFH.show('playlists');
		await wait(50);
		const volumes = document.querySelector('#playlists .global-control > header');
		const band = over(css(volumes, 'backgroundColor'), over(css(document.getElementById('playlists'), 'backgroundColor'), '#10141a'));
		if (contrast(css(volumes, 'color'), band) < 4.5) note("the Playlists tab's own headers read", label, contrast(css(volumes, 'color'), band).toFixed(2));

		// a track's loop button: lit while it loops, dimmed while it does not; in the sidebar and popped out
		await wait(600); // Foundry's buttons fade their colors in
		const ground = over(css(document.getElementById('playlists'), 'backgroundColor'), '#10141a');
		/** How strongly a button's icon stands on the panel, its opacity counted. */
		const stands = (b) => {
			const [r, g, bl] = rgba(css(b, 'color'));
			const a = Number(css(b, 'opacity'));
			const [gr, gg, gb] = rgba(ground);
			const mix = (x, y) => Math.round(x * a + y * (1 - a));
			return contrast(`rgb(${mix(r, gr)}, ${mix(g, gg)}, ${mix(bl, gb)})`, ground);
		};
		const loops = (root) => {
			const [on, off] = root.querySelectorAll('.playlist [data-action="soundRepeat"]');
			const cannot = root.querySelector('.playlist button:disabled');
			const can = root.querySelector('.playlist [data-action="playlistForward"]');
			return { on: stands(on), off: stands(off), cannot: stands(cannot), can: stands(can), stop: css(root.querySelector('.playlist [data-action="playlistStop"]'), 'color') };
		};
		const seen = loops(document.getElementById('playlists'));
		if (seen.off > seen.on * 0.7) note('a loop that is off is dimmer than one that is on', label, [seen.on.toFixed(2), seen.off.toFixed(2)]);
		if (seen.off < 1.8) note('and can still be made out', label, seen.off.toFixed(2));
		if (seen.on < 4.5) note('a loop that is on reads', label, seen.on.toFixed(2));
		if (seen.cannot > seen.can * 0.7) note('a button that cannot be used is dimmer than one that can', label, [seen.can.toFixed(2), seen.cannot.toFixed(2)]);
		if (!same(seen.stop, token('--sfh-hot'))) note("the stop button is the device's color", label, seen.stop);
		SFH.popout('playlists');
		await wait(650);
		const popped = loops(document.querySelector('.sidebar-popout'));
		if (popped.off > popped.on * 0.7 || popped.cannot > popped.can * 0.7) note('popped out, the same', label, [popped.on.toFixed(2), popped.off.toFixed(2), popped.can.toFixed(2), popped.cannot.toFixed(2)]);
		document.querySelector('.sidebar-popout').remove();

		SFH.show('compendium');
		await wait(50);
		for (const pack of document.querySelectorAll('#compendium .compendium')) {
			if (lum(css(pack, 'color')) < 0.6) note("the packs' names stay light on their banners", label, css(pack, 'color'));
		}

		SFH.show('settings');
		await document.fonts.ready;
		SFH.fit();
		await wait(30);
		for (const h of document.querySelectorAll('#settings :is(h1, h4)')) {
			const r = document.createRange();
			r.selectNodeContents(h);
			const text = r.getBoundingClientRect();
			const box = h.getBoundingClientRect();
			if (text.left < box.left - 1 || text.right > box.right + 1) note("the Settings tab's headings fit the sidebar", label, h.textContent);
		}

		SFH.show('chat');
		await wait(50);
		const modes = [...document.querySelectorAll('#message-modes .ui-control')];
		if (modes.some((b) => Math.round(b.getBoundingClientRect().width) !== 32)) note('the message modes keep their size', label, modes.map((b) => b.getBoundingClientRect().width));
		const lit = modes.find((b) => b.getAttribute('aria-pressed') === 'true');
		// lit in the device's color, or inked in on a page: either way, not like the others
		const unlit = modes.find((b) => b !== lit);
		const looks = (b) => [css(b, 'borderTopColor'), css(b, 'backgroundColor'), css(b, 'color'), css(b, 'boxShadow')].join();
		if (!lit || looks(lit) === looks(unlit)) note('the message mode in use is lit', label);

		SFH.popout('actors');
		await wait(50);
		const win = document.querySelector('.sidebar-popout');
		if (css(win, 'backgroundColor') !== css(tab, 'backgroundColor')) note('a popped-out tab is the same panel', label, [css(win, 'backgroundColor'), css(tab, 'backgroundColor')]);
		if (!same(css(win, 'borderTopColor'), token('--sfh-line'))) note('framed in the device\'s line', label, css(win, 'borderTopColor'));
		const winFolder = win.querySelector('.folder > .folder-header');
		if (css(winFolder, 'boxShadow') === 'none') note('and its folders are dressed as the sidebar\'s', label);
		const winThumb = win.querySelector('img.thumbnail');
		if (css(winThumb, 'backgroundColor') !== tile) note('its art tiled as the sidebar\'s', label);
		win.remove();
	}

	/*
	 * A right-click menu, as Foundry builds it (client/applications/ux/context-menu.mjs) and as
	 * D&D 5e dresses its own, the one on a character's things. It opens over anything, a system's
	 * light sheet as often as not, so it is judged over white: nothing shows through it, its
	 * entries read, and it can be told from the sheet it lies on by its edge and its shadow.
	 * D&D 5e's stylesheet is loaded here, after everything else, so it colors nothing above.
	 */
	const dnd5e = document.head.appendChild(document.createElement('link'));
	dnd5e.rel = 'stylesheet';
	dnd5e.href = 'file:///C:/Users/djsco/AppData/Local/FoundryVTT/Data/systems/dnd5e/dnd5e.css';
	await new Promise((r) => { dnd5e.onload = r; dnd5e.onerror = r; setTimeout(r, 4000); });
	const entries = `<menu class="context-items"><li class="context-group"><ol>
		<li class="context-item"><i class="fa-solid fa-pen-to-square fa-fw"></i><span>Edit</span></li>
		<li class="context-item"><i class="fa-solid fa-copy fa-fw"></i><span>Duplicate</span></li></ol></li>
		<li class="context-group"><ol><li class="context-item"><i class="fa-solid fa-trash fa-fw"></i><span>Delete</span></li></ol></li></menu>`;
	const menus = Object.entries({ "Foundry's": 'themed theme-dark', 'on a light sheet': 'themed theme-light', "D&D 5e's": 'dnd5e2 themed theme-light' }).map(([name, cls], i) => {
		const nav = document.createElement('nav');
		nav.id = 'context-menu';
		nav.className = `expand-down ${cls}`;
		nav.innerHTML = entries;
		nav.style.cssText = `position:fixed;left:${60 + i * 190}px;top:70px;width:max-content`;
		document.body.append(nav);
		return [name, nav];
	});
	// what a background comes to over a sheet: its color, and for a color laid over another, both
	const paints = (el, sheet) => {
		const layers = css(el, 'backgroundImage').match(/rgba?\([^)]*\)/g) ?? [];
		return layers.slice(0, 1).reduce((under, top) => over(top, under), over(css(el, 'backgroundColor'), sheet));
	};
	for (const [id, dark] of wearing) {
		const label = dark ? `${id} (dark)` : id;
		SFH.wear(id);
		SFH.dark(dark);
		await wait(250);
		for (const [name, nav] of menus) {
			const which = `${label}, ${name}`;
			const [onWhite, onBlack] = [paints(nav, '#fff'), paints(nav, '#000')];
			if (!same(onWhite, onBlack)) note('nothing shows through a right-click menu', which, [onWhite, onBlack]);
			const item = nav.querySelector('.context-item');
			const reads = Math.min(contrast(css(item.querySelector('span'), 'color'), onWhite), contrast(css(item.querySelector('i'), 'color'), onWhite));
			if (reads < 4.5) note('its entries and their icons read', which, reads.toFixed(2));
			const edge = css(nav, 'borderTopColor');
			// a dark menu is told from a white sheet by itself; a light one only by its edge
			const apart = Math.max(contrast(onWhite, '#fff'), contrast(edge, '#fff'));
			if (parseFloat(css(nav, 'borderTopWidth')) < 1 || apart < 3 || contrast(edge, onWhite) < 3) note('it can be told from a white sheet, and its edge from itself', which, [apart.toFixed(2), contrast(edge, onWhite).toFixed(2)]);
			// a shadow that falls below it, not only a glow around it
			const falls = [...css(nav, 'boxShadow').matchAll(/(-?[\d.]+)px (-?[\d.]+)px ([\d.]+)px (-?[\d.]+)px/g)].some((m) => Number(m[2]) > 0);
			if (!falls) note('it casts a shadow', which, css(nav, 'boxShadow'));
		}
	}
	for (const [, nav] of menus) nav.remove();
	dnd5e.remove();

	const every = (what) => check(`${what}, on every device`, !fails[what], fails[what] ?? '');
	every('nothing shows through a right-click menu');
	every('its entries and their icons read');
	every('it can be told from a white sheet, and its edge from itself');
	every('it casts a shadow');
	every('folder names read on the folder row');
	every("folder names read on a GM's folder color");
	every("a colored folder's buttons read on it");
	every("a colored folder's buttons are not filled boxes");
	every("the folders' plus badge is the device's color");
	every('the plus reads on its badge');
	every('white placeholder art has an ink tile on a page');
	every('and nothing behind it on glass');
	every('entry names read on the panel');
	every("PF2e's party row reads on its red");
	every("its buttons are its lettering, not boxes");
	every("the Playlists tab's own headers read");
	every('a loop that is off is dimmer than one that is on');
	every('and can still be made out');
	every('a loop that is on reads');
	every('a button that cannot be used is dimmer than one that can');
	every("the stop button is the device's color");
	every('popped out, the same');
	every("the packs' names stay light on their banners");
	every("the Settings tab's headings fit the sidebar");
	every('the message modes keep their size');
	every('the message mode in use is lit');
	every('a popped-out tab is the same panel');
	every("framed in the device's line");
	every("and its folders are dressed as the sidebar's");
	every("its art tiled as the sidebar's");
	const unknown = Object.keys(fails).filter((k) => !out.some((r) => r.name.startsWith(k)));
	check('no other failures', !unknown.length, unknown);
	check('pages and glass both covered', wearing.length >= 20, wearing.length);
	return out;
});

await browser.close();
for (const r of results) if (!r.ok) console.log(`FAIL ${r.name} ${r.detail}`);
const failed = results.filter((r) => !r.ok).length + errors.length;
console.log('errors:', errors.length ? errors : 'none');
console.log(failed ? `FAIL: ${failed} of ${results.length}` : `PASS: ${results.length} checks`);
process.exit(failed ? 1 : 0);
