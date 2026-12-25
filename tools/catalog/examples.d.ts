import type { Recipe } from "./kit.js";

export declare const findExample: (
	name: string,
	recipes: Recipe[],
	examples: Recipe[],
) => { from?: string; code: string | undefined };
