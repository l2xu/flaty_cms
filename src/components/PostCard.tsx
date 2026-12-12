import type { Post } from "@/types/post";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router";
import { formatDate, statusLabel } from "@/lib/format";
import { entryPath, previewImage, summaryFields, typeIcon, type ContentType } from "@/lib/content-types";

interface PostCardProps {
	type: ContentType;
	post: Post;
}

export function PostCard({ type, post }: PostCardProps) {
	const Icon = typeIcon(type.icon);
	const image = previewImage(type, post);
	const summary = summaryFields(type, post, 2);

	return (
		<Link
			to={entryPath(type.key, post.id)}
			className="focus-visible:ring-ring/50 block rounded-xl outline-none focus-visible:ring-[3px]"
		>
			<Card className="flex h-full flex-col overflow-hidden transition-all hover:scale-[1.02] hover:shadow-lg">
				{/* Vorschaubild: Titelbild oder erstes Bild aus eigenen Feldern */}
				<div className={`bg-muted flex items-center justify-center ${image ? "aspect-video" : "h-24 md:h-auto md:aspect-video"}`}>
					{image ? (
						<img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
					) : (
						<Icon className="text-muted-foreground h-12 w-12" />
					)}
				</div>

				<CardHeader>
					<div className="flex items-start justify-between gap-2">
						<CardTitle className="line-clamp-2 min-w-0 break-words hyphens-auto" lang="de">
							{post.title}
						</CardTitle>
						<Badge variant={post.status === "published" ? "default" : "secondary"} className="shrink-0">
							{statusLabel(post.status)}
						</Badge>
					</div>
					{post.excerpt && <CardDescription className="line-clamp-2">{post.excerpt}</CardDescription>}
				</CardHeader>

				<CardContent className="flex-1">
					<div className="text-muted-foreground space-y-2 text-sm">
						{summary.length > 0 ? (
							<>
								{summary.map(({ field, text }) => (
									<div key={field.key} className="truncate">
										<span className="font-medium">{field.label}:</span> {text}
									</div>
								))}
								<div>
									<span className="font-medium">Geändert:</span> {formatDate(post.updatedAt)}
								</div>
							</>
						) : (
							<>
								<div>
									<span className="font-medium">Autor:</span> {post.author}
								</div>
								<div>
									<span className="font-medium">Erstellt:</span> {formatDate(post.createdAt)}
								</div>
								{post.publishedAt && (
									<div>
										<span className="font-medium">Veröffentlicht:</span> {formatDate(post.publishedAt)}
									</div>
								)}
							</>
						)}
						{post.tags && post.tags.length > 0 && (
							<div className="mt-2 flex flex-wrap gap-1">
								{post.tags.map((tag) => (
									<Badge key={tag} variant="outline" className="text-xs">
										{tag}
									</Badge>
								))}
							</div>
						)}
					</div>
				</CardContent>
			</Card>
		</Link>
	);
}
