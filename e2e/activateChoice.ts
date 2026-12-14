import type { Locator } from "@playwright/test";

export const activate = async (target: Locator, touch: boolean) => (touch ? target.tap() : target.click());
