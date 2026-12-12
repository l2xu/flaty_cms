import type { Post } from "@/types/post";
import { PostCard } from "@/components/PostCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Edit, Trash2, CheckCircle } from "lucide-react";
import { Link } from "react-router";
import { toast } from "sonner";
import { api, errorMessage } from "@/lib/api";
import { formatDate, statusLabel } from "@/lib/format";
import { useDeploy, type AutoDeployResult } from "@/lib/deploy";
import { entryPath, formatFieldValue, newEntryPath, summaryColumn, type ContentType } from "@/lib/content-types";

interface PostListProps {
	type: ContentType;
	posts: Post[];
	/** true = es gibt Einträge, aber keiner passt zum Filter */
	filtered?: boolean;
	viewMode: "grid" | "table";
	/** Nach Löschen/Veröffentlichen neu laden */
	onChanged: () => void;
}

export function PostList({ type, posts, filtered = false, viewMode, onChanged }: PostListProps) {
	const { announce } = useDeploy();
	const column = summaryColumn(type);

	// Löschen = in den Papierkorb; Veröffentlichtes nur nach Rückfrage, weil es von der Website verschwindet
	const handleDelete = async (id: string) => {
		const post = posts.find((p) => p.id === id);
		const title = post?.title ?? "";
		if (
			post?.status === "published" &&
			!confirm(`„${title}“ löschen? Der Eintrag verschwindet mit dem nächsten Website-Update von der Website. Im Papierkorb lässt er sich wiederherstellen.`)
		) {
			return;
		}
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-delete", {
				query: { id, type: type.key },
				post: true,
			});
			const undo = async () => {
				try {
					const restored = await api<{ deploy: AutoDeployResult | null }>("trash-restore", {
						query: { id },
						body: { keepStatus: true },
					});
					announce(`${type.singular} wiederhergestellt`, restored.deploy);
					onChanged();
				} catch (error) {
					toast.error(errorMessage(error, "Konnte nicht wiederhergestellt werden"));
				}
			};
			announce(`„${title}“ in den Papierkorb gelegt`, result.deploy, {
				action: { label: "Rückgängig", onClick: undo },
				duration: 8000,
			});
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, `${type.singular} konnte nicht gelöscht werden`));
		}
	};

	const handlePublish = async (id: string) => {
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-publish", {
				query: { id, type: type.key },
				post: true,
			});
			announce(`${type.singular} veröffentlicht`, result.deploy);
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, `${type.singular} konnte nicht veröffentlicht werden`));
		}
	};

	if (posts.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center py-12 text-center">
				<p className="text-muted-foreground mb-4">
					{filtered ? `Keine ${type.plural} gefunden` : `Noch keine ${type.plural} angelegt`}
				</p>
				<Button asChild>
					<Link to={newEntryPath(type.key)}>{type.newLabel}</Link>
				</Button>
			</div>
		);
	}

	// Grid View
	if (viewMode === "grid") {
		return (
			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
				{posts.map((post) => (
					<PostCard key={post.id} type={type} post={post} />
				))}
			</div>
		);
	}

	// Table View
	return (
		<div className="border rounded-lg">
			<Table>
				<TableHeader>
					<TableRow>
						<TableHead>{type.title.label}</TableHead>
						<TableHead className="hidden lg:table-cell">{column ? column.label : "Autor"}</TableHead>
						<TableHead>Status</TableHead>
						<TableHead className="hidden lg:table-cell">Erstellt</TableHead>
						<TableHead>Veröffentlicht</TableHead>
						<TableHead className="text-right">Aktionen</TableHead>
					</TableRow>
				</TableHeader>
				<TableBody>
					{posts.map((post) => (
						<TableRow key={post.id}>
							<TableCell className="font-medium">
								<div>
									<Link
										to={entryPath(type.key, post.id)}
										className="hover:underline"
									>
										{post.title}
									</Link>
									{post.tags && post.tags.length > 0 && (
										<div className="flex flex-wrap gap-1 mt-1">
											{post.tags.map((tag) => (
												<Badge key={tag} variant="outline" className="text-xs">
													{tag}
												</Badge>
											))}
										</div>
									)}
								</div>
							</TableCell>
							<TableCell className="hidden lg:table-cell">
								{column ? formatFieldValue(column, post.fields?.[column.key]) || "–" : post.author}
							</TableCell>
							<TableCell>
								<Badge
									variant={
										post.status === "published" ? "default" : "secondary"
									}
								>
									{statusLabel(post.status)}
								</Badge>
							</TableCell>
							<TableCell className="hidden lg:table-cell">{formatDate(post.createdAt)}</TableCell>
							<TableCell>
								{post.publishedAt ? formatDate(post.publishedAt) : "-"}
							</TableCell>
							<TableCell className="text-right">
								<div className="flex justify-end gap-2">
									<Button asChild size="sm" variant="ghost">
										<Link to={entryPath(type.key, post.id)} title="Bearbeiten">
											<Edit className="h-4 w-4" />
										</Link>
									</Button>
									{post.status === "draft" && (
										<Button
											size="sm"
											variant="ghost"
											onClick={() => handlePublish(post.id)}
											title="Veröffentlichen"
										>
											<CheckCircle className="h-4 w-4" />
										</Button>
									)}
									<Button
										size="sm"
										variant="ghost"
										onClick={() => handleDelete(post.id)}
										title="In den Papierkorb"
									>
										<Trash2 className="h-4 w-4 text-destructive" />
									</Button>
								</div>
							</TableCell>
						</TableRow>
					))}
				</TableBody>
			</Table>
		</div>
	);
}
