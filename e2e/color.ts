// Red, green and blue from 0 to 255. Mixed colors compute to color(srgb ...) with channels from 0 to 1.
const channels = (color: string) =>
	(color.match(/[\d.]+/gu) ?? []).slice(0, 3).map((value) => Number(value) * (color.startsWith("color(") ? 255 : 1));

// How far apart two computed colors are, in steps of 0 to 255 per channel.
export const distance = (one: string, other: string) => {
	const from = channels(other);
	return Math.hypot(...channels(one).map((value, index) => value - (from[index] ?? 0)));
};

const luminance = (color: string) => {
	const [red = 0, green = 0, blue = 0] = channels(color).map((value) =>
		value <= 10 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4,
	);
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};

export const contrast = (one: string, other: string) => {
	const [high = 0, low = 0] = [luminance(one), luminance(other)].sort((a, b) => b - a);
	return (high + 0.05) / (low + 0.05);
};
