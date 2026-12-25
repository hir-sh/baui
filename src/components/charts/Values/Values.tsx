import Link from "@/components/actions/Link";
import DataTable from "@/components/data/DataTable";
import type { FormatAmount } from "@/shared/charts/series";
import type { ChartProps, Plot } from "@/types/chart";

type ValuesProps = Pick<ChartProps, "caption" | "columnLabel" | "detailsLabel"> &
	Pick<Plot, "labels" | "rows"> & {
		detailsHref?: string | undefined;
		format: FormatAmount;
	};

const Values = ({ caption, columnLabel, detailsHref = "", detailsLabel, format, labels, rows }: ValuesProps) => {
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
			<DataTable>
				<caption className="baui-sr">{caption}</caption>
				<thead>
					<tr>
						<th scope="col">{columnLabel}</th>
						{rows.map(({ key, name }) => (
							<th key={key} data-align="end" scope="col">
								{name}
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{labels.map((label, index) => (
						<tr key={label}>
							<th scope="row">{label}</th>
							{rows.map(({ amounts, key }) => (
								<td key={key} data-align="end">
									{format(amounts[index])}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</DataTable>
		</details>
	);
};

export default Values;
