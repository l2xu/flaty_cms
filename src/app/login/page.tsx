import { LoginForm } from "@/components/LoginForm";

export default function LoginPage() {
	return (
		<div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12 sm:px-6 lg:px-8">
			<div className="w-full max-w-md space-y-8">
				<div className="text-center">
					<h1 className="text-3xl font-bold tracking-tight text-gray-900">
						Flaty CMS
					</h1>
					<p className="mt-2 text-sm text-gray-600">
						Sign in to manage your blog content
					</p>
				</div>

				<div className="rounded-lg bg-white px-8 py-10 shadow-md">
					<LoginForm />
				</div>
			</div>
		</div>
	);
}
