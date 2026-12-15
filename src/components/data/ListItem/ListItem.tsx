import type { ComponentPropsWithRef, MouseEventHandler, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { ToneName } from "@/shared/tones";

type ListItemProps = Omit<ComponentPropsWithRef<"li">, "onClick" | "title"> & {
	/** Marks a row that needs attention with a stripe in this tone. Pair it with a status Badge that says why. */
	attention?: ToneName;
	/** Shows a chevron at the end, for rows that open a detail view. */
	chevron?: boolean;
	/** Supporting line under the title. */
	description?: ReactNode;
	/** Mutes the title and turns off the button, or turns the link into plain text. */
	disabled?: boolean;
	/** Makes the whole row a link. Keep trailing content free of controls. */
	href?: string;
	/** Leading IconTile, Avatar or thumbnail. Hide it from screen readers when the title says the same. */
	media?: ReactNode;
	/** Small line after the description, such as a date or a channel. */
	meta?: ReactNode;
	/** Makes the whole row a button when there is no href. Keep trailing content free of controls. */
	onClick?: MouseEventHandler<HTMLAnchorElement | HTMLButtonElement> | undefined;
	/** Marks the current row, such as the open conversation. */
	selected?: boolean;
	/** First line of the row. A link or button row is named by all its text, title first. Use children for a label with its own markup, such as a Switch. */
	title?: ReactNode;
	/** End content: a Badge, a time or, on a row without href and onClick, a control. */
	trailing?: ReactNode;
};

// A function, so importing the module creates no element.
const chevronIcon = () => (
	<svg
		aria-hidden="true"
		className="baui-list-chevron"
		fill="none"
		stroke="currentColor"
		strokeLinecap="round"
		strokeLinejoin="round"
		strokeWidth="2"
		viewBox="0 0 24 24"
	>
		<path d="m9 6 6 6-6 6" />
	</svg>
);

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

interface RowProps {
	body: ReactNode;
	disabled: boolean | undefined;
	href: string | undefined;
	onClick: ListItemProps["onClick"];
	selected: boolean | undefined;
}

// A link, a button or a plain row, named by its text. A disabled link becomes plain text, out of the tab order.
const row = ({ body, disabled, href, onClick, selected }: RowProps) => {
	const plain = <div className="baui-list-row">{body}</div>;
	if (href !== undefined) {
		return disabled === true ? (
			plain
		) : (
			<a
				aria-current={selected === true ? "page" : undefined}
				className="baui-list-row"
				href={href}
				onClick={onClick}
			>
				{body}
			</a>
		);
	}
	return onClick === undefined ? (
		plain
	) : (
		<button aria-current={selected} className="baui-list-row" disabled={disabled} type="button" onClick={onClick}>
			{body}
		</button>
	);
};

/** One row of a List: media, a title with details, and trailing content. The whole row is a link, a button or static. */
const ListItem = ({
	attention,
	chevron,
	children,
	className,
	description,
	disabled,
	href,
	media,
	meta,
	onClick,
	selected,
	title,
	trailing,
	...props
}: ListItemProps): ReactElement => {
	const interactive = href !== undefined || onClick !== undefined;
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
			data-selected={flag(selected)}
			data-tone={attention}
		>
			{row({ body, disabled, href, onClick, selected })}
		</li>
	);
};

export default ListItem;
