import { ResetPasswordClient } from "@/components/ResetPasswordClient";

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-5 py-12 sm:px-8">
      <ResetPasswordClient token={token} />
    </main>
  );
}

