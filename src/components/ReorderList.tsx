import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Post } from "@/types/post";
import { api, errorMessage } from "@/lib/api";
import { useDeploy, type AutoDeployResult } from "@/lib/deploy";
import { previewImage, typeIcon, type ContentType } from "@/lib/content-types";
import { statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ReorderListProps {
	type: ContentType;
	posts: Post[];
	onDone: (saved: boolean) => void;
}

/**
 * Eigene Reihenfolge ('sort' => 'manual'): Ziehen am Griff (Maus) oder Pfeile (Handy, Tastatur).
 * Gespeichert wird erst mit „Reihenfolge speichern“ – so gibt es nur ein Website-Update.
 */
export function ReorderList({ type, posts, onDone }: ReorderListProps) {
	const { announce } = useDeploy();
	const [items, setItems] = useState(posts);
	const [dragIndex, setDragIndex] = useState<number | null>(null);
	const [saving, setSaving] = useState(false);
	const Icon = typeIcon(type.icon);
	const changed = items.some((item, index) => item.id !== posts[index]?.id);

	const move = (from: number, to: number) => {
		if (to < 0 || to >= items.length || from === to) return;
		setItems((current) => {
			const next = [...current];
			const [item] = next.splice(from, 1);
			next.splice(to, 0, item);
			return next;
		});
	};

	const save = async () => {
		setSaving(true);
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-order", {
				query: { type: type.key },
				body: { ids: items.map((item) => item.id) },
			});
			announce("Reihenfolge gespeichert", result.deploy);
			onDone(true);
		} catch (error) {
			toast.error(errorMessage(error, "Reihenfolge konnte nicht gespeichert werden"));
		} finally {
			setSaving(false);
		}
	};

	return (
		<div className="space-y-4">
			<div className="flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
				<p>
					<span className="font-medium">Reihenfolge ändern:</span>{" "}
					<span className="hidden md:inline">Einträge am Griff ziehen oder mit den Pfeilen verschieben.</span>
					<span className="md:hidden">Einträge mit den Pfeilen verschieben.</span> So erscheinen sie auch auf der Website.
				</p>
				<div className="flex shrink-0 gap-2">
					<Button type="button" variant="ghost" size="sm" onClick={() => onDone(false)} disabled={saving}>
						Abbrechen
					</Button>
					<Button type="button" size="sm" onClick={save} disabled={saving || !changed}>
						{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
						Reihenfolge speichern
					</Button>
				</div>
			</div>

			<ol className="divide-y rounded-lg border">
				{items.map((post, index) => {
					const image = previewImage(type, post);
					return (
						<li
							key={post.id}
							draggable
							onDragStart={(e) => {
								setDragIndex(index);
								e.dataTransfer.effectAllowed = "move";
							}}
							onDragOver={(e) => {
								e.preventDefault();
								if (dragIndex !== null && dragIndex !== index) {
									move(dragIndex, index);
									setDragIndex(index);
								}
							}}
							onDragEnd={() => setDragIndex(null)}
							className={cn(
								"bg-background flex items-center gap-3 px-3 py-2 transition-colors",
								dragIndex === index && "bg-muted opacity-70",
							)}
						>
							<GripVertical className="text-muted-foreground hidden h-4 w-4 shrink-0 cursor-grab md:block" aria-hidden />
							<span className="text-muted-foreground w-6 shrink-0 text-right text-sm tabular-nums">{index + 1}.</span>
							<div className="bg-muted flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded">
								{image ? (
									<img src={image} alt="" className="h-full w-full object-cover" />
								) : (
									<Icon className="text-muted-foreground h-5 w-5" />
								)}
							</div>
							<span className="min-w-0 flex-1 truncate font-medium">{post.title}</span>
							{post.status !== "published" && (
								<Badge variant="secondary" className="hidden sm:inline-flex">
									{statusLabel(post.status)}
								</Badge>
							)}
							<div className="flex shrink-0">
								<Button
									type="button"
									variant="ghost"
									size="icon"
									className="h-9 w-9"
									disabled={index === 0}
									onClick={() => move(index, index - 1)}
									aria-label={`„${post.title}“ nach oben`}
									title="Nach oben"
								>
									<ArrowUp className="h-4 w-4" />
								</Button>
								<Button
									type="button"
									variant="ghost"
									size="icon"
									className="h-9 w-9"
									disabled={index === items.length - 1}
									onClick={() => move(index, index + 1)}
									aria-label={`„${post.title}“ nach unten`}
									title="Nach unten"
								>
									<ArrowDown className="h-4 w-4" />
								</Button>
							</div>
						</li>
					);
				})}
			</ol>
		</div>
	);
}
