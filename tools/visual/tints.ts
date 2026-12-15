// Color has a job (ref/design-rules.md, section 6). One accent fill per screen, every tint pairs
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
