type Direction = "ascending" | "descending";

const reverse = { ascending: "descending", descending: "ascending" } as const;

/** Direction of the next press on a column: the first one while it is not sorted, then the other. */
export const nextDirection = (current: Direction | undefined, first: Direction): Direction =>
	current === undefined ? first : reverse[current];
