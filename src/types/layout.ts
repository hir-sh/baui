import type { ComponentPropsWithRef } from "react";

export type GroupProps = ComponentPropsWithRef<"div"> & {
	/** Space between items, from none to xl. section parts the sections of a landing page. Omit it for the layout's default gap. */
	gap?: "none" | "xs" | "sm" | "md" | "lg" | "xl" | "section";
};
