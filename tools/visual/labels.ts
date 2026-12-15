import type { Locator } from "@playwright/test";

// Runs in the preview, so it must not use imports or outer names. Names nodes under root by index:
// the tag, the first baui- class and the nearest library parent, such as "p.baui-note in div.baui-list".
const readLabels = (root: Element, indexes: readonly number[]) => {
	const nodes = root.querySelectorAll("*");
	const name = (node: Element) =>
		[
			node.localName,
			...Array.from(node.classList)
				.filter((item) => item.startsWith("baui-"))
				.slice(0, 1),
		].join(".");
	return indexes.map((index) => {
		const node = nodes[index] ?? root;
		const parent = node.parentElement?.closest("[class*='baui-']");
		return parent ? `${name(node)} in ${name(parent)}` : name(node);
	});
};

// Swaps the node index of each measurement for its label.
export const labelled = async <Item extends { index: number }>(root: Locator, items: readonly Item[]) => {
	const labels = await root.evaluate(
		readLabels,
		items.map(({ index }) => index),
	);
	return items.map(({ index, ...rest }, at) => ({ ...rest, label: labels[at] ?? String(index) }));
};
