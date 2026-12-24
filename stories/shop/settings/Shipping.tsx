import * as Ui from "../../../src";
import { countries } from "../data/customers";
import { Card } from "../parts";
import { useText } from "../text";

export const Shipping = () => {
	const { of, plural, price, say } = useText();
	const rows = [
		{ country: countries.gb, days: 2, small: 6, large: 0 },
		{ country: countries.ie, days: 4, small: 9, large: 15 },
		{ country: countries.de, days: 5, small: 12, large: 29 },
		{ country: countries.nl, days: 5, small: 12, large: 29 },
		{ country: countries.fr, days: 5, small: 12, large: 34 },
	];
	return (
		<Card id="shipping" title={say("Shipping prices", "أسعار الشحن")}>
			<Ui.DataTable aria-labelledby="shipping-title">
				<thead>
					<tr>
						<th scope="col">{say("Country", "البلد")}</th>
						<th data-align="end" scope="col">
							{say("Small parcel", "طرد صغير")}
						</th>
						<th data-align="end" scope="col">
							{say("Furniture", "أثاث")}
						</th>
					</tr>
				</thead>
				<tbody>
					{rows.map(({ country, days, large, small }) => (
						<tr key={country[0]}>
							<th scope="row">
								<Ui.Stack gap="none">
									{of(country)}
									<Ui.Text size="md" tone="muted">
										{plural(
											days,
											{ one: "# day", other: "# days" },
											{ one: "يوم واحد", two: "يومان", few: "# أيام", other: "# يومًا" },
										)}
									</Ui.Text>
								</Ui.Stack>
							</th>
							<td data-align="end">{price(small)}</td>
							<td data-align="end">{large ? price(large) : say("Free", "مجاني")}</td>
						</tr>
					))}
				</tbody>
			</Ui.DataTable>
		</Card>
	);
};
