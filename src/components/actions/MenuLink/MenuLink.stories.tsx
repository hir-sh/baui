import { example, translated } from "@stories/example";

import Button from "@/components/actions/Button";
import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";

import MenuLink from "./MenuLink";

export default { title: "Actions/MenuLink", component: MenuLink };

export const Playground = example("MenuLink", { children: "Shop settings", href: "#settings" }, (props) => {
	const [account, help, opens, leave] =
		props.lang === "ar"
			? ["الحساب", "مركز المساعدة", "(يفتح في تبويب جديد)", "تسجيل الخروج"]
			: ["Account", "Help center", "(opens in a new tab)", "Sign out"];
	return (
		<div dir={props.dir} lang={props.lang}>
			<Button aria-haspopup="menu" popoverTarget="account-menu" variant="secondary">
				{account}
			</Button>
			<Menu aria-label={account} id="account-menu">
				<MenuLink {...props} />
				<MenuLink href="#help" newTabLabel={opens}>
					{help}
				</MenuLink>
				<hr />
				<MenuItem>{leave}</MenuItem>
			</Menu>
		</div>
	);
});

export const Translated = translated(Playground, { children: "إعدادات المتجر" });
