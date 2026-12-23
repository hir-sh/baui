import { type ComponentPropsWithRef, isValidElement, type ReactElement, type ReactNode } from "react";

interface PickerProps {
	/** The native select. */
	children: ReactElement;
	dir: string | undefined;
	icon: ReactNode;
	/** Replaces the shared chevron. */
	indicator: ReactElement | undefined;
	variant: "period" | "filter";
}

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

/** The pill around a compact Select: an icon, the select and its chevron in the width of the longest option. */
const Picker = ({ children, dir, icon, indicator, variant }: PickerProps): ReactElement => (
	<span className="baui-picker" data-labels={labels(children)} data-variant={variant} dir={dir}>
		<span aria-hidden="true">{icon}</span>
		{children}
		{indicator ?? <span aria-hidden="true" className="baui-chevron" />}
	</span>
);

export default Picker;
