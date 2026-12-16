import { esc, sgn, lbl, bar, actBtn, rollBtn, nameBtn, ro, pos } from './helpers.mjs';
import { HIGHRISE, WARRIOR, JOURNAL } from './layout.mjs';

/**
 * The panels around the projection, built exactly as the mock-up builds them
 * (design/4-slots.js), with real numbers from the adapters instead of sample data.
 */

/**
 * What each device calls its Effects, Readout and Latest panels. The fantasy devices have words
 * of their own: the Journal's readout is a card of field notes; the Vambrace's is lore.
 */
const WORDS = {
	any: { effects: 'SFH.Projection.Words.Effects', readout: 'SFH.Projection.Words.Readout', latest: 'SFH.Projection.Words.Latest' },
	journal: { effects: 'SFH.Projection.Words.Journal.Effects', readout: 'SFH.Projection.Words.Journal.Readout', latest: 'SFH.Projection.Words.Journal.Latest' },
	vambrace: { effects: 'SFH.Projection.Words.Vambrace.Effects', readout: 'SFH.Projection.Words.Vambrace.Readout', latest: 'SFH.Projection.Words.Vambrace.Latest' },
};
const word = (device, key) => game.i18n.localize(WORDS[device]?.[key] ?? WORDS.any[key]);

/* -------------------------------------------- */
/*  Identity                                     */
/* -------------------------------------------- */

export function renderIdentity(c, device) {
	// experience is typed, like hit points; right-click it for the level as well. A field is as wide
	// as its digits plus its own padding and border (14px): the experience as many as its maximum
	// has, so typing up to the next level fits too
	const fits = (digits) => `calc(${digits + 0.4}ch + 14px)`;
	// an NPC has no experience to earn, and rests as its GM decides, not from its sheet
	const xpDigits = c.xp ? Math.max(3, String(Math.round(c.xp.value)).length, String(Math.round(c.xp.max ?? 0)).length) : 0;
	const xp = c.xp ? `<div class="sfh-xp" data-menu="xp" style="display:flex;flex-direction:column;width:170px;flex:none">${lbl(game.i18n.localize('SFH.Projection.Experience'))}
		<span class="mono" style="font-size:13px"><input class="sfh-in mono sfh-in-xp" type="number" inputmode="numeric" min="0" value="${c.xp.value}"
			style="width:${fits(xpDigits)}" data-commit="xp" aria-label="${esc(game.i18n.localize('SFH.Projection.Experience'))}"> / ${c.xp.max.toLocaleString()}</span>
		${bar(c.xp.value, c.xp.max)}</div>` : '';
	const rest = c.rest === false ? ''
		: c.system === 'dnd5e'
			? `${actBtn('Short rest', 'rest', 'short', { cls: 'sm ghost', extra: 'sfh-rest' })}${actBtn('Long rest', 'rest', 'long', { cls: 'sm ghost', extra: 'sfh-rest' })}`
			: actBtn('Rest', 'rest', 'night', { cls: 'sm ghost', extra: 'sfh-rest' });
	const gear = `<button type="button" class="b ic" data-act="settings" data-k="" data-tooltip="Device settings" aria-label="Device settings">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1"/></svg></button>`;
	const sheet = `<button type="button" class="b ic" data-act="sheet" data-k="" data-tooltip="Open the system sheet" aria-label="Open the system sheet">
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11"/></svg></button>`;
	// a level the system keeps as a number is typed; one made of class levels is the sheet's to change
	const levelValue = c.levelEditable
		? `<input class="sfh-in mono big sfh-in-lvl" type="number" inputmode="numeric" min="1" value="${c.level}" style="width:${fits(Math.max(2, String(c.level).length))};font-size:21px"
			data-commit="level" aria-label="${esc(game.i18n.localize('SFH.Projection.Level'))}">`
		: `<span class="big" style="font-size:21px">${c.level}</span>`;
	const levelName = c.levelLabel ?? game.i18n.localize('SFH.Projection.Level');
	// a system with no levels (Outgunned) has none to show
	const leveled = c.level != null;
	const level = leveled ? `<div class="lvl"${c.xp ? ' data-menu="xp"' : ''}>${lbl(levelName)}${levelValue}</div>` : '';

	if (device === 'journal') {
		// the page's heading: whose journal this is, and beside it the level, experience and the rests
		return `<div class="jn-who"><div class="jn-of">${esc(game.i18n.localize('SFH.Projection.Journal.Of'))}</div>
				<div class="nm" style="--len:${[...String(c.name)].length}" title="${esc(c.name)}">${esc(c.name)}</div><div class="st">${esc(c.sub)}</div></div>
			<div class="jn-side"><div class="row">${xp}${level}</div><div class="row">${rest}<span class="grow"></span>${sheet}${gear}</div></div>`;
	}
	if (device === 'wrist') {
		return `<div class="lbl">Operator</div><div class="nm">${esc(c.name)}</div><div class="st">${esc(c.sub)}</div>
			<div class="row" style="margin-top:auto"><div class="grow">${c.xp ? bar(c.xp.value, c.xp.max) : ''}</div>
			${leveled ? `<span class="mono" style="font-size:17px">${c.levelLabel ? esc(c.levelLabel.toUpperCase()) : 'LV'} ${esc(c.level)}</span>` : ''}</div>
			<div class="row">${rest}<span class="grow"></span>${sheet}${gear}</div>`;
	}
	if (device === 'gdi' || device === 'nod') {
		return `<span class="big hot" style="font-family:var(--display);font-size:24px;font-weight:800;letter-spacing:.3em">EVA</span>
			<div class="ticker" id="sfh-ticker">&gt; ${esc(c.name)} · unit ready<i>▌</i></div>
			<span style="font-weight:700;letter-spacing:.08em;color:var(--acc);font-size:17px;text-transform:uppercase">${esc(c.name)}</span>
			${leveled ? `<span class="mono hot" style="padding:3px 9px;border:1px solid var(--line)">${c.levelLabel ? esc(c.levelLabel.toUpperCase()) : 'LV'} ${esc(c.level)}</span>` : ''}${rest}${sheet}${gear}`;
	}
	if (WARRIOR.has(device)) {
		// whose shield or banner it is; the banner's head is wide enough for the experience as well
		return `<div class="wr-who"><span class="nm" title="${esc(c.name)}">${esc(c.name)}</span><span class="st">${esc(c.sub)}</span></div>
			${device === 'banner' ? xp : ''}${leveled ? `<span class="mono wr-lv">${c.levelLabel ? esc(c.levelLabel.toUpperCase()) : 'LV'} ${esc(c.level)}</span>` : ''}${rest}${sheet}${gear}`;
	}
	if (device === 'highrise') {
		// the sign on the roof, then who is in the building
		return `<span class="hr-sign">Plaza Tower</span>
			<div class="hr-who"><span class="nm" title="${esc(c.name)}">${esc(c.name)}</span><span class="st">${esc(c.sub)}</span></div>
			${leveled ? `<span class="mono hot hr-lv">${c.levelLabel ? esc(c.levelLabel.toUpperCase()) : 'LV'} ${esc(c.level)}</span>` : ''}${rest}${sheet}${gear}`;
	}
	return `<div style="display:flex;flex-direction:column;flex:1 1 auto;min-width:0">
		<div class="nm">${esc(c.name)}</div><div class="st">${esc(c.sub)}</div></div>${xp}${level}${rest}${sheet}${gear}`;
}

/**
 * The running head of the Journal's reading pages: whose book it is and how they stand. The name
 * turns back to the first spread, where the rest of it is kept; hit points are typed here as they
 * are there, and right-clicked for the maximum and the temporary pool. Nothing in it is for
 * reading about: pointing at it must not take the page below from what is being read.
 */
export function renderRunning(c) {
	const v = c.vitals ?? {};
	const on = c.effects.length + c.conditions.length;
	const dying = v.dying?.value > 0 ? `<b class="jn-dying">${esc(`Dying ${v.dying.value}`)}</b>` : '';
	const level = c.level != null ? `${c.levelLabel ?? game.i18n.localize('SFH.Projection.Level')} ${c.level}` : '';
	const line = [level, game.i18n.format(on === 1 ? 'SFH.Projection.Journal.OneOn' : 'SFH.Projection.Journal.ManyOn', { n: on })].filter(Boolean).join(' · ');
	const home = game.i18n.localize('SFH.Projection.Journal.Home');
	const who = `<button type="button" class="jn-rwho" data-act="tab" data-k="${esc(c.tabs[0].id)}" data-tooltip="${esc(home)}" aria-label="${esc(`${c.name}: ${home}`)}">
		<span class="jn-rn">${esc(c.name)}</span><small>${esc(line)}${dying ? ` · ${dying}` : ''}</small></button>`;

	// a Hero stands on Grit, which is boxes to fill in: here it is only read
	let stand;
	if (v.kind === 'outgunned') {
		const g = v.grit;
		const left = g.max - g.value;
		stand = `<span class="jn-stat jn-hp${left <= 0 ? ' out' : ''}">${lbl(g.label)}<b class="mono">${left}<span>/ ${g.max}</span></b>${bar(left, g.max)}</span>`;
	} else {
		const digits = Math.max(1, String(c.hp.value).length);
		stand = `<span class="jn-stat jn-hp${c.hp.value <= 0 ? ' out' : ''}" data-menu="hp">${lbl('Hit Points')}
			<b class="mono"><input class="sfh-in mono" type="number" inputmode="numeric" value="${c.hp.value}" style="width:calc(${digits + 0.4}ch + 10px)"
				data-commit="hp" aria-label="Hit points"><span>/ ${c.hp.max}</span></b>${bar(c.hp.value, c.hp.max)}</span>`;
	}

	// the armor and the saves first, then whatever else there is room for
	const order = [...c.defenses.filter((d) => d.lead), ...c.defenses.filter((d) => !d.lead && d.act === 'save'), ...c.defenses.filter((d) => !d.lead && d.act !== 'save')];
	const wide = (d) => Math.max(44, 18 + 7.4 * Math.max(String(d.label).length * 0.82, String(d.value).length));
	let room = 236;
	const shown = [];
	for (const d of order) {
		if (shown.length === 5 || wide(d) > room) break;
		room -= wide(d) + 8;
		shown.push(d);
	}
	const stats = shown.map((d) => {
		const inner = `${lbl(d.label)}<b class="mono">${esc(d.value)}</b>`;
		return d.act
			? `<button type="button" class="jn-stat" data-act="${esc(d.act)}" data-k="${esc(d.k ?? '')}">${inner}</button>`
			: `<span class="jn-stat">${inner}</span>`;
	}).join('');
	return `${who}${stand}${stats}`;
}

/* -------------------------------------------- */
/*  Vitals                                       */
/* -------------------------------------------- */

export function renderVitals(c) {
	/*
	 * Hit points are the one number people change constantly, so they are typed, not
	 * nudged: an amount, a Heal and a Damage button, and the value itself editable.
	 * Right-clicking the panel opens the maximum and the temporary pool as well.
	 */
	// the value's box is as wide as its digits, so it sits against its maximum
	const digits = Math.max(1, String(c.hp.value).length);
	const hp = `<div class="cell wide sfh-hp" data-menu="hp">
		<div class="row sp hp-h">${lbl('Hit Points')}</div>
		<div class="row hp-v" style="justify-content:center;align-items:baseline;gap:2px">
			<input class="sfh-in sfh-in-hp mono" type="number" inputmode="numeric" value="${c.hp.value}" style="width:${digits + 0.6}ch"
				data-commit="hp" aria-label="Hit points"><span class="mono" style="font-size:15px;color:var(--dim)">/ ${c.hp.max}</span></div>
		${bar(c.hp.value, c.hp.max, 'hp-b')}
		<label class="sfh-temp hp-t">${lbl('Temp')}<input class="sfh-in mono" type="number" inputmode="numeric"
			value="${c.hp.temp}" data-commit="temp" aria-label="Temporary hit points"></label>
		<div class="row hp-a" style="gap:4px">
			<input class="sfh-in mono" type="number" inputmode="numeric" min="0" placeholder="amt" style="width:auto;flex:1 1 3.4em;min-width:2.6em"
				data-amount="1" aria-label="Amount to heal or damage">
			${actBtn('Heal', 'heal', '', { cls: 'sm ghost', extra: 'grow' })}
			${actBtn('Damage', 'damage', '', { cls: 'sm ghost', extra: 'grow' })}</div></div>`;

	const v = c.vitals;
	// Outgunned has no hit points: a Hero stands on Grit, and what is left of it is the whole panel
	if (v.kind === 'outgunned') return `<div class="cells scroll og-vitals">${heroVitals(v)}</div>`;
	let cells = '';
	if (v.kind === 'pf2e') {
		// the system has already taken doomed off dying's maximum; those points show as locked
		// the recovery check is only there to roll while dying
		const recover = v.dying.value > 0 ? actBtn('Roll', 'recovery', '', { cls: 'sm trk-roll', title: 'Recovery check' }) : '';
		// Stamina and Resolve sit with hit points; dying stays in sight above any other pool
		const pools = v.resources ?? [];
		const stamina = pools.filter((r) => r.key === 'sp' || r.key === 'resolve');
		cells = `${stamina.map(pool).join('')}
			${v.hero ? track('Hero Points', v.hero, 'hero', { menu: 'hero' }) : ''}
			${track('Dying', v.dying, 'dying', { bad: true, locked: v.doomed, extra: recover })}
			${counter('Wounded', v.wounded, 'wounded', 'warn')}
			${counter('Doomed', v.doomed, 'doomed', 'bad')}
			${pools.filter((r) => !stamina.includes(r)).map(pool).join('')}`;
	} else if (v.kind === 'd35e') {
		// 3.5e has no death saves: below zero is dying, and nonlethal damage counts against what is left
		cells = `${v.state ? `<div class="cell ${v.state.bad ? 'alert' : ''}">${lbl('Status')}<span class="v" style="color:var(--${v.state.bad ? 'bad' : 'acc'})">${esc(v.state.label)}</span></div>` : ''}
			${pool(v.nonlethal)}
			${counter('Neg. Levels', v.negativeLevels, 'negativeLevels', 'bad')}`;
	} else {
		// one track: three successes, a divider, three failures
		const death = (key, count, cls) => Array.from({ length: 3 }, (_, i) =>
			`<button type="button" class="seg ${cls} ${i < count ? 'on' : ''}" data-act="deathMark" data-k="${key}:${i + 1}" aria-label="Death save ${key} ${i + 1}"></button>`).join('');
		const saves = `Death saves: ${v.death.success} succeeded, ${v.death.failure} failed`;
		// an NPC has no inspiration, hit dice only if its hit points are rolled from them, and
		// legendary actions and resistances if it is a legend
		cells = `${v.hd ? `<button type="button" class="cell" data-act="hd" data-k="">${lbl('Hit Dice')}<span class="v">${v.hd.value}/${v.hd.max}</span></button>` : ''}
			${v.legendary ? track('Legendary Actions', v.legendary, 'legact') : ''}
			${v.legres ? track('Legendary Resistance', v.legres, 'legres') : ''}
			${v.inspiration != null ? `<button type="button" class="cell" data-act="insp" data-k="" aria-pressed="${v.inspiration}">${lbl('Inspiration')}<span class="v ${v.inspiration ? 'hot' : 'dimc'}">${v.inspiration ? '●' : '○'}</span></button>` : ''}
			<div class="cell trk ${v.death.failure > 0 ? 'alert' : ''}" data-tooltip="${saves}" aria-label="${saves}"><div class="trk-h">${lbl('Death Saves')}${actBtn('Roll', 'deathRoll', '', { cls: 'sm trk-roll', title: 'Roll a death save' })}</div>
				<div class="segs">${death('success', v.death.success, '')}<span class="segsep"></span>${death('failure', v.death.failure, 'bad')}</div></div>
			${track('Exhaustion', v.exhaustion, 'exhaustion', { bad: true })}`;
	}
	return `<div class="cells scroll">${hp}${cells}</div>`;
}

/**
 * A Hero's resources, as the Hero Sheet keeps them. Grit is boxes filled in as it is lost: the
 * eighth is the Bad box (a Condition), the last the Hot box (two Adrenaline). Six Adrenaline can
 * be turned into a Spotlight, and the Death Roulette is spun when all Grit is gone.
 */
function heroVitals(v) {
	const g = v.grit;
	const boxes = Array.from({ length: g.max }, (_, i) => {
		const n = i + 1;
		const kind = n === g.max ? 'hot' : n === g.bad ? 'badbox' : '';
		const tip = kind === 'hot' ? g.hotLabel : kind ? g.badLabel : '';
		return `<button type="button" class="seg og-grit ${kind} ${n <= g.value ? 'on' : ''}" data-act="grit" data-k="${n === g.value ? i : n}"${tip ? ` data-tooltip="${esc(tip)}"` : ''}
			aria-label="${esc(`${g.label} ${n}${tip ? ` (${tip})` : ''}`)}"></button>`;
	}).join('');
	const left = g.max - g.value;
	const title = `${g.label}: ${left} / ${g.max}`;
	const grit = `<div class="cell trk wide og-gritcell ${left <= 0 ? 'alert' : ''}" data-tooltip="${esc(title)}" aria-label="${esc(title)}">
		<div class="trk-h">${lbl(g.label)}<span class="mono og-left">${left} / ${g.max}</span>${v.broken ? '<span class="chip og-broken">Broken</span>' : ''}</div>
		<div class="segs" role="group" aria-label="${esc(g.label.toLowerCase())}">${boxes}</div></div>`;
	if (!v.adrenaline) return grit;
	const a = v.adrenaline;
	const take = a.value >= a.max ? actBtn('Spotlight!', 'takeSpotlight', '', { cls: 'sm trk-roll og-take', title: a.convert }) : '';
	return `${grit}
		${track(a.label, a, 'adrenaline', { extra: take, wide: true })}
		${track(v.spotlight.label, v.spotlight, 'spotlight')}
		${track(v.roulette.label, v.roulette, 'deathRoulette', { bad: true, quiet: true, extra: actBtn('Spin', 'deathRoll', '', { cls: 'sm trk-roll', title: v.roulette.roll }) })}`;
}

/** A pool kept beside hit points (Stamina, Resolve, a special resource), typed against its maximum. */
const pool = (r) => `<div class="cell sfh-pool" data-tooltip="${esc(`${r.label}: ${r.value} / ${r.max}`)}">${lbl(r.label)}<span class="row" style="gap:2px;justify-content:center;align-items:baseline">
	<input class="sfh-in mono" type="number" inputmode="numeric" min="0" max="${r.max}" value="${r.value}" data-commit="resource" data-k="${esc(r.key)}"
		style="width:calc(${Math.max(1, String(r.max).length) + 0.4}ch + 8px)" aria-label="${esc(r.label)}"><span class="mono dimc">/ ${r.max}</span></span></div>`;

/** A count with − and +. `lit` is how the number shows while it is above zero. */
const counter = (label, value, key, lit = '') => `<div class="cell">${lbl(label)}<div class="row">
	${actBtn('−', 'stat', `${key}:${Math.max(0, value - 1)}`, { cls: 'sm' })}
	<span class="v ${value > 0 ? lit : ''}">${value}</span>
	${actBtn('+', 'stat', `${key}:${value + 1}`, { cls: 'sm' })}</div></div>`;

/**
 * A segmented track, one segment per point. Clicking a segment sets the value to it, and
 * clicking the last lit one takes it back off. `locked` adds dead segments at the end, for
 * points the maximum has lost; a dying track above zero puts its cell on alert.
 */
const track = (label, { value, max }, act, { bad = false, locked = 0, extra = '', menu = '', wide = false, quiet = false } = {}) => {
	const name = label.toLowerCase();
	const segs = Array.from({ length: max }, (_, i) => `<button type="button" class="seg ${bad ? 'bad' : ''} ${i < value ? 'on' : ''}"
		data-act="${act}" data-k="${i + 1 === value ? i : i + 1}" aria-label="${esc(`${label} ${i + 1}`)}"></button>`).join('')
		+ '<span class="seg lock" aria-hidden="true"></span>'.repeat(Math.max(0, locked));
	const title = `${label}: ${value} / ${max}`;
	return `<div class="cell trk ${wide ? 'wide' : ''} ${bad && value > 0 && !quiet ? 'alert' : ''}" ${menu ? `data-menu="${menu}"` : ''} data-tooltip="${esc(title)}" aria-label="${esc(title)}"><div class="trk-h">${lbl(label)}${extra}</div>
		<div class="segs" role="group" aria-label="${esc(name)}">${segs}</div></div>`;
};

/* -------------------------------------------- */
/*  Defenses                                     */
/* -------------------------------------------- */

export function renderDefenses(c, device) {
	// the EVA lays its defenses out as one strip along the bottom of the console, and the High-rise along the foot of the floor
	const eva = device === 'gdi' || device === 'nod' || device === 'highrise' || WARRIOR.has(device);
	// the panels only two boxes wide (layout.mjs): an odd one out at the end takes the whole
	// row rather than leaving a hole beside it
	const pairs = device === 'omni' || device === 'tron' || device === 'vambrace' || (device === 'wrist' && !!c.extras);
	const n = c.defenses.length;
	const cells = c.defenses.map((d, i) => {
		const style = d.lead ? ' style="background:var(--hotbg);border-color:var(--hot)"' : '';
		// the lead defense reads larger, except in the wrist unit's short panel
		const big = d.lead && device !== 'wrist';
		const value = `<span class="v"${big ? ' style="font-size:24px;text-shadow:0 0 10px var(--glow)"' : d.lead ? ' style="text-shadow:0 0 10px var(--glow)"' : ''}>${esc(d.value)}</span>`;
		const cls = pairs && n % 2 && i === n - 1 ? 'cell wide' : 'cell';
		return d.act
			? `<button type="button" class="${cls}" data-act="${esc(d.act)}" data-k="${esc(d.k ?? '')}" ${ro(`def:${d.label}`)}${style}>${lbl(d.label)}${value}</button>`
			: `<div class="${cls}"${style} ${ro(`def:${d.label}`)}>${lbl(d.label)}${value}</div>`;
	}).join('');
	// what the character is immune to, weak against and resists, each across the whole panel
	const iwr = (c.iwr ?? []).filter((g) => g.items.length).map((g) => `<div class="cell wide sfh-iwr" ${ro(`def:${g.label}`)}>${lbl(g.label)}
		<span class="sfh-iwr-v">${esc(g.items.join(', '))}</span></div>`).join('');
	const style = eva ? ' style="grid-template-columns:none;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);height:100%"' : '';
	return `<div class="cells scroll"${style}>${cells}${eva ? '' : iwr}</div>`;
}

/* -------------------------------------------- */
/*  Effects                                      */
/* -------------------------------------------- */

export function renderEffectsSlot(c, device) {
	// `key` is what the readout describes; `remove` is the [act, k] the × sends, if it has one
	const chip = (name, inner, key, remove) => `<span class="chip" ${ro(key)}>${esc(name)}${inner}${remove
		? `<button type="button" data-act="${remove[0]}" data-k="${esc(remove[1])}" aria-label="Remove ${esc(name)}">×</button>`
		: ''}</span>`;
	const step = (x, delta, label) =>
		`<button type="button" data-act="cond" data-k="${esc(`${x.slug}:${delta}`)}" aria-label="${label} ${esc(x.name)}">${delta < 0 ? '−' : '+'}</button>`;
	const dnd = c.system === 'dnd5e';

	// an effect with a counter is raised and lowered from its chip, as a valued condition is
	const tally = (e, delta, label) => `<button type="button" data-act="effectStep" data-k="${esc(`${e.id}:${delta}`)}" aria-label="${label} ${esc(e.name)}">${delta < 0 ? '−' : '+'}</button>`;
	const effects = c.effects.map((e) => {
		const count = e.counter ? ` ${tally(e, -1, 'Lower')}${esc(e.counter.label)}${tally(e, 1, 'Raise')}` : '';
		return chip(e.name, `${count}${e.duration ? ` · ${esc(e.duration)}` : ''}`, `item:${e.id}`, [dnd ? 'deleteEffect' : 'delete', e.id]);
	}).join('');

	// PF2e raises, lowers and removes a condition by its slug, through the system's own calls.
	// A locked one was granted by something else, so it shows its value and nothing more.
	const conditions = c.conditions.map((x) => {
		const valued = x.value != null;
		const inner = valued && !dnd && !x.locked ? ` ${step(x, -1, 'Lower')}${x.value}${step(x, 1, 'Raise')}` : valued ? ` ${x.value}` : '';
		const remove = x.locked ? null : dnd ? ['deleteEffect', x.id] : ['cond', `${x.slug}:0`];
		return chip(x.name, inner, `item:${x.id}`, remove);
	}).join('');

	const empty = !effects && !conditions ? '<span class="dimc" style="font-size:13px">No active effects.</span>' : '';
	const choices = c.conditionChoices ?? [];
	const picker = choices.length
		? `<select class="sel" data-pick="condition" aria-label="Add a condition"><option value="">+ Add condition…</option>${
			choices.map((o) => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('')}</select>`
		: '';
	return `<div class="row sp hd">${lbl(word(device, 'effects'))}<span class="mono dimc" style="font-size:12px">${c.effects.length + c.conditions.length}</span></div>
		<div class="scroll grow" style="display:flex;flex-wrap:wrap;gap:6px;align-content:flex-start">${effects}${conditions}${empty}</div>
		${picker}`;
}

/* -------------------------------------------- */
/*  Dossier (Mass Effect)                        */
/* -------------------------------------------- */

export function renderExtras(c) {
	const x = c.extras;
	// the colors are the stylesheet's (.pr-paragon, .pr-renegade), so a light theme can ink them darker
	const track = (key, value) => {
		const ticks = [20, 40, 60, 80].map((p) => `<span class="pr-tick" style="left:${p}%"></span>`).join('');
		return `<button type="button" class="b pr pr-${key}" data-act="read" data-k="pr:${key}" ${ro(`pr:${key}`)}>
			<span class="row sp pr-h">${key.toUpperCase()}<span class="mono">${value}</span></span>
			<span class="pr-bar"><span class="pr-fill" style="width:${Math.max(0, Math.min(100, value))}%"></span>${ticks}</span></button>`;
	};
	const t = (key, data) => (data ? game.i18n.format(key, data) : game.i18n.localize(key));
	// the shields, with the mock-up's −5 and the recharge beside the bar
	const s = x.shields;
	const shields = s
		? `<div class="sfh-me-shields" ${ro('shield')} style="display:flex;flex-direction:column;gap:4px">
			<div class="row" style="gap:5px;align-items:center"><span class="lbl grow" style="color:var(--acc)">${esc(t('SFH.Projection.Dossier.Shields'))}</span>
				<span class="mono sfh-me-v">${s.value} / ${s.max}</span>
				${actBtn('−5', 'shieldAdjust', '-5', { cls: 'sm sfh-me-b', title: t('SFH.Projection.Dossier.LoseHint'), disabled: s.value <= 0 })}
				${actBtn(t('SFH.Projection.Dossier.Regen', { n: s.regen }), 'shieldRegen', '', { cls: 'sm sfh-me-b', title: t('SFH.Projection.Dossier.RegenHint'), disabled: !s.regen || s.value >= s.max })}</div>
			${bar(s.value, s.max, 'a')}</div>`
		: '';
	// the credits and the omni-gel the character carries, on one line
	const gel = x.omniGel;
	const kit = x.credits != null || gel
		? `<div class="row sp sfh-me-kit" style="font-size:13px">
			${x.credits != null ? `<span class="row" style="gap:6px">${lbl(t('SFH.Projection.Dossier.Credits'))}<span class="mono brt" style="white-space:nowrap">${esc(x.credits)}</span></span>` : '<span></span>'}
			${gel ? `<span class="row" style="gap:6px">${gel.id
				? `<button type="button" class="lbl sfh-me-gel" ${ro(`item:${gel.id}`)} data-act="read" data-k="item:${esc(gel.id)}">${esc(t('SFH.Projection.Dossier.OmniGel'))}</button>`
				: lbl(t('SFH.Projection.Dossier.OmniGel'))}<span class="mono brt">${gel.quantity}</span></span>` : ''}</div>`
		: '';
	return `<div class="row sp hd">${lbl('Dossier')}<span class="chip me">ME</span></div>
		${shields}
		${x.paragon != null ? track('paragon', x.paragon) : ''}
		${x.renegade != null ? track('renegade', x.renegade) : ''}
		${kit}`;
}

/* -------------------------------------------- */
/*  The latest roll                              */
/* -------------------------------------------- */

/** The strip over the main panel: the last thing this character rolled, and what follows from it. */
export function renderLatest(roll, device) {
	const verdict = roll.outcome
		? `<span class="l-o ${esc(roll.outcome.tone)}">${esc(roll.outcome.label)}${roll.dc != null ? ` vs ${esc(roll.dc)}` : ''}</span>`
		: roll.dc != null ? `<span class="l-o">vs ${esc(roll.dc)}</span>` : '';
	const follow = roll.damage
		? `${actBtn('Damage', 'latestDamage', `${roll.messageId}:damage`, { cls: 'sm ghost' })}${actBtn('Critical', 'latestDamage', `${roll.messageId}:critical`, { cls: 'sm ghost' })}`
		: '';
	const mode = roll.mode
		? `<span class="l-m sfh-mode-${esc(roll.mode.kind)}" data-tooltip="${esc(roll.mode.label)}" aria-label="${esc(roll.mode.label)}"><i class="fa-solid ${esc(roll.mode.icon)}" inert></i></span>`
		: '';
	return `<b class="l-t">${esc(word(device, 'latest'))}</b>${mode}
		<span class="l-n" title="${esc(roll.name)}">${esc(roll.name)}</span>
		<span class="l-f mono" title="${esc(roll.formula)}">${esc(roll.formula)}</span>
		<span class="l-v mono">${esc(roll.total)}</span>
		${verdict}
		<span class="l-g">${follow}
			${actBtn('Log', 'chatLog', '', { cls: 'sm ghost', title: 'Open the chat log' })}
			<button type="button" class="b sm" data-act="latestClear" data-k="" aria-label="Dismiss" data-tooltip="Dismiss">×</button></span>`;
}

/* -------------------------------------------- */
/*  Readout                                      */
/* -------------------------------------------- */

export function renderReadout(entry, device, page = false) {
	// the Journal's readout is a card of field notes, and says so whatever is on it; on a reading
	// page it has the whole page, and needs no heading
	const journal = device === 'journal';
	const head = journal && !page ? `<div class="jn-card">${esc(word(device, 'readout'))}</div>` : '';
	if (!entry) {
		if (page) return `<p class="jn-blank">${esc(game.i18n.localize('SFH.Projection.Journal.Blank'))}</p>`;
		return journal
			? `${head}<p class="jn-hand">Point at anything on these pages to read about it here.</p>`
			: `<div class="lbl">${esc(word(device, 'readout'))}</div>
			<p class="dimc" style="font-size:13px;line-height:1.4">Point at a weapon, action, feat, skill or item to read it here.</p>`;
	}
	const traits = (entry.traits ?? []).map((t) => `<span class="chip">${esc(t)}</span>`).join('');
	const meta = (entry.meta ?? []).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
	return `${head}<div class="row sp"><span class="lbl">${esc(entry.kind ?? '')}</span>${entry.cost ? `<span class="cost">${esc(entry.cost)}</span>` : ''}</div>
		<h3>${esc(entry.name)}</h3>
		${entry.actions ?? ''}
		${traits ? `<div style="display:flex;flex-wrap:wrap;gap:4px">${traits}</div>` : ''}
		${meta ? `<dl class="meta">${meta}</dl>` : ''}
		${entry.html != null ? `<div class="ro-text">${entry.html}</div>` : ''}`;
}

/* -------------------------------------------- */
/*  Tab navigation                               */
/* -------------------------------------------- */

const ICON = {
	character: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-4 4.5-6 8-6s7 2 8 6',
	details: 'M8 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M4 21c1-4 4.5-6 8-6s7 2 8 6',
	actions: 'M12 3l9 9-9 9-9-9z',
	inventory: 'M6 7h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM9 7V4h6v3M4 13h16',
	spells: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
	spellcasting: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3',
	skills: 'M5 20V11M12 20V4M19 20v-7',
	feats: 'M7 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0M8 3l4 6 4-6',
	features: 'M7 14a5 5 0 1 0 10 0a5 5 0 1 0-10 0M8 3l4 6 4-6',
	effects: 'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 12a9 9 0 0 1 9-9M21 12a9 9 0 0 1-9 9',
	biography: 'M5 4h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11',
	notes: 'M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7',
	rides: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0M10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M12 3v7M4.2 16.5l6-3.2M19.8 16.5l-6-3.2',
};

const svgIcon = (id) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[id] ?? ICON.character}"/></svg>`;

/**
 * The Journal's index tabs, cut into the pages' outer edges one under the next, each a different
 * card. A tab is stuck to the first leaf of its spread: once that leaf is turned it is on the
 * left, with the tabs of the spreads before it; until then it is on the right.
 *
 * @param {object[]} tabs     The character's tabs.
 * @param {object} L          The layout (its `nav` is the left edge's column).
 * @param {string} current    The tab that is open.
 * @param {object} [how]
 * @param {number[]} [how.only]  Draw only these, by their place: the tabs a turning leaf carries.
 * @param {string} [how.side]    Put them all on this side ('l' or 'r'), as they are on one face of that leaf.
 */
export function journalTabs(tabs, L, current, { only = null, side = null } = {}) {
	const N = L.nav;
	const at = Math.max(0, tabs.findIndex((t) => t.id === current));
	const pitch = Math.min(96, Math.floor(N[3] / tabs.length));
	return tabs.map((tab, i) => {
		if (only && !only.includes(i)) return '';
		const right = (side ?? (i <= at ? 'l' : 'r')) === 'r';
		const style = `left:${right ? 1280 - N[0] - N[2] : N[0]}px;top:${N[1] + i * pitch}px;width:${N[2]}px;height:${pitch - 8}px;--jb-tint:${JOURNAL.tints[i % JOURNAL.tints.length]}`;
		// a tab on a leaf in the air is a picture of one
		if (only) return `<span class="navb idx${right ? ' r' : ''}${tab.id === current ? ' on' : ''}" style="${style}"><span>${esc(tab.label)}</span></span>`;
		return `<button type="button" class="navb idx${right ? ' r' : ''}${tab.id === current ? ' on' : ''}" data-act="tab" data-k="${tab.id}" data-at="${i}"
			aria-label="${esc(tab.label)}" aria-current="${tab.id === current}" data-tooltip="${esc(tab.label)}" style="${style}">${svgIcon(tab.id)}<span>${esc(tab.label)}</span></button>`;
	}).join('');
}

export function renderNav(c, device, L, current, was = current) {
	const tabs = c.tabs;
	const btn = (tab, style, cls = '') => `<button type="button" class="navb ${cls} ${tab.id === current ? 'on' : ''}"
		data-act="tab" data-k="${tab.id}" aria-label="${esc(tab.label)}" aria-current="${tab.id === current}"
		data-tooltip="${esc(tab.label)}" style="${style}">${svgIcon(tab.id)}${cls.startsWith('cam') || cls === 'idx' ? `<span>${esc(tab.label)}</span>` : ''}</button>`;

	if (device === 'omni' || device === 'tron' || device === 'vambrace') {
		const n = tabs.length;
		const mid = (n - 1) / 2;
		const P = L.projection;
		const base = P[1] + P[3] + 12;
		return tabs.map((tab, i) => {
			const k = mid ? (i - mid) / mid : 0;
			const x = 640 - 28 + (i - mid) * 72;
			const y = base + 26 * (1 - k * k);
			const label = tab.id === current ? `<div class="navlbl" style="left:${x - 17}px;top:${y + 60}px">${esc(tab.label)}</div>` : '';
			return btn(tab, `left:${x}px;top:${y}px`) + label;
		}).join('');
	}

	if (device === 'journal') return journalTabs(tabs, L, current);
	if (device === 'wrist') {
		const half = Math.ceil(tabs.length / 2);
		// the first button is level with the top of the main panel, not tucked under the top row
		const top = L.nav[1];
		// 52px buttons on a 76px pitch: the label under one clears the next
		const buttons = tabs.map((tab, i) => btn(tab, `left:${i < half ? 66 : 1170}px;top:${top + (i < half ? i : i - half) * 76}px`)).join('');
		const ci = Math.max(0, tabs.findIndex((t) => t.id === current));
		const label = tabs[ci]?.label ?? '';
		return buttons + `<div class="mono" style="position:absolute;left:${ci < half ? 52 : 1156}px;top:${top + (ci < half ? ci : ci - half) * 76 + 54}px;width:72px;text-align:center;font-size:14px;line-height:1;color:var(--hot)">${esc(label.toUpperCase())}</div>`;
	}

	/*
	 * The High-rise: each tab is a floor of the tower, the first at the foot. Beside them the
	 * elevator rides from the floor that was showing to the one chosen, and the indicator over
	 * the lobby's doors says where it is.
	 */
	if (device === 'highrise') {
		const { floors: F, shaft: S, indicator: I, first } = HIGHRISE;
		const n = tabs.length;
		const at = Math.max(0, tabs.findIndex((t) => t.id === current));
		const from = Math.max(0, tabs.findIndex((t) => t.id === was));
		const floors = tabs.map((tab, i) => `<button type="button" class="navb hr-floor ${i === at ? 'on' : ''}" data-act="tab" data-k="${tab.id}"
			aria-label="${esc(tab.label)}" aria-current="${i === at}" style="--n:${i};--m:${n - 1 - i}"><span class="hr-no" aria-hidden="true">${first + i}</span>${svgIcon(tab.id)}<span class="hr-name">${esc(tab.label)}</span></button>`).join('');
		return `<div class="slot hr-floors" style="${pos([F.x, F.y, F.w, F.h])};gap:${F.gap}px">${floors}</div>
			<div class="slot hr-shaft" style="${pos([S.x, S.y, S.w, S.h])};--floors:${n};--at:${at};--from:${from};--step:${((F.h + F.gap) / n).toFixed(3)}px" aria-hidden="true"><i class="hr-car"></i></div>
			<div class="slot hr-ind${at < from ? ' down' : ''}" style="${pos([I.x, I.y, I.w, I.h])}" aria-hidden="true"><i></i><b>${first + at}</b></div>`;
	}

	// the Warrior's sheets: the tabs in one row under the name, tongues of the shield's arm strap or blocks printed on the banner
	if (WARRIOR.has(device)) {
		return `<div class="slot wr-tabs" style="${pos(L.nav)}">${tabs.map((tab) => btn(tab, '', 'cam wr-tab')).join('')}</div>`;
	}

	const N = L.nav;
	return `<div class="slot cameos" style="left:${N[0]}px;top:${N[1]}px;width:${N[2]}px;height:${N[3]}px;grid-template-rows:repeat(${Math.ceil(tabs.length / 2)},minmax(0,1fr))">
		${tabs.map((tab) => btn(tab, '', 'cam')).join('')}</div>`;
}
