import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Loader2, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { entryPath, typeIcon } from "@/lib/content-types";
import { daysUntil, formatWhen } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Post, TrashItem } from "@/types/post";

interface TrashResponse {
	items: TrashItem[];
	/** Tage bis zum endgültigen Löschen (0 = nie automatisch) */
	days: number;
}

export function TrashPage() {
	const { types } = useAuth();
	const typeOf = (key: string) => types.find((type) => type.key === key);
	// Nur Sammlungen landen im Papierkorb; „Beiträge, Team …“ als Untertitel
	const collectionLabels = types.filter((type) => !type.single).map((type) => type.plural);
	const deletedWhat = collectionLabels.length === 1 ? collectionLabels[0] : "Einträge";
	const navigate = useNavigate();
	const [data, setData] = useState<TrashResponse | null>(null);
	const [busy, setBusy] = useState<string | null>(null);

	const load = useCallback(async () => {
		try {
			setData(await api<TrashResponse>("trash"));
		} catch (error) {
			toast.error(errorMessage(error, "Papierkorb konnte nicht geladen werden"));
			setData({ items: [], days: 0 });
		}
	}, []);

	useEffect(() => {
		load();
	}, [load]);

	const restore = async (item: TrashItem) => {
		setBusy(item.id);
		try {
			const result = await api<{ post: Post }>("trash-restore", { query: { id: item.id }, post: true });
			toast.success(`„${item.title}“ wiederhergestellt`, {
				description: item.status === "published" ? "Als Entwurf – zum Veröffentlichen öffnen und prüfen." : undefined,
				action: { label: "Öffnen", onClick: () => navigate(entryPath(item.type, result.post.id)) },
			});
			await load();
		} catch (error) {
			toast.error(errorMessage(error, "Konnte nicht wiederhergestellt werden"));
		} finally {
			setBusy(null);
		}
	};

	const remove = async (item: TrashItem) => {
		if (!confirm(`„${item.title}“ endgültig löschen? Das lässt sich nicht rückgängig machen.`)) return;
		setBusy(item.id);
		try {
			await api("trash-delete", { query: { id: item.id }, post: true });
			toast.success("Endgültig gelöscht");
			await load();
		} catch (error) {
			toast.error(errorMessage(error, "Konnte nicht gelöscht werden"));
		} finally {
			setBusy(null);
		}
	};

	const emptyTrash = async () => {
		if (!data?.items.length) return;
		if (!confirm(`Alle ${data.items.length} Einträge im Papierkorb endgültig löschen? Das lässt sich nicht rückgängig machen.`)) return;
		setBusy("all");
		try {
			await api("trash-empty", { post: true });
			toast.success("Papierkorb geleert");
			await load();
		} catch (error) {
			toast.error(errorMessage(error, "Papierkorb konnte nicht geleert werden"));
		} finally {
			setBusy(null);
		}
	};

	return (
		<div className="container mx-auto space-y-6 px-4 py-4 md:py-8">
			<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
				<div>
					<h1 className="mb-1 text-2xl font-bold md:text-3xl">Papierkorb</h1>
					<p className="text-muted-foreground">
						Gelöschte {deletedWhat}
						{data && data.days > 0 ? ` – werden nach ${data.days} Tagen endgültig entfernt.` : "."}
					</p>
				</div>
				{!!data?.items.length && (
					<Button variant="outline" onClick={emptyTrash} disabled={busy !== null} className="self-start sm:self-auto">
						{busy === "all" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Trash2 className="mr-2 h-4 w-4" />}
						Papierkorb leeren
					</Button>
				)}
			</div>

			{data === null ? (
				<div className="text-muted-foreground flex justify-center py-12">
					<Loader2 className="h-6 w-6 animate-spin" />
				</div>
			) : data.items.length === 0 ? (
				<div className="text-muted-foreground rounded-lg border border-dashed px-6 py-16 text-center">
					<Trash2 className="mx-auto mb-3 h-8 w-8 opacity-40" />
					<p className="font-medium">Der Papierkorb ist leer</p>
					<p className="mt-1 text-sm">
						Gelöschte {deletedWhat} landen hier und lassen sich wiederherstellen.{" "}
						<Link to="/" className="underline">
							Zur Übersicht
						</Link>
					</p>
				</div>
			) : (
				<ul className="divide-y rounded-lg border">
					{data.items.map((item) => {
						const type = typeOf(item.type);
						const Icon = typeIcon(type?.icon ?? "file-text");
						return (
						<li key={item.id} className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center">
							<div className="flex min-w-0 flex-1 items-center gap-3">
								{item.featuredImage ? (
									<img src={item.featuredImage} alt="" className="h-12 w-16 shrink-0 rounded object-cover" />
								) : (
									<div className="bg-muted flex h-12 w-16 shrink-0 items-center justify-center rounded">
										<Icon className="text-muted-foreground h-5 w-5" />
									</div>
								)}
								<div className="min-w-0">
									<p className="truncate font-medium">
										{item.title || "Ohne Titel"}
										{collectionLabels.length > 1 && (
											<span className="text-muted-foreground ml-2 text-xs font-normal">
												{type?.singular ?? item.type}
											</span>
										)}
									</p>
									<p className="text-muted-foreground text-sm">
										Gelöscht {formatWhen(item.deletedAt)}
										{item.deletedBy ? ` von ${item.deletedBy}` : ""}
										{item.purgeAt ? ` · wird ${daysUntil(item.purgeAt)} entfernt` : ""}
									</p>
								</div>
								{item.status === "published" && (
									<Badge variant="outline" className="hidden shrink-0 sm:inline-flex" title="War veröffentlicht, bevor er gelöscht wurde">
										war online
									</Badge>
								)}
							</div>
							<div className="flex shrink-0 gap-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() => restore(item)}
									disabled={busy !== null || !type}
									className="flex-1 sm:flex-none"
									title={type ? "Als Entwurf wiederherstellen" : `Der Inhaltstyp „${item.type}“ ist nicht mehr in config.php eingetragen`}
								>
									{busy === item.id ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RotateCcw className="mr-2 h-4 w-4" />}
									Wiederherstellen
								</Button>
								<Button
									variant="ghost"
									size="sm"
									onClick={() => remove(item)}
									disabled={busy !== null}
									className="text-muted-foreground hover:text-destructive"
									title="Endgültig löschen"
									aria-label="Endgültig löschen"
								>
									<Trash2 className="h-4 w-4" />
								</Button>
							</div>
						</li>
						);
					})}
				</ul>
			)}
		</div>
	);
}
