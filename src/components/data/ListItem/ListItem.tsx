import {
	type AnchorHTMLAttributes,
	type ButtonHTMLAttributes,
	type ComponentPropsWithRef,
	createElement,
	type MouseEventHandler,
	type ReactElement,
	type ReactNode,
	type Ref,
} from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { ToneName } from "@/shared/tones";
import type { ButtonProps } from "@/types/actions";

type Target = HTMLAnchorElement | HTMLButtonElement;

// The row sets its own content, destination, click and state.
type RowAttributes = Omit<
	AnchorHTMLAttributes<Target> & ButtonHTMLAttributes<Target>,
	"children" | "disabled" | "href" | "onClick"
> & { [Key in "command" | "commandfor"]?: ButtonProps[Key] | undefined } & { ref?: Ref<Target> | undefined };

type ListItemProps = Omit<ComponentPropsWithRef<"li">, "onClick" | "title"> & {
	/** Controls beside the link or button, such as an IconButton that opens a Menu. They keep their own press and focus, and take a line of their own when space is short. */
	actions?: ReactNode;
	/** Marks a row that needs attention with a stripe in this tone. Pair it with a status Badge that says why. */
	attention?: ToneName;
	/** Shows a chevron at the end, for rows that open a detail view. */
	chevron?: boolean;
	/** Supporting line under the title. */
	description?: ReactNode;
	/** Mutes the title and turns off the button, or turns the link into plain text. */
	disabled?: boolean;
	/** Makes the whole row a link. Keep trailing content free of controls and put them in actions. */
	href?: string;
	/** Keeps a short trailing part, such as one word or a number, beside the text on a phone too. Without it, that part goes under the text there, as it always does in rows under 15rem, such as on a phone with large text. */
	keepTrailing?: boolean;
	/** Leading IconTile, Avatar or thumbnail. Hide it from screen readers when the title says the same. */
	media?: ReactNode;
	/** Small line after the description, such as a date or a channel. */
	meta?: ReactNode;
	/** Makes the whole row a button when there is no href. Keep trailing content free of controls and put them in actions. */
	onClick?: MouseEventHandler<Target> | undefined;
	/** Attributes of the link or button inside, such as target or download. Without href they make the row a button, so command and commandfor open a Dialog without scripts. A disabled link is plain text and takes none of them. Other props go to the li. */
	rowProps?: RowAttributes | undefined;
	/** Marks the current row, such as the open conversation. */
	selected?: boolean;
	/** First line of the row. A link or button row is named by all its text, title first. Use children for a label with its own markup, such as a Switch. */
	title?: ReactNode;
	/** End content: a Badge, a time or, on a row without href, onClick and rowProps, a control. */
	trailing?: ReactNode;
};

// A function, so importing the module creates no element.
const chevronIcon = () => <span aria-hidden="true" className="baui-chevron baui-list-chevron" data-toward="end" />;

// Wraps one optional part of the row, or renders nothing. The space before it keeps the words
// of the row's name apart; flex and grid layouts drop it.
const part = (children: ReactNode, className: string) =>
	filled(children) ? (
		<>
			{" "}
			<span className={className}>{children}</span>
		</>
	) : null;

// Data attributes are present for true and absent otherwise, so CSS can test presence.
const flag = (on: boolean | undefined) => (on === true ? "" : undefined);

type RowProps = { [Key in "disabled" | "href" | "onClick" | "rowProps" | "selected"]: ListItemProps[Key] };

const linkRow = ({ href, selected }: RowProps) =>
	({ "aria-current": selected === true ? "page" : undefined, href }) as const;
const buttonRow = ({ disabled, selected }: RowProps) =>
	({ "aria-current": selected, disabled, type: "button" }) as const;

// A link, a button or a plain row, named by its text. A disabled link becomes plain text, out of the tab order.
const row = (props: RowProps, body: ReactNode) => {
	const { disabled, href, onClick, rowProps } = props;
	const link = href !== undefined;
	if (link ? disabled === true : onClick === undefined && rowProps === undefined) {
		return <div className="baui-list-row">{body}</div>;
	}
	// JSX would need a branch for each, because a ref to a link does not fit a button.
	return createElement(
		link ? "a" : "button",
		{
			...(link ? linkRow(props) : buttonRow(props)),
			...rowProps,
			className: classes("baui-list-row", rowProps?.className),
			onClick,
		},
		body,
	);
};

/**
 * One row of a List: media, a title with details, trailing content and actions. The whole row is a link, a button or
 * static.
 *
 * @use One row of a List.
 * @tip Lead with a picture, an Avatar or an IconTile, then the name, then one line of detail. Keep the end for one
 * amount or one state.
 * @avoid Two or three lines of detail. One is enough to choose.
 */
const ListItem = ({
	actions,
	attention,
	chevron,
	children,
	className,
	description,
	disabled,
	href,
	keepTrailing,
	media,
	meta,
	onClick,
	rowProps,
	selected,
	title,
	trailing,
	...props
}: ListItemProps): ReactElement => {
	const interactive = [href, onClick, rowProps].some((prop) => prop !== undefined);
	const body = (
		<>
			{part(media, "baui-list-media")}
			<span className="baui-list-text">
				{part(title, "baui-list-title")} {children}
				{part(description, "baui-list-description")}
				{part(meta, "baui-list-meta")}
			</span>
			{part(trailing, "baui-list-trailing")}
			{chevron === true && chevronIcon()}
		</>
	);
	return (
		<li
			aria-current={interactive ? undefined : selected}
			{...props}
			className={classes("baui-list-item", className)}
			data-disabled={flag(disabled)}
			data-keep-trailing={flag(keepTrailing)}
			data-selected={flag(selected)}
			data-tone={attention}
		>
			{row({ disabled, href, onClick, rowProps, selected }, body)}
			{filled(actions) && <div className="baui-list-actions">{actions}</div>}
		</li>
	);
};

export default ListItem;
