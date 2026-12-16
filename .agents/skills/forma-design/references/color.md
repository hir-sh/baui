# Choose color

Forma starts neutral. Read [color and contrast](../../../../ref/design-rules.md#6-color-and-contrast) before you add a tint, a tone or the accent.

1. Name the job of each color: category, status, attention, hero or identity. Without a job, keep the neutral panel.
2. Pick the tone by meaning. Status uses green for ready, amber for waiting and red for stopped. Categories follow the order in the design rules and keep their tone on every screen. Map them once, in data.
3. Use a component's `tone` prop where it takes the named tones; check its props first, since Text, Metric, Badge, Alert and Status each accept their own set. For other markup, set `data-tone` and read `--baui-tone-surface`, `--baui-tone-ink`, `--baui-tone-solid` and `--baui-tone-edge`. Never write a color literal in a component or story.
4. Pair every tint with a word, and every status with an icon too. Compare a grayscale screenshot: the meaning must survive.
5. Count the color on the screen. Use the accent for one hero card or one confirm action. Keep at most three tinted attention cards above neutral content.
6. Measure the actual pair in both themes. Check forced colors: each tinted surface keeps a border, its words and its icon.
