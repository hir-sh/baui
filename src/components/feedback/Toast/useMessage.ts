import { type ReactNode, useEffect, useState } from "react";

import type { ToastMessage, Toasts } from "@/shared/toasts";

/** The part of a store that a Toast reads. Messages of any renderable type fit. */
export type ToastSource = Pick<Toasts<ReactNode>, "current" | "subscribe">;

type Own = Pick<ToastMessage<ReactNode>, "duration" | "message" | "tone">;
type Shown = Own & Partial<Pick<ToastMessage<ReactNode>, "action" | "close" | "id">>;

/**
 * The store's message whose turn it is, or else the Toast's own. The first render never has the store's: the
 * server's requests share one store, and screen readers only announce what enters a live region that is already there.
 */
export const useMessage = (toasts: ToastSource | undefined, own: Own): Shown => {
	const [queued, setQueued] = useState<ToastMessage<ReactNode>>();
	useEffect(() => {
		const follow = () => {
			setQueued(toasts?.current());
		};
		follow();
		return toasts?.subscribe(follow);
	}, [toasts]);
	return queued ? { ...queued, duration: queued.duration ?? own.duration ?? 6000 } : own;
};
