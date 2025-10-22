import type { Metadata } from 'next';
import { StickyHeader } from '@/components/StickyHeader';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'Terms of Service - Gabby AI | AI Phone Assistant for Pizza Shops',
  description: 'Read the terms and conditions for using Gabby AI services.',
};

export default function TermsPage() {
  return (
    <>
      <StickyHeader />

      {/* Hero Section */}
      <section className="bg-linear-to-br from-primary-50 to-white py-24 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">Terms of Service</h1>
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
            <h2 className="text-3xl font-bold mb-4">1. Agreement to Terms</h2>
            <p className="text-gray-700 mb-6">
              By accessing and using Gabby AI's services, you agree to be bound by these Terms of Service and all applicable laws and regulations. If you do not agree with any of these terms, you are prohibited from using our services.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">2. Description of Service</h2>
            <p className="text-gray-700 mb-6">
              Gabby AI provides an artificial intelligence-powered phone assistant service designed to handle phone orders for pizza shops and restaurants. Our service includes call answering, order taking, order confirmation, and integration with kitchen printing systems.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">3. Account Registration</h2>
            <p className="text-gray-700 mb-4">To use our service, you must:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li>Provide accurate, current, and complete information during registration</li>
              <li>Maintain and update your information to keep it accurate and current</li>
              <li>Maintain the security of your account credentials</li>
              <li>Notify us immediately of any unauthorized use of your account</li>
              <li>Be responsible for all activities that occur under your account</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">4. Subscription and Payment</h2>
            <p className="text-gray-700 mb-4">Our service is provided on a subscription basis:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li>Subscriptions are billed monthly in advance</li>
              <li>All fees are non-refundable except as required by law</li>
              <li>We reserve the right to change our pricing with 30 days' notice</li>
              <li>You may cancel your subscription at any time, effective at the end of the current billing period</li>
              <li>A 14-day free trial is available for new customers (no credit card required)</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">5. Acceptable Use</h2>
            <p className="text-gray-700 mb-4">You agree not to:</p>
            <ul className="list-disc pl-6 text-gray-700 mb-6 space-y-2">
              <li>Use the service for any unlawful purpose</li>
              <li>Attempt to gain unauthorized access to our systems</li>
              <li>Interfere with or disrupt the service or servers</li>
              <li>Use the service to transmit spam, viruses, or malicious code</li>
              <li>Reverse engineer, decompile, or disassemble any part of the service</li>
              <li>Resell or redistribute the service without our written permission</li>
            </ul>

            <h2 className="text-3xl font-bold mb-4 mt-12">6. Service Availability</h2>
            <p className="text-gray-700 mb-6">
              While we strive to provide 24/7 service availability, we do not guarantee uninterrupted access. We may suspend or restrict access for maintenance, updates, or other operational reasons. We are not liable for any losses resulting from service interruptions.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">7. AI Service Limitations</h2>
            <p className="text-gray-700 mb-6">
              Our AI service is designed to handle standard pizza orders accurately. However, AI technology has limitations. We do not guarantee 100% accuracy in all situations. You remain responsible for verifying orders and maintaining quality control for your business.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">8. Data and Privacy</h2>
            <p className="text-gray-700 mb-6">
              Your use of the service is also governed by our Privacy Policy. By using our service, you consent to the collection and use of information as described in our Privacy Policy.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">9. Intellectual Property</h2>
            <p className="text-gray-700 mb-6">
              All content, features, and functionality of our service are owned by Gabby AI and are protected by copyright, trademark, and other intellectual property laws. You may not copy, modify, distribute, or create derivative works without our express written permission.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">10. Limitation of Liability</h2>
            <p className="text-gray-700 mb-6">
              To the maximum extent permitted by law, Gabby AI shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including lost profits or business opportunities, resulting from your use of or inability to use the service.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">11. Indemnification</h2>
            <p className="text-gray-700 mb-6">
              You agree to indemnify and hold harmless Gabby AI from any claims, damages, losses, liabilities, and expenses arising from your use of the service or violation of these Terms.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">12. Termination</h2>
            <p className="text-gray-700 mb-6">
              We may terminate or suspend your account immediately, without prior notice, for any breach of these Terms. Upon termination, your right to use the service will immediately cease. All provisions which by their nature should survive termination shall survive.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">13. Modifications to Service</h2>
            <p className="text-gray-700 mb-6">
              We reserve the right to modify, suspend, or discontinue any part of our service at any time. We will provide reasonable notice of significant changes when possible.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">14. Governing Law</h2>
            <p className="text-gray-700 mb-6">
              These Terms shall be governed by and construed in accordance with the laws of England and Wales, without regard to its conflict of law provisions. Any disputes shall be resolved in the courts of England and Wales.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">15. Changes to Terms</h2>
            <p className="text-gray-700 mb-6">
              We may update these Terms from time to time. We will notify you of any material changes by posting the new Terms on this page and updating the "Last updated" date. Your continued use of the service after changes constitutes acceptance of the new Terms.
            </p>

            <h2 className="text-3xl font-bold mb-4 mt-12">16. Contact Information</h2>
            <p className="text-gray-700 mb-6">
              If you have any questions about these Terms, please contact us at:
            </p>
            <p className="text-gray-700 mb-2">
              <strong>Email:</strong> <a href="mailto:legal@gabby-ai.com" className="text-primary-500 hover:text-primary-600">legal@gabby-ai.com</a>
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
