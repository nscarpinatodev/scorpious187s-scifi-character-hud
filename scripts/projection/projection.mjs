import { EL, MOD, S, DEVICES, seqMs } from '../constants.mjs';
import { currentDevice, currentLook, currentChoice, setting } from '../settings.mjs';
import { layout, dossierHeight, BOARD, HIGHRISE, captions, SEQ_ORDER } from './layout.mjs';
import { pos, esc } from './helpers.mjs';
import { fitCells } from './fit.mjs';
import { renderIdentity, renderVitals, renderDefenses, renderEffectsSlot, renderExtras, renderReadout, renderRunning, renderNav, renderLatest } from './panels.mjs';
import { printsOf, turnPages } from './pageturn.mjs';
import { getAdapter } from '../adapters/index.mjs';
import { readDossier, adjustShields, regenShields } from './dossier.mjs';
import { ornBack, ornDev, evaReadouts } from './ornaments.mjs';
import { arcaneBolts, stopBolts } from './bolts.mjs';
import { deviceArt } from '../device/art.mjs';
import { messageMode } from '../interface/chat-modes.mjs';

/**
 * The projection takes items, and nothing else: an item, from the sidebar, a compendium or another
 * sheet (in PF2e and SF2e that includes spells, feats, conditions and effects), or a folder of
 * them. An actor dragged across the HUD on its way to the map, a scene, a journal, a macro and
 * the rest pass over it without it offering to take them.
 */
function sheetTakes(drag) {
	if (drag?.type === 'Item') return true;
	if (drag?.type !== 'Folder') return false;
	const folder = drag.uuid ? globalThis.fromUuidSync?.(drag.uuid) : null;
	return folder?.type === 'Item';
}

/** The kinds of actor the projection draws a sheet for. */
const SHEETS = ['character', 'npc'];

/**
 * The drop effect to answer a drag with: the one the sheet chose, if the drag allows it, or else
 * the first the drag allows of copy, move and link. The effect only tells the browser the drop is
 * welcome; what the drop does is still the sheet's to decide.
 * @param {string} allowed  The drag's effectAllowed.
 * @param {string} [wanted] The effect the sheet chose, or 'none'.
 */
export function dropEffectFor(allowed, wanted = 'none') {
	const ALLOWS = {
		none: [], copy: ['copy'], move: ['move'], link: ['link'],
		copyMove: ['copy', 'move'], copyLink: ['copy', 'link'], linkMove: ['move', 'link'],
	};
	const ok = ALLOWS[allowed] ?? ['copy', 'move', 'link'];
	return ok.includes(wanted) ? wanted : ok[0] ?? 'none';
}

/**
 * The projection: the character sheet the device raises over the canvas.
 *
 * It is the mock-up's own layout — the panels, the tab ring, the readout — drawn on the
 * board the design was signed off on and scaled to whatever room the interface leaves.
 * Every button carries a `data-act`, and one delegated listener hands each press to the
 * game system through its adapter. The projection shows the numbers; the system still does
 * the work.
 */
export class Projection {
	static #open = false;
	static #actor = null;
	/** What the drag under way carries, read as it began: a drag's data is sealed until it is dropped. */
	static #dragging = null;
	static #tab = null;
	/** The tab the last drawing showed. */
	static #tabDrawn = null;
	/** The Journal as it was last drawn: its tabs, where they stand, and how to draw any other spread of it. */
	static #book = null;
	/** The pages being turned now: settled when they are down. */
	static #turning = null;
	/** Tab bodies still being read for a turning page, counted so each finds its own page when it comes. */
	static #late = 0;
	/** The last roll each character made, for the strip over the main panel. */
	static #latest = new Map();
	/** The quick search: what was typed and found, which a re-render would otherwise wipe. */
	static #quick = { text: '', results: '', timer: null, token: 0 };
	/** What the readout describes: the last thing pointed at or clicked. */
	static #showing = null;
	/** In the Journal each spread reads its own: what the others were showing when they were left, by tab. */
	static #reads = new Map();
	/** The description showing there, which only comes asynchronously: a re-render reuses it. */
	static #described = { key: null, html: '' };
	static #descriptions = 0;
	/** The wait before a hovered item takes over the readout. */
	static #hover = null;
	static #bound = false;
	static #fitPending = false;
	/** When the sequence playing now ends; a new one cancels it, or it would cut the new one short. */
	static #seqTimer = null;
	static #renders = 0;
	/** A redraw held back while someone is typing in the main panel. */
	static #redrawLater = false;
	/** Closed sheets shown the projection's tab while a drop is decided, with their own to go back to. */
	static #lent = new WeakMap();
	/** What the last fit() measured and decided. */
	static lastFit = null;

	static get isOpen() {
		return this.#open;
	}

	/* -------------------------------------------- */
	/*  The layer                                    */
	/* -------------------------------------------- */

	static get element() {
		return document.getElementById(EL.projection);
	}

	static #build() {
		let el = this.element;
		if (el) return el;
		el = document.createElement('div');
		el.id = EL.projection;
		el.innerHTML = '<div class="sfh-board"><div class="sfh-stage"></div></div>';
		(document.getElementById('interface') ?? document.body).append(el);
		this.#bind();
		return el;
	}

	/**
	 * Fit the board into the space the interface leaves free.
	 *
	 * Measured, not assumed: the sidebar can be collapsed or resized, the controls rail
	 * changes width, and the device at the foot of the screen is as tall as the user's key
	 * size makes it. The board itself never changes shape — it is scaled — so the layout
	 * keeps the proportions it was designed with.
	 */
	static fit() {
		const el = this.element;
		if (!el) return;
		const gap = 12;
		const rect = (node) => node?.getBoundingClientRect();
		const shown = (r) => !!r && r.width > 0 && r.height > 0;
		const spread = (id, pick) => {
			const kids = [...(document.getElementById(id)?.children ?? [])].map(rect).filter(shown);
			return kids.length ? Math.max(...kids.map(pick)) : null;
		};

		/*
		 * What is actually on screen down each side. Foundry's region boxes are mostly air:
		 * #ui-left is half the window wide and its scene navigation stretches to fill it, though
		 * the scene buttons take only the top of it. Foundry turns pointer events off on those
		 * containers and back on for the panels in them, so the panels are what the projection
		 * keeps clear of — and only the ones beside it, not a scene list high above it.
		 *
		 * Not PF2e HUD's panel, though. The projection is drawn over it (styles/interface.css), so
		 * there is nothing to keep clear of; and its box is far wider than what it shows, for it
		 * keeps the macro bar's width in it, so keeping clear of the box squeezed the projection
		 * down to a sliver beside the device.
		 */
		const OVER = '#pf2e-hud-persistent';
		const panels = (root) => {
			const out = [];
			const walk = (node) => {
				for (const child of node.children) {
					if (child.matches(OVER)) continue;
					const r = rect(child);
					if (!shown(r)) continue;
					if (getComputedStyle(child).pointerEvents !== 'none' && !child.querySelector(OVER)) out.push({ r, id: child.id || child.className });
					else walk(child);
				}
			};
			if (root) walk(root);
			return out;
		};
		const leftPanels = panels(document.getElementById('ui-left'));
		const sidebar = rect(document.getElementById('sidebar'));
		const rightPanels = shown(sidebar) ? [{ r: sidebar, id: 'sidebar' }] : [];
		const top = spread('ui-top', (r) => r.bottom);
		const topEdge = top === null ? gap : top + gap;
		const art = document.querySelector(`#${EL.device} svg.sfh-art`);
		/*
		 * The art box reaches above the plate to hold the emitter's glow, so measuring it
		 * would float the sheet. The plate itself is what the projection stands on.
		 */
		const plate = rect(document.getElementById('sfh-arm'));
		const device = rect(document.getElementById(EL.device)) ?? rect(document.getElementById('hotbar'));
		const foot = art && shown(plate) ? plate : device;
		const bottomEdge = shown(foot) ? innerHeight - foot.top + (art ? 0 : gap) : gap;

		/*
		 * Centered on the device, so the projection stays in line with what raised it. Foundry
		 * centers the macro bar between the controls and the sidebar, not on the window, so
		 * centering on the window would set the two off from each other and waste the room on
		 * the wider side.
		 */
		const center = shown(foot) ? foot.left + foot.width / 2 : innerWidth / 2;
		const height = Math.max(320, innerHeight - topEdge - bottomEdge);
		const deviceId = currentDevice();
		const board = BOARD[deviceId] ?? BOARD.omni;
		// what is drawn above the board's head, the War Banner's spar, needs its room under the top edge too
		const tall = board.h + (board.over ?? 0);
		const L = layout(deviceId);
		const standsAt = innerHeight - bottomEdge;

		/*
		 * The room beside a board of a given height: it stands on the device, so it spans from
		 * there up by its height, and only panels in that band are in its way. The taller the
		 * board, the more it can meet, so the largest scale that clears is found by halving.
		 */
		const clearance = (boardHeight) => {
			const beside = ({ r }) => r.bottom > standsAt - boardHeight && r.top < standsAt;
			const leftBy = leftPanels.filter(beside).sort((a, b) => b.r.right - a.r.right)[0];
			const rightBy = rightPanels.filter(beside).sort((a, b) => a.r.left - b.r.left)[0];
			const leftEdge = leftBy ? leftBy.r.right + gap : gap;
			const rightEdge = rightBy ? rightBy.r.left - gap : innerWidth - gap;
			return { width: Math.max(0, Math.min(center - leftEdge, rightEdge - center) * 2), leftEdge, rightEdge, leftBy, rightBy };
		};
		const fits = (s) => clearance(s * tall).width >= s * board.w;
		let lo = 0.2;
		let hi = height / tall;
		if (fits(hi)) lo = hi;
		else for (let i = 0; i < 16; i++) {
			const mid = (lo + hi) / 2;
			if (fits(mid)) lo = mid;
			else hi = mid;
		}
		const room = lo;

		/*
		 * With a device at the foot of the screen the projection is tied to it: the main panel
		 * comes out exactly as wide as the plate below, so the two read as one machine. Without
		 * one there is nothing to match, and the size setting decides how much of the free room
		 * it takes — 55% by default, so it sits above the device instead of swallowing the map.
		 */
		// a device whose sheet is a thing of its own, the Journal's book, is not matched to its plate
		const tied = art && DEVICES[deviceId]?.projects !== false;
		const fitsArm = tied ? (art.getBoundingClientRect().width || board.w) / L.projection[2] : null;
		const share = Math.max(0.2, Math.min(1, (setting(S.projScale) ?? 55) / 100));
		// the Journal's book has its own size setting: all the room by default, or less of it
		const book = art && !tied ? Math.max(0.2, Math.min(1, (setting(S.journalScale) ?? 100) / 100)) : null;
		const scale = tied ? Math.min(room, fitsArm) : room * (book ?? share);
		const clear = clearance(scale * tall);
		// the layer is as wide as what it draws, so it never reaches over the furniture beside it
		const width = scale * board.w;

		// what decided the size, for debug(): measured in Foundry, not assumed
		this.lastFit = {
			viewport: [innerWidth, innerHeight],
			standsAt: Math.round(standsAt),
			room: { scale: +room.toFixed(3), height: Math.round(height), byHeight: +(height / tall).toFixed(3) },
			fitsArm: fitsArm && +fitsArm.toFixed(3),
			share: book ?? (art ? 'not used (the projection follows the plate)' : share),
			scale: +scale.toFixed(3),
			limitedBy: tied && scale >= fitsArm - 0.001 ? 'arm'
				: (book ?? (art ? 1 : share)) < 1 ? 'size setting'
				: room >= height / tall - 0.001 ? 'height'
				: `width: ${clear.leftBy?.id ?? 'window'} on the left, ${clear.rightBy?.id ?? 'window'} on the right`,
			clear: { left: Math.round(clear.leftEdge), right: Math.round(clear.rightEdge) },
			panels: { left: leftPanels.map((p) => `${p.id} ${Math.round(p.r.left)}–${Math.round(p.r.right)} × ${Math.round(p.r.top)}–${Math.round(p.r.bottom)}`) },
		};

		el.style.setProperty('--sfh-proj-left', `${Math.round(center)}px`);
		el.style.setProperty('--sfh-proj-width', `${Math.round(width)}px`);
		el.style.setProperty('--sfh-proj-height', `${Math.round(height)}px`);
		el.style.setProperty('--sfh-proj-bottom', `${Math.round(bottomEdge)}px`);
		const boardEl = el.querySelector('.sfh-board');
		if (boardEl) {
			boardEl.style.width = `${board.w}px`;
			boardEl.style.height = `${board.h}px`;
			boardEl.style.transform = `translateX(-50%) scale(${scale})`;
			// The board is scaled, so a pattern drawn in board pixels is resampled into
			// uneven bands. Pitch the scan so it lands on whole screen pixels instead.
			const device2 = window.devicePixelRatio || 1;
			const px = 1 / scale;
			boardEl.style.setProperty('--scanline', `${(px * (device2 >= 2 ? 0.5 : 1)).toFixed(3)}px`);
			boardEl.style.setProperty('--scanpitch', `${(px * 3).toFixed(3)}px`);
		}
		this.#beam();
		this.#satchelBack();
	}

	/**
	 * The back of the Journal's satchel, drawn again behind the book. The satchel is device art,
	 * drawn over the projection, so the book could only ever pass behind its back; while the
	 * projection is up, this copy stands exactly where the art's does, under the board, and the
	 * art's own is hidden (styles/device.css). It is kept out of the stage, which is redrawn.
	 */
	static #satchelBack() {
		const el = this.element;
		if (!el) return;
		const art = document.querySelector(`#${EL.device} svg.sfh-art`);
		// only a satchel has a back to draw, in its own leather: the Journal's, or a look's
		const behind = deviceArt(art?.dataset.art)?.behind;
		let back = el.querySelector(':scope > svg.sfh-satchel-back');
		const at = art?.getBoundingClientRect();
		if (!this.#open || !behind || !at?.width) return back?.remove();
		if (back?.dataset.art !== art.dataset.art) {
			back?.remove();
			el.insertAdjacentHTML('afterbegin', behind());
			back = el.firstElementChild;
			back.dataset.art = art.dataset.art;
		}
		const box = el.getBoundingClientRect();
		Object.assign(back.style, {
			left: `${at.left - box.left}px`, top: `${at.top - box.top}px`, width: `${at.width}px`, height: `${at.height}px`,
		});
	}

	/**
	 * The cone of light between the emitter band and the projection.
	 *
	 * In the mock-up both were on one board and the beam was part of it. Here the arm is
	 * interface and the projection is a layer over the canvas, so the beam has to bridge
	 * them: it is drawn from the band's edges up to the projection's bottom corners.
	 */
	static #beam() {
		const band = document.querySelector('#sfh-band')?.getBoundingClientRect();
		// the light lands on the main panel, as it does in the mock-up, not on the whole
		// projection — the side columns are lit by it, not part of it
		const lit = this.element?.querySelector('[data-slot="projection"]')?.getBoundingClientRect();
		let beam = document.getElementById(EL.beam);
		// the Journal's book is not light from the device, so nothing joins them
		const projects = DEVICES[currentDevice()]?.projects !== false;
		if (!projects || !band || !band.width || !lit?.width || !this.#open) {
			beam?.remove();
			return;
		}
		if (!beam) {
			beam = document.createElement('div');
			beam.id = EL.beam;
			(document.getElementById('interface') ?? document.body).append(beam);
		}
		const top = lit.bottom;
		const bottom = band.top + band.height * 0.45;
		beam.style.top = `${Math.round(top)}px`;
		beam.style.height = `${Math.max(0, Math.round(bottom - top))}px`;
		beam.style.clipPath = `polygon(${Math.round(lit.left)}px 0, ${Math.round(lit.right)}px 0,`
			+ ` ${Math.round(band.right - band.width * 0.15)}px 100%, ${Math.round(band.left + band.width * 0.15)}px 100%)`;
	}

	static scheduleFit() {
		if (this.#fitPending) return;
		this.#fitPending = true;
		requestAnimationFrame(() => {
			this.#fitPending = false;
			this.fit();
		});
	}

	/* -------------------------------------------- */
	/*  Opening and closing                          */
	/* -------------------------------------------- */

	/** The character this user's projection shows. */
	static actor() {
		// a player's is only ever their own character, whatever was shown before
		if (!game.user.isGM) return this.#assigned();
		if (this.#actor?.isToken) {
			this.#actor = Projection.#live(this.#actor);
			if (this.#actor) return this.#actor;
		}
		else if (this.#actor?.id && game.actors.get(this.#actor.id)) return this.#actor;
		return this.#selected() ?? this.#assigned();
	}

	/**
	 * An unlinked token's actor as it is now. Foundry builds such an actor from the token, and builds
	 * it again, as a new object, the first time anything on it is changed: the first hit on an enemy
	 * that has never been hurt. The one held from before that is never updated again, so a token's
	 * actor is always looked up through its token. Null once the token is gone from its scene.
	 */
	static #live(actor) {
		const token = actor?.token;
		if (!token) return actor ?? null;
		const scene = token.parent;
		if (scene?.tokens?.get && !scene.tokens.get(token.id)) return null;
		return token.actor ?? null;
	}

	/** The character assigned to this user, or the one character they own if none is. */
	static #assigned() {
		const assigned = game.user.character;
		if (assigned) return assigned;
		const owned = game.actors.filter((a) => a.type === 'character' && a.isOwner && a.hasPlayerOwner);
		return owned.length === 1 ? owned[0] : null;
	}

	/**
	 * For the GM, the character or NPC selected on the canvas: of the tokens selected, the last
	 * one whose actor has a sheet the projection draws. Anything else that can be selected (a
	 * familiar, a hazard, a vehicle, loot) is passed over. A player's projection is only ever
	 * their own character, so it never follows the selection.
	 */
	static #selected() {
		if (!game.user.isGM) return null;
		const actors = (globalThis.canvas?.tokens?.controlled ?? []).map((t) => t.actor).filter((a) => SHEETS.includes(a?.type));
		return actors.at(-1) ?? null;
	}

	/**
	 * Follow the selection. A newly selected token's actor takes over the projection; letting go
	 * of every token keeps the last one, so clicking from one token to the next never flickers
	 * in between.
	 */
	static follow() {
		const next = this.#selected();
		if (!next || next === this.actor()) return;
		this.#finishEditing();
		this.#actor = next;
		if (!this.#open) return;
		this.render();
		this.fit();
	}

	static async open(actor = null) {
		this.#finishEditing();
		const target = actor ?? this.#selected() ?? this.actor();
		if (!target) {
			ui.notifications.warn(game.i18n.localize(game.user.isGM ? 'SFH.NoCharacterGM' : 'SFH.NoCharacter'));
			return false;
		}
		if (!getAdapter()) {
			ui.notifications.warn(game.i18n.format('SFH.NoAdapter', { system: game.system.id }));
			return false;
		}
		this.#actor = target;
		this.#build();
		this.#open = true;
		this.render();
		// visible first: a hidden element measures as nothing, and the beam is built from
		// the projection's own rectangle
		this.element.classList.add('sfh-visible');
		this.fit();
		// it was drawn while hidden, when nothing could be measured
		fitCells(this.element.querySelector('.sfh-stage'));
		return true;
	}

	static async close() {
		this.#finishEditing();
		this.#open = false;
		this.element?.classList.remove('sfh-visible');
		document.getElementById(EL.beam)?.remove();
	}

	static syncDevice() {
		if (!this.#open) return;
		this.render();
		this.fit();
	}

	/** Redraw if the character the projection is showing changed. */
	static refreshFor(doc) {
		if (!this.#open) return;
		const actor = this.actor();
		if (!actor) return;
		// whose it is, however deep: an effect on an item, or a magazine loaded in a weapon. The
		// walk stops at the first actor, since a selected token's own actor sits under its scene
		let owner = doc;
		while (owner?.parent && owner.documentName !== 'Actor') owner = owner.parent;
		const id = owner?.id;
		if (id && id !== actor.id) return;
		this.render();
	}

	/* -------------------------------------------- */
	/*  Rendering                                    */
	/* -------------------------------------------- */

	/**
	 * Is someone typing in the main panel? A redraw replaces the panel, so it would take the text
	 * from under them, and an open editor's text would be saved to nowhere. It waits instead.
	 */
	static get #editing() {
		const body = this.element?.querySelector('.proj-b');
		return !!body && (!!body.querySelector('prose-mirror[open]') || !!document.activeElement?.closest?.('.proj-b :is(input, textarea)[data-field]'));
	}

	/** Do the redraw that was waiting, once nobody is typing. */
	static #settle() {
		if (this.#redrawLater && !this.#editing) this.render();
	}

	/** An editor that just opened is taller than it was, and may have grown past the panel's edge. */
	static #revealEditor(editor) {
		this.#fitToolbar(editor);
		// Foundry may still be laying the toolbar out when it says the editor is open
		requestAnimationFrame(() => this.#fitToolbar(editor));
		const body = editor.closest('.proj-b');
		if (!body) return;
		const panel = body.getBoundingClientRect();
		const box = editor.getBoundingClientRect();
		// the projection is scaled, which rectangles see and scrolling does not
		const scale = panel.height / (body.offsetHeight || panel.height) || 1;
		if (box.top < panel.top) body.scrollTop -= (panel.top - box.top) / scale;
		else if (box.bottom > panel.bottom) body.scrollTop += Math.min(box.bottom - panel.bottom, box.top - panel.top) / scale;
	}

	/**
	 * An editor's toolbar is one row, over the text rather than wrapped into it. Where the page is
	 * too narrow for it, the Journal's, its buttons are made smaller until it fits, no smaller than
	 * three fifths of their size.
	 */
	static #fitToolbar(editor) {
		const menu = editor.querySelector('menu');
		if (!menu) return;
		menu.style.removeProperty('--sfh-tool-zoom');
		// the gaps between the buttons do not shrink with them, so it is measured again until it fits
		let zoom = 1;
		for (let i = 0; i < 4 && menu.scrollWidth > menu.clientWidth + 1 && zoom > 0.6; i++) {
			zoom = Math.max(0.6, zoom * (menu.clientWidth / menu.scrollWidth) - 0.01);
			menu.style.setProperty('--sfh-tool-zoom', zoom.toFixed(3));
		}
	}

	/**
	 * What the system only answers asynchronously is filled in once the tab is drawn: PF2e's
	 * damage formulas on the strikes' buttons. Only the newest render's tab is filled.
	 */
	static async #decorate(actor, stage, token) {
		const body = stage.querySelector('.proj-b');
		if (!body) return;
		try {
			await getAdapter()?.decorate?.(actor, body, () => token === this.#renders && body.isConnected);
		} catch (err) {
			console.warn(`${MOD} | the tab's details could not be filled in`, err);
		}
	}

	/** One of the character's items or effects, from a row's key: `item:<id>` or `effect:<id>`. */
	static #ownDoc(key) {
		const actor = this.actor();
		const [type, id] = String(key ?? '').split(':');
		if (!actor || !id) return null;
		if (type === 'item') return actor.items.get(id) ?? null;
		if (type === 'effect') return actor.effects?.get(id) ?? actor.items.get(id) ?? null;
		return null;
	}

	/**
	 * What a right-click opens, if anything: hit points with their maximum and temporary pool;
	 * experience with the level, where it is typed; hero points; and a thing the character has,
	 * by name and, where it has one, quantity.
	 */
	static #menuFields(target) {
		const c = getAdapter()?.read(this.actor());
		if (!c || !this.actor()?.isOwner) return null;
		const num = (label, commit, value) => ({ label, value, attrs: `data-commit="${commit}"` });
		const host = target.closest('[data-menu]');
		const kind = host?.dataset.menu;
		if (kind === 'hp') {
			return { host, rows: [num('SFH.Projection.Menu.HitPoints', 'hp', c.hp.value), num('SFH.Projection.Menu.Maximum', 'max', c.hp.max), num('SFH.Projection.Menu.Temporary', 'temp', c.hp.temp)] };
		}
		if (kind === 'xp' && c.xp) {
			return { host, rows: [num('SFH.Projection.Experience', 'xp', c.xp.value), ...(c.levelEditable ? [num('SFH.Projection.Level', 'level', c.level)] : [])] };
		}
		if (kind === 'hero' && c.vitals?.hero) return { host, rows: [num('SFH.Projection.Menu.HeroPoints', 'hero', c.vitals.hero.value)] };
		const key = target.closest('[data-ro][draggable="true"]')?.dataset.ro;
		const item = key?.startsWith('item:') ? this.#ownDoc(key) : null;
		if (!item?.isOwner) return null;
		const rows = [{ label: 'SFH.Projection.Menu.Name', value: item.name, text: true, attrs: `data-item-field="name" data-k="${esc(key)}"` }];
		// a container's count is the sheet's to keep while there is something in it
		const quantity = item.system?.quantity;
		if (typeof quantity === 'number' && !(item.contents?.size > 0)) {
			rows.push({ label: 'SFH.Projection.Menu.Quantity', value: quantity, attrs: `data-item-field="system.quantity" data-k="${esc(key)}"` });
		}
		return { host: target.closest('.li, .row, .cell') ?? target.parentElement, rows, remove: key };
	}

	/**
	 * Put a right-click editor on the stage, over every panel, just under what was right-clicked.
	 * Inside its own panel it was cut off by the panel's edges wherever the panel was smaller than
	 * it, which is most of them on some devices. It is as wide as what it edits, or wide enough
	 * for its fields; it opens above when there is no room below, and stays inside the stage.
	 * The stage is scaled to the screen, so everything is measured in the stage's own pixels.
	 */
	static #placeMenu(menu, host) {
		const stage = this.element?.querySelector('.sfh-stage');
		if (!stage) return host.append(menu);
		const box = stage.getBoundingClientRect();
		const k = box.width / stage.offsetWidth || 1;
		const at = host.getBoundingClientRect();
		const gap = 4;
		const edge = 8;
		menu.style.right = 'auto';
		menu.style.width = 'max-content';
		menu.style.minWidth = `${Math.round(Math.min(at.width / k, stage.offsetWidth - 2 * edge))}px`;
		menu.style.maxWidth = `${stage.offsetWidth - 2 * edge}px`;
		stage.append(menu);
		const width = menu.offsetWidth;
		const height = menu.offsetHeight;
		const left = Math.min(Math.max(edge, (at.left - box.left) / k), stage.offsetWidth - edge - width);
		const below = (at.bottom - box.top) / k + gap;
		const above = (at.top - box.top) / k - gap - height;
		const top = below + height <= stage.offsetHeight - edge ? below
			: above >= edge ? above
				: Math.max(edge, stage.offsetHeight - edge - height);
		menu.style.left = `${Math.round(left)}px`;
		menu.style.top = `${Math.round(top)}px`;
	}

	/** A blank item of a kind the system has and the adapter offers, named as Foundry names a new one, opened on its sheet. */
	static async #createItem(adapter, actor, type) {
		if (!actor?.isOwner || !adapter.creatable?.(adapter.CREATABLE ?? []).includes(type)) return null;
		const label = game.i18n.localize(`TYPES.Item.${type}`);
		const name = CONFIG.Item?.documentClass?.defaultName?.({ type, parent: actor }) ?? game.i18n.format('DOCUMENT.New', { type: label });
		try {
			const [item] = await actor.createEmbeddedDocuments('Item', [{ name, type }]);
			item?.sheet?.render(true);
			return item;
		} catch (err) {
			console.error(`${MOD} | could not create a ${type}`, err);
			ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action: 'create' }));
			return null;
		}
	}

	/** Save what is being typed, as leaving the field or pressing the editor's save would. */
	static #finishEditing() {
		const el = this.element;
		if (!el) return;
		for (const editor of el.querySelectorAll('.proj-b prose-mirror[open]')) editor.save();
		if (document.activeElement?.closest?.('#sfh-projection .proj-b :is(input, textarea)[data-field]')) document.activeElement.blur();
	}

	static render() {
		const el = this.element;
		const actor = this.actor();
		const adapter = getAdapter();
		if (!el || !actor || !adapter) return;
		if (this.#editing) {
			this.#redrawLater = true;
			return;
		}
		this.#redrawLater = false;

		const c = adapter.read(actor);
		// the dossier is other modules' data: if reading it fails, lose the panel, not the projection
		try {
			c.extras = readDossier(actor);
		} catch (err) {
			console.warn(`${MOD} | the Mass Effect dossier could not be read, so it is not shown`, err);
			c.extras = null;
		}
		const device = currentDevice();
		const extras = !!c.extras;
		this.#tab = c.tabs.some((t) => t.id === this.#tab) ? this.#tab : c.tabs[0].id;
		// the tab this drawing replaces, for the High-rise's elevator to ride from
		const tabWas = c.tabs.some((t) => t.id === this.#tabDrawn) ? this.#tabDrawn : this.#tab;
		this.#tabDrawn = this.#tab;
		const latest = this.#latest.get(actor.id) ?? null;
		/*
		 * Where a tab's panels go. The Journal has a spread to each tab: the first keeps the
		 * character's own page on the right, and every other reads there (layout.mjs).
		 */
		const frame = (tabId) => {
			const reading = device === 'journal' && tabId !== c.tabs[0].id;
			const L = layout(device, dossierHeight(device, c.extras), { reading });
			// the strip takes the top of the main panel's space, only once there is a roll to show
			const P = L.projection;
			const latestRect = latest ? [P[0], P[1], P[2], 38] : null;
			if (latest) L.projection = [P[0], P[1] + 44, P[2], P[3] - 44];
			// what its readout shows: the Journal's other spreads each kept their own
			const entry = this.#entry(actor, tabId === this.#tab ? this.#showing : this.#reads.get(tabId) ?? null);
			return { L, latestRect, reading, entry };
		};
		const framed = frame(this.#tab);
		const { L, reading } = framed;
		const eva = device === 'gdi' || device === 'nod';
		// the devices that name their panels, and lay the defenses out as one strip
		const caps = captions(device, c);

		el.dataset.device = device;
		const stage = el.querySelector('.sfh-stage');
		stage.dataset.device = device;
		// a look over the device: its own colors (styles/looks.css), the device's everything else
		const look = currentLook();
		if (look) stage.dataset.look = look;
		else delete stage.dataset.look;
		// the Journal's spread, and how thick the leaves lie on each side of it: the read ones on the left
		if (device === 'journal') {
			stage.dataset.spread = reading ? 'read' : 'home';
			this.#leaves(stage, c.tabs, this.#tab);
		} else {
			delete stage.dataset.spread;
			stage.style.removeProperty('--jb-wl');
			stage.style.removeProperty('--jb-wr');
		}

		// keep the scroll position of the tab body across re-renders
		const previous = stage.querySelector('.proj-b');
		const scrolled = previous ? { key: previous.dataset.key, top: previous.scrollTop } : null;
		const readTo = document.getElementById('sfh-readout')?.scrollTop ?? 0;
		// and of everything else that was scrolled: the lists in the panels to either side
		const places = this.#places(stage);
		// the old markup is about to go, and the focus with it
		const quickHadFocus = document.activeElement?.matches?.('#sfh-projection [data-browse]');

		const panel = (name, rect, inner, cls = 'pad') => {
			if (!rect) return '';
			const tile = device === 'wrist' && ['identity', 'vitals', 'defenses', 'extras'].includes(name) ? 'tile' : '';
			const cap = caps?.[name];
			const inside = cap
				? `<div class="cap">${esc(cap)}</div><div class="slot-in pad" style="display:flex;flex-direction:column;gap:10px;flex:1;min-height:0;padding:10px 12px">${inner}</div>`
				: inner;
			return `<section class="slot pnl ${tile} ${cap ? '' : cls}" data-slot="${name}" style="${pos(rect)}" aria-label="${esc(name)}">${inside}</section>`;
		};

		const tab = c.tabs.find((t) => t.id === this.#tab);
		const key = `${actor.id}:${tab.id}`;
		/*
		 * A tab body is markup, or a promise of it when the system only gives its data
		 * asynchronously. While one is pending the tab keeps what it showed last, so an update
		 * to the actor does not blank it.
		 */
		const body = adapter.tabBody(actor, tab.id);
		const pending = typeof body?.then === 'function';
		const holding = pending
			? (scrolled?.key === key ? previous.innerHTML : '<p class="dimc">Reading…</p>')
			: body;
		const token = ++this.#renders;
		/*
		 * The panels of a tab's spread. `live` is the one on the stage; any other is a copy for a
		 * leaf of the Journal's to carry as its pages are turned, and answers to nothing.
		 */
		const spread = (tab, { L, latestRect, reading, entry }, inner, live, late = '') => `
			${eva ? evaReadouts(c) : ''}
			${panel('identity', L.identity, renderIdentity(c, device), 'ident')}
			${L.running ? panel('running', L.running, renderRunning(c), 'jn-run') : ''}
			${panel('vitals', L.vitals, renderVitals(c))}
			${panel('defenses', L.defenses, renderDefenses(c, device), caps ? '' : 'pad')}
			${panel('effects', L.effects, renderEffectsSlot(c, device))}
			${extras ? panel('extras', L.extras, renderExtras(c)) : ''}
			${eva || device === 'wrist' ? '<div class="scanfx"></div>' : ''}
			${panel('readout', L.readout, `<div class="ro scroll"${live ? ' id="sfh-readout" aria-live="polite"' : ''} style="display:flex;flex-direction:column;gap:8px;flex:1">${renderReadout(entry, device, reading)}</div>`)}
			${latest ? panel('latest', latestRect, renderLatest(latest, device), 'sfh-latest') : ''}
			<section class="slot pnl proj" data-slot="projection" style="${pos(L.projection)}" aria-label="${esc(tab.label)}">
			<div class="proj-h">${device === 'highrise' ? `<span class="hr-at" aria-hidden="true">${HIGHRISE.first + c.tabs.indexOf(tab)}</span>` : ''}<span class="proj-t">${esc(tab.label)}</span><span class="src">${esc(game.system.id)} · ${esc(tab.id)}</span></div>
			<div class="proj-b scroll"${live ? ` data-key="${esc(key)}"` : late}>${inner}</div>
			<div class="scanfx"></div></section>`;
		// for the leaves between two tabs: a tab whose body only comes later is written in when it does, if its leaf is still in the air
		this.#book = device === 'journal' ? {
			tabs: c.tabs,
			nav: L.nav,
			copy: (tabId) => {
				const other = c.tabs.find((t) => t.id === tabId);
				if (!other) return '';
				let inner = '';
				let late = '';
				try {
					const made = adapter.tabBody(actor, other.id);
					if (typeof made === 'string') inner = made;
					else if (typeof made?.then === 'function') {
						const mark = String(++this.#late);
						late = ` data-late="${mark}"`;
						made.then((html) => {
							const page = this.element?.querySelector(`.jb-turn .proj-b[data-late="${mark}"]`);
							if (page) page.innerHTML = html;
						}, () => {});
					}
				} catch (err) {
					console.warn(`${MOD} | the "${other.id}" tab could not be drawn on a turning page`, err);
				}
				return spread(other, frame(other.id), inner, false, late);
			},
		} : null;

		// the wrist unit's panels sit inside its case rather than flush to the board edge
		// so do the Retro terminal's, inside the screen of its thick monitor case
		const inset = device === 'wrist' || look === 'retro';
		stage.innerHTML = `<div class="ornlayer">${ornBack(device, c, look)}</div>
		<div class="foldwrap"${device === 'journal' ? ` data-spread="${reading ? 'read' : 'home'}"` : ''}>
			<div class="ornlayer">${ornDev(device, look)}</div>
			<div class="sweep"></div><div class="flare"></div>
			${inset ? '<div class="sfh-inset">' : ''}
			${spread(tab, framed, holding, true)}
			${renderNav(c, device, L, this.#tab, tabWas)}
			${inset ? '</div>' : ''}
		</div>`;

		this.#stagger(stage);
		// what is in the cells is the system's and the player's font's: make it fit, now and once the fonts are in
		fitCells(stage);
		document.fonts?.ready?.then(() => fitCells(stage));
		document.getElementById('sfh-readout')?.scrollTo({ top: readTo });
		this.#fillReadout();
		const restore = (filled = false) => {
			this.#restoreQuick(quickHadFocus);
			const next = stage.querySelector('.proj-b');
			if (scrolled && next && next.dataset.key === scrolled.key) next.scrollTop = scrolled.top;
			// once the tab's own body has come in, only what is inside it was replaced: the lists
			// beside it may have been scrolled since, and stay where the player has them
			this.#putBack(stage, filled ? places.filter((place) => place.tab !== null) : places);
			this.#markReading(stage);
		};
		restore();
		if (!pending) return this.#decorate(actor, stage, token);

		// only the newest render may fill the tab: an older promise can resolve after it
		return body.then((html) => {
			const next = stage.querySelector('.proj-b');
			if (token !== this.#renders || next?.dataset.key !== key) return;
			// someone started typing in what was held on the screen: this comes after they finish
			if (this.#editing) {
				this.#redrawLater = true;
				return;
			}
			next.innerHTML = html;
			restore(true);
			return this.#decorate(actor, stage, token);
		}, (err) => {
			console.error(`${MOD} | the "${tab.id}" tab could not be read`, err);
			const next = stage.querySelector('.proj-b');
			if (token === this.#renders && next) next.innerHTML = '<p class="dimc">This tab could not be read. See the console for details.</p>';
		});
	}

	/**
	 * Run the quick search a moment after typing stops. Only the newest search may fill the
	 * results: the first one has to wait for the compendiums to be read, and can finish last.
	 */
	static #quickSearch(text) {
		const quick = this.#quick;
		quick.text = text;
		clearTimeout(quick.timer);
		const token = ++quick.token;
		const show = (html) => {
			if (token !== quick.token) return;
			quick.results = html;
			const box = this.element?.querySelector('.sfh-results');
			if (box) box.innerHTML = html;
		};
		// the search engine ignores anything shorter
		if (text.trim().length < 2) return show('');
		quick.timer = setTimeout(async () => {
			const box = this.element?.querySelector('.sfh-results');
			if (box && !box.children.length) box.innerHTML = '<p class="dimc">Searching…</p>';
			try {
				show(await getAdapter()?.searchItems?.(text) ?? '');
			} catch (err) {
				console.error(`${MOD} | the quick search failed`, err);
				show('<p class="dimc">The search could not be run. See the console for details.</p>');
			}
		}, 200);
	}

	/**
	 * Where everything scrolled in the panels stands, so a redraw can put it back. A redraw
	 * replaces every panel, and anything may cause one: a condition gained from someone else's
	 * aura as they walk past, a roll, a change made by the GM. The main panel's body and the
	 * readout are kept by render() itself; this is the rest, the lists in the panels to either
	 * side and anything scrolled inside a tab's own body. Each is known by its panel and its
	 * place among that panel's elements of the same kind.
	 */
	static #places(stage) {
		const places = [];
		const tab = stage.querySelector('.proj-b')?.dataset.key ?? '';
		for (const slot of stage.querySelectorAll(':scope > .foldwrap [data-slot]')) {
			for (const el of [slot, ...slot.querySelectorAll('*')]) {
				if (!el.scrollTop || el.matches('.proj-b, #sfh-readout')) continue;
				const kind = el === slot ? null : el.localName + [...el.classList].map((c) => `.${CSS.escape(c)}`).join('');
				places.push({
					slot: slot.dataset.slot,
					kind,
					at: kind ? [...slot.querySelectorAll(kind)].indexOf(el) : 0,
					top: el.scrollTop,
					// what is inside a tab's body belongs to that tab, and the readout to what it is showing
					tab: el.closest('.proj-b') ? tab : null,
					read: slot.dataset.slot === 'readout' ? [this.#showing] : null,
				});
			}
		}
		return places;
	}

	/** Put back what #places found, where the same panel is still showing the same thing. */
	static #putBack(stage, places) {
		for (const place of places) {
			const slot = stage.querySelector(`:scope > .foldwrap [data-slot="${place.slot}"]`);
			if (!slot) continue;
			if (place.tab !== null && (slot.querySelector('.proj-b')?.dataset.key ?? '') !== place.tab) continue;
			if (place.read && place.read[0] !== this.#showing) continue;
			const el = place.kind ? slot.querySelectorAll(place.kind)[place.at] : slot;
			if (el && el.scrollTop !== place.top) el.scrollTop = place.top;
		}
	}

	/** Put the quick search back after a re-render: adding an item is what causes one. */
	static #restoreQuick(hadFocus) {
		const input = this.element?.querySelector('[data-browse]');
		if (!input) return;
		input.value = this.#quick.text;
		const box = this.element.querySelector('.sfh-results');
		if (box) box.innerHTML = this.#quick.results;
		if (hadFocus) input.focus();
	}

	/** A new chat message. If it is a roll this user may see, it takes the strip. */
	static noteRoll(message) {
		const roll = getAdapter()?.readRoll?.(message);
		if (!roll) return;
		// a private roll says so here too, as it does in the chat
		roll.mode = messageMode(message);
		this.#latest.set(roll.actorId, roll);
		if (this.#open && this.actor()?.id === roll.actorId) this.render();
	}

	/** A deleted message cannot be followed up, so the strip lets go of it. */
	static forgetRoll(message) {
		for (const [actorId, roll] of this.#latest) {
			if (roll.messageId !== message.id) continue;
			this.#latest.delete(actorId);
			if (this.#open && this.actor()?.id === actorId) this.render();
		}
	}

	/** Panels rise in order, so the projection assembles rather than appearing. */
	static #stagger(stage) {
		for (const el of stage.querySelectorAll('[data-slot]')) {
			const i = SEQ_ORDER[el.dataset.slot] ?? 7;
			el.style.setProperty('--d', `${i * 55}ms`);
			el.style.setProperty('--dr', `${(7 - i) * 34}ms`);
		}
		stage.querySelectorAll('.navb').forEach((el, i) => {
			el.style.setProperty('--d', `${200 + i * 26}ms`);
			el.style.setProperty('--dr', `${i * 14}ms`);
		});
	}

	/** The mock-up's sequences are written against classes on the stage element. */
	static playSequence(kind) {
		const stage = this.element?.querySelector('.sfh-stage');
		if (!stage) return;
		stage.classList.remove('sfh-seq-on', 'sfh-seq-off');
		void stage.offsetWidth; // restart the animations
		stage.classList.add(kind === 'on' ? 'sfh-seq-on' : 'sfh-seq-off');
		clearTimeout(this.#seqTimer);
		this.#seqTimer = setTimeout(() => stage.classList.remove('sfh-seq-on', 'sfh-seq-off'), seqMs(kind, currentChoice()));
		// the Vambrace's side panels are each set off by a bolt from the sigil, drawn here
		stopBolts(stage);
		if (kind === 'on' && currentDevice() === 'vambrace') arcaneBolts(stage);
	}

	/* -------------------------------------------- */
	/*  The readout                                  */
	/* -------------------------------------------- */

	static #entry(actor, key = this.#showing) {
		if (!key) return null;
		const own = getAdapter()?.readoutEntry?.(actor, key);
		if (own) return { ...own, html: this.#described.key === key ? this.#described.html : '' };
		const [kind, id] = key.split(':');
		if (kind === 'item' || kind === 'effect' || kind === 'strike') {
			const doc = this.#documentFor(actor, key);
			if (!doc) return null;
			return {
				name: doc.name,
				kind: doc.type ?? 'Effect',
				traits: getAdapter()?.readoutTraits?.(doc) ?? doc.system?.traits?.value ?? [],
				meta: getAdapter()?.readoutMeta?.(doc) ?? [],
				actions: getAdapter()?.readoutActions?.(doc, actor) ?? '',
				html: this.#described.key === key ? this.#described.html : '',
			};
		}
		if (kind === 'skill') return { name: id, kind: 'Skill' };
		if (kind === 'def') return { name: id, kind: 'Statistic' };
		if (kind === 'pr') return { name: id === 'paragon' ? 'Paragon' : 'Renegade', kind: 'Mass Effect · Tracker' };
		if (kind === 'shield') return { name: 'Kinetic Shield', kind: 'Mass Effect · Shields' };
		return null;
	}

	/** The document a readout key describes, if it has one. A strike describes the weapon it comes from. */
	static #documentFor(actor, key) {
		const [kind, id] = key.split(':');
		if (kind === 'strike') return actor.system?.actions?.[Number(id)]?.item ?? null;
		if (kind === 'item' || kind === 'effect') {
			// an effect may be on an item rather than the character
			return actor.items.get(id) ?? actor.effects.get(id)
				?? [...(actor.allApplicableEffects?.() ?? [])].find((e) => e.id === id) ?? null;
		}
		return null;
	}

	/** A description as the sheet shows it, through the same enricher: live links, and secrets only for an owner. */
	static async #describe(doc) {
		const own = await getAdapter()?.describe?.(doc);
		if (own != null) return own;
		return foundry.applications.ux.TextEditor.implementation.enrichHTML(doc.system?.description?.value ?? doc.description ?? '', {
			rollData: doc.getRollData?.(),
			relativeTo: doc,
			secrets: doc.isOwner,
		});
	}

	/** Put the description in. Only the newest may: an older one can finish after it. */
	static async #fillReadout() {
		const key = this.#showing;
		const actor = this.actor();
		const doc = key && actor ? this.#documentFor(actor, key) : null;
		const adapter = getAdapter();
		const own = !doc && key && actor && adapter?.readoutEntry?.(actor, key);
		if (!doc && !own) return;
		const token = ++this.#descriptions;
		let html;
		try {
			html = doc ? await this.#describe(doc) : await adapter.describeEntry?.(actor, key) ?? '';
		} catch (err) {
			console.error(`${MOD} | the description of "${doc?.name ?? own.name}" could not be read`, err);
			html = '<p class="dimc">This description could not be read. See the console for details.</p>';
		}
		if (token !== this.#descriptions) return;
		const same = this.#described.key === key && this.#described.html === html;
		this.#described = { key, html };
		// the same text again must not lose the reader's place
		const box = document.querySelector('#sfh-readout .ro-text');
		if (box && !same) box.innerHTML = html;
	}

	static #refreshReadout() {
		const el = document.getElementById('sfh-readout');
		const actor = this.actor();
		if (!el || !actor) return;
		const stage = el.closest('.sfh-stage');
		el.innerHTML = renderReadout(this.#entry(actor), currentDevice(), stage?.dataset.spread === 'read');
		// something new starts from its top
		el.scrollTop = 0;
		this.#markReading(stage);
		this.#fillReadout();
	}

	/** On the Journal's list page, mark the row that is written out on the page facing it. */
	static #markReading(stage) {
		if (!stage) return;
		for (const row of stage.querySelectorAll('.foldwrap .jn-reading')) row.classList.remove('jn-reading');
		// only what is in fact written out there: something that could not be read leaves the page blank
		if (stage.dataset.spread !== 'read' || !this.#showing || stage.querySelector('#sfh-readout .jn-blank')) return;
		const named = [...stage.querySelectorAll('.foldwrap .proj-b [data-ro]')].find((n) => n.dataset.ro === this.#showing);
		(named?.closest('.li') ?? named)?.classList.add('jn-reading');
	}

	/* -------------------------------------------- */
	/*  The Journal's pages                          */
	/* -------------------------------------------- */

	/** How thick the leaves lie on each side of the open Journal: the spreads already turned on the left, the rest on the right. */
	static #leaves(stage, tabs, tabId) {
		const at = Math.max(0, tabs.findIndex((t) => t.id === tabId));
		const left = tabs.length > 1 ? 6 + (12 * at) / (tabs.length - 1) : 12;
		stage.style.setProperty('--jb-wl', `${left.toFixed(1)}px`);
		stage.style.setProperty('--jb-wr', `${(24 - left).toFixed(1)}px`);
	}

	/** Whether going to another tab turns pages: only the Journal's, lying open and still, for someone who has not asked for less motion. */
	static #turns(stage) {
		return !!stage && stage.dataset.device === 'journal' && !!this.#book
			&& setting(S.journalTurn) !== false
			&& !stage.classList.contains('sfh-seq-on') && !stage.classList.contains('sfh-seq-off')
			&& !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
	}

	/** The pages in the air now: a promise settled once they are down, or null when none are. */
	static get turning() {
		return this.#turning;
	}

	/**
	 * Go to another tab. The Journal turns its pages to get there; everything else just shows it.
	 * The pages are redrawn at once, under copies of what they showed, so that anything waiting on
	 * the new tab finds it; the leaves are only the way it is uncovered.
	 */
	static #goTo(tabId) {
		const stage = this.element?.querySelector('.sfh-stage');
		const from = this.#tab;
		const fold = stage?.querySelector(':scope > .foldwrap');
		const book = this.#book;
		const was = fold && tabId !== from && this.#turns(stage) && book.tabs.some((t) => t.id === tabId) ? printsOf(fold) : null;
		// where the leaves lay, to be shown until the turn is half done
		const lay = was ? [stage.style.getPropertyValue('--jb-wl'), stage.style.getPropertyValue('--jb-wr')] : null;
		// each of the Journal's spreads reads its own: this one's is kept for when it is turned back to
		if (stage?.dataset.device === 'journal' && tabId !== from) {
			this.#reads.set(from, this.#showing);
			this.#showing = this.#reads.get(tabId) ?? null;
		}
		this.#tab = tabId;
		const drawn = this.render();
		// not redrawn after all (someone is typing, or there is no one to draw)
		if (!was || this.#tabDrawn !== tabId || stage.querySelector(':scope > .foldwrap') === fold) return drawn;
		const lies = [stage.style.getPropertyValue('--jb-wl'), stage.style.getPropertyValue('--jb-wr')];
		stage.style.setProperty('--jb-wl', lay[0]);
		stage.style.setProperty('--jb-wr', lay[1]);
		const turn = turnPages(stage, was, {
			tabs: book.tabs,
			nav: book.nav,
			from,
			to: tabId,
			copy: this.#book.copy,
			ready: drawn,
			half: () => {
				if (this.#turning !== turn) return;
				stage.style.setProperty('--jb-wl', lies[0]);
				stage.style.setProperty('--jb-wr', lies[1]);
			},
		});
		this.#turning = turn;
		turn?.finally(() => {
			if (this.#turning === turn) this.#turning = null;
		});
		return drawn;
	}

	/**
	 * Describe something else. Nothing takes it away again: with the pointer on nothing the readout
	 * keeps what it shows, so it can be read and scrolled, and it stays through a change of page.
	 */
	static #show(key) {
		if (!key || key === this.#showing) return;
		this.#showing = key;
		this.#refreshReadout();
	}

	/* -------------------------------------------- */
	/*  Listeners                                    */
	/* -------------------------------------------- */

	static #bind() {
		if (this.#bound) return;
		this.#bound = true;
		const el = this.element;

		el.addEventListener('click', async (event) => {
			const target = event.target.closest('[data-act]');
			if (!target) return;
			event.preventDefault();
			const action = target.dataset.act;
			const key = target.dataset.k ?? '';

			// the projection's own controls
			if (action === 'tab') {
				this.#finishEditing();
				return this.#goTo(key);
			}
			// for whoever has no pointer to hover with
			if (action === 'read') return this.#show(key);
			if (action === 'sheet') return this.actor()?.sheet?.render(true);
			if (action === 'menu-close') return target.closest('.sfh-menu')?.remove();
			// delete one of the character's things, behind Foundry's own are-you-sure
			if (action === 'menu-delete') {
				target.closest('.sfh-menu')?.remove();
				const doc = this.#ownDoc(key);
				if (!doc?.isOwner) return;
				try {
					await (doc.deleteDialog ? doc.deleteDialog() : doc.delete());
				} catch (err) {
					console.error(`${MOD} | could not delete ${doc.name}`, err);
					ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action: 'delete' }));
				}
				return;
			}
			if (action === 'settings') return game.settings.sheet.render(true);
			if (action === 'chatLog') {
				ui.chat?.activate?.();
				return ui.sidebar?.expand?.();
			}
			if (action === 'latestClear') {
				this.#latest.delete(this.actor()?.id);
				return this.render();
			}
			// the Mass Effect dossier's shields, kept by the conversion module, not the game system
			if (action === 'shieldAdjust' || action === 'shieldRegen') {
				const actor = this.actor();
				if (!actor?.isOwner) return;
				try {
					await (action === 'shieldRegen' ? regenShields(actor) : adjustShields(actor, Number(key)));
				} catch (err) {
					console.error(`${MOD} | "${action}" failed`, err);
					ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action }));
				}
				return this.render();
			}

			// everything else belongs to the game system
			const adapter = getAdapter();
			const actor = this.actor();
			if (!adapter || !actor) return;

			// Heal and Damage take their amount from the box beside them.
			let value = key;
			if (action === 'heal' || action === 'damage') {
				const box = target.closest('.sfh-hp')?.querySelector('[data-amount]');
				value = Math.abs(Number(box?.value) || 0);
				if (!value) return box?.focus();
				if (box) box.value = '';
			}
			// Browse takes what to look for from the box beside it.
			if (action === 'browseEquipment') value = target.closest('.sfh-browse')?.querySelector('[data-browse]')?.value ?? '';

			try {
				// nothing on the character changed, so no update will redraw it
				if (await adapter.act(actor, action, value, event) === 'redraw') this.render();
			} catch (err) {
				console.error(`${MOD} | "${action}" failed`, err);
				ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action }));
			}
		});

		el.addEventListener('input', (event) => {
			if (event.target.matches('[data-browse]')) this.#quickSearch(event.target.value);
		});

		// typed values commit on Enter or when the field is left
		el.addEventListener('change', async (event) => {
			const adapter = getAdapter();
			const actor = this.actor();
			if (!adapter || !actor) return;

			// a picker hands its choice to the adapter; the new chip arrives with the actor's update
			const pick = event.target.closest('[data-pick]');
			if (pick) {
				// a blank item of the kind picked, opened on its sheet, as the sheet's create buttons do
				if (pick.dataset.pick === 'create') {
					const type = pick.value;
					pick.value = '';
					if (type) await this.#createItem(adapter, actor, type);
					return;
				}
				const action = { condition: 'addCondition', rank: 'setRank', carry: 'setCarry', give: 'giveItem', aux: 'aux', ammo: 'linkAmmo', initiative: 'setInitiative', suboption: 'suboption' }[pick.dataset.pick];
				// choosing "none" is a choice only where the picker says so
				if (!action || (!pick.value && !pick.dataset.allowEmpty)) return;
				// a picker on one thing of many says which, as a button does
				const value = pick.dataset.k ? `${pick.dataset.k}:${pick.value}` : pick.value;
				try {
					await adapter.act(actor, action, value, event);
				} catch (err) {
					console.error(`${MOD} | "${action}" failed`, err);
					ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action }));
				}
				return this.render();
			}

			// a field of one of the character's things, from its right-click editor
			if (event.target.matches('[data-item-field]')) {
				const doc = this.#ownDoc(event.target.dataset.k);
				const path = event.target.dataset.itemField;
				let value = event.target.value;
				if (path === 'name') value = value.trim();
				else value = Math.max(0, Math.round(Number(value)));
				if (!doc || (path === 'name' ? !value : !Number.isFinite(value))) return this.render();
				try {
					await doc.update({ [path]: value });
				} catch (err) {
					console.error(`${MOD} | "${path}" could not be saved`, err);
					ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action: path }));
				}
				return;
			}

			// a field of a tab, typed or saved from its editor; the system's update redraws it
			if (event.target.matches('[data-field]')) {
				try {
					await adapter.setField?.(actor, event.target.dataset.field, event.target.value);
				} catch (err) {
					console.error(`${MOD} | "${event.target.dataset.field}" could not be saved`, err);
					ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action: event.target.dataset.field }));
				}
				return;
			}

			const field = event.target.closest('[data-commit]');
			if (!field) return;
			const value = Number(field.value);
			if (!Number.isFinite(value)) return this.render();
			const action = { hp: 'setHp', temp: 'setTemp', max: 'setMax', shieldHp: 'setShieldHp', xp: 'setXp', level: 'setLevel', hero: 'setHero',
				resource: 'setResource', ammoQty: 'setAmmoQty' }[field.dataset.commit];
			if (!action) return;
			try {
				// a field on one thing of many says which, as a button does
				await adapter.act(actor, action, field.dataset.k ? `${field.dataset.k}:${value}` : value, event);
			} catch (err) {
				console.error(`${MOD} | "${action}" failed`, err);
				this.render();
			}
		});
		el.addEventListener('keydown', (event) => {
			if (event.key === 'Enter' && event.target.matches('[data-commit],[data-amount],input[data-field],[data-item-field]')) event.target.blur();
			if (event.key === 'Enter' && event.target.matches('[data-browse]')) {
				event.preventDefault();
				event.target.closest('.sfh-browse')?.querySelector('[data-act="browseEquipment"]')?.click();
			}
			if (event.key === 'Escape') {
				if (event.target.matches('[data-browse]')) this.#quickSearch('');
				el.querySelector('.sfh-menu')?.remove();
				this.render();
			}
		});

		// right-click a value that has more to it than one number, or one of the character's things
		el.addEventListener('contextmenu', (event) => {
			const fields = this.#menuFields(event.target);
			if (!fields) return;
			event.preventDefault();
			el.querySelector('.sfh-menu')?.remove();
			const host = fields.host;
			const menu = document.createElement('div');
			menu.className = 'sfh-menu';
			const word = (k) => esc(game.i18n.localize(k));
			menu.innerHTML = fields.rows.map(({ label, attrs, value, text }) =>
				`<label>${word(label)}<input class="sfh-in${text ? '' : ' mono'}" type="${text ? 'text' : 'number'}" value="${esc(value)}" ${attrs}
					${text ? 'style="width:12em"' : ''}></label>`).join('')
				+ (fields.remove ? `<button type="button" class="b sm sfh-menu-delete" data-act="menu-delete" data-k="${esc(fields.remove)}">${word('SFH.Projection.Menu.Delete')}</button>` : '')
				+ `<button type="button" class="b sm" data-act="menu-close" data-k="">${word('SFH.Projection.Menu.Close')}</button>`;
			this.#placeMenu(menu, host);
			menu.querySelector('input')?.focus();
		});

		// the character's things can be picked up, as on the system's sheet: into a container, onto
		// another sheet, or onto the macro bar
		el.addEventListener('dragstart', (event) => {
			const key = event.target.closest?.('[data-ro][draggable="true"]')?.dataset.ro;
			const doc = key && this.#ownDoc(key);
			if (!doc?.toDragData) return event.preventDefault();
			event.dataTransfer.setData('text/plain', JSON.stringify(doc.toDragData()));
			event.dataTransfer.effectAllowed = 'copyMove';
		});

		/*
		 * What is being dragged, anywhere on the page. A drag's data can only be read as it begins
		 * and when it is dropped, not while it passes over, so it is noted here, after whatever
		 * started the drag has written it, and forgotten when the drag ends. A drag from outside
		 * the page is never noted, and is judged as before.
		 */
		document.addEventListener('dragstart', (event) => {
			try {
				this.#dragging = JSON.parse(event.dataTransfer?.getData('text/plain') || 'null');
			} catch {
				this.#dragging = null;
			}
		});
		document.addEventListener('dragend', () => { this.#dragging = null; });
		document.addEventListener('drop', () => setTimeout(() => { this.#dragging = null; }));

		// clicking away closes the editor
		document.addEventListener('pointerdown', (event) => {
			const menu = el.querySelector('.sfh-menu');
			if (menu && !menu.contains(event.target)) menu.remove();
		});

		// the readout follows the pointer, as it does in the mock-up
		/*
		 * The readout changes a moment after the pointer settles, so crossing other rows on the
		 * way to it does not swap what it shows, and it holds still while the pointer is on it.
		 */
		el.addEventListener('mouseover', (event) => {
			clearTimeout(this.#hover);
			if (event.target.closest('[data-slot="readout"]')) return;
			const key = event.target.closest('[data-ro]')?.dataset.ro;
			if (key) this.#hover = setTimeout(() => this.#show(key), 120);
		});
		el.addEventListener('mouseleave', () => clearTimeout(this.#hover));
		// after the focus has landed: moving to the next field is still typing
		el.addEventListener('focusout', () => setTimeout(() => this.#settle()));
		el.addEventListener('close', () => this.#settle());
		// the editor's open event does not bubble, but it can be caught on the way down
		el.addEventListener('open', (event) => {
			if (event.target.matches('prose-mirror')) this.#revealEditor(event.target);
		}, true);
		// the keyboard's pointing: a row clicked earlier keeps the focus, and must not come back with it
		el.addEventListener('focusin', (event) => {
			if (event.target.matches(':focus-visible')) this.#show(event.target.closest('[data-ro]')?.dataset.ro);
		});

		// things dragged in from the sidebar, a compendium or another sheet
		el.addEventListener('dragover', (event) => this.#dragOver(event));
		el.addEventListener('dragleave', (event) => {
			if (!el.contains(event.relatedTarget)) this.#dragEnd();
		});
		el.addEventListener('drop', (event) => this.#drop(event));
		document.addEventListener('dragend', () => this.#dragEnd());
	}

	/* -------------------------------------------- */
	/*  Drops                                        */
	/* -------------------------------------------- */

	/**
	 * Whether a drag over the projection is one for the character to take. A text field or an
	 * editor takes its own drops, as a link or text; anything else Foundry drags carries its
	 * data as text, and only someone who may change the character can drop on it.
	 */
	static #takes(event) {
		const actor = this.actor();
		if (!actor?.isOwner || !event.dataTransfer?.types.includes('text/plain')) return null;
		if (event.target.closest?.('input, textarea, prose-mirror, [contenteditable="true"]')) return null;
		// only what was seen to begin as an item: a drag from outside Foundry is none of the HUD's
		if (!sheetTakes(this.#dragging)) return null;
		return actor;
	}

	static #dragOver(event) {
		const actor = this.#takes(event);
		if (!actor) return;
		event.preventDefault();
		// the sheet works out a copy or a move from where the drag began, as it would over itself
		try {
			actor.sheet?._onDragOver?.(event);
		} catch (err) {
			console.debug(`${MOD} | the sheet could not judge the drag`, err);
		}
		// the browser drops only an effect the drag allows: a sheet's sortable list allows a move
		// and nothing else, so a copy there would end the drag with no drop at all
		event.dataTransfer.dropEffect = dropEffectFor(event.dataTransfer.effectAllowed, event.dataTransfer.dropEffect);
		const board = this.element?.querySelector('.sfh-board');
		if (board && !board.dataset.drop) board.dataset.drop = game.i18n.format('SFH.Projection.Drop', { name: actor.name });
		// a container, as each system's sheet finds the one under a drop: 5e's row, or PF2e's list item around it and its contents
		const target = event.target.closest?.('.container[data-item-id], [data-is-container]') ?? null;
		for (const row of this.element.querySelectorAll('.sfh-drop-target')) if (row !== target) row.classList.remove('sfh-drop-target');
		target?.classList.add('sfh-drop-target');
	}

	static #dragEnd() {
		const el = this.element;
		if (!el) return;
		delete el.querySelector('.sfh-board')?.dataset.drop;
		for (const row of el.querySelectorAll('.sfh-drop-target')) row.classList.remove('sfh-drop-target');
	}

	/**
	 * A drop goes to the character's own sheet, open or not, so it lands exactly as it would
	 * there: an item copied in or moved from another character, a spell, a condition or an
	 * effect at its level, a folder of items, a feat with its choices, a class with its
	 * advancement. Where on the sheet it was dropped can matter — a spell dropped on the
	 * inventory becomes a scroll — so a closed sheet is shown the projection's tab while it
	 * decides.
	 */
	static async #drop(event) {
		const actor = this.#takes(event);
		this.#dragEnd();
		if (!actor) return;
		event.preventDefault();
		const sheet = actor.sheet;
		if (!sheet?._onDrop) return;
		const restore = this.#lendTab(sheet);
		try {
			await sheet._onDrop(event);
		} catch (err) {
			console.error(`${MOD} | the drop failed`, err);
			ui.notifications.error(game.i18n.format('SFH.ActionFailed', { action: 'drop' }));
		} finally {
			restore();
		}
	}

	/**
	 * Point a closed sheet at the projection's tab, and hand back what puts it back. Drops can
	 * overlap, so the sheet's own tab is kept from the first until the last is done.
	 */
	static #lendTab(sheet) {
		const tab = this.#tab;
		if (!tab || sheet.rendered) return () => {};
		// ApplicationV2 sheets keep their tabs in groups; the older kind in a list of Tabs
		const [holder, key] = sheet.tabGroups && 'primary' in sheet.tabGroups ? [sheet.tabGroups, 'primary']
			: sheet._tabs?.[0] && 'active' in sheet._tabs[0] ? [sheet._tabs[0], 'active']
			: [null, null];
		if (!holder) return () => {};
		const lent = this.#lent.get(sheet) ?? { own: holder[key], count: 0 };
		lent.count += 1;
		this.#lent.set(sheet, lent);
		holder[key] = tab;
		return () => {
			lent.count -= 1;
			if (lent.count) return;
			holder[key] = lent.own;
			this.#lent.delete(sheet);
		};
	}
}
