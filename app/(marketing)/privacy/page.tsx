import { Footer } from '@/components/layout/Footer';
import { Metadata } from 'next';
import { pageMetadata } from '@/lib/pageMetadata';

export const metadata: Metadata = pageMetadata({
  path: '/privacy',
  title: 'Privacy Policy',
});

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#fff] dark:bg-[#222]">
      <main className="mx-auto w-full max-w-[540px] flex-1 px-6 py-[72px] font-sans sm:px-0">
        <h1 className="text-[20px] font-medium text-[#111] dark:text-[#eee]">
          Privacy Policy
        </h1>
        <p className="mb-4 text-[14px] text-[#666] dark:text-[#aaa]">
          Effective May 27, 2026
        </p>

        <div className="space-y-4 text-[14px] font-normal leading-relaxed text-[#666] dark:text-[#aaa]">
          <p>
            We care about your privacy and only collect information we deem
            necessary to providing your requested service. Accordingly we have
            developed this privacy policy in order for you to understand how we
            collect and use personal information. We have outlined our privacy
            policy below.
          </p>

          <ul className="list-disc space-y-4 pl-5">
            <li>
              We collect basic information from you in order to set up your
              account. For example in order to sign up for an account you must
              provide an email address, username, and display name. You may
              provide us with more information for your public profile, but we
              don&apos;t require that information to create an account.
            </li>
            <li>
              If you have an account with us we collect the information that you
              provide for your public profile. For example, if you have an
              account, your username is part of that public profile, along with
              any other information you put into your public profile, like a
              photo or an &quot;About me&quot; description. Your public profile
              information is just that — public — so please keep that in mind
              when deciding what information you would like to include.
            </li>
            <li>
              Your email will not be shared as part of your public profile,
              unless you explicitly choose to share it. Your email may be used
              to send you notifications, however this can be turned off at any
              time in your account settings.
            </li>
            <li>
              We use session cookies to keep you logged into your account, as
              well as Google Analytics cookies. By using this service you agree
              to this website storing these cookies.
            </li>
            <li>
              If you connect an AI app to your account, it can read and change
              the things you approve, and we keep a saved copy of your profile
              from before each change it makes. That app handles what it reads
              under its own privacy policy. You can disconnect an app at any
              time in Settings.
            </li>
            <li>
              We do not accept responsibility or liability for any externally
              linked sites and their respective privacy policies.
            </li>
            <li>
              Our services are not intended for — and we don’t direct them to —
              anyone under 13. We do not knowingly collect personal information
              from anyone under 13.
            </li>
          </ul>

          <p>
            By continuing to use our website and services you agree to our
            policy surrounding privacy and personal information.
          </p>
        </div>
      </main>

      <Footer />
    </div>
  );
}
