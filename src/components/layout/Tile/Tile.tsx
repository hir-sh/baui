import {
	type ComponentPropsWithRef,
	createElement,
	type MouseEventHandler,
	type ReactElement,
	type ReactNode,
} from "react";

import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { check } from "@/shared/glyphs";
import type { ToneName } from "@/shared/tones";

type TileProps = Omit<ComponentPropsWithRef<"section">, "title"> &
	Pick<ComponentPropsWithRef<"a">, "download" | "rel" | "target"> & {
		/** Stands at the bottom: a Button, or a short line such as "76 sold". Keep it free of controls when the whole tile is a link or a button. */
		children?: ReactNode;
		/** Supporting line under the title. */
		description?: ReactNode;
		/** Makes the whole tile a link, named by all its text. */
		href?: string;
		/** Decorative picture URL. A cutout with a transparent background suits a tint. */
		image?: string;
		/** How the picture takes its place: whole, such as a cutout, or filling it with rounded corners, such as a photo or a cover. Defaults to `contain`. */
		imageFit?: "contain" | "cover";
		/** Beside the text in the lower end corner, or below the text for a large picture in a tall tile. */
		imagePosition?: "beside" | "below";
		/** Level of the title in the page outline. It looks the same on every level. A button holds no heading, so there it does nothing. */
		headingLevel?: 2 | 3 | 4;
		/** Makes the whole tile a button when there is no href. With href it runs too, so a client router can take over the link. */
		onClick?: MouseEventHandler<HTMLElement> | undefined;
		/** Makes the whole tile a toggle button with a round tick, such as for ticking off products to pack. Change it in onClick. A link cannot be pressed, so with href it does nothing. */
		pressed?: boolean;
		/** Tints the tile. Leave it out for a white one. */
		tone?: ToneName;
		/** First line, such as a product or a task. */
		title: ReactNode;
		/** One large number or a few large words under the title, with a Badge if needed. */
		value?: ReactNode;
	};

// A function, so importing the module creates no element.
const tick = (pressed: boolean | undefined) =>
	pressed !== undefined && (
		<span aria-hidden="true" className="baui-tile-tick">
			<Icon>
				<path d={check} />
			</Icon>
		</span>
	);

const picture = (image: string, fit: TileProps["imageFit"]) => (
	<span className="baui-tile-image" data-fit={fit}>
		<img alt="" src={image} />
	</span>
);

type Action = { [Key in "href" | "onClick" | "pressed"]: TileProps[Key] };

const element = ({ href, onClick, pressed }: Action) => {
	if (href !== undefined) {
		return "a";
	}
	return onClick === undefined && pressed === undefined ? "section" : "button";
};

const heading = (title: ReactNode, level: 2 | 3 | 4) => (
	<Heading className="baui-tile-title" level={level} size={2}>
		{title}
	</Heading>
);

// HTML allows no heading in a button.
const plainTitle = (title: ReactNode) => (
	<span className="baui-heading baui-tile-title" data-size="2">
		{title}
	</span>
);

type Details = { [Key in "children" | "description" | "image" | "imageFit" | "value"]: TileProps[Key] };

// The spaces keep the parts of a link's or button's name apart. The grid drops them.
const details = ({ children, description, image, imageFit, value }: Details) => (
	<>
		{" "}
		{filled(value) && <span className="baui-tile-value">{value}</span>}{" "}
		{filled(description) && <span className="baui-tile-description">{description}</span>}{" "}
		{filled(image) && picture(image, imageFit)}
		{filled(children) && <span className="baui-tile-end">{children}</span>}
	</>
);

/**
 * A card with one thing to see or do: a title, a line and a large picture. The whole tile can be a link or a toggle
 * button.
 *
 * @use One thing to see or to do, with a large picture, such as a product, a next step or a feature.
 * @instead Panel for lists, charts and forms.
 * @instead Metric for a number.
 * @instead ListItem when there are many.
 * @tip Tint it to match its picture, and say one thing with one action.
 * @avoid A list, a form or a chart in it. Those belong in a Panel.
 * @avoid A tone on every tile. Leave most of them white.
 */
const Tile = ({
	children,
	className,
	description,
	headingLevel = 2,
	href,
	image,
	imageFit,
	imagePosition = "beside",
	onClick,
	pressed,
	title,
	tone,
	value,
	...props
}: TileProps): ReactElement => {
	const tag = element({ href, onClick, pressed });
	const button = tag === "button";
	// JSX would need a branch for each element.
	return createElement(
		tag,
		{
			...(button && { "aria-pressed": pressed, type: "button" }),
			...props,
			className: classes("baui-panel baui-tile", className),
			"data-image": filled(image) ? imagePosition : undefined,
			"data-tone": tone,
			href,
			onClick,
		},
		button ? plainTitle(title) : heading(title, headingLevel),
		button && tick(pressed),
		details({ children, description, image, imageFit, value }),
	);
};

export default Tile;
