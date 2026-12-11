import { NavLink } from "react-router";
import { FileText, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
	{ to: "/", label: "Beiträge", icon: FileText, end: false },
	{ to: "/media", label: "Medien", icon: ImageIcon, end: true },
];

export function SidebarNavLinks() {
	return (
		<nav className="flex flex-col gap-1 px-3">
			{navItems.map(({ to, label, icon: Icon, end }) => (
				<NavLink
					key={to}
					to={to}
					end={end}
					className={({ isActive }) => {
						// „Beiträge“ ist auch beim Bearbeiten eines Beitrags aktiv, aber nicht unter /media
						const active = to === "/" ? isActive && !location.hash.startsWith("#/media") : isActive;
						return cn(
							"flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
							active
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						);
					}}
				>
					<Icon className="h-4 w-4 shrink-0" />
					{label}
				</NavLink>
			))}
		</nav>
	);
}
