import { LifeBuoy } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface SupportInfoProps {
	/** Überschrift, z. B. „Fragen?“ */
	title: string;
	className?: string;
}

/** Ansprechpartner aus config.php → branding.support */
export function SupportInfo({ title, className }: SupportInfoProps) {
	const { support } = useAuth().branding;
	if (!support) return null;

	const linkClass = "block truncate pl-5 hover:text-foreground hover:underline";

	return (
		<div className={cn("space-y-1 text-xs text-muted-foreground", className)}>
			<p className="flex items-center gap-1.5 font-medium text-foreground/80">
				<LifeBuoy className="h-3.5 w-3.5 shrink-0" />
				{title}
			</p>
			{support.name && <p className="truncate pl-5">{support.name}</p>}
			{support.email && (
				<a className={linkClass} href={`mailto:${support.email}`}>
					{support.email}
				</a>
			)}
			{support.phone && (
				<a className={linkClass} href={`tel:${support.phone.replace(/[^\d+]/g, "")}`}>
					{support.phone}
				</a>
			)}
			{support.url && (
				<a className={linkClass} href={support.url} target="_blank" rel="noopener noreferrer">
					{support.url.replace(/^https?:\/\//, "").replace(/\/$/, "")}
				</a>
			)}
		</div>
	);
}
