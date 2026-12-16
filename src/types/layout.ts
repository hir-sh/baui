import type { ComponentPropsWithRef } from "react";

export type GroupProps = ComponentPropsWithRef<"div"> & {
	/** Space between items, from none to lg. Omit it for the layout's default gap. */
	gap?: "none" | "xs" | "sm" | "md" | "lg";
};
