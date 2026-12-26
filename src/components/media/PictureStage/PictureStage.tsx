import { type ReactElement, type ReactNode, type Ref, useImperativeHandle, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import Picture from "@/components/media/Picture";
import type { Tone } from "@/shared/tones";

import { useRow } from "./useRow";

/** One picture of a Gallery. */
export interface GalleryPicture {
	/** Address of the picture. */
	src: string;
	/** What it shows, for people who do not see it. */
	alt: string;
	/** Address of a small version for the row below. Defaults to src. */
	thumbnail?: string;
}

export interface GalleryLabels {
	/** Name of the button to the picture before, such as "Previous picture". */
	previous: string;
	/** Name of the button to the picture after, such as "Next picture". */
	next: string;
	/** Where people are, such as "2 of 5". */
	position: (current: number, count: number) => string;
}

export interface GalleryLook {
	/** Shape of all pictures: 1:1, 3:4, 4:3 or 16:9. Defaults to landscape. */
	ratio?: "square" | "portrait" | "landscape" | "wide" | undefined;
	/** "cover" fills the frame, "contain" shows all of a picture, such as a product without a background. */
	fit?: "cover" | "contain" | undefined;
	/** Color behind the pictures. */
	tone?: Tone | undefined;
}

/** Moves the stage to a picture. */
export interface Stage {
	show: (index: number, behavior?: ScrollBehavior) => void;
}

type PictureStageProps = GalleryLook & {
	/** What stands over the end of the picture, such as the button that enlarges it. */
	corner?: ReactNode;
	index: number;
	label: string;
	labels: GalleryLabels;
	onIndexChange: (index: number) => void;
	pictures: readonly GalleryPicture[];
	stage: Ref<Stage>;
	/** Always 0. The lint rules take a list for the keyboard only from a prop. */
	tabIndex?: number;
};

type ArrowsProps = Pick<PictureStageProps, "index" | "labels"> & { last: number; step: (by: -1 | 1) => void };

// An arrow with nowhere to go stays in place, so the focus stays on it.
const arrows = ({ index, labels, last, step }: ArrowsProps) => {
	const arrow = (name: string, toward: "end" | "start", by: -1 | 1) => {
		const end = index + by < 0 || index + by > last;
		return (
			<IconButton
				aria-disabled={end || undefined}
				aria-label={name}
				onClick={() => {
					if (!end) {
						step(by);
					}
				}}
			>
				<span aria-hidden="true" className="baui-chevron" data-toward={toward} />
			</IconButton>
		);
	};
	return (
		<div className="baui-stage-steps">
			{arrow(labels.previous, "start", -1)}
			{arrow(labels.next, "end", 1)}
		</div>
	);
};

const slides = (pictures: readonly GalleryPicture[], look: GalleryLook) =>
	pictures.map(({ alt, src }, place) => (
		<li key={src}>
			<Picture {...look} alt={alt} loading={place === 0 ? "eager" : "lazy"} src={src} />
		</li>
	));

/** The pictures of a Gallery in one row that snaps, one at a time. People swipe, scroll, press the arrows or use the keys. */
const PictureStage = ({
	corner,
	fit,
	index,
	label,
	labels,
	onIndexChange,
	pictures,
	ratio,
	stage,
	tabIndex = 0,
	tone,
}: PictureStageProps): ReactElement => {
	const [row, setRow] = useState<HTMLUListElement | null>(null);
	const last = pictures.length - 1;
	const { moving, scrollTo, step } = useRow(row, index);
	useImperativeHandle(stage, () => ({ show: scrollTo }), [scrollTo]);
	return (
		<div className="baui-stage">
			<ul
				ref={setRow}
				aria-label={label}
				// The row scrolls with the arrow keys, also in browsers that skip scrollers.
				tabIndex={tabIndex}
				onScroll={({ currentTarget: { clientWidth, scrollLeft } }) => {
					moving();
					// Offsets are negative in right-to-left rows, and a hidden row has no width.
					const next = Math.round(Math.abs(scrollLeft) / Math.max(clientWidth, 1));
					if (next !== index) {
						onIndexChange(next);
					}
				}}
			>
				{slides(pictures, { fit, ratio, tone })}
			</ul>
			{corner}
			{last > 0 && (
				<>
					{arrows({ index, labels, last, step })}
					<span aria-live="polite" className="baui-stage-position">
						{labels.position(index + 1, pictures.length)}
					</span>
				</>
			)}
		</div>
	);
};

export default PictureStage;
