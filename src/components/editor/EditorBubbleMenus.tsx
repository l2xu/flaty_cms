/**
 * Kleine Menüs direkt am Text:
 * - über markiertem Text: Fett, Kursiv, Link, Überschrift
 * - an einem angeklickten Bild: Bildbeschreibung, Entfernen
 */

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { NodeSelection } from "@tiptap/pm/state";
import { AlertTriangle, Bold, Heading2, Italic, Link as LinkIcon, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { EditorDialog } from "./EditorDialogs";

interface Props {
	editor: Editor;
	onOpenDialog: (dialog: EditorDialog) => void;
}

function MenuButton({ active, onClick, title, children, className }: { active?: boolean; onClick: () => void; title: string; children: React.ReactNode; className?: string }) {
	return (
		<button
			type="button"
			title={title}
			aria-label={title}
			onMouseDown={(e) => e.preventDefault()}
			onClick={onClick}
			className={cn(
				"flex h-8 min-w-8 items-center justify-center gap-1.5 rounded-md px-2 text-sm transition-colors",
				active ? "bg-white/20" : "hover:bg-white/10",
				className,
			)}
		>
			{children}
		</button>
	);
}

const menuClass = "flex items-center gap-0.5 rounded-lg bg-neutral-900 p-1 text-white shadow-lg";

// Wichtig: Diese Werte müssen außerhalb der Komponente stehen. Ändern sie sich bei
// jedem Rendern, schickt TipTap neue Optionen an *alle* Bubble-Menüs (gleicher
// Meta-Schlüssel) – dann übernimmt das Text-Menü die Regel des Bild-Menüs.
type ShouldShow = NonNullable<React.ComponentProps<typeof BubbleMenu>["shouldShow"]>;

const showForText: ShouldShow = ({ editor, state, from, to }) => {
	if (!editor.isEditable || from === to || state.selection instanceof NodeSelection) return false;
	if (editor.isActive("codeBlock") || editor.isActive("image")) return false;
	return state.doc.textBetween(from, to).trim().length > 0;
};

const showForImage: ShouldShow = ({ editor }) => editor.isEditable && editor.isActive("image");

const textOptions = { placement: "top", offset: 8 } as const;
/** Das Menü-Element selbst über die (klebende) Werkzeugleiste heben */
const raise = (el: HTMLDivElement | null) => {
	if (el) el.style.zIndex = "30";
};
const imageOptions = { placement: "bottom", offset: 8 } as const;

export function EditorBubbleMenus({ editor, onOpenDialog }: Props) {
	const state = useEditorState({
		editor,
		selector: ({ editor: e }) => ({
			bold: e.isActive("bold"),
			italic: e.isActive("italic"),
			link: e.isActive("link"),
			h2: e.isActive("heading", { level: 2 }),
			alt: (e.getAttributes("image").alt as string | undefined) ?? "",
		}),
	});

	return (
		<>
			<BubbleMenu
				editor={editor}
				pluginKey="textBubble"
				ref={raise}
				options={textOptions}
				shouldShow={showForText}
			>
				<div className={menuClass}>
					<MenuButton active={state.bold} title="Fett" onClick={() => editor.chain().focus().toggleBold().run()}>
						<Bold className="h-4 w-4" />
					</MenuButton>
					<MenuButton active={state.italic} title="Kursiv" onClick={() => editor.chain().focus().toggleItalic().run()}>
						<Italic className="h-4 w-4" />
					</MenuButton>
					<MenuButton active={state.h2} title="Überschrift" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}>
						<Heading2 className="h-4 w-4" />
					</MenuButton>
					<MenuButton active={state.link} title="Link" onClick={() => onOpenDialog("link")}>
						<LinkIcon className="h-4 w-4" />
					</MenuButton>
				</div>
			</BubbleMenu>

			<BubbleMenu
				editor={editor}
				pluginKey="imageBubble"
				ref={raise}
				options={imageOptions}
				shouldShow={showForImage}
			>
				<div className={menuClass}>
					<MenuButton title="Bildbeschreibung bearbeiten" onClick={() => onOpenDialog("imageAlt")} className="max-w-64">
						{state.alt ? (
							<>
								<Pencil className="h-3.5 w-3.5 shrink-0" />
								<span className="truncate">{state.alt}</span>
							</>
						) : (
							<>
								<AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
								<span>Beschreibung fehlt</span>
							</>
						)}
					</MenuButton>
					<MenuButton title="Bild entfernen" onClick={() => editor.chain().focus().deleteSelection().run()}>
						<Trash2 className="h-4 w-4" />
					</MenuButton>
				</div>
			</BubbleMenu>
		</>
	);
}
