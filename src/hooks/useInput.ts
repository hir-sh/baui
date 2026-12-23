import { type Ref, useCallback, useState, useSyncExternalStore } from "react";

import { shareRef } from "@/shared/refs";

const subscribe = () => () => undefined;

/** Hand an input to the caller's ref and learn its label and language. Enhanced turns true once scripts run. */
export const useInput = (ref: Ref<HTMLInputElement> | undefined) => {
	// The server and the first render keep the native control. Scripts then take over.
	const enhanced = useSyncExternalStore<boolean>(
		subscribe,
		() => true,
		() => false,
	);
	const [field, setField] = useState<{ input?: HTMLInputElement; lang?: string | undefined; name?: string }>({});
	const attach = useCallback(
		(input: HTMLInputElement) => {
			const lang = input.closest("[lang]")?.getAttribute("lang") ?? undefined;
			// Until scripts take over the label may belong to a native control.
			const name = enhanced ? input.labels?.[0]?.textContent : undefined;
			setField({ input, lang, ...(name !== undefined && { name }) });
			return shareRef(ref, input);
		},
		[enhanced, ref],
	);
	return { attach, enhanced, ...field };
};
