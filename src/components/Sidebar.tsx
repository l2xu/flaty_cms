import { FileText } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { LogoutButton } from "./LogoutButton";
import { DeployButton } from "./DeployButton";

export function Sidebar() {
	const { user, siteName, version } = useAuth();

	return (
		<aside className="flex h-screen w-60 shrink-0 flex-col border-r bg-white">
			{/* Logo */}
			<div className="flex h-14 items-center gap-2.5 border-b px-5">
				<FileText className="h-5 w-5 shrink-0" />
				<span className="truncate text-base font-semibold">{siteName}</span>
			</div>

			{/* Navigation */}
			<div className="flex-1 overflow-y-auto py-4">
				<SidebarNavLinks />
			</div>

			{/* Website aktualisieren */}
			<div className="border-t px-4 py-4">
				<DeployButton />
			</div>

			{/* Benutzer + Logout */}
			<div className="border-t px-4 py-3 space-y-2">
				<p className="truncate text-xs font-medium text-muted-foreground px-1">
					{user?.name}
					{version && <span className="font-normal opacity-60"> · v{version}</span>}
				</p>
				<LogoutButton className="w-full justify-start" />
			</div>
		</aside>
	);
}
