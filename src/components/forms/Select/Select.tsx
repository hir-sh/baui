import { type ComponentPropsWithRef, isValidElement, type ReactElement, type ReactNode } from "react";

import { classes } from "@/shared/classes";

interface Choice {
	value: string;
	label: string;
	disabled?: boolean;
}
interface Group {
	label: string;
	options: readonly Choice[];
	disabled?: boolean;
}

type SelectProps = ComponentPropsWithRef<"select"> & {
	/** Shown muted until a value is chosen, for single selections. Pair with required to make the choice mandatory. */
	placeholder?: string;
	/** Options as data, rendered before any children. An entry with options becomes a labelled group. */
	options?: readonly (Choice | Group)[];
} & (
		| { variant?: never; icon?: never; indicator?: never }
		| {
				/** Compact trigger for report controls: a time period or a filter. Needs an icon. */
				variant: "period" | "filter";
				/** Decorative icon at the start of the trigger. */
				icon: ReactNode;
				/** Replace the default chevron, e.g. with a plus for adding a filter. */
				indicator?: ReactElement;
				/** Native multiple selection. Period and filter triggers take a single value. */
				multiple?: false;
				/** Native number of visible rows. Period and filter triggers show one. */
				size?: 1;
		  }
	);

const option = ({ disabled, label, value }: Choice) => (
	<option key={value} disabled={disabled} value={value}>
		{label}
	</option>
);

const entry = (item: Choice | Group) =>
	"options" in item ? (
		<optgroup key={item.label} disabled={item.disabled} label={item.label}>
			{item.options.map(option)}
		</optgroup>
	) : (
		option(item)
	);

const none: readonly (Choice | Group)[] = [];

// The placeholder is the empty value, so it shows until the app or the user picks another. It wins
// over an explicit defaultValue={undefined}, which would otherwise select the first enabled option.
const startEmpty = (placeholder: string | undefined, props: ComponentPropsWithRef<"select">) =>
	placeholder === undefined ||
	props.multiple === true ||
	props.value !== undefined ||
	props.defaultValue !== undefined
		? {}
		: { defaultValue: "" };

const placeholderOption = (placeholder: string | undefined) =>
	placeholder === undefined ? null : (
		<option value="" disabled hidden>
			{placeholder}
		</option>
	);

// Every element and text in a tree of children, from the outside in.
const nodes = (node: ReactNode): ReactNode[] => {
	if (typeof node === "object" && node !== null && Symbol.iterator in node) {
		return [...node].flatMap(nodes);
	}
	return isValidElement<{ children?: ReactNode }>(node) ? [node, ...nodes(node.props.children)] : [node];
};

const text = (node: ReactNode) =>
	nodes(node)
		.filter((part) => typeof part === "string" || typeof part === "number")
		.join("");

// The label of every option, also inside groups and fragments. Options that another component renders are unknown here.
const labels = (node: ReactNode) =>
	nodes(node)
		.filter((part) => isValidElement<ComponentPropsWithRef<"option">>(part))
		.filter(({ type }) => type === "option")
		.map(({ props }) => (props.label ?? "") || text(props.children))
		.join("\n");

/** Pass native options or data. Period and filter triggers reserve room for an icon and a stable label width. */
const Select = ({
	children,
	className,
	icon,
	indicator,
	options = none,
	placeholder,
	variant,
	...props
}: SelectProps): ReactElement => {
	const select = (
		<select {...props} {...startEmpty(placeholder, props)} className={classes("baui-select", className)}>
			{placeholderOption(placeholder)}
			{options.map(entry)}
			{children}
		</select>
	);
	if (variant === undefined) {
		return select;
	}
	return (
		<span className="baui-picker" data-labels={labels(select)} data-variant={variant} dir={props.dir}>
			<span aria-hidden="true">{icon}</span>
			{select}
			{indicator ?? <span aria-hidden="true" className="baui-chevron" />}
		</span>
	);
};

export default Select;
