# Gabby Landing Page - Deployment Guide

## ✅ What's Been Built

A production-ready Next.js landing page with:

### SEO & Discovery
- ✅ Complete meta tags (title, description, OG, Twitter cards)
- ✅ Schema.org JSON-LD structured data (Organization, SoftwareApplication, FAQ, LocalBusiness)
- ✅ Sitemap.xml for search engines
- ✅ Robots.txt optimized for LLM crawlers (GPTBot, Claude-Web, PerplexityBot)
- ✅ Semantic HTML5 markup (itemScope, itemProp)
- ✅ Location-specific targeting (Cambridge first, London expansion)

### Lead Generation
- ✅ Full lead capture form with validation (React Hook Form + Zod)
- ✅ UK phone number and postcode validation
- ✅ Location dropdown (Cambridge/London/Other)
- ✅ API endpoint ready for integration

### Design & UX
- ✅ Matches dashboard design (clean, professional, card-based)
- ✅ Mobile responsive
- ✅ Fast loading (Next.js App Router)
- ✅ Red primary color (#ef4444) matching your brand

---

## 🚀 Deploy to Vercel (Recommended)

1. **Push to GitHub:**
   ```bash
   cd landing
   git init
   git add .
   git commit -m "Initial commit - Gabby landing page"
   git branch -M main
   git remote add origin YOUR_GITHUB_REPO_URL
   git push -u origin main
   ```

2. **Deploy on Vercel:**
   - Go to [vercel.com](https://vercel.com)
   - Click "New Project"
   - Import your GitHub repo
   - Vercel will auto-detect Next.js
   - Click "Deploy"
   - Done! You'll get a URL like `gabby-landing.vercel.app`

3. **Add Custom Domain:**
   - In Vercel dashboard → Settings → Domains
   - Add your domain (e.g., `trygabby.ai`)
   - Update DNS records as instructed

---

## 📝 Before Going Live - TODO List

### 1. Update Domain URLs
Replace `https://trygabby.ai` in:
- `lib/seo.ts` (line 5, 20, 25, etc.)
- `app/sitemap.xml/route.ts` (lines 5, 10, 15)
- `app/robots.txt/route.ts` (line 31)

### 2. Add OpenGraph Image
Create a 1200x630px image:
- Put it in `/public/og-image.png`
- Should show "Gabby - AI Phone Assistant"
- Use your brand colors (red/white/gray)

### 3. Add Favicon
- Put `favicon.ico` in `/public/`
- Create using [favicon.io](https://favicon.io/)

### 4. Connect Lead Form to Backend
In `app/api/leads/route.ts`, add integrations:

**Option A: Email Notification (Quick Start)**
```typescript
// Install: npm install resend
import { Resend } from 'resend';
const resend = new Resend(process.env.RESEND_API_KEY);

await resend.emails.send({
  from: 'leads@trygabby.ai',
  to: 'your@email.com',
  subject: `New Lead: ${shopName}`,
  html: `<pre>${JSON.stringify(body, null, 2)}</pre>`,
});
```

**Option B: Database (MongoDB)**
```typescript
// Connect to your existing backend API
await fetch('https://your-backend-api.com/api/leads', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});
```

**Option C: Google Sheets (No-code)**
- Use Zapier or Make.com webhook
- Send lead data to Google Sheets

### 5. Add Analytics

**Google Analytics:**
Create `/app/layout.tsx` if it doesn't exist, add:
```tsx
<Script src={`https://www.googletagmanager.com/gtag/js?id=GA_ID`} />
<Script id="google-analytics">
  {`
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'GA_ID');
  `}
</Script>
```

**Plausible (Privacy-friendly alternative):**
```tsx
<Script defer data-domain="trygabby.ai" src="https://plausible.io/js/script.js" />
```

### 6. Add Google Search Console
- Go to [search.google.com/search-console](https://search.google.com/search-console)
- Add your domain
- Verify ownership (add verification code to `lib/seo.ts` line 45)
- Submit sitemap: `https://trygabby.ai/sitemap.xml`

### 7. Location Pages (Optional but Recommended for SEO)

Create location-specific pages:

**/app/cambridge/page.tsx**
```tsx
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Gabby - AI Phone Assistant for Pizza Shops in Cambridge',
  description: 'Never miss another order. Gabby serves pizza shops in Cambridge with AI phone ordering.',
};

// Same content as homepage, but with "Cambridge" emphasized
```

**/app/london/page.tsx** (similar)

This helps with local SEO!

---

## 🧪 Testing Before Launch

1. **Test Lead Form:**
   ```bash
   npm run dev
   ```
   - Go to http://localhost:3000
   - Fill out form
   - Check console logs in terminal

2. **Test SEO:**
   - View source (Ctrl+U)
   - Check meta tags in `<head>`
   - Look for JSON-LD `<script type="application/ld+json">`

3. **Test Mobile:**
   - Open in browser
   - Press F12 → Toggle device toolbar
   - Test on iPhone/Android sizes

4. **Test Performance:**
   - Use [PageSpeed Insights](https://pagespeed.web.dev/)
   - Should score 90+ on all metrics

---

## 🎯 Cambridge Launch Strategy

### Pre-Launch (Week 1-2)
1. List pizza shops in Cambridge on Google Maps
2. Get contact info (phone/email)
3. Create outreach list (target 50-100 shops)

### Launch (Week 3)
1. Deploy landing page
2. Set up Google Ads for "pizza shop phone system Cambridge"
3. Cold outreach:
   - Email: "Are you tired of missing calls during Friday rush hour?"
   - Phone: Call shops directly, offer free trial
4. Local Facebook groups for Cambridge businesses

### Tracking
- Google Analytics: Track form submissions
- Add UTM parameters to track which channel works:
  - `/? utm_source=google&utm_campaign=cambridge`
  - `/? utm_source=email&utm_campaign=cold_outreach`

---

## 🔍 SEO Optimization for LLMs

The landing page is already optimized for:

1. **ChatGPT/Claude Search:**
   - Allows GPTBot, Claude-Web in robots.txt
   - Structured data with Schema.org
   - Clear, semantic HTML
   - FAQ markup for common questions

2. **Perplexity/Bing:**
   - Allows PerplexityBot, Bingbot
   - Location-specific content
   - Rich snippets for pricing

3. **Best Practices:**
   - Content is conversational (how LLMs prefer)
   - Clear problem → solution structure
   - Pricing transparency
   - Location targeting

---

## 📊 Key Metrics to Track

Once live, monitor:
- **Traffic:** Visitors, sources, bounce rate
- **Conversions:** Form submissions (goal: 5-10% conversion rate)
- **Location:** Cambridge vs London interest
- **Top Pages:** Which sections get most attention
- **Mobile vs Desktop:** Adjust accordingly

---

## 🚨 Common Issues

### Forms Not Submitting
- Check browser console for errors
- Verify API route is working: `/api/leads`
- Check CORS if calling external API

### Slow Loading
- Optimize images (use Next.js Image component)
- Check Vercel analytics
- Enable caching

### No Google Ranking
- Takes 2-4 weeks for new sites
- Submit sitemap to Google Search Console
- Build backlinks (directories, local listings)

---

## 📞 Next Steps After Launch

1. **Week 1:** Get first 3 customers in Cambridge
2. **Week 2-4:** Iterate based on feedback
3. **Month 2:** Expand to London (update landing page)
4. **Month 3:** Add case studies from Cambridge customers

---

## 🛠️ Development Commands

```bash
# Run locally
npm run dev

# Build for production
npm run build

# Test production build locally
npm run start

# Type checking
npx tsc --noEmit
```

---

## 📁 File Structure

```
landing/
├── app/
│   ├── page.tsx              # Main landing page
│   ├── layout.tsx            # Root layout (add analytics here)
│   ├── globals.css           # Global styles
│   ├── api/
│   │   └── leads/
│   │       └── route.ts      # Lead submission endpoint
│   ├── robots.txt/
│   │   └── route.ts          # SEO robots file
│   └── sitemap.xml/
│       └── route.ts          # SEO sitemap
├── components/
│   └── LeadForm.tsx          # Lead capture form
├── lib/
│   └── seo.ts                # SEO metadata & schemas
└── public/
    ├── og-image.png          # (TODO: Add this)
    └── favicon.ico           # (TODO: Add this)
```

---

## ✅ Launch Checklist

Before announcing:
- [ ] Domain connected and SSL working
- [ ] Lead form sends to your email/backend
- [ ] Analytics installed and tracking
- [ ] Google Search Console verified
- [ ] OG image created and added
- [ ] Favicon added
- [ ] Tested on mobile
- [ ] Tested form submission
- [ ] Updated all URLs from trygabby.ai to your actual domain
- [ ] Privacy policy added (if collecting emails)
- [ ] Terms of service added

---

**Ready to launch? 🚀**

Questions? Check Next.js docs: https://nextjs.org/docs
