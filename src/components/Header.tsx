import Link from "next/link";
import { LogoutButton } from "./LogoutButton";
import { auth } from "@/lib/auth";
import { FileText, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TriggerDeploymentButton } from "./TriggerDeploymentButton";

export async function Header() {
	const session = await auth();

	// Don't render header if user is not logged in
	if (!session?.user) {
		return null;
	}

	return (
		<header className="border-b bg-white">
			<div className="container mx-auto flex h-16 items-center justify-between px-4">
				<Link href="/" className="flex items-center gap-2 font-semibold">
					<FileText className="h-6 w-6" />
					<span className="text-xl">Flaty CMS</span>
				</Link>

				<div className="flex items-center gap-3">
					<TriggerDeploymentButton />
					<span className="text-sm text-gray-600">{session.user.name}</span>
					<LogoutButton />
				</div>
			</div>
		</header>
	);
}
