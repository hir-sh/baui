// Raw catalog queries as JSON: list or search exports, read a component, one prop or every native prop.
export const lookup = (catalog, query, property) => {
	const entries = catalog.exports;
	const item = entries.find((entry) => entry.name.toLowerCase() === query?.toLowerCase());
	if (!item) {
		if (property !== undefined) {
			return [];
		}
		const matches = entries.filter((entry) =>
			`${entry.name} ${entry.description} ${entry.usage?.use ?? ""}`
				.toLowerCase()
				.includes(query?.toLowerCase() ?? ""),
		);
		return matches.map(({ description, name, usage }) => ({ name, description, use: usage?.use }));
	}
	const native = item.native
		.map((id) => catalog.definitions[id])
		.map((prop) => ({ ...prop, type: prop.type.replaceAll("$Element", item.element) }));
	const properties = [...item.properties, ...native];
	if (property === "*") {
		return properties;
	}
	if (property !== undefined) {
		return properties.filter((prop) => prop.name === property);
	}
	return {
		name: item.name,
		entry: item.entry,
		description: item.description,
		usage: item.usage,
		element: item.element,
		properties: item.properties,
		nativeProps: native.length,
	};
};

export const missing = (data) => Array.isArray(data) && data.length === 0;
