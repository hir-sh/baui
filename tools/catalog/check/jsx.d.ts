export interface Element {
	name: string;
	/** What the element is called in the library, when it comes from there. */
	component?: string | undefined;
	start: number;
	parent: Element | undefined;
	prop: string | undefined;
	literal: boolean;
	spread: boolean;
	props: Map<string, { text: string; code: boolean }>;
}

export declare const readElements: (source: string) => Element[];
