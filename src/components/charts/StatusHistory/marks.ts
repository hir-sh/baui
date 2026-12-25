import type { SeriesTone } from "@/shared/charts/series";

interface Step {
	/** Unique name of the day or the step, e.g. "September 14". */
	label: string;
}

/** A day or a step. One that is not fine needs a note, so its color is never the only sign. */
export type StatusMark =
	| (Step & {
			/** What happened, in place of fineLabel. */
			note?: string | undefined;
			tone?: "success" | undefined;
	  })
	| (Step & {
			/** What happened, e.g. "Down for 12 minutes". */
			note: string;
			/** Error for a failure, warning for a smaller problem, info for planned work, and gray for no result. */
			tone: "error" | "gray" | "info" | "warning";
	  });

type MarkTone = NonNullable<StatusMark["tone"]>;

// The worst comes first and colors a mark that stands for several steps. Without any result there is nothing to say.
const colors: readonly (readonly [MarkTone, SeriesTone])[] = [
	["error", "red"],
	["warning", "amber"],
	["info", "sky"],
	["success", "mint"],
	["gray", "gray"],
];

const toneOf = ({ tone = "success" }: StatusMark) => tone;

/** Whether nothing went wrong, so the mark needs no name of its own. */
export const isFine = (mark: StatusMark) => toneOf(mark) === "success";

type Steps = [StatusMark, ...StatusMark[]];

const mark = (steps: Readonly<Steps>, fineLabel: string) => {
	const [first] = steps;
	const last = steps.reduce((_, step) => step);
	const color = colors.find(([tone]) => steps.some((step) => toneOf(step) === tone));
	const notable = steps.filter((step) => !isFine(step));
	const named = steps.length === 1 ? steps : notable;
	const range = { label: `${first.label} – ${last.label}`, note: fineLabel };
	return {
		key: first.label,
		tone: color?.[1],
		/** What the readout lists: the steps that are not fine, or the whole stretch. */
		lines: (named.length > 0 ? named : [range]).map(({ label, note = fineLabel }) => ({ label, note })),
	};
};

export type Mark = ReturnType<typeof mark>;

/** Puts neighbors together until no more than a number of marks are left. The newest mark always stands for a full stretch. */
export const marksOf = (data: readonly StatusMark[], most: number, fineLabel: string) => {
	const size = Math.ceil(data.length / most);
	const missing = Math.ceil(data.length / size) * size - data.length;
	const groups: Steps[] = [];
	for (const [index, step] of data.entries()) {
		const group = groups[Math.floor((index + missing) / size)];
		if (group) {
			group.push(step);
		} else {
			groups.push([step]);
		}
	}
	return groups.map((steps) => mark(steps, fineLabel));
};
