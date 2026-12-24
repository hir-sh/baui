import "./shop.css";

import * as Ui from "../../src";
import { Analytics } from "./analytics/Analytics";
import { Calendar } from "./calendar/Calendar";
import { Customers } from "./customers/Customers";
import { More } from "./frame/Dock";
import { Frame } from "./frame/Frame";
import { Home } from "./home/Home";
import { Inbox } from "./inbox/Inbox";
import { Orders } from "./orders/Orders";
import { Products } from "./products/Products";
import { useRoute } from "./route";
import { Settings } from "./settings/Settings";
import { ShopContext, toasts, useShopState } from "./shop";
import { arabic, english, TextContext } from "./text";

const pages = {
	home: Home,
	orders: Orders,
	products: Products,
	inbox: Inbox,
	customers: Customers,
	calendar: Calendar,
	analytics: Analytics,
	settings: Settings,
	more: More,
};

/** The back office of a furniture shop, made of BAUI components. */
export const Shop = ({ locale = "en" }: { locale?: "ar" | "en" }) => {
	const route = useRoute();
	const shop = useShopState();
	const text = locale === "ar" ? arabic : english;
	const Page = pages[route.page];
	return (
		<TextContext value={text}>
			<ShopContext value={shop}>
				<Frame route={route}>
					<Page />
					<Ui.Toast dismissLabel={text.say("Close", "إغلاق")} toasts={toasts} />
				</Frame>
			</ShopContext>
		</TextContext>
	);
};
