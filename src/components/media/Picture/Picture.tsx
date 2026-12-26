import { type ComponentPropsWithRef, type ReactElement, type ReactNode, useState } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import type { Tone } from "@/shared/tones";

type PictureProps = Omit<ComponentPropsWithRef<"img">, "children"> & {
	/** What the picture shows, for people who do not see it. It also stands in place of a picture that does not load. Give an empty text when the words beside it say the same. */
	alt: string;
	/** Shape of the frame, so the page keeps its place while the picture loads: 1:1, 3:4, 4:3 or 16:9. Without it the picture keeps its own. */
	ratio?: "square" | "portrait" | "landscape" | "wide" | undefined;
	/** "cover" fills the frame and cuts off what does not fit. "contain" shows all of it, such as a product without a background. */
	fit?: "cover" | "contain" | undefined;
	/** Color of the frame behind a cutout. */
	tone?: Tone | undefined;
	/** A line below the picture, such as who took it or what to look at. */
	caption?: ReactNode;
};

/**
 * A picture in a frame that keeps its place. Props and ref reach the native image, className and style the element around
 * it. It loads once it comes near the view. Give the first picture of a page `loading="eager"`.
 *
 * @use A photo, a product or a screenshot, alone or in a tile.
 * @instead Gallery for several pictures of one thing.
 * @instead Avatar for a person, IconTile for a symbol.
 * @instead ListItem with `media` for a small picture in a row.
 * @tip Give pictures side by side the same `ratio`.
 * @tip Show a cutout with `fit="contain"` on a `tone`.
 * @avoid Text inside the picture. It cannot be translated, read aloud or made larger.
 */
const Picture = ({
	alt,
	caption,
	className,
	fit,
	onError,
	ratio,
	src,
	style,
	tone,
	...props
}: PictureProps): ReactElement => {
	const [failed, setFailed] = useState<string>();
	const missing = src === undefined || src === "" || src === failed;
	const frame = (
		<span className="baui-picture-frame" data-fit={fit} data-ratio={ratio} data-tone={tone}>
			{missing ? (
				<span aria-hidden={alt === "" || undefined} className="baui-picture-missing">
					{alt}
				</span>
			) : (
				<img
					decoding="async"
					loading="lazy"
					{...props}
					alt={alt}
					src={src}
					onError={(event) => {
						setFailed(src);
						onError?.(event);
					}}
				/>
			)}
		</span>
	);
	const root = { className: classes("baui-picture", className), style };
	return filled(caption) ? (
		<figure {...root}>
			{frame}
			<figcaption>{caption}</figcaption>
		</figure>
	) : (
		<span {...root}>{frame}</span>
	);
};

export default Picture;
