import type { Element } from "./jsx.js";

export interface Rule {
	name: string;
	/** Asks to look again instead of failing the check. */
	look?: boolean;
	say: string | ((place: Element) => string);
	find: (file: { source: string; elements: Element[] }) => { start: number }[];
}

export declare const rules: () => Rule[];
