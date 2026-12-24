import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { productOf } from "../data/products";
import { reviews } from "../data/reviews";
import { useLow } from "../home/Products";
import { icon, StateBadge } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";

export const Notifications = () => {
	const { code, count, of, say, when } = useText();
	const { stateOf, toPack } = useShop();
	const [newest] = toPack;
	const [praise] = reviews;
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
					{praise && (
						<Ui.ListItem
							description={when(praise.day)}
							href={`#products/${praise.product}`}
							media={icon("star")}
							title={say(
								`${count(praise.stars)} stars for the ${of(productOf(praise.product).name)}`,
								`${count(praise.stars)} نجوم لمنتج ${of(productOf(praise.product).name)}`,
							)}
						/>
					)}
				</Ui.List>
			</Ui.Stack>
		</Ui.Popover>
	);
};
