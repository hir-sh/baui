import { type ComponentPropsWithRef, type ReactElement, useState } from "react";

import { classes } from "@/shared/classes";
import type { Tone } from "@/shared/tones";

type AvatarProps = ComponentPropsWithRef<"img"> & {
	/** Text alternative that names the person. Use alt="" with name when an adjacent name identifies them. */
	alt: string;
	/** Full name for the initials, shown when the image is missing or fails to load. Defaults to alt. */
	name?: string;
	/** sm is 24 px, md 32 px, lg 40 px and xl 48 px. */
	size?: "sm" | "md" | "lg" | "xl";
	/** Tint behind the initials. Defaults to a stable tone picked from the name. */
	tone?: Tone;
};

// Category tones in the order the design rules recommend. Green, amber and red stay for status.
const categories = ["blue", "pink", "peach", "lime", "lavender", "yellow", "sky", "mint"] as const;

// The same category tone for the same name, in any letter case.
const toneFor = (text: string) => {
	let hash = 0;
	for (const character of text.trim().toLocaleLowerCase("en")) {
		hash = (hash * 31 + Number(character.codePointAt(0))) % 2_147_483_647;
	}
	return categories[hash % categories.length];
};

// The first letter of the first and the last word, whole code points included.
const initials = (name: string, lang: string | undefined) => {
	const [, first = "", last = ""] = /(\S)(?:.*\s(\S))?/u.exec(name) ?? [];
	return `${first}${last}`.toLocaleUpperCase(lang);
};

// Screen readers hear the name once, never the letters spelled out.
const naming = (alt: string) =>
	alt === "" ? ({ "aria-hidden": true } as const) : ({ "aria-label": alt, role: "img" } as const);

// An empty source counts as none, so the browser never requests the page itself.
const given = (source: string | undefined) => (source === "" ? undefined : source);

// Attributes that also mean something on the initials: global ones, ARIA and data.
const forwarded = /^(?:aria-|data-)|^(?:dir|hidden|id|lang|style|title)$/u;

/**
 * Portrait, or initials on a tinted circle. The ref, image attributes and events reach the image only while it
 * shows.
 *
 * @use A person or a team, in a list, a conversation or beside a name.
 * @instead IconTile for a thing, a topic or a feature.
 * @instead Product for a picture of an article in a ranked list.
 * @tip Give it an empty `alt` when the name stands next to it.
 * @avoid A logo or an article in it. It cuts every picture to a circle.
 */
const Avatar = ({ alt, className, name = alt, onError, ref, size, src, tone, ...props }: AvatarProps): ReactElement => {
	const [failed, setFailed] = useState<string>();
	const shared = { className: classes("baui-avatar", className), "data-size": size };
	const image = given(src) ?? given(props.srcSet);
	if (image !== undefined && image !== failed) {
		return (
			<img
				{...shared}
				{...props}
				ref={ref}
				alt={alt}
				src={given(src)}
				onError={(event) => {
					setFailed(image);
					onError?.(event);
				}}
			/>
		);
	}
	const attributes = Object.fromEntries(Object.entries(props).filter(([key]) => forwarded.test(key)));
	return (
		<span {...shared} {...attributes} {...naming(alt)} data-tone={tone ?? toneFor(name)}>
			<span aria-hidden="true">{initials(name, props.lang)}</span>
		</span>
	);
};

export default Avatar;
