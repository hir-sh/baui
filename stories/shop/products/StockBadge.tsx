import * as Ui from "../../../src";
import type { Product } from "../data/products";
import { useText } from "../text";

/** Whether customers can buy a product. */
export const StockBadge = ({ product: { draft, stock: left } }: { product: Product }) => {
	const { count, say } = useText();
	if (draft) {
		return <Ui.Badge>{say("Draft", "مسودة")}</Ui.Badge>;
	}
	if (left === 0) {
		return <Ui.Badge tone="danger">{say("Sold out", "نفد")}</Ui.Badge>;
	}
	if (left < 10) {
		return <Ui.Badge tone="warning">{say(`Only ${count(left)} left`, `بقي ${count(left)} فقط`)}</Ui.Badge>;
	}
	return <Ui.Badge tone="success">{say("In stock", "متوفر")}</Ui.Badge>;
};
