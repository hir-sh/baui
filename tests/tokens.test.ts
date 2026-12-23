import { readFileSync } from "node:fs";

import { type AtRule, parse } from "postcss";
import { expect, it } from "vitest";

import { tones as toneNames } from "../src/shared/tones.ts";
import { tokens } from "../src/tokens/index.ts";
import { publicTokenNames, tokenNames } from "../tools/styles.ts";

it("exposes a live reference for every CSS token, including responsive overrides", () => {
	expect(tokens).toEqual(Object.fromEntries(publicTokenNames().map((name) => [name, `var(${name})`])));
});

it("keeps the internal variables known to the checks but out of the public tokens", () => {
	const publicNames = new Set(publicTokenNames());
	const internal = tokenNames().filter((name) => !publicNames.has(name));
	expect(internal).toContain("--baui-enter");
	expect(internal.filter((name) => name in tokens)).toEqual([]);
});

type Pair = readonly [light: string, dark: string];

const channel = (hex: string) => {
	const value = Number.parseInt(hex, 16) / 255;
	return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};
const luminance = (color: string) => {
	const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => channel(color.slice(start, start + 2)));
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (one: string, other: string) => {
	const [high = 0, low = 0] = [luminance(one), luminance(other)].sort((a, b) => b - a);
	return (high + 0.05) / (low + 0.05);
};
const pair = (value: string): Pair => {
	const [, light = value, dark = value] = /^light-dark\((#[\da-f]{6}), (#[\da-f]{6})\)$/u.exec(value) ?? [];
	return [light, dark];
};
const rules = (path: string) => {
	const found = new Map<string, Map<string, string>>();
	parse(readFileSync(path, "utf8")).walkDecls((decl) => {
		if (decl.parent?.type !== "rule" || decl.parent.parent?.type !== "root") {
			return;
		}
		const { selector } = decl.parent;
		found.set(selector, (found.get(selector) ?? new Map<string, string>()).set(decl.prop, decl.value));
	});
	return found;
};
// Theme colors sit in one rule on every element that sets color-scheme, the other tokens on :root.
const [colorScope = "", colors] =
	[...rules("src/tokens/theme.css")].find(([, values]) => values.has("--baui-panel")) ?? [];
// Tones reference status and tint tokens, so measure the values those tokens hold.
const shared = new Map([
	...(rules("src/tokens/theme.css").get(":root") ?? []),
	...(colors ?? []),
	...(rules("src/tokens/records.css").get(":root") ?? []),
	...(rules("src/tokens/internal.css").get(colorScope) ?? []),
]);
const resolve = (value: string): string => {
	const [, name] = /^var\((--[\w-]+)\)$/u.exec(value) ?? [];
	return name === undefined ? value : resolve(shared.get(name) ?? "");
};
const declarations = (path: string) =>
	new Map(
		[...rules(path)].map(([selector, values]) => [
			selector,
			new Map([...values].map(([prop, value]): [string, Pair] => [prop, pair(resolve(value))])),
		]),
	);

it("keeps text on every tone readable and its marks visible in both themes", () => {
	const theme = declarations("src/tokens/theme.css").get(colorScope);
	const tones = declarations("src/tokens/tones.css");
	const panel = theme?.get("--baui-panel");
	const mute = theme?.get("--baui-mute");
	const failures: string[] = [];
	const check = (name: string, foreground: Pair | undefined, background: Pair | undefined, minimum: number) => {
		for (const scheme of [0, 1] as const) {
			const ratio = contrast(foreground?.[scheme] ?? "", background?.[scheme] ?? "");
			if (!(ratio >= minimum)) {
				failures.push(`${name} ${scheme === 0 ? "light" : "dark"}: ${ratio.toFixed(2)}`);
			}
		}
	};
	const named = [...tones].filter(([selector]) => selector.includes("data-tone"));
	for (const [selector, roles] of named) {
		const surface = roles.get("--baui-tone-surface");
		check(`${selector} ink on surface`, roles.get("--baui-tone-ink"), surface, 4.5);
		check(`${selector} ink on panel`, roles.get("--baui-tone-ink"), panel, 4.5);
		check(`${selector} muted text on surface`, mute, surface, 4.5);
		check(`${selector} solid on surface`, roles.get("--baui-tone-solid"), surface, 3);
		check(`${selector} solid on panel`, roles.get("--baui-tone-solid"), panel, 3);
	}
	check("danger button", theme?.get("--baui-inverse"), pair(resolve("var(--baui-solid-red)")), 4.5);
	const roles = [...tones.values()].find((values) => values.has("--baui-accent"));
	const accent = (name: string) => roles?.get(`--baui-accent${name}`);
	for (const fill of ["", "-hover", "-pressed"]) {
		check(`--baui-accent${fill} under its text`, accent("-ink"), accent(fill), 4.5);
	}
	check("accent on panel", accent(""), panel, 3);
	check("error ring on accent", accent("-red"), accent(""), 3);
	const covered = named.flatMap(([selector]) =>
		[...selector.matchAll(/data-tone="([a-z]+)"/gu)].map((match) => match[1]),
	);
	const aliases = ["info", "success", "warning", "danger", "error"];
	expect(covered.toSorted()).toEqual([...toneNames, ...aliases].toSorted());
	expect(failures).toEqual([]);
});

// The elements in a :where() list. Commas inside :is() stay with their element.
const scopes = (selector: string) => selector.replace(/^:where\((.*)\)$/u, "$1").split(/,\s*(?![^()]*\))/u);

it("declares the accent on every theme element and replaces it there in forced colors", () => {
	const accent = { forced: [] as string[], plain: [] as string[] };
	parse(readFileSync("src/tokens/tones.css", "utf8")).walkDecls("--baui-accent", (decl) => {
		if (decl.parent?.type !== "rule") {
			return;
		}
		const media = decl.parent.parent;
		const forced = media?.type === "atrule" && (media as AtRule).params.includes("forced-colors");
		accent[forced ? "forced" : "plain"].push(...scopes(decl.parent.selector));
	});
	expect(scopes(colorScope)).toContain(".baui");
	expect(accent.plain).toEqual(scopes(colorScope));
	expect(accent.forced).toEqual(expect.arrayContaining(accent.plain));
});

it("starts the error colors of hero panels again wherever the theme colors start again", () => {
	const reset = [...rules("src/components/layout/Panel/Panel.css")].find(
		([selector, values]) => selector.startsWith(":where(") && values.has("--baui-error-ring"),
	);
	// Fields and choices with their own theme are left out. The selector takes several lines.
	const found = scopes((reset?.[0] ?? "").replaceAll(/\n\t*/gu, "")).map((scope) =>
		scope.replace(/:not\(.*\)$/u, ""),
	);
	expect(found).toEqual(scopes(colorScope).filter((scope) => scope !== ":root"));
});
