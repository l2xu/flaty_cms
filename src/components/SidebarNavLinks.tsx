import { NavLink, useLocation } from "react-router";
import { ExternalLink, ImageIcon, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { typeIcon, typePath } from "@/lib/content-types";
import { cn } from "@/lib/utils";

const itemClass = "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors";
const inactiveClass = "text-muted-foreground hover:bg-muted hover:text-foreground";

export function SidebarNavLinks() {
	const { types, branding } = useAuth();
	const { pathname } = useLocation();

	const navItems = [
		// Inhaltstypen in der Reihenfolge aus config.php
		...types.map((type) => ({ to: typePath(type.key), label: type.label, icon: typeIcon(type.icon) })),
		{ to: "/media", label: "Medien", icon: ImageIcon },
		{ to: "/trash", label: "Papierkorb", icon: Trash2 },
	];

	return (
		<nav className="flex flex-col gap-1 px-3">
			{navItems.map(({ to, label, icon: Icon }, index) => (
				<NavLink
					key={to}
					to={to}
					className={() => {
						// Die Liste bleibt auch beim Anlegen und Bearbeiten markiert (/team/…)
						const active = pathname === to || pathname.startsWith(`${to}/`);
						return cn(
							itemClass,
							active ? "bg-primary text-primary-foreground" : inactiveClass,
							index === types.length && "mt-2",
						);
					}}
				>
					<Icon className="h-4 w-4 shrink-0" />
					<span className="truncate">{label}</span>
				</NavLink>
			))}

			{branding.websiteUrl && (
				<a
					href={branding.websiteUrl}
					target="_blank"
					rel="noopener noreferrer"
					className={cn(itemClass, inactiveClass, "mt-2")}
				>
					<ExternalLink className="h-4 w-4 shrink-0" />
					Website ansehen
				</a>
			)}
		</nav>
	);
}
