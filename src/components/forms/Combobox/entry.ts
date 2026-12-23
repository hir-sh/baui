import type { ReactNode } from "react";

import type { OptionGroup } from "@/shared/options";

export interface Entry {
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

export type Entries = readonly (Entry | OptionGroup<Entry>)[];
