/** The named color tones. Each carries a category, a status or a call for attention. */
export const tones = [
	"blue",
	"sky",
	"mint",
	"green",
	"lime",
	"yellow",
	"amber",
	"peach",
	"sand",
	"pink",
	"red",
	"lavender",
] as const;

/** A named color tone, one of `tones`. */
export type Tone = (typeof tones)[number];

/** A named tone or a status alias: info is blue, success green, warning amber, danger and error red. */
export type ToneName = Tone | "success" | "danger" | "error" | "warning" | "info";

/** The kinds of message that Alert, Status and Toast share. Each has a symbol as well as a color. */
export type MessageTone = "info" | "success" | "warning" | "error";
