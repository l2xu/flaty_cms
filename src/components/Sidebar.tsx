import { auth } from "@/lib/auth";
import { FileText } from "lucide-react";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { LogoutButton } from "./LogoutButton";

export async function Sidebar() {
	const session = await auth();

	if (!session?.user) {
		return null;
	}

	return (
		<aside className="flex h-screen w-56 shrink-0 flex-col border-r bg-white">
			{/* Logo */}
			<div className="flex h-14 items-center gap-2.5 border-b px-5">
				<FileText className="h-5 w-5 shrink-0" />
				<span className="text-base font-semibold">Flaty CMS</span>
			</div>

			{/* Navigation */}
			<div className="flex-1 overflow-y-auto py-4">
				<SidebarNavLinks />
			</div>

			{/* Footer: user + logout */}
			<div className="border-t px-4 py-3 space-y-2">
				<p className="truncate text-xs font-medium text-muted-foreground px-1">
					{session.user.name}
				</p>
				<LogoutButton className="w-full justify-start" />
			</div>
		</aside>
	);
}
