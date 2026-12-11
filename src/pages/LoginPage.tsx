import { LoginForm } from "@/components/LoginForm";
import { useAuth } from "@/lib/auth";

export function LoginPage() {
	const { siteName, setupError } = useAuth();

	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
			<div className="w-full max-w-md space-y-8">
				<div className="text-center">
					<h1 className="text-3xl font-bold tracking-tight text-gray-900">{siteName}</h1>
					<p className="mt-2 text-sm text-gray-600">Anmelden, um Inhalte zu bearbeiten</p>
				</div>

				{setupError && (
					<div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
						<p className="font-medium">Einrichtung unvollständig</p>
						<p className="mt-1">{setupError}</p>
					</div>
				)}

				<div className="rounded-lg bg-white px-8 py-10 shadow-md">
					<LoginForm />
				</div>
			</div>
		</div>
	);
}
