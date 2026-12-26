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
	const props = await target.evaluate((node) => {
		// Chromium lays out a date field by its own language, and a code reads from left to right in every one.
		const box = node.matches("input[type=date], .baui-code-field > input") ? (node.parentElement ?? node) : node;
		// A RichText looks like its frame, and its form value is the native field inside, which has the ref and the props.
		const field = node.matches(".baui-rich-text") ? node.querySelector(":scope > textarea") : node;
		return {
			ref: field?.hasAttribute("data-story-ref") === true,
			native: field?.getAttribute("data-consumer") === "native",
			style: node.style.getPropertyValue("--consumer-probe") === "forwarded",
			language: node.closest("[lang]")?.getAttribute("lang"),
			direction: getComputedStyle(box).direction,
		};
	});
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
