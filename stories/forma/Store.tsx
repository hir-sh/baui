import "./layout.css";
import "./views.css";
import "./report.css";
import "./pages/pages.css";

import { Fragment, type ReactNode, useCallback, useState } from "react";

import * as Ui from "../../src";
import { ar } from "./copy/ar";
import { en } from "./copy/en";
import { Header, Navigation } from "./Header";
import { icon } from "./icons";
import { CopyContext, NotifyContext, useCopy } from "./locale";
import { Recent } from "./Orders";
import { Inventory, Performance, Revenue } from "./Overview";
import { usePage } from "./page";
import { Analytics } from "./pages/Analytics";
import { Calendar } from "./pages/Calendar";
import { Inbox } from "./pages/Inbox";
import { OrdersPage } from "./pages/OrdersPage";
import { Products } from "./pages/Products";
import { Settings } from "./pages/Settings";
import { Stock } from "./pages/Stock";
import { Storefront } from "./pages/Storefront";
import { Report } from "./Report";
import { ShopContext, useShopState } from "./shop";
import { Title } from "./Title";

const Footer = () => {
	const t = useCopy();
	return (
		<footer id="report-end">
			<span>{t.footer.copyright}</span>
			<Ui.Link href="#builder" variant="quiet">
				{t.report.title}
			</Ui.Link>
			<Ui.Link href="#overview" variant="quiet">
				{t.nav.overview} {icon("arrow")}
			</Ui.Link>
		</footer>
	);
};

/** A store's back office: every BAUI component in the place a merchant would expect it. */
export const Store = ({ locale = "en" }: { locale?: "en" | "ar" }) => {
	const t = locale === "ar" ? ar : en;
	const [toast, setToast] = useState<{ id: number; message: ReactNode }>({ id: 0, message: null });
	const notify = useCallback((message: ReactNode) => {
		setToast(({ id }) => ({ id: id + 1, message }));
	}, []);
	const shop = useShopState();
	const { fragment, page } = usePage();
	const home = fragment === "builder" ? "builder" : "main";
	return (
		<CopyContext value={t}>
			<ShopContext value={shop}>
				<NotifyContext value={notify}>
					<Ui.Shell
						className="store"
						data-page={page}
						dir={locale === "ar" ? "rtl" : "ltr"}
						id="overview"
						lang={t.f.locale}
					>
						<Ui.SkipLink href={`#${page === "overview" ? home : page}`}>{t.skip}</Ui.SkipLink>
						<Navigation page={page} />
						<Header />
						<main id="main" tabIndex={-1}>
							<Title page={page} />
							<Ui.Dashboard>
								<Performance />
								<Revenue />
								<Inventory />
								<Recent />
								<OrdersPage />
								<Products />
								<Stock />
								<Inbox />
								<Calendar />
								<Storefront />
								<Analytics />
								<Settings />
							</Ui.Dashboard>
							<Report />
						</main>
						<Footer />
						<Ui.Toast
							dismissLabel={t.dismiss}
							onDismiss={() => {
								notify(null);
							}}
						>
							{/* A new key announces the same message again, such as after printing twice. */}
							{toast.message !== null && <Fragment key={toast.id}>{toast.message}</Fragment>}
						</Ui.Toast>
					</Ui.Shell>
				</NotifyContext>
			</ShopContext>
		</CopyContext>
	);
};
