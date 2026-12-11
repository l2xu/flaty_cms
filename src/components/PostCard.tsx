import { Post } from "@/types/post";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText } from "lucide-react";
import { useNavigate } from "react-router";
import { formatDate, statusLabel } from "@/lib/format";

interface PostCardProps {
	post: Post;
}

export function PostCard({ post }: PostCardProps) {
	const navigate = useNavigate();

	const handleCardClick = () => {
		navigate(`/posts/${post.id}`);
	};

	return (
		<Card
			className="flex flex-col overflow-hidden hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02]"
			onClick={handleCardClick}
		>
			{/* Featured Image */}
			<div className={`bg-muted flex items-center justify-center ${post.featuredImage ? "aspect-video" : "h-24 md:h-auto md:aspect-video"}`}>
				{post.featuredImage ? (
					<img
						src={post.featuredImage}
						alt={post.title}
						className="w-full h-full object-cover"
					/>
				) : (
					<FileText className="h-12 w-12 text-muted-foreground" />
				)}
			</div>

			<CardHeader>
				<div className="flex items-start justify-between gap-2">
					<CardTitle className="line-clamp-2">{post.title}</CardTitle>
					<Badge
						variant={post.status === "published" ? "default" : "secondary"}
					>
						{statusLabel(post.status)}
					</Badge>
				</div>
				{post.excerpt && (
					<CardDescription className="line-clamp-2">
						{post.excerpt}
					</CardDescription>
				)}
			</CardHeader>

			<CardContent className="flex-1">
				<div className="space-y-2 text-sm text-muted-foreground">
					<div>
						<span className="font-medium">Autor:</span> {post.author}
					</div>
					<div>
						<span className="font-medium">Erstellt:</span>{" "}
						{formatDate(post.createdAt)}
					</div>
					{post.publishedAt && (
						<div>
							<span className="font-medium">Veröffentlicht:</span>{" "}
							{formatDate(post.publishedAt)}
						</div>
					)}
					{post.tags && post.tags.length > 0 && (
						<div className="flex flex-wrap gap-1 mt-2">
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
	);
}
