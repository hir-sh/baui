import { type ComponentPropsWithRef, useEffect, useId } from "react";

import Input from "@/components/forms/Input";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";

import type { Suggestion } from "./match";
import { useSuggestions } from "./useSuggestions";

type SuggestionsProps = Omit<ComponentPropsWithRef<"input">, "children" | "list" | "type"> & {
	type?: "text" | "search" | "email" | "tel" | "url" | "number";
	/** Localized suggestions. The submitted value is the text the user enters. */
	options: readonly Suggestion[];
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
	active: number;
	choose: (option: Suggestion) => void;
	id: string;
	label: Pick<ComponentPropsWithRef<"datalist">, "aria-label" | "aria-labelledby">;
	listProps: SuggestionsProps["listProps"];
	message: string | undefined;
	options: readonly Suggestion[];
	visible: boolean;
}

// React warns about selected on an option, so mark the active one on the element.
// The cleanup keeps React from passing null.
const mark = (selected: boolean) => (option: HTMLOptionElement) => {
	option.selected = selected;
	return () => undefined;
};

const keepFocus = (event: { preventDefault: () => void }) => {
	event.preventDefault();
};

// Before scripts load the browser offers the datalist itself. Then it shows under the field. Pressing inside it
// keeps focus in the field, which owns the keyboard.
const popup = ({ active, choose, id, label, listProps, message, options, visible }: Popup) => (
	<div className="baui-suggest-popup" hidden={!visible && message === undefined}>
		<datalist {...label} {...listProps} id={id} onMouseDown={chain(keepFocus, listProps?.onMouseDown)}>
			{options.map((option, index) => (
				<option
					key={option.value}
					ref={mark(index === active)}
					id={`${id}-${String(index)}`}
					value={option.value}
					onClick={() => {
						choose(option);
					}}
				>
					{option.label ?? option.value}
				</option>
			))}
		</datalist>
		{message !== undefined && <p aria-hidden="true">{message}</p>}
	</div>
);

interface Combo {
	active: number;
	expanded: boolean;
}

// With scripts the field becomes a combobox that owns the list below.
const comboProps = ({ active, expanded }: Combo, id: string, autoComplete: string | undefined) => ({
	"aria-activedescendant": active >= 0 ? `${id}-${String(active)}` : undefined,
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
	options: readonly Suggestion[];
	query: string;
}

// The open list shows loadingLabel while you fetch, or emptyLabel when typed text matches nothing.
const note = ({ emptyLabel, loading, loadingLabel, open, options, query }: Note) => {
	if (!open) {
		return undefined;
	}
	if (loading === true) {
		return loadingLabel;
	}
	return options.length === 0 && query.trim() !== "" ? emptyLabel : undefined;
};

// Messages first, otherwise the number of options while the list shows them.
const announcement = (message: string | undefined, combo: Shown, resultsLabel: SuggestionsProps["resultsLabel"]) =>
	message ?? (combo.visible ? resultsLabel?.(combo.options.length) : undefined);

interface Shown {
	options: readonly Suggestion[];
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
	const field = comboProps({ active: combo.active, expanded }, id, props.autoComplete);
	// Scroll only when the active option changes, so new options or a loading state leave the list where it is.
	useEffect(() => {
		document.getElementById(`${id}-${String(combo.active)}`)?.scrollIntoView({ block: "nearest" });
	}, [combo.active, id]);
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
			{popup({ ...combo, id, label, listProps, message, options: combo.enhanced ? combo.options : options })}
			<VisuallyHidden>
				<output>{announcement(message, combo, resultsLabel)}</output>
			</VisuallyHidden>
		</div>
	);
};

export default Suggestions;
