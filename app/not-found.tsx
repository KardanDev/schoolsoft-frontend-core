import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="text-2xl font-semibold">Organization unavailable</h1>
      <p className="mt-2 text-sm text-muted">This organization may have moved or you may not have access.</p>
      <Link href="/" className="mt-5 inline-block font-medium text-accent hover:underline">All organizations</Link>
    </main>
  );
}
