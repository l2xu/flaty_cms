/**
 * Werkzeugleiste des Editors. Auf dem Handy eine Zeile zum Wischen,
 * am Desktop mehrzeilig. Dialoge öffnet der Editor (EditorDialogs).
 */

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import { Button } from "@/components/ui/button";
import type { EditorDialog } from "./EditorDialogs";
import {
	Bold,
	Italic,
	Strikethrough,
	Heading2,
	Heading3,
	List,
	ListOrdered,
	Quote,
	Minus,
	Undo,
	Redo,
	Link as LinkIcon,
	Image as ImageIcon,
	Library,
	MousePointerClick,
	Info,
	Youtube,
} from "lucide-react";

interface EditorToolbarProps {
	editor: Editor | null;
	onOpenDialog: (dialog: EditorDialog) => void;
}

const mod = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Strg+";

const NOTHING_ACTIVE = {
	bold: false,
	italic: false,
	strike: false,
	h2: false,
	h3: false,
	bullet: false,
	ordered: false,
	quote: false,
	link: false,
	callout: false,
	canUndo: false,
	canRedo: false,
};

export function EditorToolbar({ editor, onOpenDialog }: EditorToolbarProps) {
	// Nur neu zeichnen, wenn sich ein angezeigter Zustand ändert
	const selected = useEditorState({
		editor,
		selector: ({ editor: e }) => ({
			bold: e?.isActive("bold") ?? false,
			italic: e?.isActive("italic") ?? false,
			strike: e?.isActive("strike") ?? false,
			h2: e?.isActive("heading", { level: 2 }) ?? false,
			h3: e?.isActive("heading", { level: 3 }) ?? false,
			bullet: e?.isActive("bulletList") ?? false,
			ordered: e?.isActive("orderedList") ?? false,
			quote: e?.isActive("blockquote") ?? false,
			link: e?.isActive("link") ?? false,
			callout: e?.isActive("callout") ?? false,
			canUndo: e?.can().undo() ?? false,
			canRedo: e?.can().redo() ?? false,
		}),
	});

	// Bis zur ersten Änderung im Editor liefert useEditorState noch nichts
	const state = selected ?? NOTHING_ACTIVE;

	// Platz freihalten, bis der Editor bereit ist, damit nichts springt
	if (!editor) return <div className="h-12 border-b" aria-hidden />;
	const chain = () => editor.chain().focus();

	return (
		<div className="sticky top-0 z-10 border-b bg-white">
			<div className="flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] md:flex-wrap md:overflow-visible md:p-2">
				<Group>
					<ToolbarButton onClick={() => chain().toggleBold().run()} isActive={state.bold} title={`Fett (${mod}B)`}>
						<Bold className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleItalic().run()} isActive={state.italic} title={`Kursiv (${mod}I)`}>
						<Italic className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleStrike().run()} isActive={state.strike} title="Durchgestrichen">
						<Strikethrough className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => onOpenDialog("link")} isActive={state.link} title={`Link (${mod}K)`}>
						<LinkIcon className="h-4 w-4" />
					</ToolbarButton>
				</Group>

				<Group>
					<ToolbarButton onClick={() => chain().toggleHeading({ level: 2 }).run()} isActive={state.h2} title="Überschrift">
						<Heading2 className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleHeading({ level: 3 }).run()} isActive={state.h3} title="Kleine Überschrift">
						<Heading3 className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleBulletList().run()} isActive={state.bullet} title="Aufzählung">
						<List className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleOrderedList().run()} isActive={state.ordered} title="Nummerierte Liste">
						<ListOrdered className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleBlockquote().run()} isActive={state.quote} title="Zitat">
						<Quote className="h-4 w-4" />
					</ToolbarButton>
				</Group>

				<Group>
					<ToolbarButton onClick={() => onOpenDialog("upload")} title="Bild hochladen">
						<ImageIcon className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => onOpenDialog("library")} title="Bild aus der Mediathek">
						<Library className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => onOpenDialog("youtube")} title="YouTube-Video einbetten">
						<Youtube className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => onOpenDialog("button")} title="Button einfügen">
						<MousePointerClick className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().toggleCallout().run()} isActive={state.callout} title="Hinweisbox">
						<Info className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().setHorizontalRule().run()} title="Trennlinie">
						<Minus className="h-4 w-4" />
					</ToolbarButton>
				</Group>

				<Group last>
					<ToolbarButton onClick={() => chain().undo().run()} disabled={!state.canUndo} title={`Rückgängig (${mod}Z)`}>
						<Undo className="h-4 w-4" />
					</ToolbarButton>
					<ToolbarButton onClick={() => chain().redo().run()} disabled={!state.canRedo} title={`Wiederholen (${mod}⇧Z)`}>
						<Redo className="h-4 w-4" />
					</ToolbarButton>
				</Group>
			</div>
		</div>
	);
}

function Group({ children, last = false }: { children: React.ReactNode; last?: boolean }) {
	return <div className={`flex shrink-0 gap-0.5 ${last ? "" : "border-r pr-1"}`}>{children}</div>;
}

interface ToolbarButtonProps {
	children: React.ReactNode;
	onClick?: () => void;
	isActive?: boolean;
	disabled?: boolean;
	title: string;
}

function ToolbarButton({ children, onClick, isActive = false, disabled = false, title }: ToolbarButtonProps) {
	return (
		<Button
			type="button"
			variant={isActive ? "secondary" : "ghost"}
			size="sm"
			onClick={onClick}
			disabled={disabled}
			title={title}
			aria-label={title}
			aria-pressed={isActive}
			className="h-9 w-9 shrink-0 p-0 md:h-8 md:w-8"
		>
			{children}
		</Button>
	);
}
