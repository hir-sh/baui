import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { ToneName } from "@/shared/tones";

type IconTileProps = ComponentPropsWithRef<"span"> & {
	/** Names the icon for screen readers. Omit it when nearby text says the same, which hides the tile. */
	label?: string;
	/** sm is 32 px, md 40 px and lg 48 px. */
	size?: "sm" | "md" | "lg";
	/** Tint with a meaning, such as the category of a row. Neutral when omitted. */
	tone?: ToneName;
};

/**
 * Tinted square around one line icon. Leads a list row or a card.
 *
 * @use A symbol that leads a feature, a category or a row without a picture.
 * @instead Avatar for a person.
 * @instead Icon inside buttons, links and badges.
 * @tip Give each topic one tone and keep it on every page.
 * @avoid One symbol for different topics.
 */
const IconTile = ({ className, label, size, tone, ...props }: IconTileProps): ReactElement => (
	<span
		aria-hidden={label === undefined || undefined}
		aria-label={label}
		role={label === undefined ? undefined : "img"}
		{...props}
		className={classes("baui-icon-tile", className)}
		data-size={size}
		data-tone={tone}
	/>
);

export default IconTile;
