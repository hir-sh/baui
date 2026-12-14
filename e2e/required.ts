// Keep these independent of test discovery so deleting a case fails the full run.
export const required = {
	keyboard: "Keyboard opens the schedule and Escape returns focus",
	fallback: "Updates work with and without scripts in isolated contexts",
	theme: "Explicit themes override the browser preference",
	translation: "A long RTL label reflows and toggles the switch",
	motion: "Reduced motion removes the switch transition",
	visual: "Switch appearance changes with its state",
};
