import * as Ui from "../../../src";
import { orders } from "../data/orders";
import { customers } from "../data/stats";
import { useRoom, useRoute } from "../route";
import { useShop } from "../shop";
import { useText } from "../text";
import { AllOrders } from "./AllOrders";
import { Detail } from "./Order";
import { OrderList } from "./OrderList";

/** What still needs packing, with one order open beside it. */
const Packing = ({ id }: { id: string | undefined }) => {
	const { say } = useText();
	const { toPack } = useShop();
	const beside = useRoom("split");
	const order = orders.find((item) => String(item.id) === id) ?? toPack[0] ?? orders[0];
	return (
		<Ui.SplitLayout
			back={{ children: say("Orders", "الطلبات"), href: "#orders" }}
			list={<OrderList current={id !== undefined || beside ? order?.id : undefined} />}
			open={id !== undefined}
		>
			{order && <Detail level={beside ? 2 : 1} order={order} />}
		</Ui.SplitLayout>
	);
};

export const Orders = () => {
	const { id } = useRoute();
	const [first, customer] = id?.split("/") ?? [];
	if (first !== "all") {
		return <Packing id={id} />;
	}
	return <AllOrders key={id} customer={customers.find((person) => String(person.id) === customer)} />;
};
