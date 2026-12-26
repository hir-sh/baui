import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type AvatarGroupProps = ComponentPropsWithRef<"span"> & {
	/** One name for the whole group, such as "Ines, Sam and 3 others". Without it, screen readers read each Avatar's own name. */
	"aria-label"?: string;
	/** The Avatars to show, three to five of them. Leave out their size and set it here. */
	children: ReactNode;
	/** How many more there are, such as 3. It shows as +3 after the faces. Zero, false and empty render nothing. */
	count?: ReactNode;
	/** Replaces the spoken "+3", so say what it counts: "3 more people". */
	countLabel?: string | undefined;
	/** sm is 24 px, md 32 px, lg 40 px and xl 48 px. */
	size?: "sm" | "md" | "lg" | "xl";
};

const more = ({ count, countLabel }: Pick<AvatarGroupProps, "count" | "countLabel">) =>
	filled(count) &&
	count !== 0 && (
		<span className="baui-avatar baui-avatar-more" data-tone="gray">
			{/* A plain number has Latin digits, which keep the plus on their left in every language. */}
			<span
				aria-hidden={countLabel === undefined ? undefined : true}
				dir={typeof count === "number" ? "auto" : undefined}
			>
				+{count}
			</span>
			{countLabel !== undefined && <span className="baui-sr">{countLabel}</span>}
		</span>
	);

/**
 * A few overlapping faces, and how many more there are. A thin gap in the color of what lies below keeps them apart.
 *
 * @use Who takes part, in a row, on a tile or beside a title, such as the team of a project.
 * @instead Avatar for one person.
 * @instead List when people need the names, or do something with one person.
 * @tip Name the group with `aria-label` when the names matter, and give its Avatars an empty `alt`.
 * @avoid Relying on it where people have to know who is in it. Most of them see only small circles.
 */
const AvatarGroup = ({ children, className, count, countLabel, size, ...props }: AvatarGroupProps) => (
	<span
		role={props["aria-label"] === undefined ? undefined : "img"}
		{...props}
		className={classes("baui-avatar-group", className)}
		data-size={size}
	>
		{children}
		{more({ count, countLabel })}
	</span>
);

export default AvatarGroup;
