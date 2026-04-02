import Link from "next/link";
import type { Metadata } from "next";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Read the terms and conditions that govern your use of the Kimbo platform.",
  alternates: {
    canonical: `${baseUrl}/terms`,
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

export default function TermsOfServicePage() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-32 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
        Terms of Service
      </h1>
      <p className="mt-4 text-sm text-muted-foreground">
        Last updated: March 26, 2026
      </p>

      <div className="mt-12 space-y-10 text-base leading-relaxed text-muted-foreground">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            1. Acceptance of Terms
          </h2>
          <p className="mt-3">
            By accessing or using Kimbo, you agree to be bound by these Terms of
            Service. If you do not agree to these terms, you may not use the
            platform.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            2. Description of Service
          </h2>
          <p className="mt-3">
            Kimbo is a platform that turns video content into structured,
            AI-readable pages. The service includes video importing, AI-powered
            page generation, content editing, publishing, and crawler analytics.
            Kimbo is currently in early access, and features may change without
            notice.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            3. Account Registration
          </h2>
          <p className="mt-3">
            To use Kimbo, you must create an account and provide accurate
            information. You are responsible for maintaining the security of your
            account credentials and for all activity that occurs under your
            account.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            4. Your Content
          </h2>
          <p className="mt-3">
            You retain ownership of all content you upload or create on Kimbo,
            including videos, transcripts, and generated pages. By publishing
            content on Kimbo, you grant us a non-exclusive, worldwide,
            royalty-free license to host, display, and distribute that content as
            part of the service, including making it accessible to search engines
            and AI crawlers.
          </p>
          <p className="mt-3">
            You are solely responsible for the content you publish. You
            represent that you have all necessary rights to the content you
            upload and that it does not violate any third-party rights.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            5. Acceptable Use
          </h2>
          <p className="mt-3">You agree not to use Kimbo to:</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              Upload or distribute content that is illegal, harmful, or
              infringes on intellectual property rights.
            </li>
            <li>
              Impersonate another person or misrepresent your affiliation with
              any entity.
            </li>
            <li>
              Attempt to gain unauthorized access to the platform or other
              users&apos; accounts.
            </li>
            <li>
              Use automated tools to scrape, crawl, or overload the platform
              beyond normal usage.
            </li>
            <li>
              Distribute malware, spam, or any form of unsolicited
              communications through the platform.
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            6. AI-Generated Content
          </h2>
          <p className="mt-3">
            Kimbo uses artificial intelligence to generate page content from your
            videos. While we strive for accuracy, AI-generated content may
            contain errors or inaccuracies. You are responsible for reviewing and
            editing generated content before publishing. Kimbo is not liable for
            any issues arising from AI-generated content.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            7. Intellectual Property
          </h2>
          <p className="mt-3">
            The Kimbo platform, including its design, code, branding, and
            documentation, is the property of Kimbo and is protected by
            intellectual property laws. You may not copy, modify, or distribute
            any part of the platform without our prior written consent.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            8. Termination
          </h2>
          <p className="mt-3">
            We may suspend or terminate your account at our discretion if you
            violate these terms or engage in conduct that is harmful to the
            platform or other users. You may delete your account at any time. On
            termination, your published content will be removed from public
            access.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            9. Disclaimer of Warranties
          </h2>
          <p className="mt-3">
            Kimbo is provided &quot;as is&quot; and &quot;as available&quot;
            without warranties of any kind, either express or implied. We do not
            guarantee that the service will be uninterrupted, error-free, or
            that AI-generated content will be accurate or complete.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            10. Limitation of Liability
          </h2>
          <p className="mt-3">
            To the maximum extent permitted by law, Kimbo and its team shall not
            be liable for any indirect, incidental, special, or consequential
            damages arising from your use of the platform, including but not
            limited to loss of revenue, data, or business opportunities.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            11. Changes to These Terms
          </h2>
          <p className="mt-3">
            We may update these terms from time to time. Continued use of the
            platform after changes are posted constitutes your acceptance of the
            updated terms. We will notify you of significant changes by posting
            a notice on the platform.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            12. Governing Law
          </h2>
          <p className="mt-3">
            These terms are governed by and construed in accordance with
            applicable law. Any disputes arising from these terms or your use of
            Kimbo will be resolved in the competent courts of the applicable
            jurisdiction.
          </p>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-foreground">
            13. Contact
          </h2>
          <p className="mt-3">
            If you have questions about these terms, please contact us at{" "}
            <a
              href="mailto:contact@kimbo.ai"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              contact@kimbo.ai
            </a>{" "}
            or visit our{" "}
            <Link
              href="/privacy"
              className="text-primary underline underline-offset-4 hover:text-primary/80"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
