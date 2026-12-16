import type { ComponentPropsWithRef } from "react";

export type Navigation = ComponentPropsWithRef<"nav"> & { "data-theme"?: "dark" | "light" };
export type Destination = ComponentPropsWithRef<"a"> & {
	/** Where the link goes, e.g. a page URL or #main for content on this page. */
	href: string;
};
export type PageLink = Destination & { active?: boolean };
export type Item = ComponentPropsWithRef<"li"> & { active?: boolean };
