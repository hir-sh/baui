import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import Input from "@/components/forms/Input";
import OptionPopup from "@/components/forms/OptionPopup";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import { comboProps, listName, optionIds } from "@/shared/combobox";
import type { OptionGroup } from "@/shared/options";

import type { Suggested, Suggestion } from "./suggestion";
import { useSuggestions } from "./useSuggestions";

type SuggestionsProps = Omit<ComponentPropsWithRef<"input">, "children" | "list" | "type"> & {
	/** A search field shows no chevron. Give it a magnifier as start. */
	type?: "text" | "search" | "email" | "tel" | "url" | "number";
	/** Content before the text: an icon, or short text. Clicks on it reach the field. */
	start?: ReactNode;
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

// React warns about selected on an option, so mark the active one on the element.
// The cleanup keeps React from passing null.
const mark = (selected: boolean) => (option: HTMLOptionElement) => {
	option.selected = selected;
	return () => undefined;
};

interface Popup {
	active: Suggestion | undefined;
	choose: (option: Suggestion) => void;
	expanded: boolean;
	id: string;
	idOf: (option: Suggestion | undefined) => string | undefined;
	label: ReturnType<typeof listName>;
	listProps: SuggestionsProps["listProps"];
	message: string | undefined;
	options: Suggested;
	query: string;
}

// Browsers show only plain text in an option, so the stylesheet draws the second line and the name includes it.
const row = (option: Suggestion, { active, choose, idOf }: Popup) => {
	const { description, disabled, label, value } = option;
	return (
		<option
			key={value}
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
	const { active, expanded, id, idOf, label, listProps, message, options, query } = props;
	const { "aria-label": name, "aria-labelledby": labelledBy, ...list } = { ...label, ...listProps };
	return (
		<OptionPopup
			active={idOf(active)}
			entries={options}
			message={message}
			open={expanded}
			query={query}
			row={(option) => row(option, props)}
		>
			{(rows) => (
				<fieldset aria-label={name} aria-labelledby={labelledBy}>
					<datalist {...list} id={id}>
						{rows}
					</datalist>
				</fieldset>
			)}
		</OptionPopup>
	);
};

interface Note {
	count: number;
	emptyLabel: string | undefined;
	loading: boolean | undefined;
	loadingLabel: string | undefined;
	open: boolean;
	query: string;
}

// The open list shows loadingLabel while you fetch, or emptyLabel when typed text matches nothing.
const note = ({ count, emptyLabel, loading, loadingLabel, open, query }: Note) => {
	if (!open) {
		return undefined;
	}
	if (loading === true) {
		return loadingLabel;
	}
	return count === 0 && query.trim() !== "" ? emptyLabel : undefined;
};

interface Shown {
	count: number;
	visible: boolean;
}

// Messages first, otherwise the number of options while the list shows them.
const announcement = (
	message: string | undefined,
	{ count, visible }: Shown,
	resultsLabel: SuggestionsProps["resultsLabel"],
) => message ?? (visible ? resultsLabel?.(count) : undefined);

/**
 * Text field with suggestions, such as a search or a city. It accepts other text too. Use Combobox when people must
 * pick a listed entry, and Select when the list is short.
 *
 * @use A text field that offers entries while people type, such as a search or a city.
 * @instead Combobox when it has to be one of the list.
 * @instead CommandPalette to search the whole app.
 * @avoid Refusing what people typed because the list does not have it.
 */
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
	const idOf = optionIds(combo.options, id);
	const label = listName({ ...props, listLabel }, combo.name);
	const field = comboProps({ active: idOf(combo.active), expanded }, id, props.autoComplete);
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
