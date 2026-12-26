// Types for the shipped JavaScript. The package runs these files without a build step.
export interface CatalogProp {
	name: string;
	optional?: boolean;
	type: string;
	description?: string;
	fields?: CatalogProp[];
	variants?: CatalogProp[][];
}

export interface CatalogEntry {
	name: string;
	runtime: boolean;
	/** The part of the import path behind the name of the package, for what does not come from the main entry. */
	entry?: string;
	description: string;
	/** When to use it, what to use instead, how to use it well and what goes wrong most often. */
	usage?: { use: string; instead: { name: string; when: string }[]; tips: string[]; avoid?: string[] };
	element?: string;
	properties: CatalogProp[];
	native: number[];
}

export interface Kit {
	name: string;
	version: string;
	/** Packages that only the other entries need. */
	extras: string[];
	catalog: { exports: CatalogEntry[]; definitions: CatalogProp[] };
	skill: string | undefined;
	/** Short examples, by the name of their file. */
	examples: Recipe[];
	groups: Map<string, string>;
}

export interface Recipe {
	name: string;
	source: string;
}

export declare const loadKit: (root?: string) => Kit;
export declare const formatIndex: (kit: Kit) => string;
export declare const recipeNames: string[];
export declare const readRecipes: (kit: Kit) => Recipe[];
export declare const formatComponent: (kit: Kit, query: string, recipes: Recipe[]) => string | undefined;
