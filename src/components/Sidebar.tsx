import { useAuth } from "@/lib/auth";
import { BrandMark } from "./BrandMark";
import { SidebarNavLinks } from "./SidebarNavLinks";
import { LogoutButton } from "./LogoutButton";
import { DeployButton } from "./DeployButton";
import { SupportInfo } from "./SupportInfo";

export function Sidebar() {
	const { user, version } = useAuth();

	return (
		<aside className="flex h-screen w-60 shrink-0 flex-col border-r bg-white">
			{/* Logo / Name */}
			<div className="flex h-14 items-center border-b px-5">
				<BrandMark />
			</div>

			{/* Navigation */}
			<div className="flex-1 overflow-y-auto py-4">
				<SidebarNavLinks />
			</div>

			{/* Website aktualisieren */}
			<div className="border-t px-4 py-4">
				<DeployButton />
			</div>

			{/* Ansprechpartner */}
			<SupportInfo title="Fragen? Melde dich gern:" className="border-t px-4 py-3" />

			{/* Benutzer + Logout */}
			<div className="border-t px-4 py-3 space-y-2">
				<p
					className="truncate text-xs font-medium text-muted-foreground px-1"
					title={version ? `Flaty CMS v${version}` : undefined}
				>
					{user?.name}
				</p>
				<LogoutButton className="w-full justify-start" />
			</div>
		</aside>
	);
}
