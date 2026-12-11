import { Post } from "@/types/post";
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
import { useAuth } from "@/lib/auth";
import { useDeploy, type AutoDeployResult } from "@/lib/deploy";

interface PostListProps {
	posts: Post[];
	viewMode: "grid" | "table";
	/** Nach Löschen/Veröffentlichen neu laden */
	onChanged: () => void;
}

export function PostList({ posts, viewMode, onChanged }: PostListProps) {
	const { labels } = useAuth();
	const { announce } = useDeploy();

	const handleDelete = async (id: string) => {
		const title = posts.find((p) => p.id === id)?.title ?? "";
		if (!confirm(`${labels.post} „${title}“ wirklich löschen?`)) {
			return;
		}
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-delete", { query: { id }, post: true });
			announce(`${labels.post} gelöscht`, result.deploy);
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht gelöscht werden`));
		}
	};

	const handlePublish = async (id: string) => {
		try {
			const result = await api<{ deploy: AutoDeployResult | null }>("post-publish", { query: { id }, post: true });
			announce(`${labels.post} veröffentlicht`, result.deploy);
			onChanged();
		} catch (error) {
			toast.error(errorMessage(error, `${labels.post} konnte nicht veröffentlicht werden`));
		}
	};

	if (posts.length === 0) {
		return (
			<div className="flex flex-col items-center justify-center py-12 text-center">
				<p className="text-muted-foreground mb-4">Keine {labels.posts} gefunden</p>
				<Button asChild>
					<Link to="/posts/new">{labels.newPost}</Link>
				</Button>
			</div>
		);
	}

	// Grid View
	if (viewMode === "grid") {
		return (
			<div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
				{posts.map((post) => (
					<PostCard key={post.id} post={post} />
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
						<TableHead>Titel</TableHead>
						<TableHead>Autor</TableHead>
						<TableHead>Status</TableHead>
						<TableHead>Erstellt</TableHead>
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
										to={`/posts/${post.id}`}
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
							<TableCell>{post.author}</TableCell>
							<TableCell>
								<Badge
									variant={
										post.status === "published" ? "default" : "secondary"
									}
								>
									{statusLabel(post.status)}
								</Badge>
							</TableCell>
							<TableCell>{formatDate(post.createdAt)}</TableCell>
							<TableCell>
								{post.publishedAt ? formatDate(post.publishedAt) : "-"}
							</TableCell>
							<TableCell className="text-right">
								<div className="flex justify-end gap-2">
									<Button asChild size="sm" variant="ghost">
										<Link to={`/posts/${post.id}`} title="Bearbeiten">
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
										title="Löschen"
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
