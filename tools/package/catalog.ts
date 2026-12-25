import type { usage } from "./usage.ts";

interface Field {
	name: string;
	optional: boolean;
	type: string;
	description: string;
}

interface Property extends Field {
	native: boolean;
	fields: Field[] | undefined;
	variants: Field[][] | undefined;
}

interface Entry {
	name: string;
	runtime: boolean;
	description: string;
	usage: ReturnType<typeof usage>;
	signature: string | undefined;
	type: string | undefined;
	properties: Property[];
}

// Reuse identical native declarations while preserving omissions and overridden types.
export const catalog = (entries: Entry[]) => {
	const definitions: Field[] = [];
	const ids = new Map<string, number>();
	const reference = (prop: Field) => {
		const key = JSON.stringify(prop);
		const id = ids.get(key) ?? definitions.length;
		if (!ids.has(key)) {
			ids.set(key, id);
			definitions.push(prop);
		}
		return id;
	};
	const exports = entries.map(({ properties, ...entry }) => {
		const inherited = properties.filter((prop) => prop.native);
		const element = inherited.find((prop) => prop.name === "ref")?.type.match(/\b(?:HTML|SVG)\w*Element\b/u)?.[0];
		const native = inherited.map(({ description, name, optional, type }) =>
			reference({
				name,
				optional,
				type: element === undefined ? type : type.replaceAll(element, "$Element"),
				description,
			}),
		);
		const names = new Set(properties.filter((prop) => !prop.native).map((prop) => prop.name));
		// Native props also differ in their type between variants. They say nothing about what goes together. This leaves
		// out media and keyboard events, and the others follow, because one review cannot read the change for all of them.
		const isRelevant = ({ name, type }: Field) =>
			names.has(name) || !/^(?:React|Keyboard)EventHandler</u.test(type);
		const own = properties
			.filter((prop) => !prop.native)
			.map(({ description, fields, name, optional, type, variants }) => ({
				name,
				optional,
				type,
				description,
				fields,
				variants: variants?.map((variant) => variant.filter(isRelevant)),
			}));
		return { ...entry, properties: own, native, element };
	});
	return { schemaVersion: 2, exports, definitions };
};
