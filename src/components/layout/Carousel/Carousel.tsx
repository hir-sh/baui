import { type ComponentPropsWithRef, type CSSProperties, type SyntheticEvent, useCallback, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import { classes } from "@/shared/classes";

import { measure, type Place, travel } from "./place";

type CarouselProps = ComponentPropsWithRef<"section"> & {
	/** Names the group of slides, such as "Needs your attention". */
	"aria-label": string;
	/** Names the button that moves back one slide. Both labels are needed to show the buttons. */
	previousLabel?: string;
	/** Names the button that moves on one slide. Both labels are needed to show the buttons. */
	nextLabel?: string;
	/** Visible position of the whole slides shown, such as (first, last, count) => `${first}–${last} of ${count}`. */
	position?: (first: number, last: number, count: number) => string;
	/** Lets keyboard users focus the row and scroll it with the arrow keys. Set -1 when every slide holds a link or button. */
	tabIndex?: number;
};

// Every key is present, possibly undefined, as the component passes its props on.
type Controls = { [Key in "nextLabel" | "position" | "previousLabel"]: CarouselProps[Key] } & { place: Place };

const chevron = (toward: "end" | "start") => <span aria-hidden="true" className="baui-chevron" data-toward={toward} />;

// Until a hidden page opens, CSS compares the slide count with the slides per row to keep the room.
const counted = (count: number): CSSProperties & Record<"--baui-carousel-count", number> => ({
	"--baui-carousel-count": count,
});

// Without a position or both labels there is nothing to show, so no empty grid item adds a gap.
// aria-disabled keeps focus on a button that reaches the end, where disabled would drop it.
const controls = ({ nextLabel, place, position, previousLabel }: Controls) =>
	position === undefined && (previousLabel === undefined || nextLabel === undefined) ? null : (
		<div className="baui-carousel-controls" data-known={place.known} style={counted(place.count)}>
			{position === undefined ? null : <span>{position(place.first, place.last, place.count)}</span>}
			{previousLabel === undefined || nextLabel === undefined ? null : (
				<>
					<IconButton
						aria-disabled={place.start}
						aria-label={previousLabel}
						onClick={() => {
							travel(place.track, -1);
						}}
					>
						{chevron("start")}
					</IconButton>
					<IconButton
						aria-disabled={place.end}
						aria-label={nextLabel}
						onClick={() => {
							travel(place.track, 1);
						}}
					>
						{chevron("end")}
					</IconButton>
				</>
			)}
		</div>
	);

/**
 * A row of slides that scrolls and snaps, with the next slide peeking in. Pass one li per slide. People swipe,
 * scroll, or focus the row and use the arrow keys. The buttons and the position need scripts and hide while every
 * slide fits.
 *
 * @use A few pictures or cards to browse, where seeing the first ones is enough.
 * @instead Grid when people need to compare or must not miss any.
 * @instead ProductList for ranked articles with prices.
 * @tip Never hide something people need in it. Most only see the first slide.
 */
const Carousel = ({
	children,
	className,
	nextLabel,
	position,
	previousLabel,
	tabIndex = 0,
	...props
}: CarouselProps) => {
	const [place, setPlace] = useState<Place>();
	// Measure on mount and when slides come or go, such as after loading.
	const watch = useCallback((node: HTMLUListElement) => {
		const update = () => {
			setPlace(measure(node));
		};
		update();
		const observer = new MutationObserver(update);
		observer.observe(node, { childList: true });
		return () => {
			observer.disconnect();
		};
	}, []);
	// A resize can change what fits without a scroll, so measure again when a pointer reaches the row.
	// Keyboard focus that moves into a slide scrolls the row, which measures too. A row that was hidden
	// has no size on mount. Its CSS animation starts whenever it appears.
	const update = (event: SyntheticEvent<HTMLUListElement>) => {
		setPlace(measure(event.currentTarget));
	};
	const fits = place === undefined || (place.start && place.end);
	return (
		<section {...props} className={classes("baui-carousel", className)}>
			<ul
				ref={watch}
				aria-label={props["aria-label"]}
				className="baui-carousel-track"
				tabIndex={tabIndex}
				onAnimationStart={update}
				onPointerEnter={update}
				onScroll={update}
			>
				{children}
			</ul>
			{fits ? null : controls({ nextLabel, place, position, previousLabel })}
		</section>
	);
};

export default Carousel;
