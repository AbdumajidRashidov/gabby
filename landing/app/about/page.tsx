import type { Metadata } from 'next';
import { StickyHeader } from '@/components/StickyHeader';
import { Footer } from '@/components/Footer';

export const metadata: Metadata = {
  title: 'About Us - Gabby AI | AI Phone Assistant for Pizza Shops',
  description: 'Learn about Gabby AI and our mission to help independent pizza shops never miss another order.',
};

export default function AboutPage() {
  return (
    <>
      <StickyHeader />

      {/* Hero Section */}
      <section className="bg-linear-to-br from-primary-50 to-white py-24 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-5xl font-bold mb-6">About Gabby AI</h1>
            <p className="text-xl text-gray-600 leading-relaxed">
              We're on a mission to help independent pizza shops compete with the big chains by never missing another order.
            </p>
          </div>
        </div>
      </section>

      {/* Our Story */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-4xl font-bold mb-6">Our Story</h2>
              <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                Gabby AI was born from a simple observation: hardworking pizza shop owners were losing customers not because of bad food or poor service, but simply because they couldn't answer the phone during rush hours.
              </p>
              <p className="text-lg text-gray-700 mb-6 leading-relaxed">
                Built by restaurant technology experts who understand the unique challenges of running a busy pizza shop, we created an AI assistant that handles phone orders as naturally as a trained staff member—but without ever getting overwhelmed, making mistakes, or calling in sick.
              </p>
              <p className="text-lg text-gray-700 leading-relaxed">
                Today, we're proud to help hundreds of independent pizza shops capture every order, grow their revenue, and focus on what they do best: making great pizza.
              </p>
            </div>
            <div>
              <img
                src="https://images.unsplash.com/photo-1556761175-b413da4baf72?w=800&h=600&fit=crop"
                alt="Team working on technology"
                className="rounded-2xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Mission & Values */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-16">Our Mission & Values</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center mb-6 text-3xl">
                🎯
              </div>
              <h3 className="text-xl font-bold mb-3">Mission</h3>
              <p className="text-gray-700 leading-relaxed">
                Empower independent pizza shops with AI technology that helps them compete and thrive in a competitive market.
              </p>
            </div>
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center mb-6 text-3xl">
                💡
              </div>
              <h3 className="text-xl font-bold mb-3">Innovation</h3>
              <p className="text-gray-700 leading-relaxed">
                We continuously improve our AI to understand accents, handle complex orders, and provide a seamless experience.
              </p>
            </div>
            <div className="bg-white rounded-xl p-8 border border-gray-200">
              <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center mb-6 text-3xl">
                🤝
              </div>
              <h3 className="text-xl font-bold mb-3">Partnership</h3>
              <p className="text-gray-700 leading-relaxed">
                We're not just a vendor—we're your partner in success, providing dedicated support and constantly listening to your feedback.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-16">By The Numbers</h2>
          <div className="grid md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-5xl font-bold text-primary-500 mb-3">500+</div>
              <div className="text-gray-600 text-lg">Active Pizza Shops</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-primary-500 mb-3">50K+</div>
              <div className="text-gray-600 text-lg">Orders Processed</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-primary-500 mb-3">99.9%</div>
              <div className="text-gray-600 text-lg">Accuracy Rate</div>
            </div>
            <div className="text-center">
              <div className="text-5xl font-bold text-primary-500 mb-3">24/7</div>
              <div className="text-gray-600 text-lg">Support Available</div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary-50">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold mb-6">Ready to Join Us?</h2>
          <p className="text-xl text-gray-700 mb-8">
            Start your free trial today and see how Gabby AI can transform your pizza shop.
          </p>
          <a
            href="/#get-started"
            className="inline-block bg-primary-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-primary-600 transition-colors"
          >
            Get Started Free
          </a>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </>
  );
}
