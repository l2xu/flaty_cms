import { FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

interface BrandMarkProps {
	size?: "sm" | "lg";
	className?: string;
}

/** Logo und/oder Name aus config.php → branding */
export function BrandMark({ size = "sm", className }: BrandMarkProps) {
	const { branding } = useAuth();
	const large = size === "lg";
	const showName = branding.showName || !branding.logo;

	return (
		<div
			className={cn("flex min-w-0 items-center", large ? "flex-col gap-4" : "gap-2.5", className)}
			title={branding.name}
		>
			{branding.logo ? (
				<img
					src={branding.logo}
					alt={showName ? "" : branding.name}
					className={cn("shrink-0 object-contain", large ? "max-h-16 max-w-60" : "max-h-8 max-w-36")}
				/>
			) : (
				!large && <FileText className="h-5 w-5 shrink-0" />
			)}
			{showName && (
				<span
					className={cn(
						"truncate font-semibold",
						large ? "text-3xl font-bold tracking-tight text-gray-900" : "text-base",
					)}
				>
					{branding.name}
				</span>
			)}
		</div>
	);
}
