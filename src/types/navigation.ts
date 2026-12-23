import type { ComponentPropsWithRef, ReactNode } from "react";

export type Navigation = ComponentPropsWithRef<"nav"> & { "data-theme"?: "dark" | "light" };
export type Destination = ComponentPropsWithRef<"a"> & {
	/** Where the link goes, e.g. a page URL or #main for content on this page. */
	href: string;
};
export type PageLink = Destination & { active?: boolean };
export interface Counted {
	/** Short count after the label, such as 2 unread messages. Zero, false and empty render nothing. Sits on the icon where only icons show. */
	count?: ReactNode;
	/** Replaces the spoken number when it alone is unclear, so include the number: "2 unread". */
	countLabel?: string | undefined;
}
export type Item = ComponentPropsWithRef<"li"> & { active?: boolean };
