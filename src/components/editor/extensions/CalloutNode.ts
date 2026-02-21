/**
 * CalloutNode — Custom TipTap Node for callout / info boxes
 *
 * A block-level container that wraps any content (text, images, buttons, …).
 * Outputs clean HTML: <div class="callout">…content…</div>
 *
 * No NodeView needed — TipTap renders the editable content area natively,
 * exactly like the built-in blockquote node.
 */

import { Node, mergeAttributes } from "@tiptap/core";

// Extend TipTap command types for TypeScript
declare module "@tiptap/core" {
	interface Commands<ReturnType> {
		callout: {
			/** Wrap the current block(s) in a callout, or unwrap if already inside one */
			toggleCallout: () => ReturnType;
		};
	}
}

export const CalloutNode = Node.create({
	name: "callout",
	group: "block",
	content: "block+", // accepts any block-level content inside
	defining: true, // preserves node when pasting / merging paragraphs

	parseHTML() {
		return [{ tag: "div.callout" }];
	},

	renderHTML({ HTMLAttributes }) {
		// The `0` is the TipTap "content hole" — where child nodes are rendered
		return ["div", mergeAttributes(HTMLAttributes, { class: "callout" }), 0];
	},

	addCommands() {
		return {
			toggleCallout:
				() =>
				({ commands }) => {
					return commands.toggleWrap(this.name);
				},
		};
	},

	addKeyboardShortcuts() {
		return {
			// Cmd+Shift+C to toggle callout (mirrors Cmd+Shift+B for blockquote)
			"Mod-Shift-c": () => this.editor.commands.toggleCallout(),
		};
	},
});
