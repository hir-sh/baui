// Runs in the preview, so these functions must not use imports or outer names.

// Names a node like labels.ts does: "input.baui-input in div.baui-suggest".
export const readLabel = (node: Element) => {
	const name = (element: Element) =>
		[element.localName, ...[...element.classList].filter((item) => item.startsWith("baui-")).slice(0, 1)].join(".");
	const parent = node.parentElement?.closest("[class*='baui-']");
	return parent ? `${name(node)} in ${name(parent)}` : name(node);
};

// What draws a trigger's chevron: an svg, or a pseudo-element with a mask, an image, a border or a glyph.
export const readChevron = (node: Element) => {
	const length = (value: string) => Number.parseFloat(value) || 0;
	const size = (width: number, height: number) =>
		`${String(Math.round(width * 2) / 2)}x${String(Math.round(height * 2) / 2)}`;
	// A short stable name for a long image, so two members compare without printing it.
	const hash = (text: string) =>
		Array.from({ length: text.length }, (_, index) => text.charCodeAt(index))
			.reduce((sum, code) => (sum * 31 + code) % 2 ** 31, 7)
			.toString(36);
	const paint = (style: CSSStyleDeclaration) => {
		if (style.maskImage !== "none") {
			return `mask ${hash(style.maskImage)}`;
		}
		if (style.backgroundImage !== "none") {
			return `image ${hash(style.backgroundImage)}`;
		}
		return length(style.borderRightWidth) > 0 ? `border ${style.borderRightWidth}` : `glyph ${style.content}`;
	};
	const drawn = (element: Element, pseudo: string) => {
		const style = getComputedStyle(element, pseudo);
		// A strip that only extends the hover area paints nothing.
		const clear = paint(style) === 'glyph ""' && /^rgba\(.*, 0\)$/u.test(style.backgroundColor);
		const empty = ["none", "normal"].includes(style.content) || style.display === "none" || clear;
		return empty ? undefined : `${paint(style)} ${size(length(style.width), length(style.height))}`;
	};
	// A chevron has a corner. A drawing without height or width is a straight line, like a sample in a legend.
	const straight = (element: Element) => {
		const box = element instanceof SVGSVGElement ? element.getBBox() : undefined;
		return box?.height === 0 || box?.width === 0;
	};
	const owner = node.closest(".baui-picker, .baui-input-group, .baui-suggest") ?? node;
	// The last svg or masked element, like a picker's chevron after its label.
	const icon = [...owner.querySelectorAll("svg, :not(svg *)")]
		.filter((element) => element.matches("svg") || getComputedStyle(element).maskImage !== "none")
		.filter((element) => element.checkVisibility() && element.getBoundingClientRect().width > 1)
		.findLast((element) => !element.closest("option") && !straight(element));
	const shapeOf = (element: Element) => {
		const box = element.getBoundingClientRect();
		const paths = [...element.querySelectorAll("path")].map((path) => path.getAttribute("d"));
		const shape = element.matches("svg") ? `svg ${paths.join(" ")}` : paint(getComputedStyle(element));
		return `${shape} ${size(box.width, box.height)}`;
	};
	// A select draws its own, a summary that is still a list item shows the browser's triangle.
	const native = () => (node.matches("select") ? drawn(node, "::picker-icon") : undefined);
	const marker = () =>
		node.matches("summary") && getComputedStyle(node).display === "list-item" ? "native marker" : "none";
	const pseudos = [
		drawn(owner, "::after"),
		drawn(owner, "::before"),
		drawn(node, "::after"),
		drawn(node, "::before"),
	];
	return native() ?? (icon && shapeOf(icon)) ?? pseudos.find((pseudo) => pseudo !== undefined) ?? marker();
};

// The visible lines of text under a node. Text that its box cuts off or hides, such as words for screen
// readers, does not count.
export const readLines = (node: Element) => {
	const lines: { top: number; bottom: number; left: number; right: number }[] = [];
	const clip = (line: DOMRect, from: Element | null) => {
		let { bottom, left, right, top } = line;
		for (let box = from; box !== null && node.contains(box); box = box.parentElement) {
			if (getComputedStyle(box).overflow !== "visible") {
				const edge = box.getBoundingClientRect();
				[top, bottom] = [Math.max(top, edge.top), Math.min(bottom, edge.bottom)];
				[left, right] = [Math.max(left, edge.left), Math.min(right, edge.right)];
			}
		}
		return { bottom, left, right, top };
	};
	const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
	for (let text = walker.nextNode(); text !== null; text = walker.nextNode()) {
		const range = document.createRange();
		range.selectNodeContents(text);
		const owner = text.parentElement;
		const shown = [...range.getClientRects()].map((line) => clip(line, owner));
		lines.push(...shown.filter(({ bottom, left, right, top }) => right - left > 1 && bottom - top > 1));
	}
	return lines;
};

// Radius, height, padding and where the text sits. Form controls draw their text inside, so the
// padding and border above and below set where it sits. lines comes from readLines.
export const readMetrics = (node: Element, lines: { top: number; bottom: number }[]) => {
	const length = (value: string) => Number.parseFloat(value) || 0;
	const style = getComputedStyle(node);
	const rect = node.getBoundingClientRect();
	const read = (part: string) =>
		["top", "right", "bottom", "left"].map((side) => length(style.getPropertyValue(part.replace("*", side))));
	const padding = read("padding-*");
	const [above, , below] = read("padding-*").map((value, index) => value + (read("border-*-width")[index] ?? 0));
	const edges = [above ?? 0, below ?? 0] as const;
	const text = Math.min(...lines.map(({ top }) => top)) + Math.max(...lines.map(({ bottom }) => bottom));
	const radius = length(style.borderTopLeftRadius);
	// A select draws its label where scripts cannot read it, so its height tells whether it wraps.
	const leading = length(style.lineHeight) || length(style.fontSize) * 1.25;
	const wraps = () =>
		lines.length > 0
			? new Set(lines.map(({ top }) => Math.round(top))).size > 1
			: rect.height - edges[0] - edges[1] > leading * 2 - 1;
	return {
		radius: radius >= Math.min(rect.width, rect.height) / 2 - 0.5 ? -1 : radius,
		height: rect.height,
		single: node.matches("input") || (!node.matches("textarea") && !wraps()),
		padding,
		centering: (lines.length > 0 ? text - rect.top - rect.bottom : edges[0] - edges[1]) / 2,
	};
};

// An input centers its line of text. Half of what its height adds to the line, padding and border is room above the
// text, and half is room below.
export const readSpare = (node: Element) => {
	const style = getComputedStyle(node);
	const length = (part: string) => Number.parseFloat(style.getPropertyValue(part)) || 0;
	// A taller line than the text around it has moves nothing, so it takes no room away.
	const around = getComputedStyle(node.parentElement ?? node);
	const usual = (Number.parseFloat(around.lineHeight) / Number.parseFloat(around.fontSize)) * length("font-size");
	const line = node.matches("input") ? Math.min(length("line-height"), usual || Infinity) : 0;
	const parts = ["padding-top", "padding-bottom", "border-top-width", "border-bottom-width"].map(length);
	const free = node.getBoundingClientRect().height - parts.reduce((sum, part) => sum + part, line);
	return line > 0 ? free / 2 : 0;
};

// The visible outlines of an element: its outline, a visible border and spread box-shadows. The frame around a reply
// field and its buttons draws them for the field.
export const readRings = (node: Element) => {
	const style = getComputedStyle(node.closest("textarea")?.closest(".baui-chat-composer-field") ?? node);
	const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
	const length = (value: string) => Number.parseFloat(value) || 0;
	// A color as rgba, or "" when it is transparent.
	const paint = (color: string) => {
		if (!context) {
			return "";
		}
		context.clearRect(0, 0, 1, 1);
		context.fillStyle = color;
		context.fillRect(0, 0, 1, 1);
		const data = [...context.getImageData(0, 0, 1, 1).data];
		return data[3] === 0 ? "" : `rgba(${data.join(", ")})`;
	};
	const outline = () => {
		const color = style.outlineStyle === "none" ? "" : paint(style.outlineColor);
		const width = length(style.outlineWidth);
		return color === "" || width === 0
			? []
			: [{ kind: "outline", width, color, offset: length(style.outlineOffset) }];
	};
	const border = () => {
		const read = (side: string, part: string) => style.getPropertyValue(`border-${side}-${part}`);
		const shown = ["top", "right", "bottom", "left"].map((side) => ({
			width: read(side, "style") === "none" ? 0 : length(read(side, "width")),
			color: paint(read(side, "color")),
		}));
		const side = shown.find(({ color, width }) => width > 0 && color !== "");
		return side ? [{ kind: "border", ...side, offset: 0 }] : [];
	};
	const colorOf = (layer: string) =>
		/^\s*((?:rgba?|color|oklch|oklab|lab|lch|hsla?)\([^)]*\)|[a-z]+)/u.exec(layer)?.[1] ?? "";
	// A spread shadow with no offset or blur draws a ring.
	const shadow = (layer: string) => {
		const color = colorOf(layer);
		const numbers = (layer.replace(color, "").match(/-?[\d.]+px/gu) ?? []).map(length);
		const spread = numbers[3] ?? 0;
		const flat = numbers.slice(0, 3).every((value) => value === 0);
		const kind = layer.includes("inset") ? "inset shadow" : "shadow";
		const ring = { kind, width: Math.abs(spread), color: paint(color), offset: 0 };
		return flat && spread !== 0 && ring.color !== "" ? [ring] : [];
	};
	const shadows = style.boxShadow === "none" ? [] : style.boxShadow.split(/,(?![^(]*\))/u);
	return [...outline(), ...border(), ...shadows.flatMap(shadow)];
};

// The error color as readRings reports it.
export const readError = (node: Element) => {
	const probe = document.createElement("span");
	probe.style.color = "var(--baui-red)";
	(node.parentElement ?? document.body).append(probe);
	const color = getComputedStyle(probe).color;
	probe.remove();
	const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
	if (!context) {
		return color;
	}
	context.fillStyle = color;
	context.fillRect(0, 0, 1, 1);
	return `rgba(${[...context.getImageData(0, 0, 1, 1).data].join(", ")})`;
};

// The box an element's content fills: its text lines and parts from readLines and readParts, and
// glyphs it draws before or after them. whole includes the clear space around a chevron's strokes.
export const readContent = (
	node: Element,
	parts: { top: number; bottom: number; left: number; right: number; clear?: number }[],
) => {
	const boxes = parts.filter((box) => box.right - box.left > 1 && box.bottom - box.top > 1);
	const rtl = getComputedStyle(node).direction === "rtl";
	const context = document.createElement("canvas").getContext("2d");
	const measure = (text: string, font: string) => {
		if (!context) {
			return 0;
		}
		context.font = font;
		return context.measureText(text).width;
	};
	// A glyph in the flow, like a sort arrow, widens the content on its side.
	const glyph = (pseudo: string) => {
		const style = getComputedStyle(node, pseudo);
		const text = /^"(.+)"/u.exec(style.content)?.[1] ?? "";
		const flowing = text !== "" && style.display !== "none" && ["static", "relative"].includes(style.position);
		return flowing ? Number.parseFloat(style.width) || measure(text, style.font) : 0;
	};
	const [before, after] = rtl ? [glyph("::after"), glyph("::before")] : [glyph("::before"), glyph("::after")];
	const { bottom, left, right, top } = node.getBoundingClientRect();
	const style = getComputedStyle(node);
	// Padding and border on each side.
	const room = (side: string) =>
		(Number.parseFloat(style.getPropertyValue(`padding-${side}`)) || 0) +
		(Number.parseFloat(style.getPropertyValue(`border-${side}-width`)) || 0);
	const extent = (strokes: boolean) => {
		const clear = (box: { clear?: number }) => (strokes ? (box.clear ?? 0) : 0);
		return {
			bottom: Math.max(...boxes.map((box) => box.bottom)),
			left: Math.min(...boxes.map((box) => box.left + clear(box))) - before,
			right: Math.max(...boxes.map((box) => box.right - clear(box))) + after,
			top: Math.min(...boxes.map((box) => box.top)),
		};
	};
	return boxes.length === 0
		? undefined
		: {
				box: { bottom, left, right, top },
				room: { bottom: room("bottom"), left: room("left"), right: room("right"), top: room("top") },
				fromTop: style.display === "table-cell" && style.verticalAlign === "top",
				content: extent(true),
				whole: extent(false),
			};
};
