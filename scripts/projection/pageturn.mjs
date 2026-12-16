import { JOURNAL } from './layout.mjs';
import { journalTabs } from './panels.mjs';

/**
 * The Journal's pages, turned.
 *
 * The book has a spread to each tab, and going from one to another turns the leaves between
 * them. Going on, the right-hand leaf lifts and comes down on the left, with the page being left
 * on its face and the page being opened on its back; going back, the left-hand leaf does the
 * same the other way. A jump of several tabs riffles as many leaves, a beat apart, up to
 * JOURNAL.leaves of them. Each leaf carries the index tabs that change sides with it.
 *
 * What is on a leaf is a copy of what was drawn, with nothing live in it. The pages themselves
 * are redrawn before any leaf moves: the copies lie over them until the leaves have come down,
 * and then the whole layer is taken away.
 */

const el = (cls, html = '') => {
	const node = document.createElement('div');
	node.className = cls;
	node.innerHTML = html;
	return node;
};

/** Where each scrolled part of a copy stood, to be put back once it is on the page. */
const stood = new WeakMap();

/**
 * The writing on each page, as copies. A panel is on the left page or the right by where it is
 * placed on the board.
 *
 * @param {Element} root  What holds the panels: the stage's own `.foldwrap`, or a holder of markup
 *   never shown.
 * @param {boolean} [own]  The panels are the caller's to keep (the holder's), so they need not be copied.
 * @returns {{l: Element[], r: Element[]}}
 */
export function printsOf(root, own = false) {
	const out = { l: [], r: [] };
	for (const panel of root.querySelectorAll(':scope > .slot')) {
		const copy = own ? panel : panel.cloneNode(true);
		if (!own) stood.set(copy, [panel, ...panel.querySelectorAll('.scroll')].map((n) => n.scrollTop));
		// nothing in a copy may answer for the page it was taken from
		for (const node of [copy, ...copy.querySelectorAll('[id],[name]')]) {
			node.removeAttribute('id');
			node.removeAttribute('name');
		}
		// an editor would wake up as it was put on the page: a copy shows what it showed, and no more
		for (const custom of [...copy.querySelectorAll('*')].filter((n) => n.localName.includes('-'))) {
			const plain = el(custom.className, custom.innerHTML);
			plain.style.cssText = custom.style.cssText;
			custom.replaceWith(plain);
		}
		out[parseFloat(panel.style.left) < JOURNAL.page.r[0] ? 'l' : 'r'].push(copy);
	}
	return out;
}

/**
 * One page of a leaf, or of what lies under the leaves: the paper, and the writing on it. The
 * page says which spread it is of, as the open pages' wrapper does, so that it is dressed as
 * that spread is and not as the one the stage has gone on to.
 */
function sheet(side, panels = [], spread = 'read') {
	const node = el(`jb-sheet ${side}`, `<div class="jb-print ${side}" data-spread="${spread}"></div>`);
	node.firstChild.append(...panels);
	return node;
}

/** Put a copy's scrolled parts back where they stood. It has to be on the page first. */
function settle(layer) {
	for (const panel of layer.querySelectorAll('.jb-print > .slot')) {
		const tops = stood.get(panel);
		if (!tops) continue;
		[panel, ...panel.querySelectorAll('.scroll')].forEach((n, i) => {
			if (tops[i]) n.scrollTop = tops[i];
		});
	}
}

/**
 * Turn the pages from one tab's spread to another's.
 *
 * Call it once the stage has been redrawn for the tab being opened, with the copies taken of the
 * pages as they were (printsOf, before the redraw).
 *
 * @param {Element} stage           The projection's stage, already showing the new spread.
 * @param {{l: Element[], r: Element[]}} was  The pages as they were.
 * @param {object} how
 * @param {object[]} how.tabs       The character's tabs, in order.
 * @param {number[]} how.nav        The index tabs' column (the layout's `nav`).
 * @param {string} how.from         The tab being left.
 * @param {string} how.to           The tab being opened.
 * @param {(tabId: string) => string} how.copy  The panels of any other tab's spread, as markup, for the leaves in between.
 * @param {Promise} [how.ready]     The new spread is filled in (a tab body can come late): the leaves wait for it, a moment at most.
 * @param {() => void} [how.half]   Called as the leaves stand at the spine.
 * @returns {Promise<void>|null}    Settled when the pages are down and the layer is gone; null if there is nothing to turn.
 */
export function turnPages(stage, was, { tabs, nav, from, to, copy, ready, half }) {
	const a = tabs.findIndex((t) => t.id === from);
	const b = tabs.findIndex((t) => t.id === to);
	if (a < 0 || b < 0 || a === b) return null;
	const dir = b > a ? 1 : -1;
	const n = Math.min(Math.abs(b - a), JOURNAL.leaves);
	// the openings the leaves pass, from the one being left to the one being opened
	const stops = Array.from({ length: n + 1 }, (_, k) => a + dir * Math.round(k * Math.abs(b - a) / n));
	const [near, far] = dir > 0 ? ['r', 'l'] : ['l', 'r'];
	const L = { nav };
	// the first tab's spread is the character's own page; every other reads
	const spreadOf = (i) => (i === 0 ? 'home' : 'read');

	// the spreads in between, drawn but never shown: one holder each, both its pages
	const between = new Map();
	const pagesOf = (i) => {
		if (!between.has(i)) between.set(i, printsOf(el('', copy(tabs[i].id)), true));
		return between.get(i);
	};

	const layer = el('jb-turn');
	layer.setAttribute('aria-hidden', 'true');
	// on the side the leaves come down on, the page as it was, until they do
	const under = el(`jb-under ${far}`);
	under.inert = true;
	under.append(sheet(far, was[far], spreadOf(a)));
	layer.append(under, el('jb-cast l'), el('jb-cast r'));

	const riding = new Set();
	const leaves = stops.slice(0, -1).map((at, k) => {
		const next = stops[k + 1];
		// the tabs that change sides with this leaf: those of the openings it passes
		const carried = tabs.map((_, i) => i).filter((i) => (dir > 0 ? i > at && i <= next : i > next && i <= at));
		carried.forEach((i) => riding.add(i));
		const face = (which, side, panels, of) => {
			const node = el(`jb-face ${which}`);
			node.append(sheet(side, panels, spreadOf(of)), el(`jb-print jb-stubs ${side}`, journalTabs(tabs, L, to, { only: carried, side })), el('jb-shade'));
			return node;
		};
		const leaf = el(`jb-tleaf ${dir > 0 ? 'fwd' : 'rev'}`);
		leaf.inert = true;
		leaf.style.zIndex = 100 - k;
		// the last leaf's back is the page being opened, which is copied once it is filled in
		leaf.append(face('front', near, k === 0 ? was[near] : pagesOf(at)[near], at), face('back', far, k === n - 1 ? [] : pagesOf(next)[far], next));
		layer.append(leaf);
		return leaf;
	});
	layer.append(el('jb-tgutter'));

	stage.querySelector(':scope > .jb-turn')?.remove();
	stage.append(layer);
	stage.classList.add('jb-turning');
	settle(layer);
	// the tabs on the leaves are not on the piles
	const live = () => [...stage.querySelectorAll('.foldwrap > .navb.idx')];
	for (const tab of live()) tab.classList.toggle('riding', riding.has(Number(tab.dataset.at)));

	const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
	const done = () => {
		const mine = layer.isConnected;
		layer.remove();
		// a turn begun since has the stage now: what it set is its own to clear
		if (!mine && stage.querySelector(':scope > .jb-turn')) return;
		stage.classList.remove('jb-turning');
		for (const tab of live()) tab.classList.remove('riding');
	};

	return Promise.race([Promise.resolve(ready).catch(() => {}), wait(450)]).then(async () => {
		// redrawn again while it waited: the pages on the leaves are no longer the ones under them
		if (!layer.isConnected) return done();
		const fold = stage.querySelector(':scope > .foldwrap');
		const last = leaves.at(-1).querySelector('.jb-face.back .jb-sheet .jb-print');
		if (fold) last.append(...printsOf(fold)[far]);
		settle(layer);

		const ms = JOURNAL.turn;
		const gap = JOURNAL.beat;
		const at = (deg) => `perspective(3200px) rotateY(${dir > 0 ? -deg : deg}deg)`;
		/*
		 * A leaf stands on its edge at the spine exactly halfway through its turn: it gathers speed up
		 * to there and loses it coming down, and the two halves meet at the same speed. Everything
		 * that depends on which side it is on happens at that half: its place in the pile (over the
		 * leaves still to lift on the side it leaves, over the leaves already down on the side it
		 * lands), and which of its faces is in shadow.
		 */
		leaves.forEach((leaf, k) => {
			const opts = { duration: ms, delay: k * gap, easing: 'linear', fill: 'both' };
			leaf.animate([{ zIndex: 100 - k }, { zIndex: 100 - k, offset: 0.4999 }, { zIndex: 200 + k, offset: 0.5 }, { zIndex: 200 + k }], opts);
			// a leaf lying flat throws no shadow about itself: it comes as the leaf lifts and goes as it lands
			const lifted = [{ boxShadow: '0 0 0 rgba(20,12,4,0)' }, { boxShadow: '0 0 26px rgba(20,12,4,.35)', offset: 0.15 }, { boxShadow: '0 0 26px rgba(20,12,4,.35)', offset: 0.85 }, { boxShadow: '0 0 0 rgba(20,12,4,0)' }];
			for (const face of leaf.querySelectorAll(':scope > .jb-face')) face.animate(lifted, opts);
			leaf.querySelector('.front > .jb-shade').animate([{ opacity: 0 }, { opacity: 0.85, offset: 0.5 }, { opacity: 0.85 }], opts);
			leaf.querySelector('.back > .jb-shade').animate([{ opacity: 0.85 }, { opacity: 0.85, offset: 0.5 }, { opacity: 0 }], opts);
			leaf.animate([
				{ transform: at(0), easing: 'cubic-bezier(.45,0,.85,.65)' },
				{ transform: at(90), offset: 0.5, easing: 'cubic-bezier(.15,.35,.3,1)' },
				{ transform: at(180) },
			], opts);
		});
		// the shadow a lifted leaf throws: on the page it leaves, then on the page it comes down on
		const total = ms + (n - 1) * gap;
		layer.querySelector(`.jb-cast.${near}`).animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.25 }, { opacity: 0 }], { duration: total / 2, easing: 'ease-out' });
		layer.querySelector(`.jb-cast.${far}`).animate([{ opacity: 0 }, { opacity: 0.8, offset: 0.6 }, { opacity: 0 }], { duration: total / 2, delay: total / 2, easing: 'ease-in' });
		await wait(total / 2);
		if (layer.isConnected) half?.();
		await wait(total / 2 + 20);
		done();
	});
}
