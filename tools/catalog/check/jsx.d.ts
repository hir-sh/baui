export interface Element {
	name: string;
	/** What the element is called in the library, when it comes from there. */
	component?: string | undefined;
	start: number;
	parent: Element | undefined;
	prop: string | undefined;
	literal: boolean;
	spread: boolean;
	/** Whether code stands between its tags. */
	coded: boolean;
	/** The text between its tags, in pieces where an element or code stands between them. */
	words: string[];
	props: Map<string, { text: string; code: boolean }>;
}

export declare const readElements: (source: string) => Element[];
