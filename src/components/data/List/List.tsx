import { type ComponentPropsWithRef, type ReactElement, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

const tags = { 2: "h2", 3: "h3", 4: "h4", 5: "h5", 6: "h6" } as const;

type ListProps = ComponentPropsWithRef<"ul"> & {
	/** Content after the rows, such as a button that shows older items. */
	footer?: ReactNode;
	/** Names the rows. Several lists with headings form sections. */
	heading?: ReactNode;
	/** What the rows come to, at the end of the heading, such as "€84.20" for a day of payments. */
	summary?: ReactNode;
	/** Level of the heading in the page outline. */
	headingLevel?: keyof typeof tags;
	/** Rows of cards have padding of their own, for a list on the page. divided starts the text at the edge, for a list inside a Panel. checks are short lines with a check mark, for what a price or a plan includes. */
	variant?: "cards" | "divided" | "checks";
};

const headOf = (heading: ReactNode, summary: ReactNode, id: string, level: keyof typeof tags) => {
	const Heading = tags[level];
	return (
		<div className="baui-list-head">
			<Heading id={id}>{heading}</Heading>
			{filled(summary) && <span>{summary}</span>}
		</div>
	);
};

/**
 * Rows of ListItem. Add a heading for a named section and a footer for more.
 *
 * @use Similar things to open or go through, such as tasks, people or files.
 * @instead DataTable when people compare columns.
 * @instead Inbox for conversations.
 * @instead ProductList for ranked articles with pictures and prices.
 * @avoid The same button in every row when the row could simply open.
 */
const List = ({
	className,
	footer,
	heading,
	headingLevel = 3,
	summary,
	variant = "cards",
	...props
}: ListProps): ReactElement => {
	const headingId = useId();
	const list = (
		<ul
			aria-labelledby={filled(heading) ? headingId : undefined}
			{...props}
			className={classes("baui-list", className)}
			data-variant={variant}
		/>
	);
	if (!filled(heading) && !filled(footer)) {
		return list;
	}
	return (
		<div className="baui-list-group">
			{filled(heading) && headOf(heading, summary, headingId, headingLevel)}
			{list}
			{filled(footer) && <div className="baui-list-footer">{footer}</div>}
		</div>
	);
};

export default List;
