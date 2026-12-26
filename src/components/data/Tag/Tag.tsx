import type { ComponentProps, MouseEvent, ReactElement } from "react";

import Badge from "@/components/data/Badge";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { cross } from "@/shared/glyphs";

type TagProps = ComponentProps<typeof Badge> & {
	/** Names the remove control, such as "Remove Paid". The control shows only when this is set. */
	removeLabel?: string;
	/**
	 * Removes the tag. Move focus to a nearby tag or field afterwards, since the control disappears.
	 * With removeHref it runs on click, so a client router can take over the link.
	 */
	onRemove?: (event: MouseEvent<HTMLElement>) => void;
	/** Removes by following a link, so it works without scripts. Suits filters kept in the URL. */
	removeHref?: string;
};

// A function, not a module-level element, so importing the package runs no code.
const mark = () => (
	<Icon>
		<path d={cross} />
	</Icon>
);

/**
 * A value someone chose and can take back, such as an active filter or a selected recipient. Put several tags in a
 * labelled list or group so people know what they belong to.
 *
 * @use A value people chose and can take back, such as a filter or a recipient.
 * @instead Badge for a state.
 * @instead Chip to switch something on.
 * @avoid One that nobody can remove. A state is a Badge.
 */
const Tag = ({ children, className, onRemove, removeHref, removeLabel, ...props }: TagProps): ReactElement => (
	<Badge {...props} className={classes("baui-tag", className)}>
		{children}
		{removeLabel !== undefined &&
			(removeHref === undefined ? (
				<button aria-label={removeLabel} className="baui-tag-remove" type="button" onClick={onRemove}>
					{mark()}
				</button>
			) : (
				<a aria-label={removeLabel} className="baui-tag-remove" href={removeHref} onClick={onRemove}>
					{mark()}
				</a>
			))}
	</Badge>
);

export default Tag;
