// Corner rules from ref/design-rules.md section 4, applied to the boxes readShapes reports.
type Quad<T> = readonly [T, T, T, T];

type Rect = Record<"bottom" | "left" | "right" | "top", number>;

export interface Box {
	label: string;
	// Indexes of the boxes that contain this one.
	ancestors: number[];
	rect: Rect;
	// Computed radii from the top-left corner clockwise, like "12px" or "50% 40%".
	radii: Quad<string>;
	shape: string;
	// The visible element siblings just before and after it.
	siblings: readonly (Rect | undefined)[];
	role: string;
	// It shares a line with words, like a key cap in a sentence, so it moves with the text.
	inText: boolean;
}

export interface Snapshot {
	rem: number;
	supported: boolean;
	// The viewport size.
	width: number;
	height: number;
	shapes: Box[];
}

type Corner = "bottom-left" | "bottom-right" | "top-left" | "top-right";
type Family = "circle" | "pill" | "surface";

interface Radius {
	x: number;
	y: number;
}

interface Shape extends Box {
	// Whether each edge, from the top clockwise, meets a sibling or the viewport edge.
	flush: Quad<boolean>;
	// Used radii after the browser fits them to the box.
	corners: Record<Corner, Radius>;
	// The radius asks for more than the box can show, like a pill or 50%.
	full: boolean;
	// The browser shrank the radius to fit the box.
	saturated: boolean;
	// Keeps the pill shape around pills but is too tall for a pill radius, like a dock that wraps.
	group: boolean;
}

const tolerance = 1;
const order: Corner[] = ["top-left", "top-right", "bottom-right", "bottom-left"];
// The two edges each corner joins, as indexes into Box.flush.
const joins: Record<Corner, readonly [0 | 2, 1 | 3]> = {
	"top-left": [0, 3],
	"top-right": [0, 1],
	"bottom-right": [2, 1],
	"bottom-left": [2, 3],
};
const surfaceShape = "superellipse(1.4)";
const pillShape = "superellipse(1.14)";
const shapes: Record<Family, string[]> = {
	surface: [surfaceShape],
	pill: [pillShape, "round"],
	circle: ["round", pillShape],
};

const px = (value: number) => `${String(Math.round(value * 10) / 10)}px`;
const height = ({ rect }: Box) => rect.bottom - rect.top;
const width = ({ rect }: Box) => rect.right - rect.left;
const largest = ({ corners }: Shape) => Math.max(...order.map((corner) => corners[corner].x));

const length = (value: string, size: number) => Number.parseFloat(value) * (value.endsWith("%") ? size / 100 : 1);
const parse = (value: string, box: Box): Radius => {
	const [x = value, y = x] = value.split(" ");
	return { x: length(x, width(box)), y: length(y, height(box)) };
};
const asks = (value: string, box: Box) =>
	value.endsWith("%")
		? Number.parseFloat(value) >= 50
		: Number.parseFloat(value) >= Math.min(width(box), height(box));

const touching = (a: number, b: number) => Math.abs(a - b) <= 1;
const across = (a: Rect, b: Rect, vertical: boolean) =>
	vertical ? a.right > b.left && a.left < b.right : a.bottom > b.top && a.top < b.bottom;

// A square corner is fine where its edge meets a sibling or the screen edge, like a table header strip.
// Below the fold an edge meets nothing.
const flush = ({ rect, siblings }: Box, { height: tall, width: wide }: Snapshot): Quad<boolean> => {
	const meets = (side: (other: Rect) => boolean, vertical: boolean) =>
		siblings.some((other) => other !== undefined && across(other, rect, vertical) && side(other));
	return [
		rect.top <= 1 || meets((other) => touching(other.bottom, rect.top), true),
		touching(rect.right, wide) || meets((other) => touching(other.left, rect.right), false),
		touching(rect.bottom, tall) || meets((other) => touching(other.top, rect.bottom), true),
		rect.left <= 1 || meets((other) => touching(other.right, rect.left), false),
	];
};

const measure = (box: Box, snapshot: Snapshot): Shape => {
	const read = (at: 0 | 1 | 2 | 3) => parse(box.radii[at], box);
	const [tl, tr, br, bl] = [read(0), read(1), read(2), read(3)];
	// Adjacent radii that overlap shrink together, as browsers draw them.
	const fit = Math.min(
		1,
		width(box) / (tl.x + tr.x),
		width(box) / (bl.x + br.x),
		height(box) / (tl.y + bl.y),
		height(box) / (tr.y + br.y),
	);
	const scale = ({ x, y }: Radius) => ({ x: x * fit, y: y * fit });
	return {
		...box,
		flush: flush(box, snapshot),
		corners: { "top-left": scale(tl), "top-right": scale(tr), "bottom-right": scale(br), "bottom-left": scale(bl) },
		full: box.radii.every((value) => asks(value, box)),
		saturated: fit < 1,
		group: false,
	};
};

const family = (shape: Shape): Family => {
	if (!shape.full) {
		return shape.group ? "pill" : "surface";
	}
	return Math.abs(width(shape) - height(shape)) <= 1 ? "circle" : "pill";
};

// The round radius before smoothing. Smoothed surfaces scale it by 1.268.
const plain = (shape: Shape, corner: Corner, supported: boolean) =>
	shape.corners[corner].x / (supported && shape.shape === surfaceShape ? 1.268 : 1);

const checkFour = (shape: Shape) => {
	const issues = [];
	const loose = order.filter(
		(corner) => shape.corners[corner].x <= 0.5 && !joins[corner].some((edge) => shape.flush[edge]),
	);
	if (loose.length > 0) {
		issues.push(`has a square ${loose.join(", ")} corner on a free edge. Round all four.`);
	}
	const values = order.flatMap((corner) => {
		const { x, y } = shape.corners[corner];
		return x > 0.5 ? [x, y] : [];
	});
	if (Math.max(...values) - Math.min(...values) > 0.5) {
		const list = order.map((corner) => {
			const { x, y } = shape.corners[corner];
			return Math.abs(x - y) > 0.5 ? `${px(x)}/${px(y)}` : px(x);
		});
		issues.push(`has unequal corners ${list.join(" ")}. Use one radius.`);
	}
	return issues;
};

const checkField = (shape: Shape, snapshot: Snapshot) => {
	const field = 0.875 * snapshot.rem;
	const off = Math.abs(plain(shape, "top-left", snapshot.supported) - field) > tolerance;
	return shape.role === "field" && (family(shape) !== "surface" || off)
		? [`is a text field. Use --baui-radius, ${px(field)} before smoothing.`]
		: [];
};

const checkRole = (shape: Shape, snapshot: Snapshot) => {
	const kind = family(shape);
	const issues = checkField(shape, snapshot);
	if (shape.role === "select" && kind !== "pill") {
		issues.push("is a select trigger. Use the pill shape.");
	}
	if (kind === "pill" && shape.full && shape.role !== "group" && height(shape) > 3.5 * snapshot.rem) {
		issues.push(`is a ${px(height(shape))} tall pill. Give content a surface radius.`);
	}
	return issues;
};

const checkShape = (shape: Shape, snapshot: Snapshot) => {
	const kind = family(shape);
	const detail = largest(shape) < 0.25 * snapshot.rem;
	if (!snapshot.supported || detail || shapes[kind].includes(shape.shape)) {
		return [];
	}
	return [`is a ${kind} with corner-shape ${shape.shape}. Use ${shapes[kind].join(" or ")}.`];
};

// Distances from a corner of the outer box to the same corner of the inner box.
const offsets = (outer: Shape, inner: Shape, corner: Corner) => ({
	dx: corner.endsWith("left") ? inner.rect.left - outer.rect.left : outer.rect.right - inner.rect.right,
	dy: corner.startsWith("top") ? inner.rect.top - outer.rect.top : outer.rect.bottom - inner.rect.bottom,
});

// The nearest inner shape whose corner sits diagonally inside this corner. On a tie the parent comes first.
const nearest = (inside: Shape[], outer: Shape, corner: Corner, rem: number) => {
	const matches = inside.flatMap((inner) => {
		const { dx, dy } = offsets(outer, inner, corner);
		const near = Math.min(dx, dy) >= -0.5 && Math.max(dx, dy) <= 2 * rem && Math.abs(dx - dy) <= 8;
		return near && inner.corners[corner].x > 0.5 ? [{ inner, dx, dy, reach: Math.max(dx, dy) }] : [];
	});
	return matches.sort((a, b) => a.reach - b.reach)[0];
};

// A pill, a circle or a card too short for its radius reads as a capsule.
const capsule = (shape: Shape) => family(shape) !== "surface" || shape.saturated;

const checkNesting = (all: Shape[], outer: Shape, index: number, snapshot: Snapshot) => {
	const kind = family(outer);
	// A short card cannot show its full radius, so it cannot follow its content either.
	if (kind === "circle" || (kind === "surface" && outer.saturated)) {
		return [];
	}
	const cap = kind === "surface" ? 2 * snapshot.rem : Number.POSITIVE_INFINITY;
	// A card follows its inner cards. A pill group follows its inner pills, knobs and capsules.
	// A shape in a line of text moves with the words, so it does not set the inset.
	const inside = all.filter(
		(inner) => inner.ancestors.includes(index) && !inner.inText && capsule(inner) === (kind === "pill"),
	);
	return order.flatMap((corner) => {
		const match = nearest(inside, outer, corner, snapshot.rem);
		if (match === undefined) {
			return [];
		}
		const { dx, dy, inner } = match;
		const curve = plain(inner, corner, snapshot.supported);
		const low = Math.min(cap, Math.min(dx, dy) + curve);
		const high = Math.min(cap, Math.max(dx, dy) + curve);
		const actual = plain(outer, corner, snapshot.supported);
		if (actual >= low - tolerance && actual <= high + tolerance) {
			return [];
		}
		const capped = low === cap ? ", capped at 2rem" : "";
		return [
			`has a ${px(actual)} ${corner} radius. Expected inset ${px(Math.min(dx, dy))} + inner ${px(curve)} = ${px(low)}${capped} around ${inner.label}.`,
		];
	});
};

export const checkCorners = (snapshot: Snapshot) => {
	const mode = snapshot.supported ? "" : " without corner-shape";
	const boxes = snapshot.shapes.map((box) => measure(box, snapshot));
	const all = boxes.map((shape, index) => ({
		...shape,
		group: shape.shape === pillShape && boxes.some((inner) => inner.ancestors.includes(index) && capsule(inner)),
	}));
	return all.flatMap((shape, index) =>
		[
			...checkFour(shape),
			...checkRole(shape, snapshot),
			...checkShape(shape, snapshot),
			...checkNesting(all, shape, index, snapshot),
		].map((issue) => `Corner${mode}: ${shape.label} ${issue}`),
	);
};
