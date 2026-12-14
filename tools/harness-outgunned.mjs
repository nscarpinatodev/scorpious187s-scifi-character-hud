/*
 * The harness's Outgunned Hero (harness-device.html?system=outgunned).
 *
 * A stand-in character in the shapes the "outgunned" system keeps (14.5, read from its data
 * models): twelve boxes of Grit counted as they are filled in, Adrenaline, Spotlight, the Death
 * Roulette, five Attributes, and everything else as items: twenty Skills, the Conditions under
 * "You Look", Feats, Guns, Gear, a Ride, and the Role, Trope and Age the Hero was made from.
 * The system's roll code is stood in for by tools/stub-outgunned-checks.mjs, which keeps what
 * it was asked to roll in `__ogChecks`.
 */

/** The system's words the adapter asks for, from its lang/en.json. */
const WORDS = {
	'OG.resultLevel.-1': 'Left for Dead', 'OG.resultLevel.0': 'Failure', 'OG.resultLevel.1': 'Lower Success', 'OG.resultLevel.2': 'Success',
	'OG.resultLevel.3': 'Higher Success', 'OG.resultLevel.4': 'Jackpot', 'OG.resultLevel.5': 'Narrow Escape',
	'OG.basic': 'Basic', 'OG.critical': 'Critical', 'OG.extreme': 'Extreme', 'OG.impossible': 'Impossible', 'OG.double': 'Double',
	'OUTGUNNED.AbilityBrawn': 'Brawn', 'OUTGUNNED.AbilityNerves': 'Nerves', 'OUTGUNNED.AbilitySmooth': 'Smooth',
	'OUTGUNNED.AbilityFocus': 'Focus', 'OUTGUNNED.AbilityCrime': 'Crime',
	'OG.grit': 'Grit', 'OG.adrenaline': 'Adrenaline', 'OG.spotlight': 'Spotlight', 'OG.deathRoulette': 'Death Roulette',
	'OG.deathRoll': 'Death Roulette Roll', 'OG.youLook': 'You Look', 'OG.feats': 'Feats', 'OG.gear': 'Gear', 'OG.guns': 'Guns',
	'OG.rides': 'Rides', 'OG.cash': 'Cash', 'OG.heat': 'Heat', 'OG.role': 'Role', 'OG.trope': 'Trope', 'OG.job': 'Job', 'OG.age': 'Age',
	'OG.flaw': 'Flaw', 'OG.catchphrase': 'Catchphrase', 'OG.mission': 'Mission', 'OG.experiences': 'Experiences',
	'OG.background': 'Background', 'OG.bad': 'Bad', 'OG.hot': 'Hot', 'OG.quickAction': 'Quick Action', 'OG.fullTurn': 'Full Turn',
	'OG.magsHint': 'Number of magazines or ammo for single shot weapons', 'OG.worn': 'On person', 'OG.bag': ' In bag',
	'OG.storage': 'In storage', 'OG.meleeAbbr': 'Ml', 'OG.closeAbbr': 'C', 'OG.mediumAbbr': 'M', 'OG.longAbbr': 'L',
	'OG.meleeRange': 'Melee Range modifier', 'OG.closeRange': 'Close Range modifier', 'OG.mediumRange': 'Medium Range modifier',
	'OG.longRange': 'Long Range modifier', 'OG.adConvert': 'Convert Adrenaline to Spotlight',
	'OG.condition4': 'Your 4th condition is always Broken', 'OG.armour': 'Armour', 'OG.startingSpeed': 'Starting Speed',
	'OG.active': 'Active', 'OG.attribute': 'Attribute', 'OG.car': 'Car', 'OG.achievement': 'Achievement', 'OG.scar': 'Scar', 'OG.bond': 'Bond',
	'OG.msg.notAdrenaline': 'You need 6 Adrenaline to convert it', 'OG.msg.maxSpotlight': 'You already have the maximum Spotlight',
};

const SKILLS = {
	brawn: [['Endure', 2], ['Fight', 2], ['Force', 1], ['Stunt', 3]],
	nerves: [['Cool', 2], ['Drive', 2], ['Shoot', 3], ['Survival', 2]],
	smooth: [['Flirt', 1], ['Leadership', 2], ['Speech', 1], ['Style', 1]],
	focus: [['Detect', 2], ['Fix', 2], ['Heal', 1], ['Know', 1]],
	crime: [['Awareness', 2], ['Dexterity', 1], ['Stealth', 2], ['Streetwise', 1]],
};
const CONDITIONS = [['Hurt', 'brawn', true], ['Nervous', 'nerves', false], ['Like a Fool', 'smooth', false], ['Distracted', 'focus', false],
	['Scared', 'crime', false], ['Tired', 'none', true], ['Broken', 'all', false]];

export function install() {
	let n = 0;
	const hero = { id: 'hero', name: 'Jack Malone', type: 'character', isOwner: true, hasPlayerOwner: true, uuid: 'Actor.hero', effects: { get: () => null } };
	const item = (type, name, system = {}) => {
		const it = {
			id: `${type}${++n}`, name, type, system: { description: '', ...system }, parent: hero, isOwner: true,
			sheet: { render: () => { hero.lastSheet = it.id; } },
			async update(changes) {
				for (const [path, value] of Object.entries(changes)) {
					const keys = path.split('.');
					const last = keys.pop();
					keys.reduce((at, k) => (at[k] ??= {}), it)[last] = value;
				}
				hero.lastUpdate = { item: it.id, changes };
				SFH.Projection.render();
				return it;
			},
		};
		return it;
	};
	const items = [
		item('role', 'The Agent'), item('trope', 'Last Boy Scout'), item('age', 'Adult'),
		...Object.entries(SKILLS).flatMap(([att, list]) => list.map(([name, total]) => item('skill', name, { displayAtt: att, total, value: total }))),
		...CONDITIONS.map(([name, attribute, active]) => item('condition', name, {
			attribute, attribute2: 'na', skill: 'na', skill2: 'na', active, common: true,
			shortDesc: attribute === 'all' ? 'One die fewer on every roll.' : attribute === 'none' ? 'No Grit back until you rest.' : '',
		})),
		item('feat', 'Die Hard', { usage: 'none', adrenalineCost: 0, shortDesc: 'Filling in the Bad box gets the blood up instead of slowing you down.' }),
		item('feat', 'Gunslinger', { usage: 'none', adrenalineCost: 0, shortDesc: 'A free re-roll with a gun in your hands.' }),
		item('feat', 'Selfless', { usage: 'none', adrenalineCost: 0, shortDesc: 'A free re-roll when it is someone else you are saving.' }),
		item('feat', 'Bullet Time', { usage: 'quick', adrenalineCost: 1, shortDesc: 'Spend Adrenaline to act before anyone else does.' }),
		item('gun', 'Service Pistol', { range: { melee: '0', close: '0', medium: '0', long: '-2' }, mags: 2, location: 'worn', cost: 1, weaponfeats: [] }),
		item('gun', 'Submachine Gun', { range: { melee: '-1', close: '1', medium: '0', long: '-2' }, mags: 1, location: 'bag', cost: 2, weaponfeats: [{ name: 'Rapid fire' }] }),
		item('gear', 'Badge', { location: 'worn', keyItem: true, shortDesc: 'Opens doors, when anyone is left to open them.' }),
		item('gear', 'Handcuffs', { location: 'worn' }),
		item('gear', 'Two-Way Radio', { location: 'worn', shortDesc: 'Taken off a man who no longer needs it.' }),
		item('gear', 'Lighter', { location: 'bag' }),
		item('ride', 'Squad Car', { car: true, speed: { start: 1, value: 0 }, armour: { max: 3, value: 2 }, shortDesc: 'Black and white, one careful owner.' }),
		item('experience', 'Experience', { variant: 'scar', shortDesc: 'Walked barefoot over broken glass' }),
		item('experience', 'Experience', { variant: 'bond', shortDesc: 'The desk sergeant on the other end of the radio' }),
	];
	hero.items = Object.assign(items, { get: (id) => items.find((i) => i.id === id) ?? null });
	const points = (total) => ({ value: 2, role: 0, trope: 0, xp: 0, total, condition: false });
	hero.system = {
		grit: { value: 5, max: 12, min: 0 }, adrenaline: { value: 3, max: 6, min: 0 }, spotlight: { value: 1, max: 3, min: 0 },
		deathRoulette: { value: 2, base: 1, min: 1 }, cash: 1, broken: false, cyberEnhance: false,
		job: 'Police', flaw: 'Afraid of flying', catchphrase: 'Not tonight.', mission: 'Get everyone out of the tower',
		biography: '<p>A New York cop, in Los Angeles for Christmas Eve to see his family.</p>',
		abilities: { brawn: points(3), nerves: points(3), smooth: points(2), focus: points(2), crime: points(2) },
	};
	// what the system's prepareDerivedData works out: which Attributes a Condition weighs on
	const derive = () => {
		for (const a of Object.values(hero.system.abilities)) a.condition = false;
		hero.system.broken = false;
		for (const c of items.filter((i) => i.type === 'condition' && i.system.active)) {
			if (c.system.attribute === 'all') hero.system.broken = true;
			else if (hero.system.abilities[c.system.attribute]) hero.system.abilities[c.system.attribute].condition = true;
		}
	};
	derive();
	hero.update = async (changes) => {
		for (const [path, value] of Object.entries(changes)) {
			const keys = path.split('.');
			const last = keys.pop();
			keys.reduce((at, k) => (at[k] ??= {}), hero)[last] = value;
		}
		hero.lastUpdate = { changes };
		SFH.Projection.render();
		return hero;
	};
	for (const it of items) {
		const plainUpdate = it.update;
		it.update = async (changes) => {
			const done = await plainUpdate(changes);
			derive();
			SFH.Projection.render();
			return done;
		};
	}

	game.system.id = 'outgunned';
	Object.defineProperty(game, 'user', { configurable: true, get: () => ({ character: hero, isGM: false }) });
	Object.defineProperty(game, 'actors', { configurable: true, get: () => Object.assign([hero], { get: (id) => (id === hero.id ? hero : null) }) });
	const settings = { heat: 4, defaultCheckType: 'action' };
	const get = game.settings.get;
	game.settings.get = (mod, key) => (mod === 'outgunned' ? settings[key] : get(mod, key));
	const { localize } = game.i18n;
	game.i18n.localize = (k) => WORDS[k] ?? localize(k);
	globalThis.CONFIG.OUTGUNNED = { abilities: Object.fromEntries(Object.keys(SKILLS).map((k) => [k, `OUTGUNNED.Ability${k[0].toUpperCase()}${k.slice(1)}`])) };
	// the system's roll code, asked for by its address: here, a stand-in that keeps what it was asked
	globalThis.foundry.utils = { ...(globalThis.foundry.utils ?? {}), getRoute: (path) => (path.endsWith('checks.mjs') ? new URL('./stub-outgunned-checks.mjs', import.meta.url).href : path) };
	globalThis.__ogHero = hero;
	return hero;
}
