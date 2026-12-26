import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

import { useCurrent } from "./useCurrent";

/** One line of a TableOfContents. */
export interface ContentsItem {
	/** Address of the part, such as "#returns". */
	href: `#${string}`;
	/** Its heading, or a shorter one. */
	label: string;
	/** 2 for a part of the part above it. */
	level?: 1 | 2;
}

type TableOfContentsProps = Omit<ComponentPropsWithRef<"nav">, "children"> &
	({ "aria-label": string } | { "aria-labelledby": string }) & {
		/** The parts of the page from top to bottom. */
		items: readonly ContentsItem[];
	};

/**
 * Links to the parts of a page. The part people read is marked while they scroll.
 *
 * @use A long article, terms or settings on one page, with four parts or more.
 * @instead Tabs for parts of which people need only one.
 * @instead Sidebar for the pages of an app.
 * @tip Put it into the `aside` of an AsideLayout, which keeps it in view.
 * @avoid Every small heading. Two levels are enough.
 */
const TableOfContents = ({ className, items, ...props }: TableOfContentsProps): ReactElement => {
	const current = useCurrent(items);
	return (
		<nav {...props} className={classes("baui-contents", className)}>
			<ul>
				{items.map(({ href, label, level }) => (
					<li key={href}>
						<a aria-current={href === current ? "location" : undefined} data-level={level} href={href}>
							{label}
						</a>
					</li>
				))}
			</ul>
		</nav>
	);
};

export default TableOfContents;
