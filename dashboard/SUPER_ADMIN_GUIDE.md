# Super Admin Guide

## Overview

The Pizza Order Voice Agent Dashboard now includes **role-based access control** with two user types:

1. **Super Admin** - Full system access, can manage all shops
2. **Shop Owner** - Limited access, can only manage their own shop's orders

---

## 🔐 Authentication System

### User Roles

#### **Super Admin**
- **Access Level**: Full system access
- **Can Access**: All pages including Shops management
- **Login Method**: Username + Password
- **Use Case**: System administrators who manage multiple shops

#### **Shop Owner**
- **Access Level**: Limited to own shop
- **Can Access**: Dashboard, Orders, Menu, Analytics, Call Logs, Settings
- **Cannot Access**: Shops page (hidden from navigation)
- **Login Method**: Shop API Key
- **Use Case**: Individual pizza shop owners managing their orders

---

## 🚀 How to Login

### As Super Admin

1. Go to http://localhost:3001/login
2. Click **"Super Admin"** tab (shield icon)
3. Enter credentials:
   - **Username**: `admin`
   - **Password**: `admin123`
4. Click **"Login as Super Admin"**
5. You now have access to all pages including **Shops**

### As Shop Owner

1. Go to http://localhost:3001/login
2. Stay on **"Shop Owner"** tab (store icon)
3. Enter your **Shop API Key** (64-character hex string)
4. Click **"Login as Shop Owner"**
5. You can access all pages except **Shops**

---

## 🛠️ Configuration

### Environment Variables

Super admin credentials are configured in `dashboard/.env`:

```env
VITE_SUPER_ADMIN_USERNAME=admin
VITE_SUPER_ADMIN_PASSWORD=admin123
```

**⚠️ IMPORTANT**: Change these credentials before deploying to production!

### Recommended Production Setup

1. Use strong password (minimum 16 characters)
2. Consider using environment variables from hosting platform
3. Never commit `.env` to version control (already in `.gitignore`)

Example production credentials:
```env
VITE_SUPER_ADMIN_USERNAME=superadmin
VITE_SUPER_ADMIN_PASSWORD=Xk9$mP2!nQ7@vL5#wR8&
```

---

## 📋 Feature Comparison

| Feature | Super Admin | Shop Owner |
|---------|-------------|------------|
| View Dashboard | ✅ | ✅ |
| View Orders | ✅ (All shops) | ✅ (Own shop) |
| Manage Shops | ✅ | ❌ |
| Create Shops | ✅ | ❌ |
| Delete Shops | ✅ | ❌ |
| View Menu | ✅ | ✅ |
| View Analytics | ✅ | ✅ |
| View Call Logs | ✅ | ✅ |
| Change Settings | ✅ | ✅ |

---

## 🔒 Security Features

### Route Protection

1. **Authentication Required**: All routes require login
2. **Role-Based Access**: Shops page protected by `SuperAdminRoute`
3. **Automatic Redirect**: Shop owners redirected to dashboard if they try to access `/shops`

### Implementation Details

```typescript
// Super Admin only route
<Route
  path="shops"
  element={
    <SuperAdminRoute>
      <Shops />
    </SuperAdminRoute>
  }
/>
```

### Navigation Hiding

Shop owners don't see the "Shops" link in the sidebar:

```typescript
navItems
  .filter((item) => !item.adminOnly || isSuperAdmin)
  .map((item) => ...)
```

---

## 🎯 Typical Workflows

### Super Admin Workflow

1. **Login as Super Admin**
   - Navigate to login page
   - Switch to "Super Admin" tab
   - Enter admin credentials

2. **Create New Shop**
   - Click "Shops" in sidebar
   - Click "+ Add Shop" button
   - Fill in shop details
   - Copy generated API key

3. **Share API Key with Shop Owner**
   - Send API key securely (email, encrypted message, etc.)
   - Shop owner uses this key to login

4. **Manage Multiple Shops**
   - View all shops on Shops page
   - Edit shop settings
   - Delete shops if needed
   - Monitor all orders across shops

### Shop Owner Workflow

1. **Receive API Key**
   - Get API key from super admin
   - Keep it secure

2. **Login**
   - Go to login page
   - Enter API key in "Shop Owner" tab
   - Access dashboard

3. **Manage Orders**
   - View orders for own shop only
   - Update order statuses
   - View analytics and call logs

---

## 📱 User Interface

### Login Screen

```
┌──────────────────────────────────────────┐
│      🍕 Pizza Dashboard                   │
│      Sign in to manage your orders        │
├──────────────────────────────────────────┤
│  ┌──────────┬──────────┐                 │
│  │Shop Owner│SuperAdmin│  ← Tabs          │
│  └──────────┴──────────┘                 │
│                                           │
│  Shop Owner Login:                        │
│  ┌─────────────────────────────────────┐ │
│  │ Shop API Key                        │ │
│  │ [Enter your shop API key]           │ │
│  └─────────────────────────────────────┘ │
│                                           │
│  [Login as Shop Owner]                    │
└──────────────────────────────────────────┘
```

### Super Admin View (Sidebar)

```
┌────────────────┐
│ Pizza Dashboard│
├────────────────┤
│ 🏠 Dashboard   │
│ 🛍️  Orders     │
│ 🏪 Shops       │ ← Only visible to super admin
│ 🍽️  Menu       │
│ 📊 Analytics   │
│ ☎️  Call Logs  │
│ ⚙️  Settings   │
├────────────────┤
│ 🚪 Logout      │
└────────────────┘
```

### Shop Owner View (Sidebar)

```
┌────────────────┐
│ Pizza Dashboard│
├────────────────┤
│ 🏠 Dashboard   │
│ 🛍️  Orders     │
│ 🍽️  Menu       │ ← No "Shops" link
│ 📊 Analytics   │
│ ☎️  Call Logs  │
│ ⚙️  Settings   │
├────────────────┤
│ 🚪 Logout      │
└────────────────┘
```

---

## 🧪 Testing

### Test Super Admin Access

1. Login as super admin (`admin` / `admin123`)
2. Verify you can see "Shops" in sidebar
3. Navigate to `/shops`
4. Verify you can create/view/delete shops
5. Logout

### Test Shop Owner Access

1. Create a shop as super admin
2. Copy the API key
3. Logout
4. Login as shop owner with the API key
5. Verify "Shops" is NOT in sidebar
6. Try to manually navigate to `/shops` (should redirect to dashboard)
7. Verify you can access all other pages

---

## 🔧 Technical Implementation

### Files Created/Modified

**Created:**
1. `src/contexts/AuthContext.tsx` - Authentication context with role management
2. `dashboard/.env` - Environment configuration with admin credentials
3. `SUPER_ADMIN_GUIDE.md` - This documentation

**Modified:**
1. `src/App.tsx` - Added AuthProvider and SuperAdminRoute
2. `src/pages/Login.tsx` - Added dual login system (shop owner / super admin)
3. `src/components/layout/Sidebar.tsx` - Added role-based navigation filtering
4. `.env.example` - Added super admin credential placeholders

### Context Structure

```typescript
interface User {
  role: 'super_admin' | 'shop_owner';
  apiKey?: string;
  shopId?: string;
}

interface AuthContextType {
  user: User | null;
  login: (apiKey: string, role: UserRole, shopId?: string) => void;
  logout: () => void;
  isSuperAdmin: boolean;
  isShopOwner: boolean;
  isAuthenticated: boolean;
}
```

### Local Storage

The system stores user data in localStorage:

```javascript
{
  "role": "super_admin",
  "apiKey": "SUPER_ADMIN"
}
// or
{
  "role": "shop_owner",
  "apiKey": "7c8e9f2a1b3d4e5f...",
  "shopId": "6501234567890abc..."
}
```

---

## 🚨 Common Issues & Solutions

### Issue: Can't login as super admin

**Solution**: Check `.env` file exists and contains correct credentials:
```bash
cd dashboard
cat .env | grep SUPER_ADMIN
```

### Issue: Shop owner can still see Shops page

**Solution**: Clear browser cache and localStorage:
```javascript
localStorage.clear();
// Then refresh page
```

### Issue: TypeScript error about import.meta.env

**Solution**: Vite automatically provides these types. Ensure you're running the dev server:
```bash
npm run dev
```

### Issue: After logout, still authenticated

**Solution**: The logout function clears localStorage. Check if you're calling it correctly:
```typescript
const { logout } = useAuth();
logout(); // This clears all auth data
```

---

## 🔄 Migration from Old System

If you have existing shops that were using the old authentication:

1. **No migration needed** - API keys remain the same
2. Shop owners continue using their API keys
3. Super admin is a new role for system administrators
4. Old localStorage `apiKey` entries are still read for backward compatibility

---

## 📝 Best Practices

### For Super Admins

1. ✅ Use strong passwords in production
2. ✅ Don't share super admin credentials
3. ✅ Create separate shops for each pizza shop owner
4. ✅ Securely share API keys with shop owners
5. ✅ Regularly review shop list and remove inactive shops

### For Shop Owners

1. ✅ Keep your API key secure
2. ✅ Don't share your API key
3. ✅ Report to admin if key is compromised
4. ✅ Use the key only for your shop's dashboard

### For Developers

1. ✅ Never commit `.env` to git
2. ✅ Use environment variables for credentials
3. ✅ Change default credentials before deployment
4. ✅ Consider adding rate limiting for login attempts
5. ✅ Consider adding password reset functionality

---

## 🎓 Advanced: Adding More Roles

To add more roles (e.g., "staff", "manager"):

1. Update `UserRole` type in `AuthContext.tsx`:
```typescript
export type UserRole = 'super_admin' | 'shop_owner' | 'staff' | 'manager';
```

2. Add role checks:
```typescript
const isStaff = user?.role === 'staff';
const isManager = user?.role === 'manager';
```

3. Create new protected routes:
```typescript
function ManagerRoute({ children }) {
  const { isManager, isAuthenticated } = useAuth();
  // ... protection logic
}
```

4. Update navigation filtering:
```typescript
{ path: '/reports', label: 'Reports', icon: FileText, managerOnly: true }
```

---

## 📞 Support

For questions or issues:
- Check this guide
- Review main README.md
- Check dashboard/README.md

---

**Last Updated**: October 2024
**Version**: 1.0.0
