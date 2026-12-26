import type { ComponentPropsWithRef, CSSProperties } from "react";

import { classes } from "@/shared/classes";
import type { tokens } from "@/tokens";

type ThemeProps = Omit<ComponentPropsWithRef<"div">, "style"> & {
	/** Light by default. Sets the native control scheme as well as the palette. */
	mode?: "light" | "dark";
	/** Set custom properties here, e.g. { "--baui-primary": "rebeccapurple" }. Each Theme, and each component with its own mode, starts from the default colors, so color overrides on :root or an outer Theme stop there. Set them here or in an app rule for .baui. */
	style?: CSSProperties & Partial<Record<keyof typeof tokens, string>>;
};

/**
 * Scope typography and the color scheme. Set lang and dir on this boundary or on html.
 *
 * @use The look, the language and dark mode, once around the whole app.
 * @avoid Colors of your own in CSS. They break in dark mode. Set `--baui-primary` and `--baui-secondary` in its
 * `style`.
 */
const Theme = ({ className, mode, ...props }: ThemeProps) => (
	<div {...props} className={classes("baui", className)} data-theme={mode} />
);

export default Theme;
