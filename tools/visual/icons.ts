// Runs in the preview. Axe's text rule does not cover strokes or CSS masks.
export const checkIcons = (root: Element) => {
	const context = document.createElement("canvas").getContext("2d");
	if (!context) {
		throw new Error("Cannot measure icon colors");
	}
	const luminance = (...layers: string[]) => {
		context.clearRect(0, 0, 1, 1);
		for (const color of layers) {
			context.fillStyle = color;
			context.fillRect(0, 0, 1, 1);
		}
		const pixel = context.getImageData(0, 0, 1, 1).data;
		if (pixel[3] !== 255) {
			return undefined;
		}
		const linear = (value = 0) => {
			const c = value / 255;
			return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
		};
		return 0.2126 * linear(pixel[0]) + 0.7152 * linear(pixel[1]) + 0.0722 * linear(pixel[2]);
	};
	const surface = (node: Element | null): string | undefined => {
		if (!node) {
			return undefined;
		}
		const { backgroundColor, backgroundImage } = getComputedStyle(node);
		if (backgroundImage !== "none") {
			return undefined;
		}
		return backgroundColor === "rgba(0, 0, 0, 0)" ? surface(node.parentElement) : backgroundColor;
	};
	const issues: string[] = [];
	const manual: string[] = [];
	const measure = (element: Element, color: string) => {
		const base = surface(element) ?? "transparent";
		const label = `Icon contrast: ${element.getAttribute("class") ?? element.localName}`;
		const a = luminance(base, color);
		const b = luminance(base);
		if (a === undefined || b === undefined) {
			manual.push(label);
			return;
		}
		const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
		if (ratio < 3) {
			issues.push(`${label} ${String(ratio)}:1 (${color} on ${base})`);
		}
	};
	const icons = Array.from(root.querySelectorAll("svg.baui-icon"));
	for (const icon of icons.filter((element) => element.checkVisibility())) {
		measure(icon, getComputedStyle(icon).stroke);
	}
	for (const notice of root.querySelectorAll(".baui-notice:not(:empty)")) {
		const marker = getComputedStyle(notice, "::before");
		if (marker.maskImage === "none") {
			issues.push("Missing notice icon");
		}
		measure(notice, marker.backgroundColor);
	}
	return { issues, manual };
};
