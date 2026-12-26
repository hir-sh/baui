import type { ComponentPropsWithRef } from "react";

import { supported } from "@/shared/language";
import type { OptionGroup } from "@/shared/options";

import type { ComboboxOption } from "./entry";
import type { Combo } from "./useCombobox";

type Native = Omit<
	ComponentPropsWithRef<"input">,
	"children" | "defaultValue" | "list" | "multiple" | "onChange" | "type" | "value"
>;

export type ComboboxProps = Native & {
	/** What people can pick. An entry with options becomes a group. Keep picked entries in the first list you pass, so the field knows their labels. */
	options: readonly (ComboboxOption | OptionGroup<ComboboxOption>)[];
	/** Text when no entry matches or options is empty, such as "No matching customers". Screen readers announce it. */
	emptyLabel: string;
	/** Set while you fetch entries for the typed text. The open list then shows loadingLabel. */
	loading?: boolean;
	/** Text while entries load, such as "Loading customers…". Screen readers announce it. */
	loadingLabel?: string;
	/** Text when entries could not load, such as "Could not load customers. Try another name." Remove it on the next try. */
	errorLabel?: string;
	/** Words screen readers announce for the number of shown entries, such as "3 customers". */
	resultsLabel?: (count: number) => string;
	/** Words screen readers announce for the picks, such as "Picked: Sale, New". Defaults to their labels. */
	pickedLabel?: (labels: string[]) => string;
	/** Name of the list, such as "Customers". Defaults to the field's label, aria-labelledby or aria-label. */
	listLabel?: string;
	/** Filter entries by the typed text, ignoring case and accents. Turn it off when you fetch matching entries. */
	filter?: boolean;
	/** Lets people enter something that is not in the list. It names the last entry, such as (text) => `Add "${text}"`. The text itself becomes the value and the label. */
	createLabel?: (text: string) => string;
	/** Run with the text someone types, and with an empty string once it clears. Fetch matching entries here. */
	onQueryChange?: (query: string) => void;
} & (
		| {
				multiple?: false;
				/** The picked value. Empty means no pick. Pair with onValueChange. */
				value?: string;
				defaultValue?: string;
				/** Run with the new value after a pick, a cleared field or a form reset. */
				onValueChange?: (value: string) => void;
				removeLabel?: never;
		  }
		| {
				/** Take several picks. They show as tags below the field and submit one value each. */
				multiple: true;
				value?: readonly string[];
				defaultValue?: readonly string[];
				onValueChange?: (value: string[]) => void;
				/** Names the button that takes back a pick, such as "Remove Sale". */
				removeLabel: (label: string) => string;
		  }
	);

interface Notes {
	emptyLabel: string;
	errorLabel: string | undefined;
	loading: boolean | undefined;
	loadingLabel: string | undefined;
	pickedLabel: ComboboxProps["pickedLabel"];
	resultsLabel: ComboboxProps["resultsLabel"];
}

// Why the open list has nothing to pick, or that more entries are on their way.
const note = ({ emptyLabel, errorLabel, loading, loadingLabel }: Notes, { count, open }: Combo) => {
	if (!open) {
		return undefined;
	}
	if (loading === true) {
		return loadingLabel;
	}
	return errorLabel ?? (count === 0 ? emptyLabel : undefined);
};

// The server may speak another language than the browser, and a text that differs would cost what people chose before
// scripts loaded. Until then nothing refers to it.
const pickedText = (pickedLabel: ComboboxProps["pickedLabel"], { enhanced, lang, picked }: Combo) => {
	if (!enhanced) {
		return undefined;
	}
	const labels = picked.map(({ label }) => label).filter(Boolean);
	return pickedLabel?.(labels) ?? new Intl.ListFormat(supported(lang)).format(labels);
};

// Loading after a pick is no news yet. An error or an empty list is.
const isPickNews = ({ fresh }: Combo, { loading }: Notes, message: string | undefined) =>
	fresh && (message === undefined || loading === true);

/** The message in the open list, and what screen readers hear: the last pick, the message or the number of entries. */
export const texts = (notes: Notes, combo: Combo) => {
	const message = note(notes, combo);
	const expanded = message !== undefined || (combo.open && combo.count > 0);
	const picks = pickedText(notes.pickedLabel, combo);
	const results = message ?? (expanded ? notes.resultsLabel?.(combo.count) : undefined);
	return { expanded, message, picks, status: isPickNews(combo, notes, message) ? picks : results };
};

/** The text field shows what people type or the one picked label. Several picks describe it, and stand below it. */
export const fieldProps = (
	{
		"aria-describedby": describedBy,
		disabled,
		id,
		required,
	}: Pick<Native, "aria-describedby" | "disabled" | "id" | "required">,
	{ enhanced, multiple, picked, text, values }: Combo,
	picksId: string,
) => ({
	// The native select has the label and the validation until scripts take over.
	disabled: disabled === true || !enhanced,
	id: enhanced ? id : undefined,
	"aria-describedby": multiple && values.length > 0 ? [describedBy, picksId].filter(Boolean).join(" ") : describedBy,
	// Only an empty field asks for a pick, so the browser never objects to the empty text beside the tags.
	"aria-required": required,
	required: required === true && values.every((value) => value === ""),
	value: text ?? (multiple ? "" : picked.map(({ label }) => label).join("")),
});
