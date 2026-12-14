import type { ComponentPropsWithRef } from "react";

export interface Action {
	variant?: "primary" | "secondary" | "quiet" | "danger";
}

export type ButtonProps = ComponentPropsWithRef<"button"> & Action;
