"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
	{ href: "/", label: "Posts", icon: FileText },
	{ href: "/media", label: "Media", icon: ImageIcon },
];

export function SidebarNavLinks() {
	const pathname = usePathname();

	return (
		<nav className="flex flex-col gap-1 px-3">
			{navItems.map(({ href, label, icon: Icon }) => {
				const isActive =
					href === "/" ? pathname === "/" : pathname.startsWith(href);
				return (
					<Link
						key={href}
						href={href}
						className={cn(
							"flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
							isActive
								? "bg-primary text-primary-foreground"
								: "text-muted-foreground hover:bg-muted hover:text-foreground",
						)}
					>
						<Icon className="h-4 w-4 shrink-0" />
						{label}
					</Link>
				);
			})}
		</nav>
	);
}
