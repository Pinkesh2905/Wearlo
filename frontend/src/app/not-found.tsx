import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center p-4">
      <h2 className="text-3xl font-bold text-white mb-2">Page Not Found</h2>
      <p className="text-text-muted text-sm mb-6">Could not find requested resource</p>
      <Link
        href="/closet"
        className="px-4 py-2 bg-amber-500 text-black font-semibold rounded-lg hover:bg-amber-400 transition-colors"
      >
        Return to Closet
      </Link>
    </div>
  );
}
