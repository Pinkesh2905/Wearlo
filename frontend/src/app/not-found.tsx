import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-bg flex flex-col items-center justify-center text-center p-4 font-sans text-ink">
      <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-2">Page Not Found</h2>
      <p className="text-secondary text-sm mb-6 max-w-sm">The digital wardrobe page you are looking for does not exist or has moved.</p>
      <Link
        href="/closet"
        className="px-6 py-2.5 bg-ink text-white font-semibold text-xs uppercase tracking-wider rounded-full hover:bg-black transition-colors"
      >
        Return to Closet
      </Link>
    </div>
  );
}

