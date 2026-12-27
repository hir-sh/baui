# Approved examples

## Alert in a report form

Inspect the same correction [before](../assets/alert/before.png) and [after](../assets/alert/after.png). Check the [dark phone warning](../assets/alert/warning-dark.png) for wrapping. See the [live example](../../../../src/components/feedback/Alert/Alert.stories.tsx) and [styles](../../../../src/components/feedback/Alert/Alert.css).

- The old stripe cut into the corners. The flat tint groups the message without competing with the input.
- The error circle and warning triangle remain distinct without color. Neutral text keeps the instruction clear in both themes.
- The icon aligns with the first line. Wrapped text keeps its own edge. Move the icon above the message if large text leaves too little room.
- Carry the reading order and restraint into other components. A quiet success message may need less emphasis. A dialog needs a clear layer above the page.

For each new approved example, save a matched pair with the same content, width and theme. Explain the problem and why the change works. Keep measurements in the [design guide](../../../../docs/design.md) and code.
