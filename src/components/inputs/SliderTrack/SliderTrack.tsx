import { type ComponentPropsWithRef, type CSSProperties, Fragment, type ReactElement, type ReactNode } from "react";

import { shareOf } from "@/shared/reading";

/** A value worth knowing on the way, with its text below the track. */
export interface SliderMark {
	value: number;
	label: ReactNode;
}

/** The scale of a Slider and a RangeSlider. */
export interface SliderScale {
	/** Lowest value. Defaults to 0. */
	min?: number;
	/** Highest value. Defaults to 100. */
	max?: number;
	/** Distance between two values. Defaults to 1. */
	step?: number;
	/** Text of a value, such as "€450", above the track and for screen readers. Defaults to the bare number. */
	formatValue?: ((value: number) => string) | undefined;
	/** Leave out the value above the track, when the page shows it elsewhere. */
	hideValue?: boolean | undefined;
	/** Values with a text below the track, such as the lowest and the highest one. */
	marks?: readonly SliderMark[] | undefined;
}

type Style = CSSProperties & Record<`--baui-slider-${"at" | "from" | "to"}`, number>;

/** One native range input and where its knob stands, from 0 to 1. */
export interface SliderKnob {
	/** 0 for the lower one of two, 1 for the upper or only one. */
	id: 0 | 1;
	input: ReactElement;
	share: number;
}

type SliderTrackProps = Omit<ComponentPropsWithRef<"span">, "children" | "className" | "style"> &
	Pick<SliderScale, "hideValue" | "marks"> & {
		/** Where the filled part starts and ends, from 0 to 1. */
		filled: readonly [from: number, to: number];
		knobs: readonly SliderKnob[];
		max: number;
		min: number;
		/** What stands between the value and the track. */
		scene?: ReactNode;
		/** The value as text. */
		text: string;
	};

const at = (share: number) => {
	const style: Partial<Style> = { "--baui-slider-at": share };
	return style;
};

/**
 * What a Slider and a RangeSlider have in common. The value and the marks repeat what the inputs tell screen readers, so
 * they are only there to see.
 */
const SliderTrack = ({
	filled: [from, to],
	hideValue,
	knobs,
	marks,
	max,
	min,
	scene,
	text,
	...props
}: SliderTrackProps): ReactElement => {
	const style: Partial<Style> = { "--baui-slider-from": from, "--baui-slider-to": to };
	return (
		<>
			{hideValue !== true && (
				<span aria-hidden="true" className="baui-slider-value">
					{text}
				</span>
			)}
			{scene}
			<span {...props} className="baui-slider-track" style={style}>
				{knobs.map(({ id, input, share }) => (
					// The knob is drawn over the native one, which stays in place for pointers.
					<Fragment key={id}>
						{input}
						<span aria-hidden="true" className="baui-slider-knob" style={at(share)} />
					</Fragment>
				))}
			</span>
			{marks && (
				<span aria-hidden="true" className="baui-slider-marks">
					{marks.map(({ label, value }) => (
						<span key={value} style={at(shareOf({ max, min, value }))}>
							{label}
						</span>
					))}
				</span>
			)}
		</>
	);
};

export default SliderTrack;
