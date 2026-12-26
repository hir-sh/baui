import type { ComponentProps, ReactElement } from "react";

import catalog from "../api/catalog.json" with { type: "json" };
import type * as Main from "../src";
import type * as Editor from "../src/editor";

/** Control for a function prop: a choice between one sample and leaving the prop out. */
export const choice = (label: string, value: unknown) => ({
	control: "select",
	options: [label, "Left out"],
	mapping: { [label]: value, "Left out": undefined },
});

type Ui = typeof Main & typeof Editor;
type Name = Extract<keyof Ui, Capitalize<string>>;
type Props<N extends Name> = ComponentProps<Ui[N]>;
type Field = (typeof catalog.definitions)[number];

export const translated = <P extends object>(
	story: { args: P; render: (props: P) => ReactElement; argTypes: Record<string, object> },
	copy: Partial<NoInfer<P>> = {},
) => ({
	...story,
	name: "Translated",
	args: { ...story.args, dir: "rtl", lang: "ar", ...copy },
});

const markRef = (element: Element | null) => element?.setAttribute("data-story-ref", "attached");

const control = ({ name, type }: Field) => {
	const values = type.split(" | ").filter((value) => value !== "undefined");
	if (values.every((value) => /^(?:"[^"]*"|\d+)$/u.test(value))) {
		return { control: "select", options: values.map((value) => JSON.parse(value) as unknown) };
	}
	if (/=>|EventHandler|^ReactElement/u.test(type) || ["ref", "key", "dangerouslySetInnerHTML"].includes(name)) {
		return { control: false };
	}
	if (values.length === 1 && (values[0] === "boolean" || values[0] === "number")) {
		return { control: values[0] };
	}
	return { control: /^(?:string|ReactNode)\b/u.test(type) ? "text" : "object" };
};

const category = (name: string) => {
	if (/^on[A-Z]/u.test(name)) {
		return "Events";
	}
	return name.startsWith("aria-") ? "Accessibility" : "Native props";
};

const nativeGroup = (name: string, args: object) => {
	const primary = Object.hasOwn(args, name) || ["disabled", "required", "readOnly", "style"].includes(name);
	return primary ? undefined : category(name);
};

export const example = <N extends Name>(
	name: N,
	args: NoInfer<Props<N>>,
	render: (props: Props<N>) => ReactElement,
	overrides: Partial<Record<keyof Props<N>, object>> = {},
) => {
	const entry = catalog.exports.find((item) => item.name === name);
	if (!entry) {
		throw new Error(`Missing catalog entry: ${name}`);
	}
	const argTypes: Record<string, object> = {};
	const add = (field: Field, group?: string) => {
		const type = field.type.replaceAll("$Element", entry.element ?? "Element");
		const summary = type.length > 120 ? { summary: field.name, detail: type } : { summary: type };
		argTypes[field.name] = {
			...(group !== undefined && field.name === "children" ? { control: false } : control(field)),
			description: field.description,
			table: { type: summary, category: group },
		};
	};
	for (const field of entry.properties) {
		add(field);
	}
	for (const index of entry.native) {
		const field = catalog.definitions[index];
		if (!field) {
			throw new Error(`Unknown native prop: ${String(index)}`);
		}
		add(field, nativeGroup(field.name, args));
	}
	for (const key in overrides) {
		argTypes[key] = { ...argTypes[key], ...overrides[key] };
	}
	const preview = (props: Props<N>) => {
		if (props.className !== "story-probe") {
			return render(props);
		}
		return render({
			...props,
			ref: markRef,
			"data-consumer": "native",
			style: { ...props.style, "--consumer-probe": "forwarded" },
		});
	};
	return { name, args, render: preview, argTypes };
};
