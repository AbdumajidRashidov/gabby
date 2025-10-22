'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { toast } from 'sonner';

// Improved phone validation - accepts various UK formats
const phoneValidation = z.string()
  .min(1, 'Phone number is required')
  .refine((phone) => {
    // Remove all spaces, dashes, and parentheses
    const cleaned = phone.replace(/[\s\-()]/g, '');

    // UK phone number patterns:
    // +44 followed by 9-10 digits
    // 0 followed by 9-10 digits
    // Must be between 10-13 characters (accounting for +44)
    const ukPattern = /^(\+44|0)?[1-9]\d{8,10}$/;

    return ukPattern.test(cleaned);
  }, {
    message: 'Please enter a valid UK phone number (e.g., 07700 900123 or +44 20 1234 5678)',
  });

const leadFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  shopName: z.string().min(2, 'Shop name is required'),
  phone: phoneValidation,
  email: z.string().email('Please enter a valid email'),
  postcode: z.string().min(2, 'Postcode is required'),
  location: z.enum(['cambridge', 'london', 'other']),
  message: z.string().optional(),
});

type LeadFormData = z.infer<typeof leadFormSchema>;

interface LeadFormProps {
  defaultLocation?: 'cambridge' | 'london';
}

export function LeadForm({ defaultLocation = 'cambridge' }: LeadFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<LeadFormData>({
    resolver: zodResolver(leadFormSchema),
    defaultValues: {
      location: defaultLocation,
    },
  });

  const onSubmit = async (data: LeadFormData) => {
    setIsSubmitting(true);

    try {
      // Send to your backend API
      const response = await fetch('/api/leads', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setSubmitted(true);
        reset();
        toast.success('Thank you! We\'ll be in touch within 24 hours.', {
          description: 'Check your email for confirmation.',
        });

        // Track conversion
        if (typeof window !== 'undefined' && (window as any).gtag) {
          (window as any).gtag('event', 'generate_lead', {
            event_category: 'engagement',
            event_label: data.location,
          });
        }
      } else {
        const errorData = await response.json().catch(() => ({}));
        toast.error('Failed to submit form', {
          description: errorData.error || 'Please check your information and try again.',
        });
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      toast.error('Connection error', {
        description: 'Please check your internet connection and try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="text-2xl font-bold mb-2">Thanks! We'll be in touch soon.</h3>
        <p className="text-gray-600">
          We'll reach out within 24 hours to schedule your demo and answer any questions.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="bg-white rounded-lg border border-gray-200 p-8">
      <h3 className="text-2xl font-bold mb-6">Get Started with Gabby</h3>

      <div className="space-y-4">
        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
            Your Name *
          </label>
          <input
            {...register('name')}
            type="text"
            id="name"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="John Smith"
          />
          {errors.name && <p className="text-red-600 text-sm mt-1">{errors.name.message}</p>}
        </div>

        <div>
          <label htmlFor="shopName" className="block text-sm font-medium text-gray-700 mb-1">
            Pizza Shop Name *
          </label>
          <input
            {...register('shopName')}
            type="text"
            id="shopName"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Tony's Pizza"
          />
          {errors.shopName && <p className="text-red-600 text-sm mt-1">{errors.shopName.message}</p>}
        </div>

        <div>
          <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1">
            Phone Number *
          </label>
          <input
            {...register('phone')}
            type="tel"
            id="phone"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="07700 900123"
          />
          {errors.phone && <p className="text-red-600 text-sm mt-1">{errors.phone.message}</p>}
        </div>

        <div>
          <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
            Email Address *
          </label>
          <input
            {...register('email')}
            type="email"
            id="email"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="john@tonyspizza.co.uk"
          />
          {errors.email && <p className="text-red-600 text-sm mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label htmlFor="postcode" className="block text-sm font-medium text-gray-700 mb-1">
            Postcode *
          </label>
          <input
            {...register('postcode')}
            type="text"
            id="postcode"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="CB1 1AA"
          />
          {errors.postcode && <p className="text-red-600 text-sm mt-1">{errors.postcode.message}</p>}
        </div>

        <div>
          <label htmlFor="location" className="block text-sm font-medium text-gray-700 mb-1">
            Location *
          </label>
          <select
            {...register('location')}
            id="location"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          >
            <option value="cambridge">Cambridge</option>
            <option value="london">London</option>
            <option value="other">Other (coming soon)</option>
          </select>
          {errors.location && <p className="text-red-600 text-sm mt-1">{errors.location.message}</p>}
        </div>

        <div>
          <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-1">
            Anything else we should know? (Optional)
          </label>
          <textarea
            {...register('message')}
            id="message"
            rows={3}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            placeholder="Tell us about your shop..."
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-primary-500 text-white py-3 rounded-lg font-semibold hover:bg-primary-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Submitting...' : 'Start Free Trial'}
        </button>

        <p className="text-xs text-gray-500 text-center">
          14-day free trial • No credit card required • Cancel anytime
        </p>
      </div>
    </form>
  );
}
