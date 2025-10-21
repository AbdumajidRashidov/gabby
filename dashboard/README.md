# Pizza Shop Management Dashboard

A modern, real-time React dashboard for pizza shop owners to manage orders from the voice agent system.

## Features

- 📊 **Real-time Order Management** - View and manage incoming orders instantly
- 📈 **Analytics Dashboard** - Track sales, revenue, and popular items
- 🍕 **Menu Management** - Add, edit, and manage menu items
- ⚙️ **Shop Settings** - Configure delivery areas, hours, and printer
- 📞 **Call Logs** - View call history and transcripts
- 🔔 **Real-time Notifications** - WebSocket integration for instant updates
- 📱 **Fully Responsive** - Works on desktop, tablet, and mobile

## Tech Stack

- **Frontend**: React 18 + TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand
- **Data Fetching**: TanStack Query (React Query)
- **Real-time**: Socket.io Client
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod
- **UI Components**: Radix UI
- **Charts**: Recharts
- **Notifications**: React Hot Toast

## Prerequisites

- Node.js 18+ and npm
- Backend API running on http://localhost:3000

## Quick Start

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start development server
npm run dev
```

The dashboard will be available at http://localhost:3001

## Project Structure

```
dashboard/
├── public/
├── src/
│   ├── api/              # API client and endpoints
│   ├── components/       # React components
│   │   ├── layout/       # Layout components
│   │   ├── orders/       # Order management
│   │   ├── menu/         # Menu management
│   │   ├── analytics/    # Charts and stats
│   │   ├── settings/     # Settings forms
│   │   └── ui/           # Reusable UI components
│   ├── hooks/            # Custom React hooks
│   ├── store/            # Zustand stores
│   ├── pages/            # Page components
│   ├── types/            # TypeScript types
│   ├── utils/            # Utility functions
│   ├── App.tsx           # Main app component
│   ├── main.tsx          # Entry point
│   └── index.css         # Global styles
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## Environment Variables

Create a `.env` file:

```env
VITE_API_BASE_URL=http://localhost:3000
VITE_WS_URL=http://localhost:3000
```

## Available Scripts

- `npm run dev` - Start development server (port 3001)
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Lint code

## Usage

### Login

1. Navigate to http://localhost:3001
2. Enter your shop's API key
3. Click "Login"

### Managing Orders

- View all orders on the **Orders** page
- Filter by status, date, and order type
- Click on an order to view details
- Update order status with action buttons
- Real-time updates appear automatically

### Managing Menu

- Navigate to **Menu** page
- Add new items with the "Add Item" button
- Edit items by clicking the edit icon
- Toggle availability with the switch
- Organize by categories (Pizzas, Sides, Drinks, Desserts)

### Viewing Analytics

- **Dashboard** shows today's key metrics
- **Analytics** page has detailed reports
- Charts show revenue trends and popular items
- Export data to CSV

### Configuring Settings

- **General**: Shop name, contact info, delivery settings
- **Delivery**: Manage postcode delivery areas
- **Hours**: Set opening hours for each day
- **Printer**: Configure kitchen printer (ESC/POS)

## Key Features

### Real-time Updates

The dashboard uses WebSocket to receive real-time updates:
- New orders appear instantly
- Order status changes update automatically
- Toast notifications for new orders
- Audio notifications (optional)

### Responsive Design

- Mobile-first design
- Collapsible sidebar on mobile
- Touch-friendly buttons and cards
- Optimized charts for small screens

### Accessibility

- ARIA labels on all interactive elements
- Keyboard navigation support
- Focus indicators
- Screen reader friendly
- WCAG AA color contrast

## Development

### Adding a New Page

1. Create component in `src/pages/`
2. Add route in `src/App.tsx`
3. Add navigation link in `src/components/layout/Sidebar.tsx`

### Adding a New API Endpoint

1. Add function in appropriate `src/api/*.ts` file
2. Create custom hook in `src/hooks/`
3. Use TanStack Query for caching

### Creating a Component

```tsx
// src/components/ui/MyComponent.tsx
import React from 'react';

interface MyComponentProps {
  title: string;
}

export function MyComponent({ title }: MyComponentProps) {
  return <div>{title}</div>;
}
```

## API Integration

The dashboard communicates with the backend API:

**Orders:**
- `GET /api/orders` - List orders
- `GET /api/orders/:id` - Get order details
- `PATCH /api/orders/:id` - Update order status
- `POST /api/orders/:id/cancel` - Cancel order

**Shop:**
- `GET /api/shops/:id` - Get shop details
- `PATCH /api/shops/:id` - Update shop settings

**Menu:**
- `PUT /api/menu/:shopId` - Update menu

**Analytics:**
- `GET /api/analytics?shopId=:id` - Get analytics data

## Deployment

### Production Build

```bash
npm run build
```

Output will be in `dist/` directory.

### Deploy to Vercel

```bash
npm install -g vercel
vercel --prod
```

### Deploy to Netlify

```bash
npm run build
# Upload dist folder to Netlify
```

### Docker

```bash
docker build -t pizza-dashboard .
docker run -p 3001:80 pizza-dashboard
```

## Troubleshooting

### API Connection Issues

- Verify backend is running on port 3000
- Check VITE_API_BASE_URL in .env
- Check browser console for CORS errors

### WebSocket Not Connecting

- Verify VITE_WS_URL matches backend URL
- Check firewall allows WebSocket connections
- Look for connection errors in browser console

### Orders Not Updating

- Check API key is valid
- Verify shop ID is correct
- Check network tab for failed requests

## Performance

- Code splitting with React.lazy
- Optimized images with lazy loading
- Memoized components (React.memo)
- Efficient re-renders with Zustand
- Query caching with TanStack Query

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (iOS Safari, Chrome)

## License

MIT

## Support

For issues or questions, check the main project README or create an issue on GitHub.

---

Built with ❤️ for pizza shop owners
