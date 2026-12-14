import type { Locator, Page } from "@playwright/test";

const translationScope = (target: Locator, name: string) => {
	if (name === "Skeleton") {
		return target.locator("../..");
	}
	return name === "Divider" ? target.locator("..") : target;
};

const checkTranslation = async (target: Locator, name: string) => {
	if (name === "Icon") {
		return;
	}
	// Decorative separators and placeholders have copy only in the surrounding task.
	const scope = translationScope(target, name);
	const text = await scope.evaluate((node) =>
		[
			node instanceof HTMLElement ? node.innerText : "",
			node.getAttribute("placeholder"),
			node.getAttribute("alt"),
			node.getAttribute("aria-label"),
		].join(" "),
	);
	const copy = `${text} ${await scope.ariaSnapshot()}`;
	if (!/\p{Script=Arabic}{3}/u.test(copy)) {
		throw new Error(`${name}: add real translated content or an accessible label`);
	}
};

export const checkConsumer = async (page: Page, name: string, rtl: boolean) => {
	const target = page.locator("#storybook-root .story-probe").first();
	const props = await target.evaluate((node) => ({
		ref: node.hasAttribute("data-story-ref"),
		native: node.getAttribute("data-consumer") === "native",
		style: node.style.getPropertyValue("--consumer-probe") === "forwarded",
		language: node.closest("[lang]")?.getAttribute("lang"),
		direction: getComputedStyle(node).direction,
	}));
	if (![props.ref, props.native, props.style].every(Boolean)) {
		throw new Error(`${name}: consumer props failed: ${JSON.stringify(props)}`);
	}
	if (!rtl) {
		return;
	}
	if (!/^ar(?:-|$)/u.test(props.language ?? "") || props.direction !== "rtl") {
		throw new Error(`${name}: expected Arabic RTL: ${JSON.stringify(props)}`);
	}
	await checkTranslation(target, name);
};
