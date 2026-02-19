/**
 * EditorToolbar Component
 * Notion-like toolbar for text formatting
 */

"use client";

import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { MediaUpload, type UploadedFileData } from "@/components/MediaUpload";
import { MediaSelector } from "@/components/MediaSelector";
import type { MediaFile } from "@/types/media";
import {
	Bold,
	Italic,
	Strikethrough,
	Code,
	Heading1,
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
} from "lucide-react";

interface EditorToolbarProps {
	editor: Editor | null;
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
	const [imageDialogOpen, setImageDialogOpen] = useState(false);
	const [librarySelectorOpen, setLibrarySelectorOpen] = useState(false);

	if (!editor) {
		return null;
	}

	const addLink = () => {
		const url = window.prompt("Enter URL:");
		if (url) {
			editor.chain().focus().setLink({ href: url }).run();
		}
	};

	const handleImageUpload = (file: UploadedFileData) => {
		// Insert the uploaded image into the editor
		editor.chain().focus().setImage({ src: file.url }).run();
		// Close the dialog
		setImageDialogOpen(false);
	};

	const handleMediaSelect = (file: MediaFile) => {
		// Insert the selected media into the editor
		if (file.isImage) {
			editor.chain().focus().setImage({ src: file.url }).run();
		}
	};

	return (
		<>
			<div className="border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950 sticky top-0 z-10">
				<div className="flex flex-wrap gap-1 p-2">
					{/* Text Formatting */}
					<div className="flex gap-1 pr-2 border-r border-gray-200 dark:border-gray-800">
						<ToolbarButton
							onClick={() => editor.chain().focus().toggleBold().run()}
							isActive={editor.isActive("bold")}
							title="Bold (Cmd+B)"
						>
							<Bold className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().toggleItalic().run()}
							isActive={editor.isActive("italic")}
							title="Italic (Cmd+I)"
						>
							<Italic className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().toggleStrike().run()}
							isActive={editor.isActive("strike")}
							title="Strikethrough"
						>
							<Strikethrough className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().toggleCode().run()}
							isActive={editor.isActive("code")}
							title="Inline Code"
						>
							<Code className="h-4 w-4" />
						</ToolbarButton>
					</div>

					{/* Headings */}
					<div className="flex gap-1 pr-2 border-r border-gray-200 dark:border-gray-800">
						<ToolbarButton
							onClick={() =>
								editor.chain().focus().toggleHeading({ level: 1 }).run()
							}
							isActive={editor.isActive("heading", { level: 1 })}
							title="Heading 1"
						>
							<Heading1 className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() =>
								editor.chain().focus().toggleHeading({ level: 2 }).run()
							}
							isActive={editor.isActive("heading", { level: 2 })}
							title="Heading 2"
						>
							<Heading2 className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() =>
								editor.chain().focus().toggleHeading({ level: 3 }).run()
							}
							isActive={editor.isActive("heading", { level: 3 })}
							title="Heading 3"
						>
							<Heading3 className="h-4 w-4" />
						</ToolbarButton>
					</div>

					{/* Lists */}
					<div className="flex gap-1 pr-2 border-r border-gray-200 dark:border-gray-800">
						<ToolbarButton
							onClick={() => editor.chain().focus().toggleBulletList().run()}
							isActive={editor.isActive("bulletList")}
							title="Bullet List"
						>
							<List className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().toggleOrderedList().run()}
							isActive={editor.isActive("orderedList")}
							title="Numbered List"
						>
							<ListOrdered className="h-4 w-4" />
						</ToolbarButton>
					</div>

					{/* Insert */}
					<div className="flex gap-1 pr-2 border-r border-gray-200 dark:border-gray-800">
						<ToolbarButton
							onClick={() => editor.chain().focus().toggleBlockquote().run()}
							isActive={editor.isActive("blockquote")}
							title="Quote"
						>
							<Quote className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().setHorizontalRule().run()}
							isActive={false}
							title="Divider"
						>
							<Minus className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={addLink}
							isActive={editor.isActive("link")}
							title="Add Link"
						>
							<LinkIcon className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => setImageDialogOpen(true)}
							isActive={false}
							title="Upload Image"
						>
							<ImageIcon className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => setLibrarySelectorOpen(true)}
							isActive={false}
							title="Insert from Library"
						>
							<Library className="h-4 w-4" />
						</ToolbarButton>
					</div>

					{/* History */}
					<div className="flex gap-1">
						<ToolbarButton
							onClick={() => editor.chain().focus().undo().run()}
							disabled={!editor.can().undo()}
							title="Undo (Cmd+Z)"
						>
							<Undo className="h-4 w-4" />
						</ToolbarButton>

						<ToolbarButton
							onClick={() => editor.chain().focus().redo().run()}
							disabled={!editor.can().redo()}
							title="Redo (Cmd+Shift+Z)"
						>
							<Redo className="h-4 w-4" />
						</ToolbarButton>
					</div>
				</div>
			</div>

			{/* Image Upload Dialog */}
			<Dialog open={imageDialogOpen} onOpenChange={setImageDialogOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Upload Image</DialogTitle>
						<DialogDescription>
							Upload an image to insert into your post. Supported formats: JPG,
							PNG, WebP, GIF, SVG (max 10MB)
						</DialogDescription>
					</DialogHeader>
					<MediaUpload
						onUploadComplete={handleImageUpload}
						autoUpload={true}
						showUploadButton={false}
						maxFiles={1}
					/>
				</DialogContent>
			</Dialog>

			{/* Media Library Selector */}
			<MediaSelector
				open={librarySelectorOpen}
				onOpenChange={setLibrarySelectorOpen}
				onSelect={handleMediaSelect}
				filter="images"
			/>
		</>
	);
}

interface ToolbarButtonProps {
	children: React.ReactNode;
	onClick?: () => void;
	isActive?: boolean;
	disabled?: boolean;
	title?: string;
}

function ToolbarButton({
	children,
	onClick,
	isActive = false,
	disabled = false,
	title,
}: ToolbarButtonProps) {
	return (
		<Button
			type="button"
			variant={isActive ? "secondary" : "ghost"}
			size="sm"
			onClick={onClick}
			disabled={disabled}
			title={title}
			className="h-8 w-8 p-0"
		>
			{children}
		</Button>
	);
}
