import { MOD, S, DEVICES, DEFAULT_DEVICE, SYSTEM_DEVICE } from './constants.mjs';
import { applySheetTabs } from './interface/sheet-tabs.mjs';
import { applySheetMarks } from './interface/sheet-marks.mjs';

/**
 * Settings.
 *
 * The device is a per-user choice: two players at the same table can wear different
 * hardware. The world setting only decides what a user gets before they have chosen.
 *
 * A player's own choices are kept with their user in the world ("user" settings), so each
 * world has its own. They used to be kept in the browser ("client" settings), and Foundry keeps
 * those under the module's name alone: every world played at one Foundry address, in one
 * browser, shared them, so a device chosen in one game was worn in the other. What the browser
 * kept is carried over once, world by world (carrySettings).
 */
export function registerSettings(onDeviceChange, onControlIconsChange, onFontChange, onHeadingColorChange, onCarouselChange, onScenesChange) {
	const scope = personalScope();
	carry.clear();
	own.clear();
	applies.clear();
	// whether this browser's choices have been carried into this world for this user: read first
	game.settings.register(MOD, S.carried, { scope, config: false, type: Boolean, default: false });
	let carried = scope !== 'user';
	try { carried ||= game.settings.get(MOD, S.carried) === true; } catch { /* not readable yet: carry again, which only fills what is missing */ }
	/**
	 * Register one of the player's own settings. Until the browser's choices are carried over,
	 * what the browser kept stands in as the default, so the first load in a world looks as the
	 * last one did, and it is written to the world once the game is ready.
	 */
	const mine = (key, cfg) => {
		const was = carried ? undefined : kept(key, cfg);
		if (was !== undefined) {
			carry.found = true;
			if (was !== (cfg.default ?? null)) carry.set(key, was);
		}
		game.settings.register(MOD, key, {
			...cfg,
			scope,
			...(was !== undefined ? { default: was } : {}),
			...(cfg.onChange ? { onChange: () => ownChange(key, cfg.onChange) } : {}),
		});
		if (cfg.onChange) applies.set(key, cfg.onChange);
		noteOwn(key);
	};

	// a look made for one system is offered nowhere else; in a world of that system it is all there is
	const deviceChoices = Object.fromEntries(Object.values(DEVICES).filter(offered).map((d) => [d.id, d.label]));
	const choosable = !lockedDevice();

	// Both device settings repaint immediately: a player following the world default has to
	// see the GM's change without reloading.
	game.settings.register(MOD, S.worldDevice, {
		name: 'SFH.Settings.WorldDevice',
		hint: 'SFH.Settings.WorldDeviceHint',
		scope: 'world',
		config: choosable,
		type: String,
		choices: deviceChoices,
		default: startingDevice(),
		onChange: (world) => {
			onDeviceChange?.();
			// a device of your own wins over the world's, so changing the world's shows you nothing: say why
			const mine = game.settings.get(MOD, S.device);
			if (game.user.isGM && mine && mine !== world && DEVICES[mine]) {
				ui.notifications.info(game.i18n.format('SFH.Settings.DeviceOverridden', {
					mine: game.i18n.localize(DEVICES[mine].label),
					world: game.i18n.localize(DEVICES[world]?.label ?? world),
				}));
			}
		},
	});

	mine(S.device, {
		name: 'SFH.Settings.Device',
		hint: 'SFH.Settings.DeviceHint',
		config: choosable,
		type: String,
		choices: { '': 'SFH.Settings.DeviceWorld', ...deviceChoices },
		default: '',
		onChange: () => onDeviceChange?.(),
	});

	mine(S.sequences, {
		name: 'SFH.Settings.Sequences',
		hint: 'SFH.Settings.SequencesHint',
		config: true,
		type: Boolean,
		default: true,
	});

	mine(S.deckSize, {
		name: 'SFH.Settings.DeckSize',
		hint: 'SFH.Settings.DeckSizeHint',
		config: true,
		type: Number,
		range: { min: 28, max: 60, step: 2 },
		default: 40,
		onChange: () => onDeviceChange?.(),
	});

	mine(S.grid, {
		name: 'SFH.Settings.Grid',
		hint: 'SFH.Settings.GridHint',
		config: true,
		type: String,
		choices: { panels: 'SFH.Settings.GridPanels', full: 'SFH.Settings.GridFull', off: 'SFH.Settings.GridOff' },
		default: 'panels',
		onChange: (v) => document.body.setAttribute('data-sfh-grid', v),
	});

	// The omni-tool's and TRON's projections always match their plates, so this sizes only the others.
	mine(S.projScale, {
		name: 'SFH.Settings.ProjScale',
		hint: 'SFH.Settings.ProjScaleHint',
		config: true,
		type: Number,
		range: { min: 35, max: 100, step: 5 },
		default: 55,
		onChange: () => onDeviceChange?.(),
	});

	// The Journal's book is not tied to a plate either; it opens as large as the room allows, which
	// on a big screen is very large, so how much of that room it takes is the player's to choose.
	mine(S.journalScale, {
		name: 'SFH.Settings.JournalScale',
		hint: 'SFH.Settings.JournalScaleHint',
		config: true,
		type: Number,
		range: { min: 40, max: 100, step: 5 },
		default: 100,
		onChange: () => onDeviceChange?.(),
	});

	// The Journal has a spread to each tab, and turns its pages from one to another.
	mine(S.journalTurn, {
		name: 'SFH.Settings.JournalTurn',
		hint: 'SFH.Settings.JournalTurnHint',
		config: true,
		type: Boolean,
		default: true,
	});

	mine(S.controlIcons, {
		name: 'SFH.Settings.ControlIcons',
		hint: 'SFH.Settings.ControlIconsHint',
		config: true,
		type: Boolean,
		default: true,
		onChange: () => onControlIconsChange?.(),
	});

	mine(S.journalDark, {
		name: 'SFH.Settings.JournalDark',
		hint: 'SFH.Settings.JournalDarkHint',
		config: true,
		type: Boolean,
		default: false,
		onChange: (v) => { document.body.dataset.sfhDark = v ? 'on' : 'off'; },
	});

	mine(S.chatCards, {
		name: 'SFH.Settings.ChatCards',
		hint: 'SFH.Settings.ChatCardsHint',
		config: true,
		type: Boolean,
		default: true,
		onChange: (v) => { document.body.dataset.sfhChat = v ? 'on' : 'off'; },
	});

	mine(S.sheetTabs, {
		name: 'SFH.Settings.SheetTabs',
		hint: 'SFH.Settings.SheetTabsHint',
		// the sheet it changes is D&D 5e's
		config: game.system?.id === 'dnd5e',
		type: Boolean,
		default: false,
		onChange: () => applySheetTabs(),
	});

	// both mark D&D 5e's own sheets as well as the projection, so both redraw
	const marks = [
		[S.rarityColors, 'SFH.Settings.RarityColors', 'SFH.Settings.RarityColorsHint'],
		[S.grayUnprepared, 'SFH.Settings.GrayUnprepared', 'SFH.Settings.GrayUnpreparedHint'],
	];
	for (const [key, name, hint] of marks) {
		mine(key, {
			name,
			hint,
			config: game.system?.id === 'dnd5e',
			type: Boolean,
			default: true,
			onChange: () => { applySheetMarks(); Hooks.callAll('sfhMarks'); },
		});
	}

	mine(S.calendaria, {
		name: 'SFH.Settings.Calendaria',
		hint: 'SFH.Settings.CalendariaHint',
		// only worth offering where Calendaria is switched on
		config: !!game.modules.get('calendaria')?.active,
		type: Boolean,
		default: true,
		onChange: (v) => { document.body.dataset.sfhCalendaria = v ? 'on' : 'off'; },
	});

	mine(S.sceneBar, {
		name: 'SFH.Settings.SceneBar',
		hint: 'SFH.Settings.SceneBarHint',
		config: true,
		type: Boolean,
		default: true,
		onChange: () => onScenesChange?.(),
	});

	mine(S.sceneBarStyle, {
		name: 'SFH.Settings.SceneBarStyle',
		hint: 'SFH.Settings.SceneBarStyleHint',
		config: true,
		type: String,
		choices: { bar: 'SFH.Settings.SceneBarStyleBar', button: 'SFH.Settings.SceneBarStyleButton' },
		default: 'bar',
		onChange: () => onScenesChange?.(),
	});

	mine(S.sceneBarStartCollapsed, {
		name: 'SFH.Settings.SceneBarStartCollapsed',
		hint: 'SFH.Settings.SceneBarStartCollapsedHint',
		config: true,
		type: Boolean,
		default: false,
	});

	mine(S.sceneBarCombat, {
		name: 'SFH.Settings.SceneBarCombat',
		hint: 'SFH.Settings.SceneBarCombatHint',
		config: true,
		type: Boolean,
		default: false,
		onChange: () => onScenesChange?.(),
	});

	mine(S.sceneBarHover, {
		name: 'SFH.Settings.SceneBarHover',
		hint: 'SFH.Settings.SceneBarHoverHint',
		config: true,
		type: Boolean,
		default: true,
	});

	// what a click on a scene in the sidebar's Scenes tab does; Shift+click does the other.
	// Opening its preview is added for those who can (offerPreviewOnClick)
	mine(S.sceneClick, {
		name: 'SFH.Settings.SceneClick',
		hint: 'SFH.Settings.SceneClickHint',
		config: true,
		type: String,
		choices: { view: 'SFH.Settings.SceneClickView', configure: 'SFH.Settings.SceneClickConfigure' },
		default: 'view',
	});

	// whether it is collapsed now, kept between sessions
	mine(S.sceneBarCollapsed, {
		config: false,
		type: Boolean,
		default: false,
	});

	mine(S.carousel, {
		name: 'SFH.Settings.Carousel',
		hint: 'SFH.Settings.CarouselHint',
		config: true,
		type: Boolean,
		default: false,
		onChange: () => onCarouselChange?.(),
	});

	mine(S.carouselLayout, {
		name: 'SFH.Settings.CarouselLayout',
		hint: 'SFH.Settings.CarouselLayoutHint',
		config: true,
		type: String,
		choices: { left: 'SFH.Settings.CarouselLayoutLeft', center: 'SFH.Settings.CarouselLayoutCenter' },
		default: 'left',
		onChange: () => onCarouselChange?.(),
	});

	mine(S.carouselScale, {
		name: 'SFH.Settings.CarouselScale',
		hint: 'SFH.Settings.CarouselScaleHint',
		config: true,
		type: Number,
		range: { min: 50, max: 200, step: 10 },
		default: 100,
		onChange: () => onCarouselChange?.(),
	});

	// empty keeps the device's main color, whichever device that is
	mine(S.headingColor, {
		name: 'SFH.Settings.HeadingColor',
		hint: 'SFH.Settings.HeadingColorHint',
		config: true,
		type: new foundry.data.fields.ColorField({ nullable: true, initial: null }),
		onChange: () => onHeadingColorChange?.(),
	});

	// Typed rather than picked, so a font installed only on this computer can be used.
	const fonts = [
		[S.fontDisplay, 'SFH.Settings.FontDisplay', 'SFH.Settings.FontDisplayHint'],
		[S.fontBody, 'SFH.Settings.FontBody', 'SFH.Settings.FontBodyHint'],
		[S.fontMono, 'SFH.Settings.FontMono', 'SFH.Settings.FontMonoHint'],
	];
	for (const [key, name, hint] of fonts) {
		mine(key, {
			name,
			hint,
			config: true,
			type: String,
			default: '',
			onChange: () => onFontChange?.(key),
		});
	}

	mine(S.googleFonts, {
		name: 'SFH.Settings.GoogleFonts',
		hint: 'SFH.Settings.GoogleFontsHint',
		config: true,
		type: Boolean,
		default: true,
		onChange: () => onFontChange?.(),
	});
}

/**
 * Where a player's own choices are kept: with their user in the world, where Foundry can (13 and
 * later); in the browser where it cannot.
 */
function personalScope() {
	return Object.values(globalThis.CONST?.SETTING_SCOPES ?? {}).includes('user') ? 'user' : 'client';
}

/**
 * This user's own value of each of their settings, as last seen.
 *
 * A setting kept in the world is a document, and Foundry tells every client at the table when
 * one is made or changed, and runs the setting's onChange on each of them with the new value:
 * another player's value, on a setting that is a player's own. Acted on, one player's change
 * of device, grid or chat colors redrew everyone's screen, and where the value itself was
 * applied, changed it. So a change is taken only if this user's own value is no longer what
 * it was, and what is applied is that value, read back, never the one handed over.
 */
const own = new Map();

/** What each of those settings does when it changes: setting key to its onChange. */
const applies = new Map();

/** A setting's value as something two of which can be compared: a color is an object. */
function plain(value) {
	return value === null || value === undefined ? 'null' : JSON.stringify(value?.valueOf?.() ?? value);
}

/** Note this user's own value of a setting, as it stands. */
function noteOwn(key) {
	try {
		own.set(key, plain(game.settings.get(MOD, key)));
	} catch { /* not readable yet: the first change of it is taken */ }
}

/** Run a setting's onChange if this user's own value changed, with that value. */
function ownChange(key, onChange) {
	const value = game.settings.get(MOD, key);
	if (own.get(key) === plain(value)) return;
	own.set(key, plain(value));
	onChange(value);
}

/** What is waiting to be carried over: setting key to the value the browser kept. */
const carry = Object.assign(new Map(), { found: false });

/**
 * What this browser kept for a setting while the settings were the browser's, or undefined:
 * nothing kept, or something the setting could no longer take.
 */
function kept(key, cfg) {
	try {
		const raw = globalThis.localStorage?.getItem(`${MOD}.${key}`);
		if (raw === null || raw === undefined) return undefined;
		const value = JSON.parse(raw);
		if (cfg.type === Boolean) return typeof value === 'boolean' ? value : undefined;
		if (cfg.type === Number) {
			if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
			return cfg.range && (value < cfg.range.min || value > cfg.range.max) ? undefined : value;
		}
		if (cfg.type === String) {
			if (typeof value !== 'string') return undefined;
			return cfg.choices && !(value in cfg.choices) ? undefined : value;
		}
		// a color, or none
		return value === null || (typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) ? value : undefined;
	} catch {
		return undefined;
	}
}

/**
 * Carry what the browser kept into this world, for this user: once, when the game is ready,
 * which is the first moment Foundry lets a player's setting be written. Only what differs from
 * the setting's own default is written, and nothing the player has already chosen in this world
 * is written over. The browser's copy is left where it is: the other worlds at this address
 * have still to carry it.
 */
export async function carrySettings() {
	// the game is ready: what each setting is for this user is certain now, and anything that
	// was not what it seemed when the settings were registered is put right
	for (const key of own.keys()) {
		try {
			if (applies.has(key)) ownChange(key, applies.get(key));
			else noteOwn(key);
		} catch (err) {
			console.warn(`${MOD} | could not apply the "${key}" setting`, err);
		}
	}
	if (!carry.found) return;
	let failed = false;
	for (const [key, value] of carry) {
		try {
			const stored = game.settings.get(MOD, key, { document: true });
			if (stored && typeof stored === 'object' && stored._id) continue;
			await game.settings.set(MOD, key, value);
		} catch (err) {
			failed = true;
			console.warn(`${MOD} | could not carry the browser's "${key}" setting into this world`, err);
		}
	}
	carry.clear();
	carry.found = false;
	if (failed) return;
	try {
		await game.settings.set(MOD, S.carried, true);
	} catch (err) {
		console.warn(`${MOD} | could not note that the browser's settings were carried over`, err);
	}
}

/** Whether a device or look can be worn in this world: one made for a system only in that system. */
function offered(device) {
	return !device.system || device.system === game.system?.id;
}

/** The device a world starts on: its system's own, where it has one, or the omni-tool. */
function startingDevice() {
	return SYSTEM_DEVICE[game.system?.id] ?? DEFAULT_DEVICE;
}

/** The look made for this world's system, which everyone wears there, or null. */
export function lockedDevice() {
	return Object.values(DEVICES).find((d) => d.system && d.system === game.system?.id)?.id ?? null;
}

/** The device or look this user chose, falling back to the world's choice. */
function chosenDevice() {
	const locked = lockedDevice();
	if (locked) return locked;
	const mine = game.settings.get(MOD, S.device);
	const id = mine || game.settings.get(MOD, S.worldDevice);
	return DEVICES[id] && offered(DEVICES[id]) ? id : startingDevice();
}

/**
 * The device this user wears: for a look, the device it dresses, which decides the layout, the
 * board and the sequence.
 */
export function currentDevice() {
	const id = chosenDevice();
	return DEVICES[id].base ?? id;
}

/** What this user chose: a look, or a device. Its sequence is the one that plays (seqMs). */
export function currentChoice() {
	return chosenDevice();
}

/** The look this user chose over their device, or null for the device as it is. */
export function currentLook() {
	const id = chosenDevice();
	return DEVICES[id].base ? id : null;
}

export function setting(key) {
	return game.settings.get(MOD, key);
}
