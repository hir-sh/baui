// Questions that the rules ask about the elements of a file.

export const own = (file, name) => file.elements.filter((element) => element.component === name);

export const text = (element, prop) => element.props.get(prop)?.text;

export const has = (element, ...props) => element.spread || props.some((prop) => element.props.has(prop));

// Whether a prop is this exact text. A value that code decides is not known here.
export const is = (element, prop, value) => {
	const found = element.props.get(prop);
	return found !== undefined && (found.code ? [`"${value}"`, `'${value}'`, value] : [value]).includes(found.text);
};

export const around = (element) => (element.parent === undefined ? [] : [element.parent, ...around(element.parent)]);

export const inside = (element, ...names) => around(element).some(({ component }) => names.includes(component));

export const direct = (file, parent) =>
	file.elements.filter((element) => element.parent === parent && element.prop === undefined);

// Parts that people open or read on their own. A main step in one of them does not compete with the one of the page.
export const layers = ["Dialog", "Drawer", "EmptyState", "Menu", "Popover", "Tile"];

const root = (element) => around(element).at(-1) ?? element;

// All but the first of these in each view, which is what one piece of JSX draws.
export const repeated = (elements) => [...Map.groupBy(elements, root).values()].flatMap((all) => all.slice(1));
