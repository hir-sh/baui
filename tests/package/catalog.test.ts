// @vitest-environment node
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { expect, it } from "vitest";

import { dist, entry, inspectSample } from "./sample.ts";

it("reads when to use a component from the tags of its comment", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`
			/**
			 * Plays a file.
			 *
			 * @use A recording to
			 * listen to.
			 * @instead Video when there is a picture.
			 * @tip Keep it short.
			 * @avoid Music that starts on its own.
			 */
			declare const Player: () => void;
			export default Player;
		`,
	);
	expect(inspectSample(entry).catalog.exports).toEqual([
		expect.objectContaining({
			description: "Plays a file.",
			usage: {
				use: "A recording to listen to.",
				instead: [{ name: "Video", when: "when there is a picture." }],
				tips: ["Keep it short."],
				avoid: ["Music that starts on its own."],
			},
		}),
	]);
});

it("names the component whose notes miss their first line", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`/** @avoid Music that starts on its own. */ declare const Player: () => void; export default Player;`,
	);
	expect(() => inspectSample(entry)).toThrow("Add an @use tag to the comment of Player.");
});

it("shows nested fields and valid prop combinations through a named re-export", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`
			interface Sample { value: number; label?: string }
			type Track = { src: string; language: string };
			type Series =
				| { data: readonly (Sample & { extra: number })[]; title: string }
				| { data: readonly (Sample & { extra?: never })[]; title?: never };
			type Mark = { at: number } | { at: number; tone: string } | { at: number; tone: "muted" };
			declare const Player: (props: Series & { captions: Track; marks: readonly Mark[] }) => void;
			export default Player;
		`,
	);
	const { catalog } = inspectSample(entry);
	expect(catalog.exports.map((item) => item.name)).toEqual(["Player"]);
	const properties = catalog.exports.flatMap((item) => item.properties);
	expect(properties.find((prop) => prop.name === "captions")?.fields).toMatchObject([
		{ name: "src", type: "string", optional: false },
		{ name: "language", type: "string", optional: false },
	]);
	// A field that only some types of a union have shows once.
	const marks = properties.find((prop) => prop.name === "marks");
	expect(marks?.fields?.map((field) => field.name)).toEqual(["at", "tone"]);
	const data = properties.find((prop) => prop.name === "data");
	expect(data?.fields).toMatchObject([
		{ name: "value", type: "number", optional: false },
		{ name: "label", optional: true },
		{ name: "extra", optional: true },
	]);
	const variants = properties.find((prop) => prop.name === "title")?.variants;
	expect(variants).toMatchObject([
		[
			{ name: "data", type: "readonly (Sample & { extra: number; })[]" },
			{ name: "title", type: "string", optional: false },
		],
		[
			{ name: "data", type: "readonly (Sample & { extra?: never; })[]" },
			{ name: "title", type: "never", optional: true },
		],
	]);
	expect(data?.variants).toEqual(variants);
});

it("keeps only its own comment for a prop that redeclares one from React, and React's where it has none", () => {
	const react = join(dist, "node_modules", "@types", "react");
	const sentence = "Defines a string value that labels the current element.";
	mkdirSync(react, { recursive: true });
	writeFileSync(
		join(react, "index.d.ts"),
		`export interface Native {
			/** ${sentence} */
			label?: string;
			/** ${sentence} */
			name?: string;
		}`,
	);
	writeFileSync(entry, `export { default as Picker } from './picker.js';`);
	writeFileSync(
		join(dist, "picker.d.ts"),
		`
			import type { Native } from "./node_modules/@types/react/index.js";
			interface Own {
				/** Names the choice. */
				label?: string;
				name: string;
			}
			declare const Picker: (props: Native & Own) => void;
			export default Picker;
		`,
	);
	const properties = inspectSample(entry).catalog.exports.flatMap((item) => item.properties);
	expect(properties.map((prop) => [prop.name, prop.description.trim()]).toSorted()).toEqual([
		["label", "Names the choice."],
		["name", sentence],
	]);
});

it("leaves native props out of the combinations, and keeps those of the component", () => {
	const react = join(dist, "node_modules", "@types", "react");
	mkdirSync(react, { recursive: true });
	writeFileSync(
		join(react, "index.d.ts"),
		`export type KeyboardEventHandler<T> = (event: T) => void;
		export type ReactEventHandler<T> = (event: T) => void;
		export type MouseEventHandler<T> = (event: T) => void;
		export interface Native {
			id?: string;
			onClick?: MouseEventHandler<string>;
			onKeyDown?: KeyboardEventHandler<string>;
			onReset?: ReactEventHandler<string>;
			size?: number;
			title?: string;
		}`,
	);
	writeFileSync(entry, `export { default as Picker } from './picker.js';`);
	writeFileSync(
		join(dist, "picker.d.ts"),
		`
			import type { Native, ReactEventHandler } from "./node_modules/@types/react/index.js";
			type Props =
				| (Omit<Native, "size"> & { multiple: true; onOpen?: ReactEventHandler<string> })
				| (Omit<Native, "title"> & { multiple?: false });
			declare const Picker: (props: Props) => void;
			export default Picker;
		`,
	);
	const [picker] = inspectSample(entry).catalog.exports;
	const variants = picker?.properties.find((prop) => prop.name === "multiple")?.variants;
	expect(variants?.map((variant) => variant.map((prop) => prop.name).toSorted())).toEqual([
		["multiple", "onOpen"],
		["multiple"],
	]);
	expect(Object.keys(variants?.[0]?.[0] ?? {})).toEqual(["name", "optional", "type", "description"]);
});

it("describes what a function takes in a list instead of the methods of the list", () => {
	writeFileSync(
		entry,
		`
			/** Sorts the rows. */
			export declare const sortRows: (rows: readonly { place: number }[]) => void;
			/** Turns any list around. */
			export declare const turn: <Row extends { place: number }>(rows: readonly Row[]) => Row[];
		`,
	);
	const [sortRows, turn] = inspectSample(entry).catalog.exports;
	expect(sortRows?.properties.map(({ name }) => name)).toEqual(["place"]);
	expect(turn?.properties).toEqual([]);
});
