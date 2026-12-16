/**
 * Where each panel sits, in the mock-up's own coordinates (design/6-app.js).
 *
 * The projection is drawn on a fixed board and scaled to whatever room the interface
 * leaves, so the proportions are the approved ones at every window size. Nothing here is
 * responsive by design: the board is, as a whole.
 */

/** The board each device's layout was drawn on. */
export const BOARD = {
	// The arm belongs to the interface now, so the board ends where the panels do (726) and
	// its foot is set on the arm plate itself — anything more is empty space holding the
	// sheet up off the device.
	omni: { w: 1280, h: 728 },
	tron: { w: 1280, h: 728 },
	// the Vambrace stands on its bracer as the omni-tool stands on its arm
	vambrace: { w: 1280, h: 728 },
	wrist: { w: 1280, h: 860 },
	gdi: { w: 1280, h: 860 },
	nod: { w: 1280, h: 860 },
	// the open book: 1200 × 800 of pages at 40,34, in a cover that overhangs them by 38
	journal: { w: 1280, h: 860 },
	// the tower stands the whole height of the board at its left, the panels beside it
	highrise: { w: 1280, h: 860 },
	// the Warrior's sheets: the inside of a raised shield, whose boards run on past the board's foot, and a banner hung from its spar
	shield: { w: 1280, h: 860 },
	// the spar and its ties are drawn above the board's head (ornaments.mjs), so the fit leaves them their room
	banner: { w: 1280, h: 860, over: 38 },
};

/** The Warrior's two sheets, which lay out alike: the name at the head, the tabs in a row under it, the sheet between two columns. */
export const WARRIOR = new Set(['shield', 'banner']);

/** The dossier's parts, in board pixels: its heading, a shields bar, a Paragon or Renegade track. */
const DOSSIER = { head: 20, shields: 34, track: 36, kit: 18, gap: 10 };
/** The devices whose dossier is the narrow column under the vitals. */
const NARROW = new Set(['omni', 'tron', 'vambrace']);

/**
 * How tall the Mass Effect dossier needs to be for what it shows. Where it shares a column
 * with the effects panel, the effects panel gets the rest.
 * @param {string} device
 * @param {object|null} x  What readDossier() found, or nothing.
 */
export function dossierHeight(device, x) {
	if (!x) return 0;
	const rows = [x.shields && DOSSIER.shields, x.paragon != null && DOSSIER.track, x.renegade != null && DOSSIER.track,
		(x.credits != null || x.omniGel) && DOSSIER.kit,
		// the credits and the omni-gel share a line, but not in the narrow column under the vitals
		NARROW.has(device) && x.credits != null && x.omniGel && DOSSIER.kit].filter(Boolean);
	const body = rows.reduce((h, row) => h + DOSSIER.gap + row, 0);
	// the EVA's caption and bay padding stand in for the panel's own heading
	if (device === 'gdi' || device === 'nod' || device === 'highrise' || WARRIOR.has(device)) return 46 + body - DOSSIER.gap;
	return 26 + DOSSIER.head + body;
}

/**
 * Slot rectangles: [x, y, width, height].
 * @param {string} device
 * @param {number} dossier  The dossier's height (dossierHeight()), or 0 when it is not shown.
 * @param {object} [how]
 * @param {boolean} [how.reading]  The Journal only: a spread other than the first, whose right-hand page is for reading.
 */
export function layout(device, dossier = 0, { reading = false } = {}) {
	const extras = dossier > 0;
	// TRON and the Vambrace stand on a plate as the omni-tool does, and lay out the same way
	if (device === 'omni' || device === 'tron' || device === 'vambrace') {
		// the effects and the dossier share the column under the vitals, 370–726
		const d = Math.min(dossier, 222);
		return {
			identity: [250, 20, 780, 60],
			vitals: [28, 96, 204, 262],
			effects: extras ? [28, 370, 204, 344 - d] : [28, 370, 204, 356],
			extras: [28, 726 - d, 204, d],
			defenses: [1048, 96, 204, 250],
			readout: [1048, 360, 204, 366],
			projection: [250, 92, 780, 470],
			nav: [250, 580, 780, 120],
		};
	}
	/*
	 * The Journal: an open book (ornaments.mjs), with a spread to each tab. The tab is written on
	 * the left page. On the first spread everything else is kept as notes on the right, under the
	 * name: hit points beside the defenses, the conditions and the dossier below them, and the
	 * readout on a card tucked into the page. On every other spread the right page is for
	 * reading: under a running head (who, their hit points and their defenses) whatever is
	 * pointed at is written out in full. The index tabs are cut into the pages' fore-edges, over
	 * the cover's overhang: those of the spreads already turned on the left, the rest on the
	 * right (JOURNAL.tabs).
	 */
	if (device === 'journal') {
		if (reading) {
			return {
				running: [684, 50, 536, 58],
				readout: [684, 124, 536, 670],
				projection: [98, 60, 508, 746],
				nav: [10, 92, 30, 660],
			};
		}
		const d = Math.min(dossier, 140);
		return {
			identity: [684, 50, 536, 104],
			vitals: [684, 170, 256, 310],
			defenses: [964, 170, 256, 300],
			effects: extras ? [684, 494, 256, 300 - d - 12] : [684, 494, 256, 300],
			extras: [684, 794 - d, 256, d],
			readout: [966, 486, 250, 304],
			projection: [98, 60, 508, 746],
			nav: [10, 92, 30, 660],
		};
	}
	if (device === 'wrist') {
		return {
			identity: [24, 14, 286, 204],
			vitals: [322, 14, 420, 204],
			defenses: extras ? [754, 14, 238, 204] : [754, 14, 502, 204],
			extras: [1004, 14, 252, 204],
			projection: [228, 266, 604, 532],
			effects: [844, 266, 208, 150],
			readout: [844, 428, 208, 370],
			nav: [24, 266, 188, 532],
		};
	}
	/*
	 * The High-rise: the tower down the left (ornaments.mjs), its floors the tabs and its elevator
	 * shaft beside them; the floor chosen takes the middle of the board; and down the right the
	 * building's desk: the vitals, what is on the character, and the readout. The dossier, where
	 * there is one, takes the top of the readout's room.
	 */
	if (device === 'highrise') {
		const d = Math.min(dossier, 170);
		const F = HIGHRISE.floors;
		return {
			identity: [306, 20, 948, 50],
			projection: [306, 82, 668, 668],
			defenses: [306, 762, 668, 78],
			vitals: [990, 82, 264, 282],
			effects: [990, 376, 264, 130],
			extras: [990, 518, 264, d],
			readout: extras ? [990, 530 + d, 264, 310 - d] : [990, 518, 264, 322],
			nav: [F.x, F.y, F.w, F.h],
		};
	}
	/*
	 * The Raised Shield: the inside of a shield held up before the face (ornaments.mjs). The name is
	 * on a plate under the arch of its rim, and the tabs are tongues of the arm strap that crosses
	 * the boards under it. Below, the sheet is a hide nailed up in the middle, between iron plates:
	 * life and limb and what is on the character at the left, the readout at the right, and the
	 * defenses along the hide's foot. The dossier, where there is one, takes the foot of the right.
	 */
	if (device === 'shield') {
		const d = Math.min(dossier, 214);
		return {
			identity: [340, 54, 600, 54],
			nav: [92, 126, 1096, 46],
			vitals: [56, 204, 250, 300],
			effects: [56, 516, 250, 320],
			projection: [322, 204, 636, 540],
			defenses: [322, 758, 636, 78],
			readout: extras ? [974, 204, 250, 620 - d] : [974, 204, 250, 632],
			extras: [974, 836 - d, 250, d],
		};
	}
	/*
	 * The War Banner: one cloth hung from a spar, everything on it ruled off and printed in black.
	 * The name runs across its head with the tabs in a row of blocks under it, and the rest is
	 * three columns as the shield's are, down to where the cloth is cut into tails.
	 */
	if (device === 'banner') {
		const d = Math.min(dossier, 214);
		return {
			identity: [64, 40, 1152, 54],
			nav: [64, 104, 1152, 42],
			vitals: [64, 158, 250, 300],
			effects: [64, 468, 250, 364],
			projection: [326, 158, 628, 582],
			defenses: [326, 750, 628, 82],
			readout: extras ? [966, 158, 250, 664 - d] : [966, 158, 250, 674],
			extras: [966, 832 - d, 250, d],
		};
	}
	// EVA, both schemes: the effects and the dossier share the bay under the vitals, 530–836
	const d = Math.min(dossier, 214);
	return {
		identity: [26, 24, 1228, 50],
		vitals: [26, 258, 262, 260],
		effects: extras ? [26, 530, 262, 294 - d] : [26, 530, 262, 306],
		extras: [26, 836 - d, 262, d],
		projection: [300, 86, 664, 660],
		defenses: [300, 758, 664, 78],
		readout: [976, 322, 278, 200],
		nav: [1006, 534, 248, 302],
	};
}

/**
 * The High-rise's tower, in board pixels: where its floors stand, the elevator shaft beside them,
 * the floor indicator over the lobby's elevator doors, and the number of its lowest floor. The
 * drawing (ornaments.mjs) and the tabs (panels.mjs) are both laid out from these.
 */
export const HIGHRISE = {
	floors: { x: 34, y: 190, w: 204, h: 500, gap: 6 },
	shaft: { x: 246, y: 188, w: 24, h: 504 },
	indicator: { x: 202, y: 704, w: 70, h: 28 },
	first: 30,
};

/** The EVA console captions its bays; the other devices do not. */
export const EVA_CAP = {
	vitals: 'Unit Status',
	effects: 'Effects',
	extras: 'Dossier',
	readout: 'Intel',
	defenses: null,
	identity: null,
	projection: null,
};

/**
 * What a device calls its panels, where it captions them: the EVA console its bays, the High-rise
 * the plates on its desk, the Warrior's sheets their iron plates and printed blocks. The High-rise names the panel of what is on the character as the
 * character's own tab for it is named (Outgunned's "You Look").
 * @param {string} device
 * @param {object} c  The character as its adapter read it.
 * @returns {object|null}
 */
export function captions(device, c) {
	if (device === 'gdi' || device === 'nod') return EVA_CAP;
	if (device === 'highrise') {
		return { vitals: 'Security Desk', effects: c?.tabs?.find((t) => t.id === 'effects')?.label ?? 'Effects', extras: 'Dossier', readout: 'Intel' };
	}
	// the Warrior's sheets name theirs in a soldier's words, and what is on the character as its own tab is named
	if (WARRIOR.has(device)) {
		return { vitals: 'Life & Limb', effects: c?.tabs?.find((t) => t.id === 'effects')?.label ?? 'Conditions', extras: 'Dossier', readout: 'Lore' };
	}
	return null;
}

/** The order panels rise in, and how far apart, when the device powers up. */
/**
 * The Journal's pages, on the board: where the book lies (styles/projection.css, .jb), each page
 * of it, and how far apart the leaves of a jump lift when the pages are turned.
 */
export const JOURNAL = {
	book: [40, 34, 1200, 800],
	page: { l: [40, 34, 600, 800], r: [640, 34, 600, 800] },
	/** One leaf's turn, and the beat between the leaves of a jump, in ms. */
	turn: 760,
	beat: 150,
	/** The most leaves a jump across several tabs lifts. */
	leaves: 4,
	/** The colors of the index tabs, one after another. */
	tints: ['#e9c9a0', '#c9d6b0', '#e3d39c', '#d7c2a8', '#c8cfc8', '#e6c0b4'],
};

export const SEQ_ORDER = {
	projection: 0,
	identity: 1,
	vitals: 2,
	defenses: 3,
	effects: 4,
	extras: 5,
	readout: 6,
	running: 1,
};
