/*
 * The wheel in a gap of the interface.
 *
 * Foundry zooms the map whenever the wheel turns and what lies under the pointer is the canvas
 * (client/helpers/interaction/mouse-manager.mjs). Its interface is laid over the canvas as boxes
 * the pointer passes through, with only the controls in them catching it: so between two buttons
 * of the scene controls, two tabs of the sidebar, two cards of a list, what lies under the
 * pointer is the canvas. Turning the wheel to scroll a bar, with the pointer a few pixels off a
 * button, zoomed the map in and out instead.
 *
 * Two kinds of point on the canvas are in the interface, not on the map: one with a part of the
 * interface close by on two opposite sides, a gap; and one inside the block that a list of
 * controls takes up, as where the last column of the scene tools runs out before the others.
 * There the wheel is kept from Foundry, and scrolls whatever those parts scroll with, if
 * anything does. Anywhere else the wheel is Foundry's, as it was.
 */

/** How far to look to either side, in px: Foundry's controls stand 8 apart. */
const REACH = 14;

/** How far to look for a list of controls the point may be inside, in px: a control and a gap, and again. */
const FAR = [14, 28, 42, 56];

/** What holds a list of controls. */
const LIST = 'menu, ol, ul, nav';

/** One notch of a wheel that counts in lines, as Firefox's does, in px. */
const LINE = 33;

/** The opposite sides looked at: across, up and down, and both diagonals, for where two gaps cross. */
const SIDES = [
	[[-1, 0], [1, 0]],
	[[0, -1], [0, 1]],
	[[-1, -1], [1, 1]],
	[[-1, 1], [1, -1]],
];

/** A part of the interface: in Foundry's interface, where the HUD's own layers are too, and not the canvas. */
function part(el) {
	return el && el.id !== 'board' && el.closest?.('#interface') ? el : null;
}

/**
 * Whether a point is inside the block a list's entries take up between them, as far as it is
 * shown. The list's own box will not do: Foundry's columns of controls are as tall as the
 * screen, whatever is in them. Lists side by side in one box, as the scene controls' layers and
 * tools are, make one block; and a block ends where the box around it cuts it off.
 */
function among(list, x, y) {
	const lists = [...(list.parentElement?.children ?? [])].filter((el) => el.matches(LIST));
	let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity, n = 0;
	for (const entry of (lists.length > 1 ? lists : [list]).flatMap((el) => [...el.children])) {
		const box = entry.getBoundingClientRect();
		if (!box.width || !box.height) continue;
		n++;
		l = Math.min(l, box.left); t = Math.min(t, box.top); r = Math.max(r, box.right); b = Math.max(b, box.bottom);
	}
	if (n < 2) return false;
	for (let el = list; el && el.id !== 'interface'; el = el.parentElement) {
		const style = getComputedStyle(el);
		if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
		const box = el.getBoundingClientRect();
		l = Math.max(l, box.left); t = Math.max(t, box.top); r = Math.min(r, box.right); b = Math.min(b, box.bottom);
	}
	return x >= l && x <= r && y >= t && y <= b;
}

/**
 * The parts of the interface a point on the canvas lies between or among, or null where it is
 * on the open map.
 * @param {number} x
 * @param {number} y
 * @returns {Element[]|null}
 */
export function gapAt(x, y) {
	if (document.elementFromPoint(x, y)?.id !== 'board') return null;
	// a gap: a part close by on two opposite sides
	for (const [[ax, ay], [bx, by]] of SIDES) {
		const a = part(document.elementFromPoint(x + ax * REACH, y + ay * REACH));
		if (!a) continue;
		const b = part(document.elementFromPoint(x + bx * REACH, y + by * REACH));
		if (b) return [a, b];
	}
	// a place left empty in a list of controls: one of them near enough, and the point among them
	const seen = new Set();
	for (const [sx, sy] of SIDES.slice(0, 2).flat()) {
		for (const far of FAR) {
			const near = part(document.elementFromPoint(x + sx * far, y + sy * far));
			if (!near) continue;
			const list = near.closest(LIST);
			if (list && !seen.has(list) && list.closest('#interface') && among(list, x, y)) return [near];
			seen.add(list);
			break;
		}
	}
	return null;
}

/** Whether an element scrolls along an axis, and has somewhere to scroll to. */
function scrolls(el, axis) {
	const [size, client, overflow] = axis === 'y' ? ['scrollHeight', 'clientHeight', 'overflowY'] : ['scrollWidth', 'clientWidth', 'overflowX'];
	return el[size] - el[client] > 1 && /auto|scroll/.test(getComputedStyle(el)[overflow]);
}

/** What the parts scroll with: the nearest box around them all that scrolls, up and down first. */
function scroller([a, b = a]) {
	const around = [];
	for (let el = a.parentElement; el && el.id !== 'interface'; el = el.parentElement) {
		if (el.contains(b)) around.push(el);
	}
	for (const axis of ['y', 'x']) {
		const el = around.find((box) => scrolls(box, axis));
		if (el) return { el, axis };
	}
	return null;
}

function onWheel(event) {
	const gap = gapAt(event.clientX, event.clientY);
	if (!gap) return;
	// not the map's: Foundry's own listener, on the window after this one, never hears of it
	event.preventDefault();
	event.stopPropagation();
	const turn = event.deltaY || event.deltaX;
	const found = turn && !event.ctrlKey ? scroller(gap) : null;
	if (!found) return;
	const px = turn * (event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? found.el.clientHeight : 1);
	// a row is turned sideways by the ordinary wheel, as the HUD's own rows are
	if (found.axis === 'y') found.el.scrollTop += px;
	else found.el.scrollLeft += px;
}

let watching = false;

/** Keep the wheel in a gap of the interface from zooming the map. */
export function keepWheelOffMap() {
	if (watching) return;
	watching = true;
	// on the way down, so it is heard before Foundry's listener, which is on the window too
	window.addEventListener('wheel', onWheel, { capture: true, passive: false });
}
