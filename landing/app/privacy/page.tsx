import type { Metadata } from 'next';
import { StickyHeader } from '@/components/StickyHeader';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Privacy Policy - Gabby AI | AI Phone Assistant for Pizza Shops',
  description: 'Learn how Gabby AI collects, uses, and protects your personal information.',
};

export default function PrivacyPage() {
  return (
    <>
      <StickyHeader />

      {/* Hero Section */}
      <section className="bg-linear-to-br from-primary-50 to-white py-24 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">Privacy Policy</h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              Last updated: January 2025
            </p>
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-20 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="prose prose-lg max-w-none">
            <h2 className="text-3xl font-bold mb-4">1. Introduction</h2>
            <p className="text-gray-700 mb-6">
              Welcome to Gabby AI. We respect your privacy and are committed to protecting your personal data. This privacy policy will inform you about how we look after your personal data and tell you about your privacy rights.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">2. Information We Collect</h2>
            <p className="text-gray-700 mb-4">We may collect, use, store and transfer different kinds of personal data about you:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li><strong>Identity Data:</strong> First name, last name, business name</li>
              <li><strong>Contact Data:</strong> Email address, telephone numbers, business address</li>
              <li><strong>Technical Data:</strong> IP address, browser type, device information</li>
              <li><strong>Usage Data:</strong> Information about how you use our website and services</li>
              <li><strong>Call Data:</strong> Phone call recordings, transcripts, order information (for service improvement)</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">3. How We Use Your Information</h2>
            <p className="text-gray-700 mb-4">We will only use your personal data when the law allows us to. Most commonly, we will use your personal data in the following circumstances:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li>To provide and maintain our AI phone assistant service</li>
              <li>To process orders and transactions</li>
              <li>To improve our AI models and service quality</li>
              <li>To communicate with you about your account and services</li>
              <li>To comply with legal obligations</li>
              <li>To detect and prevent fraud or abuse</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">4. Data Security</h2>
            <p className="text-gray-700 mb-6">
              We have put in place appropriate security measures to prevent your personal data from being accidentally lost, used, or accessed in an unauthorized way. All data is encrypted in transit and at rest. We limit access to your personal data to those employees and partners who have a business need to know.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">5. Data Retention</h2>
            <p className="text-gray-700 mb-6">
              We will only retain your personal data for as long as necessary to fulfill the purposes we collected it for, including for the purposes of satisfying any legal, accounting, or reporting requirements. Call recordings are typically retained for 90 days unless required for dispute resolution.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">6. Your Legal Rights</h2>
            <p className="text-gray-700 mb-4">Under data protection laws, you have rights including:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li>Right to access your personal data</li>
              <li>Right to correct inaccurate data</li>
              <li>Right to erasure of your data</li>
              <li>Right to restrict processing</li>
              <li>Right to data portability</li>
              <li>Right to object to processing</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">7. Cookies</h2>
            <p className="text-gray-700 mb-6">
              Our website uses cookies to distinguish you from other users and to provide you with a good experience. By continuing to browse the site, you are agreeing to our use of cookies. You can set your browser to refuse cookies, but some features may not work properly.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">8. Third-Party Services</h2>
            <p className="text-gray-700 mb-6">
              We may share your data with trusted third-party service providers who assist us in operating our service (e.g., cloud hosting, payment processing). These providers are bound by strict confidentiality agreements and are only permitted to use your data for specified purposes.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">9. International Transfers</h2>
            <p className="text-gray-700 mb-6">
              We primarily store and process data within the UK and EU. If we transfer data internationally, we ensure appropriate safeguards are in place to protect your information.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">10. Changes to This Policy</h2>
            <p className="text-gray-700 mb-6">
              We may update this privacy policy from time to time. We will notify you of any changes by posting the new privacy policy on this page and updating the "Last updated" date.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">11. Contact Us</h2>
            <p className="text-gray-700 mb-6">
              If you have any questions about this privacy policy or our privacy practices, please contact us at:
            </p>
            <p className="text-gray-700 mb-2">
              <strong>Email:</strong> <a href="mailto:privacy@gabby-ai.com" className="text-primary-500 hover:text-primary-600">privacy@gabby-ai.com</a>
            </p>
            <p className="text-gray-700 mb-6">
              <strong>Address:</strong> London, United Kingdom
            </p>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
