import Link from 'next/link';
import { StickyHeader } from '@/components/StickyHeader';
import { Footer } from '@/components/Footer';

export default function NotFound() {
  return (
    <>
      <StickyHeader />

      {/* 404 Content */}
      <section className="py-32 bg-linear-to-br from-primary-50 to-white min-h-screen flex items-center">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mx-auto text-center">
            {/* 404 Number */}
            <div className="mb-8">
              <span className="text-9xl font-bold text-primary-500">404</span>
            </div>

            {/* Heading */}
            <h1 className="text-4xl font-bold mb-4">Page Not Found</h1>
            <p className="text-xl text-gray-600 mb-8">
              Oops! The page you're looking for doesn't exist. It might have been moved or deleted.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/"
                className="bg-primary-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-primary-600 transition-colors inline-block"
              >
                Go to Homepage
              </Link>
              <Link
                href="/contact"
                className="border-2 border-gray-300 text-gray-700 px-8 py-4 rounded-lg font-semibold text-lg hover:border-primary-500 hover:text-primary-500 transition-colors inline-block"
              >
                Contact Support
              </Link>
            </div>

            {/* Quick Links */}
            <div className="mt-16 pt-8 border-t border-gray-200">
              <p className="text-gray-600 mb-4 font-semibold">Quick Links</p>
              <div className="flex flex-wrap gap-6 justify-center">
                <Link href="/#pricing" className="text-primary-500 hover:text-primary-600 transition-colors">
                  Pricing
                </Link>
                <Link href="/about" className="text-primary-500 hover:text-primary-600 transition-colors">
                  About Us
                </Link>
                <Link href="/#faq" className="text-primary-500 hover:text-primary-600 transition-colors">
                  FAQ
                </Link>
                <Link href="/#get-started" className="text-primary-500 hover:text-primary-600 transition-colors">
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
