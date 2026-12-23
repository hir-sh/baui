import Link from "@/components/actions/Link";
import type { FormatAmount } from "@/shared/series";
import type { ChartProps, Plot } from "@/types/chart";

type ValuesProps = Pick<ChartProps, "caption" | "columnLabel" | "detailsLabel"> &
	Pick<Plot, "labels" | "series"> & {
		detailsHref: string | undefined;
		format: FormatAmount;
	};

const Values = ({ caption, columnLabel, detailsHref = "", detailsLabel, format, labels, series }: ValuesProps) => {
	if (detailsHref !== "") {
		return (
			<Link className="baui-chart-details" href={detailsHref} variant="primary">
				{detailsLabel}
			</Link>
		);
	}
	return (
		<details>
			<summary>
				{detailsLabel}
				<span aria-hidden="true" className="baui-chevron" />
			</summary>
			<table>
				<caption className="baui-sr">{caption}</caption>
				<thead>
					<tr>
						<th scope="col">{columnLabel}</th>
						{series.map(({ key, name }) => (
							<th key={key} scope="col">
								{name}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{labels.map((label, index) => (
						<tr key={label}>
							<th scope="row">{label}</th>
							{series.map(({ amounts, key }) => (
								<td key={key}>{format(amounts[index])}</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		</details>
	);
};

export default Values;
