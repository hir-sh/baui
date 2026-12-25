import type { ReactNode } from "react";

import type { OptionGroup } from "@/shared/options";

/** One option of a Combobox. */
export interface ComboboxOption {
	/** Submitted under name and passed to onValueChange, such as an id. Give each entry its own. */
	value: string;
	/** Visible text. Typed text finds it. */
	label: string;
	/** Second line that tells similar entries apart, such as an email address. Typed text finds it too. */
	description?: string;
	/** Decorative avatar, image or icon before the text. */
	icon?: ReactNode;
	/** Show the entry but keep people from picking it. */
	disabled?: boolean;
}

export type Entries = readonly (ComboboxOption | OptionGroup<ComboboxOption>)[];
