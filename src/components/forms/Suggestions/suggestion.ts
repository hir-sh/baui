import type { OptionGroup } from "@/shared/options";

/** One text that Suggestions offers. */
export interface Suggestion {
	/** Text entered and submitted when the option is chosen. Give each option its own value. */
	value: string;
	/** Visible text, when it differs from the value. */
	label?: string;
	/** Second line that tells similar options apart, such as an email address. Typed text finds it too. */
	description?: string;
	/** Show the option but keep people from choosing it. */
	disabled?: boolean;
}

export type Suggested = readonly (Suggestion | OptionGroup<Suggestion>)[];
