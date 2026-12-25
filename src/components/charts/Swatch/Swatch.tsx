import { comparisonClass, isComparison, type NamedSeries } from "@/shared/charts/series";

interface SwatchProps {
	bars: boolean;
	entry: NamedSeries;
}

/** A piece of the line or the bar of a series, for the legend and the readout. */
const Swatch = ({ bars, entry }: SwatchProps) =>
	bars ? (
		<span
			aria-hidden="true"
			className="baui-chart-swatch baui-chart-fill"
			data-comparison={isComparison(entry)}
			data-tone={entry.tone}
		/>
	) : (
		<svg aria-hidden="true" className="baui-chart-swatch" viewBox="0 0 20 4">
			<path className={comparisonClass(entry) ?? "baui-chart-line"} d="M1.5 2H18.5" data-tone={entry.tone} />
		</svg>
	);

export default Swatch;
