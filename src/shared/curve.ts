interface Run {
	/** Index of the first sample. */
	start: number;
	levels: number[];
}

interface Frame {
	/** Number of samples across the width, including missing ones. */
	count: number;
	depth: number;
	width: number;
}

/** Stretches of neighboring samples. A missing sample ends one, so the line breaks there. */
export const runs = (levels: readonly (number | undefined)[]) => {
	const found: Run[] = [];
	let open: Run | undefined;
	for (const [index, level] of levels.entries()) {
		if (level === undefined) {
			open = undefined;
		} else if (open === undefined) {
			open = { start: index, levels: [level] };
			found.push(open);
		} else {
			open.levels.push(level);
		}
	}
	return found;
};

// The control points sit one third of a step from each end.
const edge = (step: number, neighbor: number) => {
	const sign = Math.sign(step);
	const offset = (sign * (3 * step - neighbor)) / 6;
	return sign * Math.min(Math.abs(step), Math.max(0, offset));
};

// Use the harmonic mean of the slopes, flattening at every turn or plateau.
const tangent = (before: number, after: number) =>
	before * after > 0 ? (2 * before * after) / (3 * (before + after)) : 0;

/** Horizontal place of a third of a step, counted from the first sample. */
export const across = (thirds: number, { count, width }: Frame) =>
	count === 1 ? width / 2 : Number(((thirds * width) / (3 * (count - 1))).toPrecision(6));

export const curve = ({ levels, start }: Run, frame: Frame) => {
	const { depth } = frame;
	const [first = 0, ...rest] = levels.map((level) => depth - (level * depth) / 100);
	const horizontal = (index: number) => across(3 * start + index, frame);
	let path = `M${String(horizontal(0))} ${String(first)}`;
	const control = (value: number) => (depth === 100 ? value : value.toFixed(2));
	let y = first;
	let previous: number | undefined;
	let slope: number | undefined;
	for (const [i, next] of rest.entries()) {
		const step = next - y;
		const neighbor = rest[i + 1];
		const after = neighbor === undefined ? step : neighbor - next;
		const outgoing = slope ?? edge(step, after);
		slope = neighbor === undefined ? edge(step, previous ?? step) : tangent(step, after);
		const x = i * 3;
		const segment = [
			horizontal(x + 1),
			control(y + outgoing),
			horizontal(x + 2),
			control(next - slope),
			horizontal(x + 3),
			next,
		];
		path += ` C${segment.join(" ")}`;
		y = next;
		previous = step;
	}
	return path;
};

/** Straight lines over the gaps between stretches, from the last reading to the next one. */
export const bridges = (stretches: readonly Run[], frame: Frame) => {
	const { depth } = frame;
	const at = (index: number, level = 0) =>
		`${String(across(3 * index, frame))} ${String(depth - (level * depth) / 100)}`;
	const lines: string[] = [];
	let from: string | undefined;
	for (const { levels, start } of stretches) {
		if (from !== undefined) {
			lines.push(`M${from} L${at(start, levels[0])}`);
		}
		from = at(start + levels.length - 1, levels.at(-1));
	}
	return lines.join(" ");
};

/** Readings that show as a dot, each a stroke without a length and with round ends. */
export const dots = (readings: readonly { index: number; level: number }[], frame: Frame) =>
	readings
		.map(
			({ index, level }) =>
				`M${String(across(3 * index, frame))} ${String(frame.depth - (level * frame.depth) / 100)}h0`,
		)
		.join(" ");
