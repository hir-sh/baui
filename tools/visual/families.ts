// Look-alike controls match their family reference: Select for select-like triggers, Input for
// text fields, Checkbox for choice rows and Tooltip for hover readouts, like a chart's.

import { px } from "./spacing.ts";

export interface Metrics {
	label: string;
	// What draws the chevron, like "svg m6 9 6 6 6-6 15x15", or "none".
	chevron: string;
	// The used corner radius, or -1 for a pill.
	radius: number;
	height: number;
	// The content fits one line, so heights compare.
	single: boolean;
	// The room between the text and the border: top, right, bottom and left.
	padding: readonly number[];
	// How far the text center sits below the center of the box.
	centering: number;
}

export type Trait = "centering" | "chevron" | "height" | "padding" | "radius";

export interface Member extends Metrics {
	// The traits this member shares with its reference.
	traits: readonly Trait[];
}

export const tolerance = 0.5;
// Text may sit this far off the center of its box.
const centered = 1;

export const near = (a: number, b: number, limit = tolerance) => Math.abs(a - b) <= limit;
const corner = (value: number) => (value < 0 ? "a pill radius" : `a ${px(value)} radius`);

// A label that wraps keeps the corner of one line, which is round enough for a pill of one line.
const wrapped = (member: Metrics, reference: Metrics) =>
	!member.single && reference.radius < 0 && member.radius >= reference.height / 2 - tolerance;

const traits: Record<Exclude<Trait, "centering">, (member: Metrics, reference: Metrics) => string | undefined> = {
	chevron: (member, reference) =>
		member.chevron === reference.chevron
			? undefined
			: `draws its chevron as ${member.chevron}, not ${reference.chevron}`,
	radius: (member, reference) =>
		near(member.radius, reference.radius) || wrapped(member, reference)
			? undefined
			: `has ${corner(member.radius)}, not ${corner(reference.radius)}`,
	height: (member, reference) =>
		!member.single || !reference.single || near(member.height, reference.height)
			? undefined
			: `is ${px(member.height)} tall, not ${px(reference.height)}`,
	padding: (member, reference) =>
		member.padding.length === reference.padding.length &&
		member.padding.every((value, index) => near(value, Number(reference.padding[index])))
			? undefined
			: `has ${member.padding.map(px).join(" ")} padding, not ${reference.padding.map(px).join(" ")}`,
};

// Beside an action a field with one line of text is as tall as the action, even where its reference wraps. An input
// centers its line in that height, so it has less room above and below. A select keeps its padding.
export const besideAction = (field: Metrics, action: Metrics, input: boolean): Metrics => {
	const less = input ? (field.height - action.height) / 2 : 0;
	return {
		...field,
		label: `${field.label} beside ${action.label}`,
		height: action.height,
		single: true,
		padding: field.padding.map((value, index) => (index % 2 === 0 ? value - less : value)),
	};
};

// Measured on its own, so a reference that is off center shows up as well.
const checkCentering = ({ centering, label }: Metrics) =>
	near(centering, 0, centered)
		? []
		: [
				`Family: ${label} sets its text ${px(Math.abs(centering))} ${centering < 0 ? "above" : "below"} the middle. Center it.`,
			];

export const checkFamily = (member: Member, reference: Metrics) => {
	const found = member.traits.flatMap((trait) =>
		trait === "centering" ? [] : (traits[trait](member, reference) ?? []),
	);
	return [
		...(found.length === 0 ? [] : [`Family: ${member.label} ${found.join(", ")}, unlike ${reference.label}.`]),
		...(member.traits.includes("centering") ? checkCentering(member) : []),
	];
};
