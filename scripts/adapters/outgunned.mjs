import { esc, lbl, actBtn, nameBtn, ro } from '../projection/helpers.mjs';

/**
 * Outgunned: the cinematic action game by Two Little Mice, as the "outgunned" system keeps it
 * (14.x, Foundry 14).
 *
 * A Hero has no hit points, armor class or level. What the panels show instead is the Hero
 * Sheet's own: twelve boxes of Grit (the eighth is Bad, the last is Hot), six of Adrenaline, up
 * to three Spotlights, the six chambers of the Death Roulette, the Conditions under "You Look",
 * and five Attributes of one to three points with four Skills under each.
 *
 * A roll is a pool of dice, the Attribute's points and the Skill's together, and belongs to the
 * system: a press hands it the same options its own sheet does, so its dialog (the difficulty,
 * a danger roll, a gamble) opens, or not with Shift held, exactly as it does from there. The
 * system puts none of that on `game`, so its roll code is brought in from where it was loaded.
 */

export const SYSTEMS = ['outgunned'];

const ATTRIBUTES = ['brawn', 'nerves', 'smooth', 'focus', 'crime'];
/** Where a thing is kept, in the order a press moves it on. */
const LOCATIONS = ['worn', 'bag', 'storage'];
// a ride's armor is six shields on the Hero's sheet, whatever the ride's own sheet gives as its most
const RIDE_ARMOR = 6;
const RIDE_KINDS = ['pedal', 'beast', 'bike', 'car', 'nautical', 'flying', 'armoured', 'space'];
const RIDE_WORDS = { pedal: 'pedal', beast: 'beast', bike: 'bike', car: 'car', nautical: 'nautical', flying: 'flying', armoured: 'armoured', space: 'spaceship' };
const SPEEDS = ['Still', 'Slow', 'Fast', 'Flat out'];
/** The fewest and the most dice the system rolls for an action. */
const POOL = { min: 2, max: 9 };

/** The system's own word, or ours where it has none. */
const og = (key, fallback) => {
	const full = `OG.${key}`;
	const word = game.i18n.localize(full);
	return word === full ? (fallback ?? key) : word;
};

export const TABS = [
	{ id: 'skills', label: 'Skills' },
	{ id: 'feats', label: 'Feats', word: 'feats' },
	{ id: 'effects', label: 'You Look', word: 'youLook' },
	{ id: 'inventory', label: 'Gear', word: 'gear' },
	{ id: 'rides', label: 'Rides', word: 'rides' },
	{ id: 'biography', label: 'Hero' },
];
/** What an actor that is not a Hero has to show: a supporting character has Attributes, an enemy only its story. */
const tabsFor = (actor) => TABS
	.filter((t) => (actor.type === 'character' ? true : actor.type === 'support' ? ['skills', 'biography'].includes(t.id) : t.id === 'biography'))
	.map((t) => ({ id: t.id, label: t.word ? og(t.word, t.label) : t.label }));

const ofType = (actor, type) => actor.items.filter((i) => i.type === type).sort((a, b) => a.name.localeCompare(b.name, game.i18n.lang));
// what a rich text field says, without its markup: the system's short descriptions are written in its editor
const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const plain = (html) => String(html ?? '').replace(/<[^>]+>/g, ' ')
	.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (whole, name) => {
		if (name[0] !== '#') return ENTITIES[name.toLowerCase()] ?? whole;
		const code = name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
		return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
	})
	.replace(/\s+/g, ' ').trim();
const pips = (n, of = 3) => `<span class="og-pips" aria-hidden="true">${'◆'.repeat(Math.max(0, Math.min(of, n)))}${'◇'.repeat(Math.max(0, of - Math.max(0, n)))}</span>`;
const attributeName = (key) => game.i18n.localize(CONFIG.OUTGUNNED?.abilities?.[key] ?? key);

/* -------------------------------------------- */
/*  Reading                                      */
/* -------------------------------------------- */

/** The Conditions the Hero is under: the ones marked active on the sheet. */
const conditions = (actor) => ofType(actor, 'condition');

/** Whether a Condition takes a die off rolls with this Attribute, and so off every Skill under it. */
function hindered(actor, attribute) {
	const sys = actor.system ?? {};
	return !!(sys.broken || sys.abilities?.[attribute]?.condition);
}

/**
 * How many dice a Skill rolls as things stand: the Attribute's points and the Skill's, one fewer
 * for a Condition on the Attribute (or Broken) and for each Condition on the Skill itself, as the
 * system counts them. Never fewer than two, never more than nine.
 */
export function pool(actor, skill) {
	const attribute = skill.system?.displayAtt;
	let dice = (actor.system?.abilities?.[attribute]?.total ?? 0) + (skill.system?.total ?? 0);
	if (hindered(actor, attribute)) dice -= 1;
	for (const c of conditions(actor)) {
		if (c.system?.active && (c.system.skill === skill.name || c.system.skill2 === skill.name)) dice -= 1;
	}
	return Math.max(POOL.min, Math.min(POOL.max, dice));
}

export function read(actor) {
	const sys = actor.system ?? {};
	const hero = actor.type === 'character';
	const grit = sys.grit ?? { value: 0, max: 12 };
	const named = (type) => actor.items.find((i) => i.type === type)?.name;
	const all = conditions(actor);
	const cash = hero ? [{ label: og('cash', 'Cash'), value: `${sys.cash ?? 0} / 5` }] : [];
	return {
		system: 'outgunned',
		id: actor.id,
		name: actor.name,
		npc: !hero,
		sub: [named('role'), named('trope'), sys.job || sys.species].filter(Boolean).join(' · '),
		// a Hero has no level and no experience points, and recovers Grit when the Director says so
		level: null,
		xp: null,
		rest: false,
		// what the devices' own gauges read: the Grit still standing, out of all of it
		hp: { value: Math.max(0, (grit.max ?? 12) - (grit.value ?? 0)), max: grit.max ?? 12, temp: 0 },
		defenses: [
			...ATTRIBUTES.filter((key) => sys.abilities?.[key]).map((key) => ({
				label: attributeName(key),
				value: `${sys.abilities[key].total ?? 0}${hindered(actor, key) ? ' −1' : ''}`,
			})),
			...cash,
			...(hero ? [{ label: og('heat', 'Heat'), value: heat() }] : []),
		],
		iwr: [],
		vitals: {
			kind: 'outgunned',
			// the system counts the boxes filled in, not the Grit left
			grit: { value: grit.value ?? 0, max: grit.max ?? 12, bad: hero && !sys.cyberEnhance ? 8 : 0, label: og('grit', 'Grit'), badLabel: og('bad', 'Bad'), hotLabel: og('hot', 'Hot') },
			adrenaline: hero ? { value: sys.adrenaline?.value ?? 0, max: sys.adrenaline?.max ?? 6, label: og('adrenaline', 'Adrenaline'), convert: og('adConvert', 'Convert Adrenaline to Spotlight') } : null,
			spotlight: hero ? { value: sys.spotlight?.value ?? 0, max: sys.spotlight?.max ?? 3, label: og('spotlight', 'Spotlight') } : null,
			roulette: hero ? { value: sys.deathRoulette?.value ?? 0, max: 6, label: og('deathRoulette', 'Death Roulette'), roll: og('deathRoll', 'Death Roulette Roll') } : null,
			broken: !!sys.broken,
		},
		effects: [],
		conditions: all.filter((c) => c.system?.active).map((c) => ({ id: c.id, name: c.name, value: null, slug: c.id })),
		conditionChoices: all.filter((c) => !c.system?.active).map((c) => ({ id: c.id, label: c.name })),
		tabs: tabsFor(actor),
	};
}

/** The mission's Heat: the Director's to raise, kept by the world, shown on every Hero's sheet. */
function heat() {
	try {
		return `${game.settings.get('outgunned', 'heat') ?? 0} / 12`;
	} catch {
		return '—';
	}
}

/* -------------------------------------------- */
/*  Tab bodies                                   */
/* -------------------------------------------- */

export function tabBody(actor, tab) {
	switch (tab) {
		case 'skills': return skills(actor);
		case 'feats': return feats(actor);
		case 'effects': return youLook(actor);
		case 'inventory': return gear(actor);
		case 'rides': return rides(actor);
		case 'biography': return story(actor);
		default: return '<p class="dimc">Nothing here.</p>';
	}
}

/** The Attributes, each with the Skills under it: a press rolls the two together. */
function skills(actor) {
	const sys = actor.system ?? {};
	const all = ofType(actor, 'skill');
	const hero = actor.type === 'character';
	const columns = ATTRIBUTES.filter((key) => sys.abilities?.[key]).map((key) => {
		const a = sys.abilities[key];
		const hurt = hindered(actor, key);
		const rows = all.filter((s) => s.system?.displayAtt === key).map((s) => {
			const dice = pool(actor, s);
			return `<button type="button" class="b roll og-skill" data-act="skill" data-k="${esc(s.id)}" ${ro(`item:${s.id}`)}
				data-tooltip="${esc(`${attributeName(key)} + ${s.name}: ${dice} dice`)}"><span class="n">${esc(s.name)}</span>${pips(s.system?.total ?? 0)}<span class="d">${dice}</span></button>`;
		}).join('');
		// a supporting character rolls an Attribute on its own
		const head = hero
			? `<span class="n">${esc(attributeName(key))}</span>${pips(a.total ?? 0)}`
			: `<button type="button" class="b roll og-skill" data-act="attribute" data-k="${key}"><span class="n">${esc(attributeName(key))}</span>${pips(a.total ?? 0, 5)}<span class="d">${a.total ?? 0}</span></button>`;
		return `<div class="og-att${hurt ? ' hurt' : ''}" ${ro(`def:${attributeName(key)}`)}>
			<div class="og-att-h"${hurt ? ` data-tooltip="${esc('A Condition takes a die off these rolls')}"` : ''}>${head}</div>${rows}</div>`;
	}).join('');
	const hint = hero ? `<div class="row sp">${lbl('Attributes & Skills')}<span class="dimc" style="font-size:12px">Attribute + Skill dice · Shift rolls without asking</span></div>` : '';
	return `${hint}<div class="og-atts">${columns}</div>`;
}

function feats(actor) {
	const rows = ofType(actor, 'feat').map((f) => {
		const sys = f.system ?? {};
		const usage = sys.usage === 'quick' ? og('quickAction', 'Quick Action') : sys.usage === 'full' ? og('fullTurn', 'Full Turn') : '';
		const cost = sys.adrenalineCost > 0
			? `<span class="chip og-cost" data-tooltip="${esc(`${og('adrenaline', 'Adrenaline')}: ${sys.adrenalineCost}`)}">⚡ ${sys.adrenalineCost}</span>` : '';
		const short = plain(sys.shortDesc);
		return `<div class="li sfh-feat" ${ro(`item:${f.id}`)}><span class="grow">${nameBtn(f.name, `item:${f.id}`)}${short ? `<span class="sub og-short">${esc(short)}</span>` : ''}</span>
			${usage ? `<span class="mono dimc">${esc(usage)}</span>` : ''}${cost}</div>`;
	}).join('');
	return rows || '<p class="dimc">No feats.</p>';
}

/** What a Condition weighs on: an Attribute, every roll, or a Skill or two. */
function weighsOn(condition) {
	const sys = condition.system ?? {};
	const attributes = [sys.attribute, sys.attribute2].filter((a) => a && a !== 'na' && a !== 'none');
	if (attributes.includes('all')) return 'Every roll';
	const skillNames = [sys.skill, sys.skill2].filter((s) => s && s !== 'na' && s !== 'none');
	return [...attributes.map(attributeName), ...skillNames].join(', ');
}

/** "You Look": every Condition the sheet lists, the ones the Hero is under switched on. */
function youLook(actor) {
	const rows = conditions(actor).map((c) => {
		const on = !!c.system?.active;
		const short = plain(c.system?.shortDesc);
		const on_what = weighsOn(c);
		return `<div class="li${on ? ' og-on' : ''}" ${ro(`item:${c.id}`)}><span class="grow">${nameBtn(c.name, `item:${c.id}`)}${short ? `<span class="sub og-short">${esc(short)}</span>` : ''}</span>
			${on_what ? `<span class="mono dimc">−1 ${esc(on_what)}</span>` : ''}
			${actBtn(on ? og('active', 'Active') : 'Mark', 'condToggle', c.id, { cls: `sm ${on ? 'on' : ''}` })}</div>`;
	}).join('');
	return `${rows || '<p class="dimc">No conditions on this sheet.</p>'}
		<p class="dimc" style="font-size:12px;margin:6px 0 0">${esc(og('condition4', 'Your 4th condition is always Broken'))}</p>`;
}

const locationButton = (item) => {
	const at = LOCATIONS.includes(item.system?.location) ? item.system.location : 'storage';
	return actBtn(og(at, at).trim(), 'location', item.id, { cls: 'sm ghost og-loc', title: 'Where it is kept: press to move it on' });
};

/** A filled row of marks to press, as the panels' tracks are drawn. */
const marks = (act, key, value, max, label) => `<span class="segs og-segs" role="group" aria-label="${esc(label)}">${Array.from({ length: max }, (_, i) =>
	`<button type="button" class="seg ${i < value ? 'on' : ''}" data-act="${act}" data-k="${esc(`${key}${i + 1 === value ? i : i + 1}`)}" aria-label="${esc(`${label} ${i + 1}`)}"></button>`).join('')}</span>`;

function gear(actor) {
	const sys = actor.system ?? {};
	const range = (gun) => ['melee', 'close', 'medium', 'long'].map((band) =>
		`<span class="og-rng" data-tooltip="${esc(og(`${band}Range`, band))}"><i>${esc(og(`${band}Abbr`, band[0].toUpperCase()))}</i>${esc(gun.system?.range?.[band] ?? '0')}</span>`).join('');
	const guns = ofType(actor, 'gun').map((g) => {
		const feats = (g.system?.weaponfeats ?? []).map((w) => w?.name).filter(Boolean).join(', ');
		return `<div class="li flat" ${ro(`item:${g.id}`)}><span class="grow">${nameBtn(g.name, `item:${g.id}`)}${feats ? `<span class="sub">${esc(feats)}</span>` : ''}</span>
			<span class="row og-rngs">${range(g)}</span>
			<span class="row" style="gap:3px" data-tooltip="${esc(og('magsHint', 'Magazines'))}">${actBtn('−', 'mags', `${g.id}:-1`, { cls: 'sm' })}
				<span class="mono" style="width:22px;text-align:center">${g.system?.mags ?? 0}</span>${actBtn('+', 'mags', `${g.id}:1`, { cls: 'sm' })}</span>
			${locationButton(g)}</div>`;
	}).join('');
	const things = ofType(actor, 'gear').map((g) => {
		const short = plain(g.system?.shortDesc);
		return `<div class="li flat" ${ro(`item:${g.id}`)}><span class="grow">${nameBtn(`${g.name}${g.system?.keyItem ? ' ★' : ''}`, `item:${g.id}`)}${short ? `<span class="sub og-short">${esc(short)}</span>` : ''}</span>
			${locationButton(g)}</div>`;
	}).join('');
	const cash = `<div class="li flat"><span class="grow">${lbl(og('cash', 'Cash'))}</span>${marks('cash', '', sys.cash ?? 0, 5, og('cash', 'Cash'))}</div>`;
	return `${guns ? `<div class="sec">${esc(og('guns', 'Guns'))}</div>${guns}` : ''}
		${things ? `<div class="sec">${esc(og('gear', 'Gear'))}</div>${things}` : ''}
		${!guns && !things ? '<p class="dimc">Nothing carried.</p>' : ''}
		<div class="sec">${esc(og('cash', 'Cash'))}</div>${cash}`;
}

function rides(actor) {
	const rows = ofType(actor, 'ride').map((r) => {
		const sys = r.system ?? {};
		const kinds = RIDE_KINDS.filter((k) => sys[k]).map((k) => `<span class="chip">${esc(og(RIDE_WORDS[k], k))}</span>`).join('');
		const armour = sys.armour ?? {};
		const short = plain(sys.shortDesc);
		return `<div class="li" ${ro(`item:${r.id}`)}><span class="grow">${nameBtn(r.name, `item:${r.id}`)}${short ? `<span class="sub og-short">${esc(short)}</span>` : ''}</span>
			<span class="row" style="gap:4px;flex-wrap:wrap">${kinds}</span>
			<span class="mono dimc" data-tooltip="${esc(og('startingSpeed', 'Starting Speed'))}">${esc(SPEEDS[sys.speed?.start ?? 1] ?? sys.speed?.start)}</span>
			<span class="row" style="gap:6px">${lbl(og('armour', 'Armor'))}${marks('armour', `${r.id}:`, armour.value ?? 0, Math.max(RIDE_ARMOR, armour.value ?? 0), og('armour', 'Armor'))}</span></div>`;
	}).join('');
	return rows || '<p class="dimc">No rides.</p>';
}

/** Where the Hero tab's typed fields are kept. */
const FIELDS = {
	job: 'system.job', flaw: 'system.flaw', catchphrase: 'system.catchphrase', mission: 'system.mission',
	species: 'system.species', help: 'system.help', strengths: 'system.strengths', biography: 'system.biography',
};
const EXPERIENCE = { achievement: 'Achievement', scar: 'Scar', bond: 'Bond', reputation: 'Reputation', blood: 'Blood' };

async function story(actor) {
	const sys = actor.system ?? {};
	const owner = !!actor.isOwner;
	const off = owner ? '' : ' disabled';
	const hero = actor.type === 'character';
	const named = (type) => actor.items.find((i) => i.type === type);
	const kept = (type, label) => {
		const item = named(type);
		return `<div class="kv" ${item ? ro(`item:${item.id}`) : ''}>${lbl(label)}<b>${item ? nameBtn(item.name, `item:${item.id}`) : '<span class="dimc">—</span>'}</b></div>`;
	};
	const typed = (field, label, cls = '') => (field in sys || hero) ? `<label class="sfh-bio ${cls}">${lbl(label)}
		<input class="sfh-in" type="text" value="${esc(sys[field] ?? '')}" data-field="${field}"${off}></label>` : '';
	const who = hero
		? `<div class="grid3">${kept('role', og('role', 'Role'))}${kept('trope', og('trope', 'Trope'))}${kept('age', og('age', 'Age'))}</div>
			<div class="grid2" style="margin-top:8px">${typed('job', og('job', 'Job'))}${typed('flaw', og('flaw', 'Flaw'))}
				${typed('catchphrase', og('catchphrase', 'Catchphrase'))}${typed('mission', og('mission', 'Mission'))}</div>`
		: `<div class="grid2">${typed('species', 'Species')}${typed('flaw', og('flaw', 'Flaw'))}${typed('help', 'Help')}${typed('strengths', 'Strengths')}</div>`;
	const lived = hero ? ofType(actor, 'experience').map((x) => `<div class="li flat" ${ro(`item:${x.id}`)}>
		<span class="grow">${nameBtn(plain(x.system?.shortDesc) || x.name, `item:${x.id}`)}</span><span class="chip">${esc(og(x.system?.variant, EXPERIENCE[x.system?.variant] ?? ''))}</span></div>`).join('') : '';
	const raw = sys.biography ?? '';
	const shown = await foundry.applications.ux.TextEditor.implementation.enrichHTML(raw, { secrets: owner, relativeTo: actor, rollData: actor.getRollData?.() });
	const written = owner
		? `<prose-mirror class="sfh-rich ro-text content-sized" name="${FIELDS.biography}" data-field="biography" data-document-uuid="${esc(actor.uuid ?? '')}" value="${esc(raw)}" toggled>${shown}</prose-mirror>`
		: `<div class="sfh-rich ro-text">${shown}</div>`;
	return `${who}
		${lived ? `<div class="sec">${esc(og('experiences', 'Experiences'))}</div>${lived}` : ''}
		<div class="sec">${esc(og('background', 'Background'))}</div><div class="sfh-bio">${written}</div>`;
}

/** A field marked `data-field`, typed or saved from its editor. */
export function setField(actor, field, value) {
	return FIELDS[field] ? actor.update({ [FIELDS[field]]: value }) : null;
}

/* -------------------------------------------- */
/*  The readout                                  */
/* -------------------------------------------- */

/** The system keeps an item's description as text of its own, and a shorter one beside it. */
export function describe(doc) {
	const sys = doc.system ?? {};
	if (typeof sys.description !== 'string' && typeof sys.shortDesc !== 'string') return null;
	return foundry.applications.ux.TextEditor.implementation.enrichHTML(sys.description || sys.shortDesc || '', {
		rollData: doc.getRollData?.(), relativeTo: doc, secrets: doc.isOwner,
	});
}

export function readoutTraits() {
	return [];
}

export function readoutMeta(doc) {
	const sys = doc.system ?? {};
	const actor = doc.parent;
	switch (doc.type) {
		case 'skill': return [
			[og('attribute', 'Attribute'), attributeName(sys.displayAtt)],
			['Points', `${sys.total ?? 0} / 3`],
			...(actor?.system?.abilities ? [['Dice', pool(actor, doc)]] : []),
		];
		case 'feat': return [
			...(sys.usage === 'quick' || sys.usage === 'full' ? [['Takes', sys.usage === 'quick' ? og('quickAction', 'Quick Action') : og('fullTurn', 'Full Turn')]] : []),
			...(sys.adrenalineCost > 0 ? [[og('adrenaline', 'Adrenaline'), sys.adrenalineCost]] : []),
		];
		case 'gun': return [
			...['melee', 'close', 'medium', 'long'].map((band) => [band[0].toUpperCase() + band.slice(1), sys.range?.[band] ?? '0']),
			['Mags', sys.mags ?? 0],
			...(sys.cost ? [['Cost', sys.cost]] : []),
		];
		case 'gear': return [
			['Kept', og(sys.location, sys.location ?? '').trim()],
			...(sys.cost ? [['Cost', sys.cost]] : []),
		];
		case 'ride': return [
			[og('startingSpeed', 'Starting Speed'), SPEEDS[sys.speed?.start ?? 1] ?? sys.speed?.start],
			[og('armour', 'Armor'), `${sys.armour?.value ?? 0} / ${Math.max(RIDE_ARMOR, sys.armour?.value ?? 0)}`],
			...(sys.cost ? [['Cost', sys.cost]] : []),
		];
		case 'condition': return weighsOn(doc) ? [['−1 to', weighsOn(doc)]] : [];
		default: return [];
	}
}

/** Anything of the Hero's can be opened on the system's own sheet for it. */
export function readoutActions(doc, actor) {
	if (!actor?.isOwner || doc.parent !== actor) return '';
	return actBtn('Open', 'openItem', doc.id, { cls: 'sm ghost', title: 'Open its sheet' });
}

/* -------------------------------------------- */
/*  Acting                                       */
/* -------------------------------------------- */

/** Where the system loads its roll code from. It is asked for by the same address, so it is the same code. */
const CHECKS = 'systems/outgunned/module/apps/checks.mjs';
let checks = null;
async function systemChecks() {
	checks ??= (await import(foundry.utils.getRoute(CHECKS))).OutgunnedChecks;
	return checks;
}

/** Who is rolling, as the system names them: a token that is not linked to its actor, or the actor. */
function participant(actor) {
	const token = actor.token;
	return token && !token.actorLink ? { particId: token.id ?? token._id, particType: 'token' } : { particId: actor.id, particType: 'actor' };
}

async function rollSkill(actor, id, event) {
	const skill = actor.items.get(id);
	if (skill?.type !== 'skill') return null;
	const attribute = skill.system.displayAtt;
	return (await systemChecks()).startCheck({
		shiftKey: !!event?.shiftKey,
		partic: participant(actor),
		type: game.settings.get('outgunned', 'defaultCheckType'),
		rollType: 'roll',
		skillScore: skill.system.total,
		attScore: actor.system.abilities[attribute].total,
		skillLabel: skill.name,
		attLabel: attributeName(attribute),
		defaultAtt: attribute,
		itemId: id,
		winTitle: skill.name,
	});
}

async function rollAttribute(actor, key, event) {
	const a = actor.system?.abilities?.[key];
	if (!a) return null;
	return (await systemChecks()).startCheck({
		shiftKey: !!event?.shiftKey,
		partic: participant(actor),
		type: game.settings.get('outgunned', 'defaultCheckType'),
		rollType: 'attRoll',
		attScore: a.total,
		attLabel: attributeName(key),
		winTitle: attributeName(key),
	});
}

async function spinRoulette(actor) {
	return (await systemChecks()).startCheck({
		shiftKey: true,
		partic: participant(actor),
		deathScore: actor.system.deathRoulette.value,
		type: 'death',
		rollType: 'roll',
		winTitle: og('deathRoulette', 'Death Roulette'),
	});
}

/** A track's boxes: no fewer filled than the system allows (a Death Roulette is never empty), no more than there are. */
function setTrack(actor, track, value) {
	const t = actor.system?.[track];
	if (!t || !Number.isFinite(value)) return null;
	const max = track === 'deathRoulette' ? 6 : t.max ?? value;
	return actor.update({ [`system.${track}.value`]: Math.max(t.min ?? 0, Math.min(max, Math.round(value))) });
}

/** Six Adrenaline for a Spotlight, as the sheet's own heading does it, with the system's own words when it cannot be done. */
function takeSpotlight(actor) {
	const sys = actor.system ?? {};
	if ((sys.adrenaline?.value ?? 0) < 6) return ui.notifications.warn(og('msg.notAdrenaline', 'Not enough Adrenaline.'));
	if ((sys.spotlight?.value ?? 0) >= (sys.spotlight?.max ?? 3)) return ui.notifications.warn(og('msg.maxSpotlight', 'No room for another Spotlight.'));
	return actor.update({ 'system.adrenaline.value': 0, 'system.spotlight.value': sys.spotlight.value + 1 });
}

function setCondition(actor, id, on) {
	const c = actor.items.get(id);
	return c?.type === 'condition' ? c.update({ 'system.active': on ?? !c.system.active }) : null;
}

/* -------------------------------------------- */
/*  The latest roll                              */
/* -------------------------------------------- */

/**
 * A chat message, as the latest-roll strip shows it, or null. The system writes its own card and
 * keeps the roll in the message's flags, under a name that is no package's ("config"), so one of
 * its rolls is told by the card it names. What is shown is what the card says: the dice, the
 * successes they made (pairs and better), and how that stands against the difficulty; for the Death
 * Roulette, the die against the bullets in it. A reroll is a card of its own, which says only the
 * dice rolled again as rolled; the hand as it stands is its sets and its other dice together.
 */
export function readRoll(message) {
	const d = message.flags?.config;
	if (!d || d.rolledDice == null || !String(d.chatTemplate ?? '').startsWith('systems/outgunned/')) return null;
	if (!message.isContentVisible || !message.visible) return null;
	const actor = game.actors.get(message.speaker?.actor) ?? (d.partic?.particType === 'actor' ? game.actors.get(d.partic.particId) : null);
	if (!actor) return null;
	const level = Number(d.successLevel) || 0;
	const hand = [...(d.rollResult?.pairsDice ?? []), ...(d.rollResult?.restDice ?? [])].sort((a, b) => a - b);
	const verdict = og(`resultLevel.${level}`, '');
	const base = {
		actorId: actor.id, messageId: message.id, damage: false,
		name: d.label ?? d.winTitle ?? 'Roll',
		formula: (hand.length ? hand : [].concat(d.rolledDice)).join(', '),
		outcome: verdict ? { label: verdict, tone: level >= 2 ? 'good' : 'bad' } : null,
	};
	if (d.type === 'death') return { ...base, formula: '1d6', total: [].concat(d.rolledDice).join(', '), dc: d.deathScore ?? null };

	const made = d.rollResult?.successes ?? {};
	// as the card words them: the largest first, a count only where there is more than one
	const parts = [['impossible', 'Impossible'], ['extreme', 'Extreme'], ['critical', 'Critical'], ['basic', 'Basic']]
		.filter(([key]) => made[key] > 0)
		.map(([key, word]) => (made[key] > 1 ? `${made[key]} ${og(key, word)}` : og(key, word)));
	const total = (made.total ?? 0) >= 81 ? og('resultLevel.4', 'Jackpot') : parts.join(' + ') || '0';
	const difficulty = d.difficulty ? `${d.doubleDiff === 2 ? `${og('double', 'Double')} ` : ''}${og(d.difficulty, d.difficulty)}` : null;
	return { ...base, total, dc: difficulty };
}

export async function act(actor, action, key, event) {
	const [a, b] = String(key ?? '').split(':');
	switch (action) {
		case 'skill': return rollSkill(actor, key, event);
		case 'attribute': return rollAttribute(actor, key, event);
		case 'deathRoll': return spinRoulette(actor);
		case 'grit':
		case 'adrenaline':
		case 'spotlight':
		case 'deathRoulette': return setTrack(actor, action, Number(key));
		case 'takeSpotlight': return takeSpotlight(actor);
		case 'cash': return actor.update({ 'system.cash': Math.max(0, Math.min(5, Math.round(Number(key)) || 0)) });
		case 'condToggle': return setCondition(actor, key);
		// the × on a Condition's chip clears it; the picker under them marks one
		case 'cond': return setCondition(actor, a, Number(b) > 0);
		case 'addCondition': return setCondition(actor, key, true);
		case 'location': {
			const item = actor.items.get(key);
			if (!item || !('location' in (item.system ?? {}))) return null;
			return item.update({ 'system.location': LOCATIONS[(LOCATIONS.indexOf(item.system.location) + 1) % LOCATIONS.length] });
		}
		case 'mags': {
			const gun = actor.items.get(a);
			return gun?.type === 'gun' ? gun.update({ 'system.mags': Math.max(0, (gun.system.mags ?? 0) + (Number(b) || 0)) }) : null;
		}
		case 'armour': {
			const ride = actor.items.get(a);
			return ride?.type === 'ride' ? ride.update({ 'system.armour.value': Math.max(0, Math.round(Number(b)) || 0) }) : null;
		}
		case 'openItem': return actor.items.get(key)?.sheet?.render(true);
		default: return null;
	}
}
