"""
Draw the 1980s mock-ups' numeral face: seven-segment digits, as on an elevator's floor
display or a timer. The outlines are made here from nothing, so the face is the module's own.

It holds the digits and the few signs that stand among them (+ - / . , : and a space) and nothing
else: letters fall through to the next face in the stack. Its advance, cap height and line metrics
are Share Tech Mono's (540 of 1000, 700), so the two sit on one line and numbers keep their columns.

    python design/make-segment.py        writes design/segment.woff2
"""
import os
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

UPM, ADV, CAP = 1000, 540, 700
W = 330          # the digit's width before it leans
T = 80           # a segment's thickness
GAP = 9          # between a segment's point and the corner it shares
LEAN = 0.09      # the lean, as run over rise
LSB = 72
H2 = T / 2

def lean(points):
	return [(round(x + y * LEAN + LSB), round(y)) for x, y in points]

def across(yc, xl=H2, xr=W - H2):
	"""A segment lying flat, pointed at both ends."""
	return [(xl + GAP, yc), (xl + H2 + GAP, yc + H2), (xr - H2 - GAP, yc + H2), (xr - GAP, yc), (xr - H2 - GAP, yc - H2), (xl + H2 + GAP, yc - H2)]

def upright(xc, y0, y1):
	"""A segment standing up, pointed at both ends."""
	return [(xc, y0 + GAP), (xc - H2, y0 + H2 + GAP), (xc - H2, y1 - H2 - GAP), (xc, y1 - GAP), (xc + H2, y1 - H2 - GAP), (xc + H2, y0 + H2 + GAP)]

MID = CAP / 2
SEG = {
	'a': across(CAP - H2),
	'g': across(MID),
	'd': across(H2),
	'f': upright(H2, MID, CAP - H2),
	'b': upright(W - H2, MID, CAP - H2),
	'e': upright(H2, H2, MID),
	'c': upright(W - H2, H2, MID),
}
DIGITS = {
	'zero': 'abcdef', 'one': 'bc', 'two': 'abged', 'three': 'abgcd', 'four': 'fgbc',
	'five': 'afgcd', 'six': 'afgedc', 'seven': 'abc', 'eight': 'abcdefg', 'nine': 'abcdfg',
}

def box(x0, y0, x1, y1):
	return [(x0, y0), (x0, y1), (x1, y1), (x1, y0)]

cx = W / 2
SIGNS = {
	'hyphen': [across(MID)],
	'plus': [[(cx - H2, MID + H2), (cx - H2, MID + 150), (cx + H2, MID + 150), (cx + H2, MID + H2), (W - 30, MID + H2), (W - 30, MID - H2),
		(cx + H2, MID - H2), (cx + H2, MID - 150), (cx - H2, MID - 150), (cx - H2, MID - H2), (30, MID - H2), (30, MID + H2)]],
	'slash': [[(40, 0), (W - 40 - T, CAP), (W - 40, CAP), (40 + T, 0)]],
	'period': [box(cx - 46, 0, cx + 46, 92)],
	'comma': [[(cx - 46, 0), (cx - 46, 92), (cx + 46, 92), (cx + 46, 0), (cx - 20, -110), (cx - 62, -110), (cx - 10, 0)]],
	'colon': [box(cx - 46, 120, cx + 46, 212), box(cx - 46, 488, cx + 46, 580)],
}

def glyph(contours):
	pen = TTGlyphPen(None)
	for points in contours:
		pts = lean(points)
		# TrueType fills clockwise outlines: turn round any drawn the other way
		area = sum(x0 * y1 - x1 * y0 for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]))
		if area > 0:
			pts.reverse()
		pen.moveTo(pts[0])
		for p in pts[1:]:
			pen.lineTo(p)
		pen.closePath()
	return pen.glyph()

glyphs = {'.notdef': glyph([]), 'space': glyph([])}
for name, lit in DIGITS.items():
	glyphs[name] = glyph([SEG[s] for s in lit])
for name, contours in SIGNS.items():
	glyphs[name] = glyph(contours)

cmap = {0x20: 'space', 0x2B: 'plus', 0x2C: 'comma', 0x2D: 'hyphen', 0x2E: 'period', 0x2F: 'slash', 0x3A: 'colon', 0x2212: 'hyphen'}
cmap.update({0x30 + i: n for i, n in enumerate(DIGITS)})
order = list(glyphs)

fb = FontBuilder(UPM, isTTF=True)
fb.setupGlyphOrder(order)
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics({n: (ADV, LSB if n not in ('.notdef', 'space') else 0) for n in order})
fb.setupHorizontalHeader(ascent=885, descent=-242)
fb.setupNameTable({'familyName': 'SFH Segment', 'styleName': 'Regular'})
fb.setupOS2(sTypoAscender=885, sTypoDescender=-242, usWinAscent=885, usWinDescent=242, sCapHeight=CAP, sxHeight=CAP)
fb.setupPost()
fb.font.flavor = 'woff2'
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'segment.woff2')
fb.save(out)
print('wrote', out, os.path.getsize(out), 'bytes')
