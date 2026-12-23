import { expect, it } from "vitest";

import { finder, flat, isGroup, narrow } from "@/shared/options";

const berlin = { label: "Berlin", options: [{ value: "Mitte" }, { value: "Spree" }] };
const hamburg = { label: "Hamburg", disabled: true, options: [{ value: "Altona" }, { value: "Mitte Nord" }] };
const stores = [{ value: "Online" }, berlin, hamburg];

it("matches in the given language, ignoring case, accents and spaces around the text", () => {
	const places = ["Zürich", "ISPARTA", "Frankfurt am Main"];
	const find = (query: string, lang?: string) => places.filter((place) => finder(query, lang)(place));
	expect(find(" zurich ", "de")).toEqual(["Zürich"]);
	expect(find("ısparta", "tr")).toEqual(["ISPARTA"]);
	expect(find("ısparta", "en")).toEqual([]);
	expect(find("am main", "")).toEqual(["Frankfurt am Main"]);
	expect(find("main", "en_US")).toEqual(["Frankfurt am Main"]);
	expect(find("")).toHaveLength(3);
});

it("matches each line of an option on its own", () => {
	const found = finder("an", "en");
	expect([found("Diana"), found("Ulm", "diana@example.com"), found("Ulm", undefined)]).toEqual([true, true, false]);
	expect(finder("maya bennett", "en")("Maya", "Bennett")).toBe(false);
	expect(finder("mainfra", "en_US")("Frankfurt am Main", "FRA")).toBe(false);
});

it("keeps matches under their heading, drops empty groups and disables a disabled group's options", () => {
	expect(narrow(stores, () => true)).toEqual([
		{ value: "Online" },
		berlin,
		{
			...hamburg,
			options: [
				{ value: "Altona", disabled: true },
				{ value: "Mitte Nord", disabled: true },
			],
		},
	]);
	expect(narrow(stores, ({ value }) => value === "Spree")).toEqual([{ ...berlin, options: [{ value: "Spree" }] }]);
	expect(narrow(stores, ({ value }) => value === "Online")).toEqual([{ value: "Online" }]);
});

it("lists options in reading order and tells them from groups", () => {
	expect(flat(stores).map(({ value }) => value)).toEqual(["Online", "Mitte", "Spree", "Altona", "Mitte Nord"]);
	expect(stores.map((entry) => isGroup(entry))).toEqual([false, true, true]);
});
