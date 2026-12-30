import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { ToneName } from "@/shared/tones";

type PanelProps = ComponentPropsWithRef<"section"> & {
	/** Control in the top end corner that hides the card, such as an IconButton named "Dismiss". Comes last in focus order. */
	dismiss?: ReactNode;
	/** Spans the dashboard for tables or reports. */
	fullWidth?: boolean;
	/** Tints a card. Use the status tone when something stopped or waits, sand for a note, else the tone of its subject. */
	tone?: ToneName;
	/** hero fills the one card a screen is about with the accent and ignores tone. pending dashes the edge of content awaiting approval. */
	variant?: "default" | "hero" | "pending";
};

/**
 * Label the section with aria-labelledby. Content first, then any dismiss control.
 *
 * @use A section of a page whose content belongs together, such as a chart with its title.
 * @instead Tile for one thing with a picture.
 * @instead Metric for one number.
 * @instead Stack to group things inside a panel.
 * @tip End the Stack in a card with its button, or with a Cluster of them. In a Grid or a Carousel the buttons of all cards then stand at the same height.
 * @tip Use `variant="hero"` once at most, for the part that should stand out from the whole page.
 * @avoid A panel in a panel. Use a Stack, or a List with `variant="divided"`.
 */
const Panel = ({ children, className, dismiss, fullWidth, tone, variant, ...props }: PanelProps): ReactElement => (
	<section
		{...props}
		className={classes("baui-panel", className)}
		data-full-width={fullWidth}
		data-tone={tone}
		data-variant={variant}
	>
		{children}
		{filled(dismiss) && <div className="baui-panel-dismiss">{dismiss}</div>}
	</section>
);

export default Panel;
