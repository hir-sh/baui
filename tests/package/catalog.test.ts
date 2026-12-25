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
			},
		}),
	]);
});

it("names the component whose notes miss their first line", () => {
	writeFileSync(entry, `export { default as Player } from './player.js';`);
	writeFileSync(
		join(dist, "player.d.ts"),
		`/** @tip Keep it short. */ declare const Player: () => void; export default Player;`,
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

it("leaves media and keyboard events out of the combinations, and keeps the comment of the component", () => {
	const react = join(dist, "node_modules", "@types", "react");
	mkdirSync(react, { recursive: true });
	writeFileSync(
		join(react, "index.d.ts"),
		`export type ReactEventHandler<T> = (event: T) => void;
		export interface Native {
			/** Defines a string value that labels the current element. */
			label?: string;
			onLoad?: ReactEventHandler<string>;
			size?: number;
			title?: string;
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
			}
			type Props =
				| (Omit<Native, "size"> & Own & { multiple: true; icon?: never })
				| (Omit<Native, "title"> & Own & { multiple?: false; icon: string });
			declare const Picker: (props: Props) => void;
			export default Picker;
		`,
	);
	const properties = inspectSample(entry).catalog.exports.flatMap((item) => item.properties);
	expect(properties.find((prop) => prop.name === "label")?.description).toBe("Names the choice.");
	const variants = properties.find((prop) => prop.name === "multiple")?.variants;
	expect(variants).toHaveLength(2);
	const names = variants?.flat().map((prop) => prop.name);
	expect(names).toEqual(expect.arrayContaining(["icon", "label", "multiple"]));
	expect(names).not.toContain("onLoad");
});
