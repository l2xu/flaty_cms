/**
 * ButtonNodeView — React Node View for the custom ButtonNode
 *
 * Renders the button visually inside the TipTap editor.
 * On hover, shows Edit and Delete action icons.
 * Edit opens an inline dialog to change label, href, and target.
 */


import { NodeViewWrapper } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

export function ButtonNodeView({
	node,
	updateAttributes,
	deleteNode,
}: NodeViewProps) {
	const [editOpen, setEditOpen] = useState(false);

	// Local form state – synced from node.attrs when the dialog opens
	const [label, setLabel] = useState(node.attrs.label as string);
	const [href, setHref] = useState(node.attrs.href as string);
	const [target, setTarget] = useState(node.attrs.target as string);

	const openEdit = (e: React.MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();
		// Re-sync with latest node attrs before opening
		setLabel(node.attrs.label);
		setHref(node.attrs.href);
		setTarget(node.attrs.target);
		setEditOpen(true);
	};

	const handleDelete = (e: React.MouseEvent) => {
		e.preventDefault();
		e.stopPropagation();
		deleteNode();
	};

	const handleSave = () => {
		updateAttributes({ label, href, target });
		setEditOpen(false);
	};

	return (
		<NodeViewWrapper className="inline" contentEditable={false}>
			<span
				className="inline-flex items-center gap-1 group align-baseline"
				contentEditable={false}
			>
				{/* Visual button representation */}
				<a
					href={node.attrs.href}
					className="btn"
					onClick={(e) => e.preventDefault()}
				>
					{node.attrs.label}
				</a>

				{/* Hover actions */}
				<span className="inline-flex gap-0.5 opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 transition-opacity">
					<button
						type="button"
						onClick={openEdit}
						className="p-0.5 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
						title="Button bearbeiten"
					>
						<Pencil className="h-3 w-3" />
					</button>
					<button
						type="button"
						onClick={handleDelete}
						className="p-0.5 rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
						title="Button entfernen"
					>
						<Trash2 className="h-3 w-3" />
					</button>
				</span>
			</span>

			{/* Edit Dialog */}
			<Dialog open={editOpen} onOpenChange={setEditOpen}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Button bearbeiten</DialogTitle>
					</DialogHeader>

					<div className="flex flex-col gap-4">
						<div className="flex flex-col gap-1.5">
							<Label htmlFor="btn-label">Beschriftung</Label>
							<Input
								id="btn-label"
								value={label}
								onChange={(e) => setLabel(e.target.value)}
								placeholder="Mehr erfahren"
							/>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label htmlFor="btn-href">Link-Adresse</Label>
							<Input
								id="btn-href"
								value={href}
								onChange={(e) => setHref(e.target.value)}
								placeholder="https://example.com"
								type="url"
							/>
						</div>

						<div className="flex flex-col gap-1.5">
							<Label>Öffnen in</Label>
							<Select value={target} onValueChange={setTarget}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="_self">im selben Fenster</SelectItem>
									<SelectItem value="_blank">in neuem Tab</SelectItem>
								</SelectContent>
							</Select>
						</div>

						<div className="flex justify-end gap-2 pt-2">
							<Button variant="outline" onClick={() => setEditOpen(false)}>
								Abbrechen
							</Button>
							<Button onClick={handleSave}>Übernehmen</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</NodeViewWrapper>
	);
}
