import Link from "@/components/actions/Link";
import type { ChartProps, FormatAmount } from "@/types/chart";

type ValuesProps = Pick<ChartProps, "caption" | "columnLabel" | "data" | "detailsLabel" | "valueLabel"> & {
	comparisonLabel: string | undefined;
	detailsHref: string | undefined;
	format: FormatAmount;
};

const Values = ({
	caption,
	columnLabel,
	comparisonLabel,
	data,
	detailsHref = "",
	detailsLabel,
	format,
	valueLabel,
}: ValuesProps) => {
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
						<th scope="col">{valueLabel}</th>
						{comparisonLabel !== undefined && <th scope="col">{comparisonLabel}</th>}
					</tr>
				</thead>
				<tbody>
					{data.map(({ comparison, label, value }) => (
						<tr key={label}>
							<th scope="row">{label}</th>
							<td>{format(value)}</td>
							{comparisonLabel !== undefined && <td>{format(comparison)}</td>}
						</tr>
					))}
				</tbody>
			</table>
		</details>
	);
};

export default Values;
