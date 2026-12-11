import { Button } from "@/components/ui/button";
import { LogOut } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";

interface LogoutButtonProps {
	className?: string;
}

export function LogoutButton({ className }: LogoutButtonProps = {}) {
	const { logout } = useAuth();

	const handleLogout = async () => {
		try {
			await logout();
			toast.success("Abgemeldet");
		} catch {
			toast.error("Abmelden fehlgeschlagen");
		}
	};

	return (
		<Button variant="outline" size="sm" onClick={handleLogout} className={className}>
			<LogOut className="mr-2 h-4 w-4" />
			Abmelden
		</Button>
	);
}
