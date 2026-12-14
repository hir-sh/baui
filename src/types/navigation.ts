import type { ComponentPropsWithRef } from "react";

export type Navigation = ComponentPropsWithRef<"nav"> & { "data-theme"?: "dark" | "light" };
export type Destination = ComponentPropsWithRef<"a"> & { href: string };
export type PageLink = Destination & { active?: boolean };
export type Item = ComponentPropsWithRef<"li"> & { active?: boolean };
