import type { ComponentPropsWithRef } from "react";

export type GroupProps = ComponentPropsWithRef<"div"> & { gap?: "none" | "xs" | "sm" | "md" | "lg" };
