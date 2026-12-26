import { type AriaAttributes, type ComponentPropsWithRef, type MouseEvent, useId } from "react";

import Tag from "@/components/data/Tag";
import Input from "@/components/forms/Input";
import OptionPopup from "@/components/forms/OptionPopup";
import Select from "@/components/forms/Select";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import { comboProps, listName, optionIds } from "@/shared/combobox";
import { check } from "@/shared/glyphs";

import type { ComboboxOption } from "./entry";
import { fieldEvents } from "./events";
import { nativeOptions } from "./native";
import { type ComboboxProps, fieldProps, texts } from "./props";
import { type Combo, useCombobox } from "./useCombobox";

type Native = Pick<ComponentPropsWithRef<"input">, "disabled" | "form" | "id" | "name" | "placeholder" | "required"> &
	Pick<AriaAttributes, "aria-describedby" | "aria-invalid" | "aria-label" | "aria-labelledby"> &
	Pick<ComboboxProps, "options">;

// React warns about selected on an option. The default keeps a form reset from clearing the picks behind React's back.
const keep = (option: HTMLOptionElement) => {
	option.defaultSelected = true;
	option.selected = true;
	return () => undefined;
};

// Before scripts load a native select takes the picks. Then a hidden one holds them for the form.
const carrier = (props: Native, combo: Combo) => {
	const { disabled, form, name, options, placeholder, required } = props;
	const { adopt, enhanced, multiple, picked, setCarrier, values } = combo;
	if (enhanced) {
		return (
			<select ref={setCarrier} disabled={disabled} form={form} multiple={multiple} name={name} hidden>
				{picked.map(({ label, value }) => (
					<option key={value} ref={keep} value={value}>
						{label}
					</option>
				))}
			</select>
		);
	}
	return (
		<Select
			ref={adopt}
			aria-describedby={props["aria-describedby"]}
			aria-invalid={props["aria-invalid"]}
			aria-label={props["aria-label"]}
			aria-labelledby={props["aria-labelledby"]}
			defaultValue={multiple ? values : values[0]}
			disabled={disabled}
			form={form}
			id={props.id}
			multiple={multiple}
			name={name}
			options={nativeOptions({ multiple, options, picked, placeholder })}
			required={required}
		/>
	);
};

// An option element holds only text, so rows with an avatar and a second line take their roles from here.
const optionProps = (entry: ComboboxOption, { active, has, pick }: Combo, id: string | undefined) => ({
	"aria-disabled": entry.disabled,
	"aria-selected": has(entry),
	"data-active": entry === active ? "" : undefined,
	id,
	onClick: () => {
		if (entry.disabled !== true) {
			pick(entry);
		}
	},
	role: "option",
});

const row = (entry: ComboboxOption, combo: Combo, id: string | undefined) => (
	<div key={entry.value} {...optionProps(entry, combo, id)}>
		{entry.icon !== undefined && <span aria-hidden="true">{entry.icon}</span>}
		<span>
			{entry.label}
			{entry.description !== undefined && <small> {entry.description}</small>}
		</span>
		<Icon>
			<path d={check} />
		</Icon>
	</div>
);

type Label = ReturnType<typeof listName>;

interface Popup {
	combo: Combo;
	id: string;
	idOf: (entry: ComboboxOption | undefined) => string | undefined;
	label: Label;
	text: ReturnType<typeof texts>;
}

const popup = ({ combo, id, idOf, label, text }: Popup) => {
	const list = { ...label, "aria-multiselectable": combo.multiple || undefined, id, role: "listbox" };
	return (
		<OptionPopup
			active={idOf(combo.active)}
			// Long lists cost nothing while they are closed.
			entries={text.expanded ? combo.entries : []}
			list={list}
			message={text.message}
			open={text.expanded}
			query={combo.query}
			row={(entry) => row(entry, combo, idOf(entry))}
		>
			{(rows) => rows}
		</OptionPopup>
	);
};

// The button goes with its tag, so focus moves to the next one, the one before or the field.
const takeBack =
	({ input, remove }: Combo, value: string) =>
	({ currentTarget }: MouseEvent<HTMLElement>) => {
		const item = currentTarget.closest("li");
		const next = (item?.nextElementSibling ?? item?.previousElementSibling)?.querySelector("button");
		(next ?? input)?.focus();
		remove(value);
	};

// People cannot change the picks of a disabled or read-only field.
const locked = ({ disabled, readOnly }: Pick<ComponentPropsWithRef<"input">, "disabled" | "readOnly">) =>
	disabled === true || readOnly === true;

const tags = (combo: Combo, label: Label, removeLabel: ((label: string) => string) | undefined) =>
	combo.multiple && combo.enhanced && combo.picked.length > 0 ? (
		<ul {...label} className="baui-combobox-picks">
			{combo.picked.map((entry) => (
				<li key={entry.value}>
					<Tag
						{...(removeLabel && { removeLabel: removeLabel(entry.label) })}
						onRemove={takeBack(combo, entry.value)}
					>
						{entry.label}
					</Tag>
				</li>
			))}
		</ul>
	) : null;

// The field's description names the picks. The status reports what just changed.
const spoken = ({ picks, status }: ReturnType<typeof texts>, picksId: string) => (
	<>
		<span id={picksId} hidden>
			{picks}
		</span>
		<VisuallyHidden>
			<output>{status}</output>
		</VisuallyHidden>
	</>
);

// Names are no spelling mistakes. Callers can turn the browser's help back on.
const asTyped = { autoCorrect: "off", spellCheck: false };

const several = (handle: ((values: string[]) => void) | undefined) => (values: readonly string[]) => {
	handle?.([...values]);
};
// A field for one pick always holds one value, which is empty without a pick.
const single = (handle: ((value: string) => void) | undefined) => (values: readonly string[]) => {
	for (const value of values) {
		handle?.(value);
	}
};

/**
 * Field that finds entries of a fixed list by name, such as a customer, a team member or labels. The form submits
 * the picked values under name. Use Select for a short list, and Suggestions when people may also enter other text.
 *
 * @use One or several entries from a long list, found by typing, such as a customer.
 * @instead Select for up to about ten choices.
 * @instead Suggestions when any text is fine.
 * @instead CommandPalette to search the whole app.
 * @tip Let people add what is missing with `createLabel`, such as a new label for orders.
 * @avoid Five entries behind a search. A Select shows them with one press.
 */
const Combobox = ({
	createLabel,
	defaultValue,
	emptyLabel,
	errorLabel,
	filter,
	listLabel,
	loading,
	loadingLabel,
	multiple,
	name,
	onBlur,
	onClick,
	onKeyDown,
	onQueryChange,
	onValueChange,
	options,
	pickedLabel,
	ref,
	removeLabel,
	resultsLabel,
	value,
	...props
}: ComboboxProps) => {
	const id = useId();
	const combo = useCombobox({
		createLabel,
		defaults: defaultValue,
		filter,
		loading,
		multiple: multiple === true,
		onChange: multiple === true ? several(onValueChange) : single(onValueChange),
		onQueryChange,
		options,
		ref,
		values: value,
	});
	const text = texts({ emptyLabel, errorLabel, loading, loadingLabel, pickedLabel, resultsLabel }, combo);
	const idOf = optionIds(combo.entries, id);
	const label = listName({ ...props, listLabel }, combo.name);
	return (
		<div className="baui-combobox" dir={props.dir} lang={props.lang}>
			{carrier({ ...props, name, options }, combo)}
			<div className="baui-suggest" hidden={!combo.enhanced}>
				<Input
					{...{ ...asTyped, ...props }}
					{...comboProps({ active: idOf(combo.active), expanded: text.expanded }, id, props.autoComplete)}
					{...fieldProps(props, combo, `${id}-picks`)}
					{...fieldEvents(combo, { onBlur, onClick, onKeyDown })}
					ref={combo.attach}
					className={classes("baui-suggestions", props.className)}
				/>
				<span aria-hidden="true" className="baui-chevron" />
				{popup({ combo, id, idOf, label, text })}
			</div>
			{tags(combo, label, locked(props) ? undefined : removeLabel)}
			{spoken(text, `${id}-picks`)}
		</div>
	);
};

export default Combobox;
