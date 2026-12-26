import {
	type ComponentProps,
	type ComponentPropsWithRef,
	type ReactElement,
	type Ref,
	useEffect,
	useState,
} from "react";

import IconButton from "@/components/actions/IconButton";
import Dialog from "@/components/feedback/Dialog";
import Icon from "@/components/foundations/Icon";
import PictureStage, {
	type GalleryLabels,
	type GalleryLook,
	type GalleryPicture,
	type Stage,
} from "@/components/media/PictureStage";
import { classes } from "@/shared/classes";
import { cross } from "@/shared/glyphs";

import { useFollow } from "./useFollow";

type GalleryProps = Omit<ComponentPropsWithRef<"div">, "children"> &
	GalleryLook & {
		/** Names the pictures, such as "Pictures of the oak table". */
		"aria-label": string;
		/** The pictures, the best one first. */
		pictures: readonly GalleryPicture[];
		/** Translated names and texts. Give open and close too, and people can see the pictures in full size. */
		labels: GalleryLabels & {
			/** Name of the button that shows the picture in full size, such as "Enlarge". Needs close too. */
			open?: string;
			/** Name of the button that closes the full size, such as "Close". */
			close?: string;
			/** Name of a small picture in the row below, such as "Show picture 2". Defaults to its alt text. */
			thumbnail?: (current: number) => string;
		};
		/** Leave out the row of small pictures, as in a card of a result list. */
		hideThumbnails?: boolean;
	};

type ThumbnailsProps = Pick<GalleryProps, "fit" | "pictures" | "tone"> & {
	index: number;
	name: ((current: number) => string) | undefined;
	row: Ref<HTMLUListElement>;
	show: (index: number) => void;
};

const thumbnails = ({ fit, index, name, pictures, row, show, tone }: ThumbnailsProps) => (
	<ul ref={row} className="baui-gallery-row">
		{pictures.map(({ alt, src, thumbnail = src }, place) => (
			<li key={src}>
				<button
					aria-current={place === index ? "true" : undefined}
					aria-label={name?.(place + 1) ?? alt}
					data-fit={fit}
					data-tone={tone}
					type="button"
					onClick={() => {
						show(place);
					}}
				>
					<img alt="" loading="lazy" src={thumbnail} />
				</button>
			</li>
		))}
	</ul>
);

const corner = (label: string, path: string, onClick: () => void) => (
	<IconButton aria-label={label} onClick={onClick}>
		<Icon>
			<path d={path} />
		</Icon>
	</IconButton>
);

type FullSizeProps = Pick<ComponentProps<typeof PictureStage>, "index" | "label" | "onIndexChange" | "pictures"> & {
	labels: GalleryProps["labels"];
	/** Runs once the dialog is closed. */
	onClose: () => void;
};

/** The button on the picture and the dialog it opens. The dialog starts at the picture people looked at. */
const useFullSize = ({ onClose, ...stage }: FullSizeProps) => {
	const [open, setOpen] = useState(false);
	const [full, setFull] = useState<Stage | null>(null);
	const { index, label } = stage;
	const [start, setStart] = useState(index);
	useEffect(() => {
		full?.show(start, "instant");
	}, [full, start]);
	const shut = () => {
		setOpen(false);
		onClose();
	};
	const { close, open: openLabel } = stage.labels;
	if (openLabel === undefined || close === undefined) {
		return undefined;
	}
	return (
		<>
			{corner(openLabel, "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7", () => {
				setStart(index);
				setOpen(true);
			})}
			<Dialog aria-label={label} className="baui-gallery-full" open={open} modal onOpenChange={shut}>
				{open && <PictureStage {...stage} corner={corner(close, cross, shut)} fit="contain" stage={setFull} />}
			</Dialog>
		</>
	);
};

/**
 * Several pictures of one thing: a large one to swipe, a row of small ones, and a full size on request. Pass a ref for
 * the outer element.
 *
 * @use Pictures of a product, a home or a place.
 * @instead Picture for a single one.
 * @instead Carousel for cards with text and actions.
 * @tip In a card of a result list leave out the small pictures and the full size.
 * @tip Use `fit="contain"` for cutouts, so no edge of a product is lost.
 * @avoid Text or prices only inside the pictures.
 */
const Gallery = ({
	"aria-label": label,
	className,
	fit,
	hideThumbnails = false,
	labels,
	pictures,
	ratio = "landscape",
	tone,
	...props
}: GalleryProps): ReactElement => {
	const [index, setIndex] = useState(0);
	const [stage, setStage] = useState<Stage | null>(null);
	const row = useFollow(index);
	const shared = { index, label, labels, onIndexChange: setIndex, pictures };
	const fullSize = useFullSize({
		...shared,
		onClose: () => {
			stage?.show(index, "instant");
		},
	});
	return (
		<div {...props} className={classes("baui-gallery", className)}>
			<PictureStage {...{ ...shared, fit, ratio, tone }} corner={fullSize} stage={setStage} />
			{!hideThumbnails &&
				pictures.length > 1 &&
				thumbnails({
					fit,
					index,
					name: labels.thumbnail,
					pictures,
					row,
					show: (place) => {
						stage?.show(place);
					},
					tone,
				})}
		</div>
	);
};

export default Gallery;
