export interface Finding {
	name: string;
	look: boolean;
	path: string;
	line?: number;
	say: string;
}

export interface Result {
	/** How many files use the library. */
	count: number;
	found: Finding[];
}

export declare const check: (library: string, cwd: string, paths?: string[]) => Result;
export declare const formatCheck: (result: Result, library: string) => string;
