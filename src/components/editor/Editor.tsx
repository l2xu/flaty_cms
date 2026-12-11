/**
 * Rich Text Editor Component
 * Notion-like editor using TipTap
 */


import { useEditor, EditorContent } from "@tiptap/react";
import { useEffect } from "react";
import { getExtensions } from "./extensions";
import { EditorToolbar } from "./EditorToolbar";
import { getEditorStats, formatReadingTime } from "@/lib/editor-utils";

interface EditorProps {
	/** Initial content in HTML format */
	content?: string;
	/** Callback when content changes (HTML) */
	onChange?: (html: string) => void;
	/** Placeholder text */
	placeholder?: string;
	/** Whether to show stats (word count, reading time) */
	showStats?: boolean;
	/** Editable state */
	editable?: boolean;
}

export function Editor({
	content,
	onChange,
	placeholder,
	showStats = true,
	editable = true,
}: EditorProps) {
	const editor = useEditor({
		extensions: getExtensions(placeholder),
		content: content || "",
		editable,
		immediatelyRender: false,
		editorProps: {
			attributes: {
				class: "tiptap-editor focus:outline-none min-h-[300px] px-4 py-3",
			},
		},
		onUpdate: ({ editor }) => {
			const html = editor.getHTML();
			onChange?.(html);
		},
	});

	// Update content when prop changes
	useEffect(() => {
		if (editor && content !== undefined) {
			const currentContent = editor.getHTML();
			if (currentContent !== content) {
				editor.commands.setContent(content);
			}
		}
	}, [content, editor]);

	// Update editable state
	useEffect(() => {
		if (editor) {
			editor.setEditable(editable);
		}
	}, [editable, editor]);

	const stats = getEditorStats(editor);

	return (
		<div className="border border-gray-200 dark:border-gray-800 rounded-lg overflow-hidden bg-white dark:bg-gray-950">
			{/* Toolbar */}
			{editable && <EditorToolbar editor={editor} />}

			{/* Editor Content */}
			<EditorContent editor={editor} />

			{/* Stats Footer */}
			{showStats && (
				<div className="border-t border-gray-200 dark:border-gray-800 px-4 py-2 text-xs text-muted-foreground flex gap-4">
					<span>{stats.words.toLocaleString("de-DE")} {stats.words === 1 ? "Wort" : "Wörter"}</span>
					<span>{stats.characters.toLocaleString("de-DE")} Zeichen</span>
					<span>{formatReadingTime(stats.readingTime)}</span>
				</div>
			)}
		</div>
	);
}
