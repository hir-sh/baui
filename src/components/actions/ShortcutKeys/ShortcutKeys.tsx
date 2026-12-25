import type { ReactNode } from "react";

import Kbd from "@/components/foundations/Kbd";
import { filled } from "@/shared/content";

/** The keys at the end of a menu item. aria-keyshortcuts tells them to screen readers, so the item's name leaves them out. */
const ShortcutKeys = ({ keys }: { keys: ReactNode }) =>
	filled(keys) ? (
		<span aria-hidden="true" className="baui-menu-keys">
			<Kbd>{keys}</Kbd>
		</span>
	) : null;

export default ShortcutKeys;
