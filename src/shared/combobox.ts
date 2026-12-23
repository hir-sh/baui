import { flat, type OptionGroup } from "./options";

interface Naming {
	"aria-label"?: string | undefined;
	"aria-labelledby"?: string | undefined;
	listLabel: string | undefined;
}

/** Name the list like the field unless the caller names it. */
export const listName = (
	{ "aria-label": field, "aria-labelledby": labelledBy, listLabel }: Naming,
	name: string | undefined,
) =>
	labelledBy === undefined || listLabel !== undefined
		? { "aria-label": listLabel ?? field ?? name }
		: { "aria-labelledby": labelledBy };

/** A text field that owns the list with this id below it. */
export const comboProps = (
	{ active, expanded }: { active: string | undefined; expanded: boolean },
	id: string,
	autoComplete: string | undefined,
) => ({
	"aria-activedescendant": active,
	"aria-autocomplete": "list" as const,
	"aria-controls": id,
	"aria-expanded": expanded,
	autoComplete: autoComplete ?? "off",
	role: "combobox",
});

/** Ids for the options shown in a list. Undefined when the option is not among them. */
export const optionIds = <T extends { value: string }>(entries: readonly (T | OptionGroup<T>)[], id: string) => {
	const ids = new Map(flat(entries).map(({ value }, index) => [value, `${id}-${String(index)}`]));
	return (option: T | undefined) => (option === undefined ? undefined : ids.get(option.value));
};
