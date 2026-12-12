import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Post } from "@/types/post";
import { api, errorMessage } from "@/lib/api";
import { typePath, type ContentType } from "@/lib/content-types";
import { EntryForm } from "@/components/EntryForm";

/** Eintrag einer Sammlung anlegen (/:type/new) oder bearbeiten (/:type/:id) */
export function PostEditPage({ type }: { type: ContentType }) {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [post, setPost] = useState<Post | null>(null);

	useEffect(() => {
		if (!id) return;
		let cancelled = false;
		setPost(null);
		api<Post>("post", { query: { id, type: type.key } })
			.then((data) => !cancelled && setPost(data))
			.catch((error) => {
				toast.error(errorMessage(error, "Konnte nicht geladen werden"));
				navigate(typePath(type.key), { replace: true });
			});
		return () => {
			cancelled = true;
		};
	}, [id, type.key, navigate]);

	if (id && !post) {
		return (
			<div className="flex justify-center py-12 text-muted-foreground">
				<Loader2 className="h-6 w-6 animate-spin" />
			</div>
		);
	}

	return (
		<div className="container mx-auto px-4 py-4 md:py-8">
			{/* key: Formular beim Wechsel zwischen Einträgen neu aufbauen */}
			<EntryForm key={`${type.key}:${post?.id ?? "new"}`} type={type} post={post ?? undefined} />
		</div>
	);
}

/** Einzelner Inhalt, z. B. Öffnungszeiten (/:type) */
export function SinglePage({ type }: { type: ContentType }) {
	const [entry, setEntry] = useState<Post | null>(null);

	useEffect(() => {
		let cancelled = false;
		setEntry(null);
		api<Post>("single", { query: { type: type.key } })
			.then((data) => !cancelled && setEntry(data))
			.catch((error) => toast.error(errorMessage(error, "Konnte nicht geladen werden")));
		return () => {
			cancelled = true;
		};
	}, [type.key]);

	if (!entry) {
		return (
			<div className="flex justify-center py-12 text-muted-foreground">
				<Loader2 className="h-6 w-6 animate-spin" />
			</div>
		);
	}

	return (
		<div className="container mx-auto px-4 py-4 md:py-8">
			<EntryForm key={type.key} type={type} post={entry} />
		</div>
	);
}
