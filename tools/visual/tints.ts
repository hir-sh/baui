// Color has a job (docs/design.md#color-and-contrast). One accent fill per screen, every tint pairs
// with a word or an icon, text never sits on a solid tone, and tints keep a border in forced colors.
export interface Painted {
	label: string;
	// The shorter side in px.
	size: number;
}

export interface Tinted {
	label: string;
	// Visible text or an icon inside, so the tint is not the only signal.
	meaning: boolean;
	// The thinnest border side in px with forced colors active.
	forced: number;
}

export interface Tints {
	rem: number;
	accents: readonly Painted[];
	tinted: readonly Tinted[];
	// Elements whose own text sits on their tone's solid color.
	solid: readonly string[];
}

export const checkTints = ({ accents, rem, solid, tinted }: Tints) => {
	// A time line or event dots may share the hero's accent, so only fills a rem across count.
	const fills = accents.filter(({ size }) => size >= rem).map(({ label }) => label);
	const issues = [
		...(fills.length > 1
			? [`Color: ${fills.join(", ")} fill with the accent. Keep one hero card or confirm action per screen.`]
			: []),
		...tinted
			.filter(({ meaning }) => !meaning)
			.map(
				({ label }) =>
					`Color: ${label} is tinted without a word or an icon. Add one so color never stands alone.`,
			),
		...solid.map(
			(label) => `Color: ${label} puts text on a solid tone. Use the tone's surface with its ink, or --baui-ink.`,
		),
		...tinted
			.filter(({ forced }) => forced < 1)
			.map(({ label }) => `Color: ${label} has no border in forced colors. Add 1px solid CanvasText there.`),
	];
	return [...new Set(issues)];
};

const linear = (value: number) => (value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);

const luminance = (color: readonly number[]) => {
	const [red = 0, green = 0, blue = 0] = color.map(linear);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

/** The contrast of two colors as WCAG measures it, from 1 to 21. Each is red, green and blue from 0 to 255. */
export const contrastOf = (one: readonly number[], other: readonly number[]) => {
	const [high = 0, low = 0] = [luminance(one), luminance(other)].sort((a, b) => b - a);
	return (high + 0.05) / (low + 0.05);
};
