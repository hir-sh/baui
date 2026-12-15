import { type Box, checkCorners } from "../../tools/visual/corners.ts";

// Boxes as readShapes reports them, checked in a 1000px square viewport.

// The radius scale of smoothed surfaces.
export const smooth = 1.268;

export type Quad<T> = readonly [T, T, T, T];

export const box = (
	label: string,
	rect: Quad<number>,
	radius: string | Quad<string>,
	extra: Partial<Box> = {},
): Box => {
	const [left, top, right, bottom] = rect;
	return {
		label,
		ancestors: [],
		rect: { left, top, right, bottom },
		radii: typeof radius === "string" ? [radius, radius, radius, radius] : radius,
		shape: "superellipse(1.4)",
		siblings: [],
		role: "content",
		inText: false,
		...extra,
	};
};

export const check = (shapes: Box[], supported = true, rem = 16) =>
	checkCorners({ rem, supported, width: 1000, height: 1000, shapes });
export const at = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
