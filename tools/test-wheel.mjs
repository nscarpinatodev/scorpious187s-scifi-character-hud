/*
 * The wheel in the gaps of the interface, on a stand-in for the Foundry game view under Foundry's
 * own stylesheet (tools/harness-wheel.html), turned with a real wheel.
 *
 * Foundry zooms the map when the wheel turns over the canvas, and the canvas is what lies under
 * the pointer between two scene controls, and where a column of them runs out. With the module,
 * the wheel there does not zoom: between two controls, between the two columns, where four
 * meet, in a place left empty at the end of the tools, and in the corner the tools leave beside
 * the layers; at any interface scale. A bar that scrolls is scrolled from its gaps as from its
 * buttons, a row sideways. And the map is still zoomed from the open map, from beside the
 * controls and from under them where the column is cut off; a control keeps the wheel it had.
 * Without the module the same page zooms from every gap, which is the complaint.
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
const out = [];
const check = (name, ok, detail = '') => out.push({ name, ok: !!ok, detail: JSON.stringify(detail) });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(query = '') {
	const page = await browser.newPage();
	await page.setViewport({ width: 1400, height: 900 });
	page.on('pageerror', (e) => errors.push(String(e)));
	await page.goto(`file:///${dir}/harness-wheel.html${query}`);
	await wait(700);
	/** Where things are: the middle of each control, and the edges of the block. */
	const places = () => page.evaluate(() => {
		const mid = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, l: b.left, t: b.top, r: b.right, b: b.bottom }; };
		const all = (sel) => [...document.querySelectorAll(sel)].map(mid);
		return {
			layers: all('#scene-controls-layers button'),
			tools: all('#scene-controls-tools button'),
			column: all('#rig-column button'),
			row: all('#rig-row button'),
			cut: document.getElementById('scene-controls').getBoundingClientRect().bottom,
		};
	});
	/** Turn the wheel at a point, and say what came of it. */
	const turn = async (x, y, { dy = 100, ctrl = false } = {}) => {
		await page.evaluate(() => Object.assign(RIG.seen, { zooms: 0, heard: 0, prevented: 0 }));
		await page.mouse.move(x, y);
		if (ctrl) await page.keyboard.down('Control');
		await page.mouse.wheel({ deltaY: dy });
		if (ctrl) await page.keyboard.up('Control');
		await wait(220);
		return page.evaluate(() => ({
			...RIG.seen,
			column: Math.round(document.getElementById('rig-column').scrollTop),
			row: Math.round(document.getElementById('rig-row').scrollLeft),
		}));
	};
	return { page, places, turn };
}

/* ---- with the module ---- */
const { page, places, turn } = await open();
let at = await places();
const [l1, l2] = at.layers;
const [t1] = at.tools;
const between = (a, b) => (a + b) / 2;
// kept from Foundry: its listener never hears of it, and the page does nothing of its own with it
const kept = (r) => r.zooms === 0 && r.heard === 0 && r.prevented === 1;
const zoomed = (r) => r.zooms === 1;

check('the page is laid out as Foundry lays it: two columns of tools beside the layers, the last one short',
	at.layers.length === 8 && at.tools.length === 9 && at.tools[6].x > at.tools[0].x + 30 && Math.abs(at.tools[6].y - at.tools[0].y) < 1 && l2.t - l1.b === 8 && t1.l - l1.r === 8,
	[at.layers.length, at.tools.length, at.tools.map((t) => [Math.round(t.x), Math.round(t.y)])]);
if (shotsTo) await page.screenshot({ path: path.join(shotsTo, 'wheel.png'), clip: { x: 0, y: 0, width: 760, height: 300 } });

let r = await turn(900, 520);
check('over the open map the wheel zooms it, as it did', zoomed(r), r);
r = await turn(l1.x, between(l1.b, l2.t));
check('between two controls, one over the other, it does not', kept(r), r);
r = await turn(between(l1.r, t1.l), l1.y);
check('nor between the layers and the tools', kept(r), r);
r = await turn(between(l1.r, t1.l), between(l1.b, l2.t));
check('nor where four controls meet', kept(r), r);
// the second column of tools has three in it: the places under them are empty
const empty = { x: at.tools[6].x, y: at.tools[4].y };
r = await turn(empty.x, empty.y);
check('nor in a place left empty at the end of the tools', kept(r), r);
r = await turn(empty.x, at.tools[5].y, { dy: -100 });
check('turned the other way, and in the last such place', kept(r), r);
r = await turn(between(l1.r, t1.l), l1.y, { ctrl: true });
check('nor with Ctrl held', r.zooms === 0, r);

r = await turn(l1.x, l1.y);
check('a control keeps the wheel as it had it: nothing is taken from it', r.heard === 1 && r.zooms === 0 && r.prevented === 0, r);
r = await turn(at.tools[6].r + 60, at.tools[6].y);
check('beside the controls the map is zoomed', zoomed(r), r);
r = await turn(at.tools[6].r + 20, empty.y);
check('and just off the empty places', zoomed(r), r);
// the layers run on under the bottom of their box, which cuts them off: under it is the map
check('the layers are cut off at the bottom of their box, as on a short screen', at.layers[7].t > at.cut && at.layers[5].b <= at.cut + 0.5, [at.cut, at.layers[7].t]);
r = await turn(l1.x, at.cut + 40);
check('under the cut-off column the map is zoomed', zoomed(r), r);
r = await turn(l1.x, at.cut + 20);
check('and right under it', zoomed(r), r);

/* ---- few tools: the corner they leave beside the layers ---- */
await page.evaluate(() => RIG.controls({ tools: 2 }));
await wait(120);
at = await places();
r = await turn(at.tools[0].x, at.layers[4].y);
check('with few tools, the corner they leave beside the layers is not the map either', kept(r), r);
r = await turn(at.tools[0].r + 40, at.layers[4].y);
check('and past it is', zoomed(r), r);
await page.evaluate(() => RIG.controls());

/* ---- a bar that scrolls ---- */
at = await places();
const [c1, c2] = at.column;
r = await turn(c1.x, between(c1.b, c2.t));
check('a column that scrolls is scrolled from between its buttons', kept(r) && r.column === 100, r);
r = await turn(c1.x, c1.y);
check('as it is from on them', r.zooms === 0 && r.column === 200, r);
r = await turn(c1.x, between(c1.b, c2.t) , { dy: -100 });
check('and back', kept(r) && r.column === 100, r);
const [w1, w2] = at.row;
r = await turn(between(w1.r, w2.l), w1.y);
check('a row that scrolls is turned sideways from between its buttons', kept(r) && r.row === 100 && r.column === 100, r);
r = await turn(between(w1.r, w2.l), w1.y, { ctrl: true });
check('but not with Ctrl held, which is not for scrolling', r.zooms === 0 && r.row === 100, r);

/* ---- the interface at another scale ---- */
for (const scale of [0.8, 1.3]) {
	await page.evaluate((s) => document.body.style.setProperty('--ui-scale', s), scale);
	await wait(150);
	at = await places();
	const [a, b] = at.layers;
	const gap = await turn(a.x, between(a.b, b.t));
	const cross = await turn(between(a.r, at.tools[0].l), between(a.b, b.t));
	const hole = await turn(at.tools[6].x, at.tools[4].y);
	const off = await turn(at.tools[6].r + 80, at.tools[4].y);
	check(`at ${scale} times the size: the gaps and the empty places are kept, the map beside them zoomed`, kept(gap) && kept(cross) && kept(hole) && zoomed(off), [gap, cross, hole, off]);
}
await page.close();

/* ---- without the module: the complaint ---- */
const bare = await open('?off');
at = await bare.places();
r = await bare.turn(at.layers[0].x, between(at.layers[0].b, at.layers[1].t));
const hole = await bare.turn(at.tools[6].x, at.tools[4].y);
check('without the module the same page zooms the map from a gap and from an empty place', zoomed(r) && zoomed(hole), [r, hole]);
r = await bare.turn(at.column[0].x, between(at.column[0].b, at.column[1].t));
check('and from between the buttons of a bar that scrolls, which stays where it is', zoomed(r) && r.column === 0, r);

await browser.close();
for (const x of out) if (!x.ok) console.log('FAIL', x.name, x.detail);
console.log('errors:', errors.length ? errors.slice(0, 3) : 'none');
const failed = out.filter((x) => !x.ok).length + errors.length;
console.log(failed ? `FAIL: ${failed} of ${out.length}` : `PASS: ${out.length} checks`);
process.exit(failed ? 1 : 0);
