// Interaction rules: field states, hover insets, anchored overlays and a quiet first view.

export interface Rect {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

// A visible outline drawn by an outline, a border or a spread box-shadow.
export interface Ring {
	kind: string;
	width: number;
	color: string;
	offset: number;
}

export interface FieldStates {
	label: string;
	hover: Ring[];
	focus: Ring[];
	// Invalid at rest, under the pointer and with keyboard focus.
	invalid: Ring[];
	invalidHover: Ring[];
	invalidFocus: Ring[];
	// The resolved error color.
	error: string;
}

const tolerance = 0.5;
// Hover padding may differ this much between opposite sides.
const evenness = 2;
// An overlay further than this from its trigger is not anchored to it.
const reach = 24;

const px = (value: number) => `${String(Math.round(value * 10) / 10)}px`;
const near = (a: number, b: number, limit = tolerance) => Math.abs(a - b) <= limit;
const describe = (rings: Ring[]) =>
	rings.length === 0 ? "no outline" : rings.map((ring) => `${px(ring.width)} ${ring.kind} ${ring.color}`).join(" + ");
const same = (a: Ring[], b: Ring[]) =>
	a.length === b.length &&
	a.every((ring, index) => {
		const other = b[index];
		return (
			other?.kind === ring.kind &&
			ring.color === other.color &&
			near(ring.width, other.width) &&
			near(ring.offset, other.offset)
		);
	});

// The outlines a state adds to the ones the element shows at rest.
export const added = (rings: Ring[], rest: Ring[]) =>
	rings.filter((ring) => !rest.some((other) => same([ring], [other])));

interface Invalid {
	label: string;
	// Empty at rest, or how the field is used.
	state: string;
	rings: Ring[];
	error: string;
	// The focus outline's width.
	width: number;
}

const checkInvalid = ({ error, label, rings, state, width }: Invalid) => {
	const [ring, ...extra] = rings;
	if (ring === undefined || extra.length > 0 || ring.color !== error) {
		return [`State: ${label} shows ${describe(rings)} when invalid${state}. Show one ${error} outline.`];
	}
	return near(ring.width, width)
		? []
		: [
				`State: ${label} has a ${px(ring.width)} error outline when invalid${state}. Use the focus outline's ${px(width)}.`,
			];
};

export const checkFieldStates = ({ error, focus, hover, invalid, invalidFocus, invalidHover, label }: FieldStates) => {
	const issues =
		same(hover, focus) && focus.length > 0
			? []
			: [
					`State: ${label} shows ${describe(hover)} on hover and ${describe(focus)} on focus. Hover uses the focus outline.`,
				];
	const width = Math.max(0, ...focus.map((ring) => ring.width));
	return [
		...issues,
		...checkInvalid({ error, label, rings: invalid, state: "", width }),
		...checkInvalid({ error, label, rings: invalidHover, state: " and hovered", width }),
		...checkInvalid({ error, label, rings: invalidFocus, state: " and focused", width }),
	];
};

export interface Filled {
	box: Rect;
	content: Rect;
	// The content with the clear space around a chevron's strokes, when it differs.
	whole?: Rect;
	// Padding and border on each side.
	room: Rect;
	// The content starts at the top on purpose, like the date in a calendar day.
	fromTop?: boolean;
}

// The room at the start and end. Content that sits at one side of a wider box, like a label in a
// full row, leaves free space at the other: that side counts its padding instead.
const pair = (start: number, end: number, startRoom: number, endRoom: number) =>
	start > end ? [Math.min(start, Math.max(startRoom, end)), end] : [start, Math.min(end, Math.max(endRoom, start))];

// The room above, right of, below and left of the content that counts.
const roomAround = ({ box, content, fromTop, room }: Filled) => {
	const [left = 0, right = 0] = pair(content.left - box.left, box.right - content.right, room.left, room.right);
	const top = content.top - box.top;
	const below = box.bottom - content.bottom;
	return [top, right, fromTop === true ? Math.min(below, Math.max(room.bottom, top)) : below, left] as const;
};

// An element whose background changes on hover keeps even room around its content.
export const checkInsets = (label: string, fill: Filled) => {
	const list = (sides: readonly number[]) => sides.map(px).join(" ");
	const outer = roomAround({ ...fill, content: fill.whole ?? fill.content });
	if (Math.min(...outer) < tolerance) {
		return [
			`Hover: ${label} content touches the edge of its hover background (${list(outer)}). Keep room on every side.`,
		];
	}
	const [top, right, bottom, left] = roomAround(fill);
	return near(left, right, evenness) && near(top, bottom, evenness)
		? []
		: [
				`Hover: ${label} has uneven room around its content on hover (${list([top, right, bottom, left])}). Match opposite sides.`,
			];
};

const overlap = (start: number, end: number, otherStart: number, otherEnd: number) =>
	Math.min(end, otherEnd) - Math.max(start, otherStart) > 0;

const covers = ({ bottom, left, right, top }: Rect, x: number, y: number) =>
	left < x && x < right && top < y && y < bottom;

// An open popover, tooltip or menu sits beside its trigger, along one edge, and leaves its middle free.
export const checkAnchor = (label: string, trigger: Rect, overlay: Rect) => {
	const across = Math.max(0, overlay.left - trigger.right, trigger.left - overlay.right);
	const down = Math.max(0, overlay.top - trigger.bottom, trigger.top - overlay.bottom);
	const stacked = down <= reach && overlap(trigger.left, trigger.right, overlay.left, overlay.right);
	const beside = across <= reach && overlap(trigger.top, trigger.bottom, overlay.top, overlay.bottom);
	if (covers(overlay, (trigger.left + trigger.right) / 2, (trigger.top + trigger.bottom) / 2)) {
		return [`Overlay: ${label} opens on top of its trigger. Anchor it beside the trigger.`];
	}
	return stacked || beside
		? []
		: [
				`Overlay: ${label} opens ${px(across)} across and ${px(down)} down from its trigger. Anchor it to the trigger.`,
			];
};

// Props a story sets to open an overlay or highlight a data point on purpose.
const opener = /^(?:default)?(?:open|highlighted)$/iu;

export const checkQuiet = (open: string[], args: Record<string, unknown>) => {
	const explicit = Object.entries(args).some(
		([key, value]) => opener.test(key) && value !== false && value !== undefined && value !== null,
	);
	return explicit
		? []
		: open.map((label) => `Rest: ${label} shows before any interaction. Open it on interaction or from a prop.`);
};
