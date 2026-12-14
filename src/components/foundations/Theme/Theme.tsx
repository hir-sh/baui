import type { ComponentPropsWithRef, CSSProperties } from "react";

import { classes } from "@/shared/classes";
import type { tokens } from "@/tokens";

type ThemeProps = Omit<ComponentPropsWithRef<"div">, "style"> & {
	/** Light by default. Sets the native control scheme as well as the palette. */
	mode?: "light" | "dark";
	/** Set custom properties here, e.g. { "--baui-primary": "rebeccapurple" }. */
	style?: CSSProperties & Partial<Record<keyof typeof tokens, string>>;
};

/** Scope typography and the color scheme. Set lang and dir on this boundary or on html. */
const Theme = ({ className, mode, ...props }: ThemeProps) => (
	<div {...props} className={classes("baui", className)} data-theme={mode} />
);

export default Theme;
