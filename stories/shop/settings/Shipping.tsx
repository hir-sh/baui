import * as Ui from "../../../src";
import { countries, type Country } from "../data/customers";
import { shipping } from "../data/shipping";
import { Card } from "../parts";
import { useText } from "../text";

const countryNames: readonly Country[] = ["gb", "ie", "de", "nl", "fr"];

export const Shipping = () => {
	const { of, plural, price, say } = useText();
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
					{countryNames.map((country) => {
						const { days, large, small } = shipping[country];
						return (
							<tr key={country}>
								<th scope="row">
									<Ui.Stack gap="none">
										{of(countries[country])}
										<Ui.Text size="md" tone="muted">
											{plural(
												days,
												{ one: "# day", other: "# days" },
												{
													one: "يوم واحد",
													two: "يومان",
													few: "# أيام",
													many: "# يومًا",
													other: "# يوم",
												},
											)}
										</Ui.Text>
									</Ui.Stack>
								</th>
								<td data-align="end">{price(small)}</td>
								<td data-align="end">{large ? price(large) : say("Free", "مجاني")}</td>
							</tr>
						);
					})}
				</tbody>
			</Ui.DataTable>
		</Card>
	);
};
