export const player = { controls: true, loop: false, muted: false };
export const track = { label: "English", srcLang: "en", default: true };

export const labels = {
	play: "Play",
	pause: "Pause",
	seek: "Seek",
	mute: "Mute",
	position: (elapsed: string, total: string) => `${elapsed} of ${total}`,
};
export const videoLabels = { ...labels, captions: "Captions", fullscreen: "Full screen" };

const arabic = {
	play: "تشغيل",
	pause: "إيقاف مؤقت",
	seek: "موضع التشغيل",
	mute: "كتم الصوت",
	position: (elapsed: string, total: string) => `${elapsed} من ${total}`,
};
export const arabicLabels = { labels: arabic };
export const arabicVideoLabels = { labels: { ...arabic, captions: "الترجمة", fullscreen: "ملء الشاشة" } };
