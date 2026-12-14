// The control points sit one third of a step from each end.
const edge = (step: number, neighbor: number) => {
	const sign = Math.sign(step);
	const offset = (sign * (3 * step - neighbor)) / 6;
	return sign * Math.min(Math.abs(step), Math.max(0, offset));
};

// Use the harmonic mean of the slopes, flattening at every turn or plateau.
const tangent = (before: number, after: number) =>
	before * after > 0 ? (2 * before * after) / (3 * (before + after)) : 0;

export const curve = (heights: readonly number[], width: number, depth: number) => {
	const [start, ...rest] = heights.map((height) => depth - (height * depth) / 100);
	if (start === undefined) {
		return "";
	}
	if (rest.length === 0) {
		return `M${String(width / 2)} ${String(start)}h0`;
	}

	const unit = width / (3 * rest.length);
	const control = (value: number) => (depth === 100 ? value : value.toFixed(2));
	const horizontal = (index: number) => Number((index * unit).toPrecision(6));
	let path = `M0 ${String(start)}`;
	let y = start;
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
