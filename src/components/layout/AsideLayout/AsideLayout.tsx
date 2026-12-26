import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";

type AsideLayoutProps = ComponentPropsWithRef<"div"> & {
	/** The narrow column, such as a summary of the order or the contents of an article. */
	aside: ReactNode;
	/** Where it stands on a phone, where both share one column. Defaults to "after" the main content. */
	narrow?: "before" | "after" | undefined;
};

/**
 * A wide column and a narrow one that stays in view while people scroll. On a phone they stand one below the other.
 *
 * @use Something that belongs to the whole page beside it: the order while people check out, the price of a home, the
 * contents of an article.
 * @instead SplitLayout for a list and its open item.
 * @instead Bento for tiles of the same rank.
 * @tip Keep the narrow column shorter than the window. A taller one scrolls on its own.
 * @avoid The only button of the page in it, unless a phone shows the button again with an ActionBar.
 */
const AsideLayout = ({ aside, children, className, narrow, ...props }: AsideLayoutProps): ReactElement => {
	const side = (
		<div key="aside" className="baui-aside-side">
			{aside}
		</div>
	);
	const main = (
		<div key="main" className="baui-aside-main">
			{children}
		</div>
	);
	// The order in the page is the one on a phone, which screen readers and the Tab key follow.
	return (
		<div {...props} className={classes("baui-aside", className)}>
			<div>{narrow === "before" ? [side, main] : [main, side]}</div>
		</div>
	);
};

export default AsideLayout;
