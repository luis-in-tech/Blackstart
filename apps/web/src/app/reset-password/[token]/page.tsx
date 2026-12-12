import { ResetPasswordClient } from "@/components/ResetPasswordClient";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <main className="mx-auto flex min-h-[calc(100vh-76px)] max-w-7xl items-center justify-center px-5 py-12 sm:px-8">
      <ResetPasswordClient token={token} />
    </main>
  );
}
