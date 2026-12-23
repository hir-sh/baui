import { type ReactNode, type RefObject, useEffect, useRef, useState } from "react";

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

/**
 * A message takes its focused button with it. Code that shows messages from anywhere has no element to focus next,
 * so focus returns to where it was before it entered the toast.
 */
export const useFocusReturn = (toastRef: RefObject<HTMLElement | null>, layer: Element | undefined) => {
	const originRef = useRef<EventTarget | null>(null);
	const focusedRef = useRef<EventTarget | null>(null);
	useEffect(() => {
		const toast = toastRef.current;
		const enter = ({ relatedTarget, target }: FocusEvent) => {
			const inside = relatedTarget instanceof Node && toast?.contains(relatedTarget) === true;
			// After a switch to another window, the same button gets the focus back from nowhere.
			if (!inside && target !== focusedRef.current) {
				originRef.current = relatedTarget;
			}
			focusedRef.current = target;
		};
		// Some browsers also report a button that is being removed. Only afterwards is it clear whether the focus
		// left a button that is still there. While another window has the focus, the button stays the active element.
		const exit = ({ target }: FocusEvent) => {
			queueMicrotask(() => {
				const left = target instanceof Node && target.isConnected && target !== document.activeElement;
				if (left && target === focusedRef.current) {
					focusedRef.current = null;
				}
			});
		};
		toast?.addEventListener("focusin", enter);
		toast?.addEventListener("focusout", exit);
		return () => {
			toast?.removeEventListener("focusin", enter);
			toast?.removeEventListener("focusout", exit);
		};
		// Another layer comes with another element.
	}, [layer, toastRef]);
	useEffect(() => {
		if (!(focusedRef.current instanceof Node) || focusedRef.current.isConnected) {
			return;
		}
		focusedRef.current = null;
		// Focus that already moved on, such as into a dialog the action opened, stays there.
		if (document.activeElement === document.body && originRef.current instanceof HTMLElement) {
			// The message leaves on its own, so the page must not jump to where the focus goes.
			originRef.current.focus({ preventScroll: true });
		}
	});
};
