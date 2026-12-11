import { NavLink, useLocation } from "react-router";
import { ExternalLink, FileText, ImageIcon, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const itemClass = "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors";
const inactiveClass = "text-muted-foreground hover:bg-muted hover:text-foreground";

export function SidebarNavLinks() {
	const { labels, branding } = useAuth();
	const { pathname } = useLocation();

	const navItems = [
		{ to: "/", label: labels.posts, icon: FileText, end: false },
		{ to: "/media", label: "Medien", icon: ImageIcon, end: true },
		{ to: "/trash", label: "Papierkorb", icon: Trash2, end: true },
	];

	return (
		<nav className="flex flex-col gap-1 px-3">
			{navItems.map(({ to, label, icon: Icon, end }) => (
				<NavLink
					key={to}
					to={to}
					end={end}
					className={({ isActive }) => {
						// Die Liste bleibt auch beim Anlegen und Bearbeiten markiert (/posts/…)
						const active = to === "/" ? pathname === "/" || pathname.startsWith("/posts") : isActive;
						return cn(itemClass, active ? "bg-primary text-primary-foreground" : inactiveClass);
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
