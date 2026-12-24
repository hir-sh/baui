import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { useLow } from "../home/Products";
import { icon, StateBadge } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Notifications = () => {
	const { code, of, say, when } = useText();
	const { stateOf, toPack } = useShop();
	const [newest] = toPack;
	const low = useLow();
	return (
		<Ui.Popover
			aria-label={say("Notifications", "الإشعارات")}
			className="shop-popover"
			id="notifications"
			side="top"
		>
			<Ui.Stack>
				<Ui.Heading>{say("What is new", "الجديد")}</Ui.Heading>
				<Ui.List variant="divided">
					{newest && (
						<Ui.ListItem
							description={say(`Order ${code(newest.id)}`, `الطلب ${code(newest.id)}`)}
							href={`#orders/${String(newest.id)}`}
							media={icon("bag")}
							title={of(customerOf(newest.customer).name)}
							trailing={<StateBadge state={stateOf(newest)} />}
						/>
					)}
					{low && (
						<Ui.ListItem
							description={low.text}
							href={`#products/${low.product.id}`}
							media={icon("package")}
							title={of(low.product.name)}
						/>
					)}
					<Ui.ListItem
						description={when(-2)}
						href="#products/table-lamp"
						media={icon("star")}
						title={say("5 stars for the Pleat table lamp", "٥ نجوم لمصباح بليت")}
					/>
				</Ui.List>
			</Ui.Stack>
		</Ui.Popover>
	);
};
