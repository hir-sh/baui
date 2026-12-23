import { type ComponentPropsWithRef, useEffect, useId } from "react";

import Input from "@/components/forms/Input";
import OptionPopup from "@/components/forms/OptionPopup";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import { isGroup, type OptionGroup } from "@/shared/options";

import type { Suggested, Suggestion } from "./suggestion";
import { useSuggestions } from "./useSuggestions";

type SuggestionsProps = Omit<ComponentPropsWithRef<"input">, "children" | "list" | "type"> & {
	type?: "text" | "search" | "email" | "tel" | "url" | "number";
	// Spelled out, so the API catalog shows the shape instead of the name of a type.
	/** Localized suggestions. The submitted value is the text the user enters. An entry with options becomes a group. */
	options: readonly (Suggestion | OptionGroup<Suggestion>)[];
	/** Props for the datalist that holds the options, before and after scripts load. Its onMouseDown runs too. */
	listProps?: Omit<ComponentPropsWithRef<"datalist">, "children">;
	/** Name of the suggestion list, such as "Cities". Defaults to the field's label, aria-labelledby or aria-label. */
	listLabel?: string;
	/** Set while you fetch options for the typed text. The open list then shows loadingLabel. */
	loading?: boolean;
	/** Text while options load, such as "Loading cities…". Screen readers announce it. */
	loadingLabel?: string;
	/** Text when no option matches, such as "No matching cities". Screen readers announce it. */
	emptyLabel?: string;
	/** Words screen readers announce for the number of shown options, such as "3 cities". */
	resultsLabel?: (count: number) => string;
	/** Filter options by the typed text, ignoring case and accents. Turn it off when you fetch matching options. */
	filter?: boolean;
	/** Run with the value of an option someone chooses. onChange also reports it unless it was already entered. */
	onOptionSelect?: (value: string) => void;
};

interface Popup {
	active: Suggestion | undefined;
	choose: (option: Suggestion) => void;
	expanded: boolean;
	idOf: (option: Suggestion | undefined) => string | undefined;
	id: string;
	label: Pick<ComponentPropsWithRef<"fieldset">, "aria-label" | "aria-labelledby">;
	listProps: SuggestionsProps["listProps"];
	message: string | undefined;
	options: Suggested;
}

// React warns about selected on an option, so mark the active one on the element.
// The cleanup keeps React from passing null.
const mark = (selected: boolean) => (option: HTMLOptionElement) => {
	option.selected = selected;
	return () => undefined;
};

// Browsers show only plain text in an option, so the stylesheet draws the second line and the name includes it.
const row = (option: Suggestion, { active, choose, idOf }: Popup) => {
	const { description, disabled, label, value } = option;
	return (
		<option
			key={`option-${value}`}
			ref={mark(option === active)}
			aria-label={description === undefined ? undefined : `${label ?? value}, ${description}`}
			data-description={description}
			disabled={disabled}
			id={idOf(option)}
			value={value}
			onClick={() => {
				if (disabled !== true) {
					choose(option);
				}
			}}
		>
			{label ?? value}
		</option>
	);
};

// Before scripts load the browser offers the datalist itself. HTML allows it no name, so the group around it takes one.
const popup = (props: Popup) => {
	const { expanded, id, label, listProps, message, options } = props;
	const { "aria-label": name, "aria-labelledby": labelledBy, ...list } = { ...label, ...listProps };
	return (
		<OptionPopup message={message} open={expanded}>
			<fieldset aria-label={name} aria-labelledby={labelledBy}>
				<datalist {...list} id={id}>
					{options.map((entry) =>
						isGroup(entry) ? (
							// A group and an option may share a name, but not a key. WebKit shows the label of an
							// optgroup only inside a select, so a legend holds the heading.
							<fieldset key={`group-${entry.label}`} className="baui-option-group">
								<legend>{entry.label}</legend>
								{entry.options.map((option) => row(option, props))}
							</fieldset>
						) : (
							row(entry, props)
						),
					)}
				</datalist>
			</fieldset>
		</OptionPopup>
	);
};

interface Combo {
	active: string | undefined;
	expanded: boolean;
}

// With scripts the field becomes a combobox that owns the list below.
const comboProps = ({ active, expanded }: Combo, id: string, autoComplete: string | undefined) => ({
	"aria-activedescendant": active,
	"aria-autocomplete": "list" as const,
	"aria-controls": id,
	"aria-expanded": expanded,
	autoComplete: autoComplete ?? "off",
	role: "combobox",
});

interface Note {
	emptyLabel: string | undefined;
	loading: boolean | undefined;
	loadingLabel: string | undefined;
	open: boolean;
	query: string;
	rows: readonly Suggestion[];
}

// The open list shows loadingLabel while you fetch, or emptyLabel when typed text matches nothing.
const note = ({ emptyLabel, loading, loadingLabel, open, query, rows }: Note) => {
	if (!open) {
		return undefined;
	}
	if (loading === true) {
		return loadingLabel;
	}
	return rows.length === 0 && query.trim() !== "" ? emptyLabel : undefined;
};

// Messages first, otherwise the number of options while the list shows them.
const announcement = (message: string | undefined, combo: Shown, resultsLabel: SuggestionsProps["resultsLabel"]) =>
	message ?? (combo.visible ? resultsLabel?.(combo.rows.length) : undefined);

interface Shown {
	rows: readonly Suggestion[];
	visible: boolean;
}

interface Naming {
	"aria-label"?: string | undefined;
	"aria-labelledby"?: string | undefined;
	listLabel: string | undefined;
}

// Name the list like the field unless you name it.
const listName = (
	{ "aria-label": field, "aria-labelledby": labelledBy, listLabel }: Naming,
	name: string | undefined,
) =>
	labelledBy === undefined || listLabel !== undefined
		? { "aria-label": listLabel ?? field ?? name }
		: { "aria-labelledby": labelledBy };

/** Text field with suggestions. It accepts free text; use Select when only listed values are valid. */
const Suggestions = ({
	className,
	emptyLabel,
	filter,
	listLabel,
	listProps,
	loading,
	loadingLabel,
	onBlur,
	onChange,
	onClick,
	onKeyDown,
	onOptionSelect,
	options,
	ref,
	resultsLabel,
	type = "text",
	...props
}: SuggestionsProps) => {
	const generatedId = useId();
	const id = listProps?.id ?? generatedId;
	const handlers = { onBlur, onChange, onClick, onKeyDown };
	const combo = useSuggestions({ filter, handlers, onOptionSelect, options, ref });
	const message = note({ ...combo, emptyLabel, loading, loadingLabel });
	const expanded = combo.visible || message !== undefined;
	const label = listName({ ...props, listLabel }, combo.name);
	const ids = new Map(combo.rows.map(({ value }, index) => [value, `${id}-${String(index)}`]));
	const idOf = (option: Suggestion | undefined) => option && ids.get(option.value);
	const active = idOf(combo.active);
	const field = comboProps({ active, expanded }, id, props.autoComplete);
	// Scroll only when the active option changes, so new options or a loading state leave the list where it is.
	useEffect(() => {
		if (active !== undefined) {
			document.getElementById(active)?.scrollIntoView({ block: "nearest" });
		}
	}, [active]);
	return (
		<div className="baui-suggest" dir={props.dir}>
			<Input
				{...props}
				ref={combo.attach}
				className={classes("baui-suggestions", className)}
				type={type}
				{...(combo.enhanced ? field : { list: id })}
				{...combo.events}
			/>
			<span aria-hidden="true" className="baui-chevron" />
			{popup({ ...combo, expanded, id, idOf, label, listProps, message })}
			<VisuallyHidden>
				<output>{announcement(message, combo, resultsLabel)}</output>
			</VisuallyHidden>
		</div>
	);
};

export default Suggestions;
