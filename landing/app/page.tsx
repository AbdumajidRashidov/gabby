import type { Metadata } from 'next';
import { LeadForm } from '@/components/LeadForm';
import { StickyHeader } from '@/components/StickyHeader';
import { Footer } from '@/components/Footer';
import { baseMetadata, organizationSchema, softwareApplicationSchema, faqSchema } from '@/lib/seo';

export const metadata: Metadata = baseMetadata;

export default function Home() {
  return (
    <>
      {/* JSON-LD for SEO and LLMs */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(softwareApplicationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* Navigation */}
      <StickyHeader />

      {/* Hero Section */}
      <section className="bg-linear-to-br from-primary-50 to-white py-24" itemScope itemType="https://schema.org/Product">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h1 className="text-5xl lg:text-6xl font-bold mb-6 leading-tight" itemProp="name">
                Never Miss Another Order
              </h1>
              <p className="text-xl text-gray-600 mb-8 leading-relaxed" itemProp="description">
                Gabby is your AI phone assistant that answers every call, takes orders perfectly, and sends them straight to your kitchen. Simple. Reliable. Always available.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <a
                  href="#get-started"
                  className="bg-primary-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-primary-600 transition-all hover:shadow-lg text-center"
                >
                  Start Free Trial
                </a>
                <a
                  href="#how-it-works"
                  className="border-2 border-gray-300 text-gray-700 px-8 py-4 rounded-lg font-semibold text-lg hover:border-primary-500 hover:text-primary-500 transition-colors text-center"
                >
                  See How It Works
                </a>
              </div>
              <div className="mt-8 flex items-center gap-6 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>14-day free trial</span>
                </div>
                <div className="flex items-center gap-2">
                  <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span>No credit card required</span>
                </div>
              </div>
            </div>
            <div className="relative">
              <div className="bg-white rounded-2xl shadow-2xl p-8">
                <img
                  src="https://images.unsplash.com/photo-1513104890138-7c749659a591?w=800&h=600&fit=crop"
                  alt="Pizza restaurant kitchen with phone orders"
                  className="rounded-lg w-full h-auto"
                />
                <div className="absolute -bottom-6 -left-6 bg-white rounded-xl shadow-xl p-6 max-w-xs">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                      <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                    </div>
                    <div>
                      <div className="text-2xl font-bold text-gray-900">100%</div>
                      <div className="text-sm text-gray-600">Calls Answered</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-gray-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8 text-center">
            <div>
              <div className="text-4xl font-bold text-primary-400 mb-2">100%</div>
              <div className="text-gray-300">Calls Answered</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-400 mb-2">500+</div>
              <div className="text-gray-300">Pizza Shops Using Gabby</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-400 mb-2">30%</div>
              <div className="text-gray-300">Average Revenue Increase</div>
            </div>
            <div>
              <div className="text-4xl font-bold text-primary-400 mb-2">24/7</div>
              <div className="text-gray-300">Always Available</div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Section */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <img
                src="/woman.png"
                alt="Busy restaurant with missed calls"
                className="rounded-2xl shadow-xl"
              />
            </div>
            <div>
              <h2 className="text-4xl font-bold mb-6">Every missed call is money lost</h2>
              <p className="text-xl text-gray-600 mb-8">
                During peak hours, your team is overwhelmed. Phones ring while making pizzas, customers wait, and orders get missed or taken incorrectly.
              </p>
              <ul className="space-y-4">
                <li className="flex items-start">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-1 shrink-0">
                    <span className="text-red-600 font-bold text-sm">✗</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Missing 20-30 calls during rush hours</div>
                    <div className="text-gray-600">Each missed call is a lost customer and lost revenue</div>
                  </div>
                </li>
                <li className="flex items-start">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-1 shrink-0">
                    <span className="text-red-600 font-bold text-sm">✗</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Orders taken wrong</div>
                    <div className="text-gray-600">Stressed staff make mistakes that cost you money</div>
                  </div>
                </li>
                <li className="flex items-start">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-1 shrink-0">
                    <span className="text-red-600 font-bold text-sm">✗</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Can't afford more staff</div>
                    <div className="text-gray-600">Hiring someone just for phones isn't profitable</div>
                  </div>
                </li>
                <li className="flex items-start">
                  <div className="w-6 h-6 bg-red-100 rounded-full flex items-center justify-center mr-3 mt-1 shrink-0">
                    <span className="text-red-600 font-bold text-sm">✗</span>
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">Missing after-hours orders</div>
                    <div className="text-gray-600">Customers can't order when you're closed</div>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-white" itemScope itemType="https://schema.org/ItemList">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-4">What Gabby Does for You</h2>
          <p className="text-xl text-gray-600 text-center mb-16 max-w-2xl mx-auto">
            Everything you need to automate your phone orders and grow your business
          </p>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {benefits.map((benefit, index) => (
              <div
                key={index}
                className="bg-linear-to-br from-white to-gray-50 border border-gray-200 rounded-xl p-8 hover:shadow-2xl hover:scale-105 transition-all duration-300"
                itemProp="itemListElement"
                itemScope
                itemType="https://schema.org/ListItem"
              >
                <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center mb-6 text-3xl">
                  {benefit.icon}
                </div>
                <h3 className="text-xl font-bold mb-3" itemProp="name">{benefit.title}</h3>
                <p className="text-gray-600 leading-relaxed" itemProp="description">{benefit.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 bg-gray-50" id="how-it-works">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-4">How It Works</h2>
          <p className="text-xl text-gray-600 text-center mb-16 max-w-2xl mx-auto">
            Get started in minutes with our simple three-step process
          </p>
          <div className="grid md:grid-cols-3 gap-12 relative">
            {/* Connection Lines */}
            <div className="hidden md:block absolute top-12 left-1/4 right-1/4 h-1 bg-linear-to-r from-primary-300 to-primary-500" style={{zIndex: 0}}></div>

            {steps.map((step, index) => (
              <div key={index} className="relative bg-white border border-gray-200 rounded-xl p-8 hover:shadow-xl transition-shadow" style={{zIndex: 1}}>
                <div className="w-16 h-16 bg-linear-to-br from-primary-500 to-primary-600 text-white rounded-full flex items-center justify-center mb-6 text-2xl font-bold shadow-lg">
                  {index + 1}
                </div>
                <h3 className="text-xl font-bold mb-3">{step.title}</h3>
                <p className="text-gray-600">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="py-20 bg-white" id="pricing">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-16">Pricing</h2>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {pricing.map((plan, index) => (
              <div
                key={index}
                className={`bg-white rounded-lg p-8 relative ${
                  plan.popular
                    ? 'border-2 border-primary-500 shadow-xl'
                    : 'border border-gray-200'
                }`}
                itemScope
                itemType="https://schema.org/Offer"
              >
                {plan.popular && (
                  <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-primary-500 text-white px-4 py-1 rounded-full text-sm font-semibold">
                    Most Popular
                  </div>
                )}
                <h3 className="text-2xl font-bold mb-2" itemProp="name">{plan.name}</h3>
                <div className="mb-4">
                  <span className="text-4xl font-bold" itemProp="price">{plan.price}</span>
                  {plan.period && <span className="text-gray-600">{plan.period}</span>}
                </div>
                <p className="text-gray-600 mb-6" itemProp="description">{plan.description}</p>
                <ul className="space-y-3 mb-8">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start text-gray-700">
                      <span className="text-green-500 mr-2">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <a
                  href="#get-started"
                  className={`block w-full py-3 rounded-lg font-semibold text-center transition-colors ${
                    plan.popular
                      ? 'bg-primary-500 text-white hover:bg-primary-600'
                      : 'border-2 border-gray-300 text-gray-700 hover:border-primary-500'
                  }`}
                >
                  {plan.cta}
                </a>
              </div>
            ))}
          </div>
          <p className="text-center text-gray-500 mt-8">
            14-day free trial • No credit card required • Cancel anytime
          </p>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-white" id="faq">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-4">Frequently Asked Questions</h2>
          <p className="text-xl text-gray-600 text-center mb-16">
            Got questions? We've got answers.
          </p>

          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <details key={index} className="group bg-gray-50 rounded-xl border border-gray-200 overflow-hidden">
                <summary className="flex justify-between items-center cursor-pointer p-6 font-semibold text-lg text-gray-900 hover:bg-gray-100 transition-colors">
                  <span>{faq.question}</span>
                  <svg className="w-5 h-5 text-gray-500 group-open:rotate-180 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </summary>
                <div className="px-6 pb-6 pt-2 text-gray-700 leading-relaxed">
                  {faq.answer}
                </div>
              </details>
            ))}
          </div>

          <div className="mt-12 text-center">
            <p className="text-gray-600 mb-4">Still have questions?</p>
            <a
              href="/contact"
              className="inline-block text-primary-500 hover:text-primary-600 font-semibold"
            >
              Contact us for more information →
            </a>
          </div>
        </div>
      </section>

      {/* Lead Form */}
      <section className="py-20 bg-gray-50" id="get-started">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12">
            <div className="w-full">
              <LeadForm defaultLocation="cambridge" />
            </div>
            <div className="hidden lg:block">
                <img
                  src="https://images.unsplash.com/photo-1600880292203-757bb62b4baf?w=800&h=900&fit=crop"
                  alt="Customer service operator taking phone orders"
                  className="rounded-2xl shadow-2xl w-full h-full object-cover"
                />
            </div>
          </div>
        </div>
      </section>

      {/* Benefits / Why Choose Gabby */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-4xl font-bold text-center mb-4">Why Pizza Shops Choose Gabby</h2>
          <p className="text-xl text-gray-600 text-center mb-16 max-w-2xl mx-auto">
            Built specifically for the challenges pizza shop owners face every day
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">No More Missed Calls</h3>
              <p className="text-gray-700">During peak hours, every missed call is lost revenue. Gabby answers instantly, every time, even when your team is swamped.</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Accurate Order Taking</h3>
              <p className="text-gray-700">Gabby repeats orders back for confirmation, validates delivery addresses, and ensures every detail is correct before sending to your kitchen.</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-8 border border-gray-200">
              <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mb-4">
                <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold mb-3">Let Staff Focus on Food</h3>
              <p className="text-gray-700">Your team can concentrate on preparing quality pizzas and serving in-store customers instead of juggling the phone.</p>
            </div>
          </div>

          {/* Trust Indicators */}
          <div className="mt-16 border-t border-gray-200 pt-12">
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <div className="text-3xl font-bold text-primary-500 mb-2">14 Days</div>
                <div className="text-gray-600">Free Trial Period</div>
                <div className="text-sm text-gray-500 mt-1">No credit card required</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary-500 mb-2">99.9%</div>
                <div className="text-gray-600">Uptime Guarantee</div>
                <div className="text-sm text-gray-500 mt-1">Always available when you need it</div>
              </div>
              <div>
                <div className="text-3xl font-bold text-primary-500 mb-2">24/7</div>
                <div className="text-gray-600">Customer Support</div>
                <div className="text-sm text-gray-500 mt-1">We're here to help anytime</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <Footer />
    </>
  );
}

const benefits = [
  {
    icon: '📞',
    title: 'Answers Every Call',
    description: 'Never miss another order during rush hours. Gabby picks up instantly, every single time.',
  },
  {
    icon: '✓',
    title: 'Gets Orders Right',
    description: 'Talks naturally, understands what customers want, repeats orders back for confirmation.',
  },
  {
    icon: '🖨',
    title: 'Prints to Your Kitchen',
    description: 'Orders go straight to your printer. You just make the pizza. No typing or transferring.',
  },
  {
    icon: '🇬🇧',
    title: 'Works for UK Shops',
    description: 'British voice, understands UK accents, checks postcodes, uses £ pricing.',
  },
  {
    icon: '⏰',
    title: 'Works 24/7',
    description: 'Take orders when you are closed. Schedule them for next day. Never turn down business.',
  },
  {
    icon: '💷',
    title: 'Saves You Money',
    description: 'Cheaper than hiring someone. No sick days, no training, no mistakes.',
  },
];

const steps = [
  {
    title: 'Sign Up',
    description: 'Add your menu and delivery areas. Takes 5 minutes to complete setup.',
  },
  {
    title: 'Connect Phone',
    description: 'Use your existing number or get a new one from us. Simple integration.',
  },
  {
    title: 'Start Taking Orders',
    description: 'Gabby answers calls, orders print to your kitchen automatically. You focus on cooking.',
  },
];

const pricing = [
  {
    name: 'Starter',
    price: '£99',
    period: '/mo',
    description: 'For smaller shops',
    features: [
      'Up to 200 calls per month',
      'UK phone number',
      'Kitchen printer',
      'SMS notifications',
      'Dashboard access',
    ],
    cta: 'Start Free Trial',
    popular: false,
  },
  {
    name: 'Professional',
    price: '£199',
    period: '/mo',
    description: 'For busy shops',
    features: [
      'Up to 500 calls per month',
      'UK phone number',
      'Kitchen printer',
      'SMS notifications',
      'Dashboard & analytics',
      'Priority support',
    ],
    cta: 'Start Free Trial',
    popular: true,
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    period: '',
    description: 'Multiple locations',
    features: [
      'Unlimited calls',
      'Multiple locations',
      'Everything in Professional',
      'Dedicated support',
      'Custom integrations',
    ],
    cta: 'Contact Us',
    popular: false,
  },
];

const faqs = [
  {
    question: 'How does Gabby AI work?',
    answer: 'Gabby AI uses advanced voice recognition technology to answer calls, take orders, and send them directly to your kitchen printer. It works 24/7, understands UK accents, and handles complex pizza orders with ease.',
  },
  {
    question: 'Will customers know they\'re talking to an AI?',
    answer: 'Gabby AI sounds natural and conversational. Most customers don\'t realize they\'re speaking with AI. However, if asked directly, Gabby will politely confirm it\'s an AI assistant helping to take their order.',
  },
  {
    question: 'What happens if Gabby can\'t understand an order?',
    answer: 'If Gabby encounters difficulty understanding a customer, it will politely ask for clarification. For complex situations, calls can be seamlessly transferred to your staff. You have full control over these settings in your dashboard.',
  },
  {
    question: 'Can I use my existing phone number?',
    answer: 'Yes! You can either use your existing phone number with Gabby or get a new dedicated number from us. Setup takes just a few minutes and we provide full support during the process.',
  },
  {
    question: 'How accurate is Gabby with orders?',
    answer: 'Gabby AI has a 99.9% accuracy rate. It repeats orders back to customers for confirmation before finalizing, just like a trained staff member would. You can review all orders in real-time through your dashboard.',
  },
  {
    question: 'What if I need to cancel or change my plan?',
    answer: 'You can cancel or change your plan anytime with no long-term contracts. If you cancel, you\'ll have access until the end of your current billing period. We also offer a 14-day free trial with no credit card required.',
  },
  {
    question: 'Does Gabby handle delivery orders?',
    answer: 'Yes! Gabby can collect delivery addresses, validate postcodes, and provide estimated delivery times based on your settings. All delivery details are printed clearly on your kitchen tickets.',
  },
  {
    question: 'What kind of support do you provide?',
    answer: 'All plans include email and phone support during business hours. Professional and Enterprise plans get priority support. We also offer 24/7 technical support for critical issues and a comprehensive help center.',
  },
];
