import type { Metadata } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how Kimbo collects, uses, and protects your personal information.",
  alternates: {
    canonical: `${baseUrl}/privacy`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
    },
  },
};

export default function PrivacyPolicyPage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-32 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Privacy Policy
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Last updated: March 26, 2026
      </p>

      <div className="mt-12 space-y-10 text-base leading-relaxed text-muted-foreground">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            1. Information We Collect
          </h2>
          <p className="mt-3">
            When you create an account or use Kimbo, we may collect the
            following information:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">Account information:</strong>{" "}
              name, email address, and profile details you provide during
              registration.
            </li>
            <li>
              <strong className="text-foreground">Content data:</strong> videos
              you import, generated pages, transcripts, and any content you
              create or upload on the platform.
            </li>
            <li>
              <strong className="text-foreground">Usage data:</strong> pages
              visited, features used, crawler analytics, and interactions with
              the service.
            </li>
            <li>
              <strong className="text-foreground">Technical data:</strong> IP
              address, browser type, device information, and cookies.
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            2. How We Use Your Information
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Provide, maintain, and improve the Kimbo platform.</li>
            <li>
              Generate AI-powered pages and structured content from your videos.
            </li>
            <li>
              Display crawler analytics showing which AI bots visit your pages.
            </li>
            <li>
              Send service-related communications (e.g., account verification,
              updates).
            </li>
            <li>Ensure security and prevent abuse of the platform.</li>
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            3. Public Content
          </h2>
          <p className="mt-3">
            Pages you publish on Kimbo are publicly accessible by design. This
            includes your username, published pages, and any content within
            them. Published pages are intended to be crawled by search engines
            and AI systems. Unpublished content remains private and is only
            accessible to you.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            4. Third-Party Services
          </h2>
          <p className="mt-3">
            We use third-party services to operate the platform, including but
            not limited to:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong className="text-foreground">
                Authentication providers
              </strong>{" "}
              for account sign-in.
            </li>
            <li>
              <strong className="text-foreground">AI services</strong> to
              generate and enhance your content.
            </li>
            <li>
              <strong className="text-foreground">Analytics services</strong> to
              understand how the platform is used.
            </li>
            <li>
              <strong className="text-foreground">Hosting providers</strong> to
              store and deliver your content.
            </li>
          </ul>
          <p className="mt-3">
            These services may process your data in accordance with their own
            privacy policies.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            5. Data Retention
          </h2>
          <p className="mt-3">
            We retain your data for as long as your account is active. If you
            delete your account, we will remove your personal data and content
            within a reasonable timeframe, except where retention is required by
            law.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            6. Your Rights
          </h2>
          <p className="mt-3">
            Depending on your location, you may have the right to:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>Access the personal data we hold about you.</li>
            <li>Request correction or deletion of your data.</li>
            <li>Object to or restrict certain processing of your data.</li>
            <li>Export your data in a portable format.</li>
          </ul>
          <p className="mt-3">
            To exercise any of these rights, please contact us at the email
            address below.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            7. Cookies
          </h2>
          <p className="mt-3">
            Kimbo uses essential cookies to keep you signed in and to remember
            your preferences. We may also use analytics cookies to understand
            how the platform is used. You can control cookie settings through
            your browser.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            8. Security
          </h2>
          <p className="mt-3">
            We take reasonable measures to protect your personal information.
            However, no method of transmission over the internet or electronic
            storage is completely secure, and we cannot guarantee absolute
            security.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            9. Changes to This Policy
          </h2>
          <p className="mt-3">
            We may update this privacy policy from time to time. We will notify
            you of significant changes by posting a notice on the platform or
            sending you an email.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            10. Contact
          </h2>
          <p className="mt-3">
            If you have questions about this privacy policy, please contact us
            at{" "}
            <a
              href="mailto:contact@kimbo.ai"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              contact@kimbo.ai
            </a>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
