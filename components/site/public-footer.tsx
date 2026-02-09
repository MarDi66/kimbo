import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-t border-base-300 bg-base-200">
      <div className="footer footer-center mx-auto max-w-6xl px-4 py-6 text-base-content/70 sm:footer-horizontal sm:justify-between">
        <p className="text-sm">© {new Date().getFullYear()} Kimbo. All rights reserved.</p>
        <nav className="grid grid-flow-col gap-4 text-sm">
          <Link className="link link-hover" href="/videos">
            Videos
          </Link>
          <Link className="link link-hover" href="/login">
            Log in
          </Link>
        </nav>
      </div>
    </footer>
  );
}
