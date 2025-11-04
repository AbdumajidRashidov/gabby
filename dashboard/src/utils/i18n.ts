/**
 * Lightweight i18n system for dashboard
 * Supports English (UK) and Uzbek languages
 */

export type Language = 'en' | 'uz';

export interface Translations {
  // Navigation
  nav: {
    dashboard: string;
    orders: string;
    menu: string;
    analytics: string;
    settings: string;
    callLogs: string;
    logout: string;
  };

  // Common actions
  actions: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    add: string;
    update: string;
    create: string;
    remove: string;
    confirm: string;
    back: string;
    next: string;
    close: string;
    search: string;
    filter: string;
    export: string;
    import: string;
    refresh: string;
    loading: string;
    saving: string;
  };

  // Status messages
  status: {
    success: string;
    error: string;
    warning: string;
    info: string;
    saved: string;
    deleted: string;
    updated: string;
    created: string;
    failed: string;
  };

  // Order statuses
  orderStatus: {
    pending: string;
    confirmed: string;
    preparing: string;
    ready: string;
    out_for_delivery: string;
    delivered: string;
    cancelled: string;
  };

  // Dashboard page
  dashboard: {
    title: string;
    welcome: string;
    todayOrders: string;
    revenue: string;
    avgOrderValue: string;
    recentOrders: string;
    noOrders: string;
  };

  // Orders page
  orders: {
    title: string;
    allOrders: string;
    orderId: string;
    customer: string;
    items: string;
    itemCount: string;
    more: string;
    subtotal: string;
    discount: string;
    deliveryFee: string;
    total: string;
    status: string;
    type: string;
    delivery: string;
    collection: string;
    date: string;
    actions: string;
    viewDetails: string;
    cancelOrder: string;
    updateStatus: string;
    noOrders: string;
  };

  // Menu page
  menu: {
    title: string;
    addItem: string;
    addNewItem: string;
    editItem: string;
    deleteItem: string;
    itemName: string;
    itemNamePlaceholder: string;
    category: string;
    price: string;
    sizes: string;
    available: string;
    unavailable: string;
    description: string;
    descriptionPlaceholder: string;
    pizza: string;
    pizzas: string;
    sides: string;
    drinks: string;
    desserts: string;
    confirmDelete: string;
    deleteMessage: string;
    itemDeleted: string;
    hasSizes: string;
    smallPrice: string;
    mediumPrice: string;
    largePrice: string;
    small: string;
    medium: string;
    large: string;
    availableForOrdering: string;
    markAvailable: string;
    markUnavailable: string;
    noItems: string;
    addFirstItem: string;
    selectShop: string;
  };

  // Settings page
  settings: {
    title: string;
    subtitle: string;
    shopInfo: string;
    shopInfoSubtitle: string;
    shopName: string;
    shopPhone: string;
    email: string;
    phone: string;
    ownerMobile: string;
    address: string;
    deliverySettings: string;
    deliverySettingsSubtitle: string;
    deliveryFee: string;
    minOrder: string;
    minDeliveryOrder: string;
    deliveryTime: string;
    collectionTime: string;
    estimatedDeliveryTime: string;
    estimatedCollectionTime: string;
    deliveryAreas: string;
    deliveryAreasPlaceholder: string;
    deliveryAreasHelper: string;
    openingHours: string;
    language: string;
    selectLanguage: string;
    english: string;
    uzbek: string;
    voiceSettings: string;
    voiceAgentLanguage: string;
    voiceAgentLanguageSubtitle: string;
    agentLanguage: string;
    printerSettings: string;
    printerSettingsSubtitle: string;
    printerType: string;
    noPrinter: string;
    networkPrinter: string;
    printerHost: string;
    printerPort: string;
    orderManagement: string;
    orderManagementSubtitle: string;
    acceptOrders: string;
    acceptOrdersHelper: string;
    discountSettings: string;
    discountSettingsSubtitle: string;
    apiKeys: string;
    apiCredentials: string;
    apiCredentialsSubtitle: string;
    apiKey: string;
    apiKeyHelper: string;
    saveChanges: string;
    saving: string;
    changesSaved: string;
    saveFailed: string;
    noShopFound: string;
    noShopMessage: string;
    refresh: string;
  };

  // Analytics page
  analytics: {
    title: string;
    subtitle: string;
    overview: string;
    totalRevenue: string;
    totalOrders: string;
    avgOrderValue: string;
    topItems: string;
    ordersByDay: string;
    ordersByType: string;
    peakHours: string;
    dateRange: string;
    today: string;
    thisWeek: string;
    thisMonth: string;
    custom: string;
    '7days': string;
    '30days': string;
    '90days': string;
    deliveryRate: string;
    revenueTrend: string;
    lastDays: string;
    popularItems: string;
    topSelling: string;
    noData: string;
    busiestTimes: string;
    orders: string;
    orderTypes: string;
    deliveryVsCollection: string;
    summary: string;
    deliveryOrders: string;
    collectionOrders: string;
    noDataPeriod: string;
    ordersWillAppear: string;
  };

  // Call Logs page
  callLogs: {
    title: string;
    subtitle: string;
    callId: string;
    callSid: string;
    customer: string;
    customerPhone: string;
    duration: string;
    outcome: string;
    date: string;
    listen: string;
    transcript: string;
    noLogs: string;
    logsWillAppear: string;
    totalCalls: string;
    completed: string;
    missed: string;
    avgDuration: string;
    status: string;
    linkedOrder: string;
    orderId: string;
    orderLinked: string;
    noTranscript: string;
  };

  // Login page
  login: {
    title: string;
    signInMessage: string;
    shopApiKey: string;
    enterApiKey: string;
    apiKeyHelper: string;
    loginAsShopOwner: string;
    shopOwnerInfo: string;
    loginSuccess: string;
    invalidApiKey: string;
    loginFailed: string;
    email: string;
    password: string;
    loginButton: string;
    forgotPassword: string;
    dontHaveAccount: string;
    signUp: string;
  };

  // Error states
  error: {
    somethingWrong: string;
    errorOccurred: string;
    tryAgain: string;
    failedToLoad: string;
    unexpectedError: string;
    refreshPage: string;
    sorryMessage: string;
  };

  // Not Found page
  notFound: {
    title: string;
    pageNotFound: string;
    message: string;
    backToDashboard: string;
  };

  // Discounts
  discounts: {
    title: string;
    addDiscount: string;
    editDiscount: string;
    deleteDiscount: string;
    updateDiscount: string;
    name: string;
    description: string;
    type: string;
    value: string;
    enabled: string;
    disabled: string;
    active: string;
    inactive: string;
    enable: string;
    disable: string;
    cancel: string;
    conditions: string;
    optional: string;
    percentageOff: string;
    fixedAmountOff: string;
    buyXGetY: string;
    buyQuantity: string;
    getQuantity: string;
    itemContains: string;
    orderType: string;
    any: string;
    deliveryOnly: string;
    collectionOnly: string;
    minSubtotal: string;
    category: string;
    anyCategory: string;
    itemNameContains: string;
    daysOfWeek: string;
    fillRequired: string;
    addedSuccess: string;
    updatedSuccess: string;
    deletedSuccess: string;
    deleteConfirm: string;
    noDiscounts: string;
    addFirstDiscount: string;
    howDiscountsWork: string;
    discountInfo1: string;
    discountInfo2: string;
    discountInfo3: string;
    discountInfo4: string;
    discountInfo5: string;
    discountInfo6: string;
    off: string;
    min: string;
    // Days of week
    sunday: string;
    monday: string;
    tuesday: string;
    wednesday: string;
    thursday: string;
    friday: string;
    saturday: string;
  };

  // Form validation
  validation: {
    required: string;
    invalidEmail: string;
    invalidPhone: string;
    minLength: string;
    maxLength: string;
    passwordMismatch: string;
  };

  // Time & Date
  time: {
    minutes: string;
    hours: string;
    days: string;
    weeks: string;
    months: string;
    years: string;
    ago: string;
    today: string;
    yesterday: string;
    tomorrow: string;
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    nav: {
      dashboard: 'Dashboard',
      orders: 'Orders',
      menu: 'Menu',
      analytics: 'Analytics',
      settings: 'Settings',
      callLogs: 'Call Logs',
      logout: 'Logout',
    },
    actions: {
      save: 'Save',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      add: 'Add',
      update: 'Update',
      create: 'Create',
      remove: 'Remove',
      confirm: 'Confirm',
      back: 'Back',
      next: 'Next',
      close: 'Close',
      search: 'Search',
      filter: 'Filter',
      export: 'Export',
      import: 'Import',
      refresh: 'Refresh',
      loading: 'Loading...',
      saving: 'Saving...',
    },
    status: {
      success: 'Success',
      error: 'Error',
      warning: 'Warning',
      info: 'Info',
      saved: 'Saved successfully',
      deleted: 'Deleted successfully',
      updated: 'Updated successfully',
      created: 'Created successfully',
      failed: 'Operation failed',
    },
    orderStatus: {
      pending: 'Pending',
      confirmed: 'Confirmed',
      preparing: 'Preparing',
      ready: 'Ready',
      out_for_delivery: 'Out for Delivery',
      delivered: 'Delivered',
      cancelled: 'Cancelled',
    },
    dashboard: {
      title: 'Dashboard',
      welcome: 'Welcome back',
      todayOrders: "Today's Orders",
      revenue: 'Revenue',
      avgOrderValue: 'Avg Order Value',
      recentOrders: 'Recent Orders',
      noOrders: 'No orders yet',
    },
    orders: {
      title: 'Orders',
      allOrders: 'All Orders',
      orderId: 'Order ID',
      customer: 'Customer',
      items: 'Items',
      itemCount: '{count} item(s)',
      more: '+{count} more...',
      subtotal: 'Subtotal',
      discount: 'Discount',
      deliveryFee: 'Delivery Fee',
      total: 'Total',
      status: 'Status',
      type: 'Type',
      delivery: 'Delivery',
      collection: 'Collection',
      date: 'Date',
      actions: 'Actions',
      viewDetails: 'View Details',
      cancelOrder: 'Cancel Order',
      updateStatus: 'Update Status',
      noOrders: 'No orders found',
    },
    menu: {
      title: 'Menu',
      addItem: 'Add Item',
      addNewItem: 'Add New Menu Item',
      editItem: 'Edit Item',
      deleteItem: 'Delete Item',
      itemName: 'Item Name',
      itemNamePlaceholder: 'Margherita Pizza',
      category: 'Category',
      price: 'Price',
      sizes: 'Sizes',
      available: 'Available',
      unavailable: 'Unavailable',
      description: 'Description',
      descriptionPlaceholder: 'Fresh tomato sauce, mozzarella cheese...',
      pizza: 'Pizza',
      pizzas: 'Pizzas',
      sides: 'Sides',
      drinks: 'Drinks',
      desserts: 'Desserts',
      confirmDelete: 'Confirm Delete',
      deleteMessage: 'Are you sure you want to delete this item?',
      itemDeleted: 'Menu item deleted',
      hasSizes: 'Has multiple sizes (Small, Medium, Large)',
      smallPrice: 'Small Price (£)',
      mediumPrice: 'Medium Price (£)',
      largePrice: 'Large Price (£)',
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
      availableForOrdering: 'Available for ordering',
      markAvailable: 'Mark Available',
      markUnavailable: 'Mark Unavailable',
      noItems: 'No menu items yet',
      addFirstItem: 'Click "Add Item" to create your first menu item',
      selectShop: 'Please select a shop',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Manage your shop configuration',
      shopInfo: 'Shop Information',
      shopInfoSubtitle: 'Basic details about your shop',
      shopName: 'Shop Name',
      shopPhone: 'Shop Phone',
      email: 'Email',
      phone: 'Phone',
      ownerMobile: 'Owner Mobile',
      address: 'Address',
      deliverySettings: 'Delivery Settings',
      deliverySettingsSubtitle: 'Configure delivery areas and fees',
      deliveryFee: 'Delivery Fee',
      minOrder: 'Minimum Order',
      minDeliveryOrder: 'Minimum Delivery Order',
      deliveryTime: 'Delivery Time',
      collectionTime: 'Collection Time',
      estimatedDeliveryTime: 'Estimated Delivery Time (minutes)',
      estimatedCollectionTime: 'Estimated Collection Time (minutes)',
      deliveryAreas: 'Delivery Areas',
      deliveryAreasPlaceholder: 'Enter postcodes separated by commas (e.g., SW1A, SW1B, SW2)',
      deliveryAreasHelper: 'Separate multiple postcodes with commas',
      openingHours: 'Opening Hours',
      language: 'Language',
      selectLanguage: 'Select Language',
      english: 'English',
      uzbek: 'O\'zbek',
      voiceSettings: 'Voice Agent Settings',
      voiceAgentLanguage: 'Voice Agent Language',
      voiceAgentLanguageSubtitle: 'Select the language for the AI voice assistant',
      agentLanguage: 'Agent Language',
      printerSettings: 'Printer Settings',
      printerSettingsSubtitle: 'Configure receipt printer',
      printerType: 'Printer Type',
      noPrinter: 'No Printer',
      networkPrinter: 'Network Printer',
      printerHost: 'Printer Host/IP',
      printerPort: 'Printer Port',
      orderManagement: 'Order Management',
      orderManagementSubtitle: 'Control order acceptance',
      acceptOrders: 'Accept Orders',
      acceptOrdersHelper: 'Toggle this to stop accepting new orders temporarily',
      discountSettings: 'Discount Settings',
      discountSettingsSubtitle: 'Configure promotional discounts and deals',
      apiKeys: 'API Keys',
      apiCredentials: 'API Credentials',
      apiCredentialsSubtitle: 'Your shop\'s API key',
      apiKey: 'API Key',
      apiKeyHelper: 'Use this key to authenticate API requests',
      saveChanges: 'Save Changes',
      saving: 'Saving...',
      changesSaved: 'Settings saved successfully!',
      saveFailed: 'Failed to save settings',
      noShopFound: 'No Shop Found',
      noShopMessage: 'Unable to load shop settings. Please try refreshing the page or contact support.',
      refresh: 'Refresh',
    },
    analytics: {
      title: 'Analytics',
      subtitle: 'Performance insights and statistics',
      overview: 'Overview',
      totalRevenue: 'Total Revenue',
      totalOrders: 'Total Orders',
      avgOrderValue: 'Average Order Value',
      topItems: 'Top Items',
      ordersByDay: 'Orders by Day',
      ordersByType: 'Orders by Type',
      peakHours: 'Peak Hours',
      dateRange: 'Date Range',
      today: 'Today',
      thisWeek: 'This Week',
      thisMonth: 'This Month',
      custom: 'Custom',
      '7days': '7 Days',
      '30days': '30 Days',
      '90days': '90 Days',
      deliveryRate: 'Delivery Rate',
      revenueTrend: 'Revenue Trend',
      lastDays: 'Last {count} days',
      popularItems: 'Popular Items',
      topSelling: 'Top selling items',
      noData: 'No data available',
      busiestTimes: 'Busiest times',
      orders: 'orders',
      orderTypes: 'Order Types',
      deliveryVsCollection: 'Delivery vs Collection',
      summary: 'Summary',
      deliveryOrders: 'Delivery Orders',
      collectionOrders: 'Collection Orders',
      noDataPeriod: 'No data for this period',
      ordersWillAppear: 'Orders will appear here when customers place them',
    },
    callLogs: {
      title: 'Call Logs',
      subtitle: 'Voice call history and transcripts',
      callId: 'Call ID',
      callSid: 'Call SID',
      customer: 'Customer',
      customerPhone: 'Customer Phone',
      duration: 'Duration',
      outcome: 'Outcome',
      date: 'Date',
      listen: 'Listen',
      transcript: 'Transcript',
      noLogs: 'No call logs yet',
      logsWillAppear: 'Call logs will appear here when customers call',
      totalCalls: 'Total Calls',
      completed: 'Completed',
      missed: 'Missed',
      avgDuration: 'Avg Duration',
      status: 'Status',
      linkedOrder: 'Linked Order',
      orderId: 'Order ID',
      orderLinked: 'Order linked',
      noTranscript: 'No transcript available for this call',
    },
    login: {
      title: 'Pizza Dashboard',
      signInMessage: 'Sign in to manage your shop',
      shopApiKey: 'Shop API Key',
      enterApiKey: 'Enter your shop API key',
      apiKeyHelper: 'Enter the API key from your shop settings',
      loginAsShopOwner: 'Sign In',
      shopOwnerInfo: 'For shop owners only. Contact support if you need help.',
      loginSuccess: 'Logged in successfully',
      invalidApiKey: 'Invalid API key',
      loginFailed: 'Login failed. Please check your API key.',
      email: 'Email',
      password: 'Password',
      loginButton: 'Login',
      forgotPassword: 'Forgot Password?',
      dontHaveAccount: "Don't have an account?",
      signUp: 'Sign Up',
    },
    error: {
      somethingWrong: 'Something went wrong',
      errorOccurred: 'An error occurred while loading the data. Please try again.',
      tryAgain: 'Try Again',
      failedToLoad: 'Failed to load page',
      unexpectedError: 'An unexpected error occurred',
      refreshPage: 'Refresh Page',
      sorryMessage: 'We\'re sorry, but something unexpected happened. Please try refreshing the page.',
    },
    notFound: {
      title: '404',
      pageNotFound: 'Page not found',
      message: "The page you're looking for doesn't exist.",
      backToDashboard: 'Back to Dashboard',
    },
    discounts: {
      title: 'Discounts',
      addDiscount: 'Add Discount',
      editDiscount: 'Edit Discount',
      deleteDiscount: 'Delete Discount',
      updateDiscount: 'Update Discount',
      name: 'Discount Name',
      description: 'Description',
      type: 'Discount Type',
      value: 'Value',
      enabled: 'Enabled',
      disabled: 'Disabled',
      active: 'Active',
      inactive: 'Inactive',
      enable: 'Enable',
      disable: 'Disable',
      cancel: 'Cancel',
      conditions: 'Conditions',
      optional: 'optional',
      percentageOff: 'Percentage Off',
      fixedAmountOff: 'Fixed Amount Off',
      buyXGetY: 'Buy X Get Y Free',
      buyQuantity: 'Buy Quantity',
      getQuantity: 'Get Quantity Free',
      itemContains: 'Item Contains',
      orderType: 'Order Type',
      any: 'Any',
      deliveryOnly: 'Delivery Only',
      collectionOnly: 'Collection Only',
      minSubtotal: 'Minimum Subtotal',
      category: 'Category',
      anyCategory: 'Any Category',
      itemNameContains: 'Item Name Contains',
      daysOfWeek: 'Days of Week',
      fillRequired: 'Please fill in all required fields',
      addedSuccess: 'Discount added successfully',
      updatedSuccess: 'Discount updated successfully',
      deletedSuccess: 'Discount deleted successfully',
      deleteConfirm: 'Are you sure you want to delete this discount?',
      noDiscounts: 'No discounts configured',
      addFirstDiscount: 'Add your first discount to start offering deals to customers',
      howDiscountsWork: 'How Discounts Work',
      discountInfo1: 'Multiple discounts can be active and will stack if conditions are met',
      discountInfo2: 'Percentage discounts apply to the subtotal or matching items',
      discountInfo3: 'Fixed amount discounts deduct from the order total',
      discountInfo4: 'Buy X Get Y discounts give free items based on quantity purchased',
      discountInfo5: 'Conditions help target specific scenarios (e.g., Tuesday collections only)',
      discountInfo6: 'The voice agent will automatically apply eligible discounts during checkout',
      off: 'off',
      min: 'min',
      sunday: 'Sunday',
      monday: 'Monday',
      tuesday: 'Tuesday',
      wednesday: 'Wednesday',
      thursday: 'Thursday',
      friday: 'Friday',
      saturday: 'Saturday',
    },
    validation: {
      required: 'This field is required',
      invalidEmail: 'Invalid email address',
      invalidPhone: 'Invalid phone number',
      minLength: 'Minimum length is {min} characters',
      maxLength: 'Maximum length is {max} characters',
      passwordMismatch: 'Passwords do not match',
    },
    time: {
      minutes: 'minutes',
      hours: 'hours',
      days: 'days',
      weeks: 'weeks',
      months: 'months',
      years: 'years',
      ago: 'ago',
      today: 'Today',
      yesterday: 'Yesterday',
      tomorrow: 'Tomorrow',
    },
  },
  uz: {
    nav: {
      dashboard: 'Boshqaruv paneli',
      orders: 'Buyurtmalar',
      menu: 'Menyu',
      analytics: 'Tahlil',
      settings: 'Sozlamalar',
      callLogs: 'Qo\'ng\'iroq jurnali',
      logout: 'Chiqish',
    },
    actions: {
      save: 'Saqlash',
      cancel: 'Bekor qilish',
      delete: 'O\'chirish',
      edit: 'Tahrirlash',
      add: 'Qo\'shish',
      update: 'Yangilash',
      create: 'Yaratish',
      remove: 'Olib tashlash',
      confirm: 'Tasdiqlash',
      back: 'Ortga',
      next: 'Keyingi',
      close: 'Yopish',
      search: 'Qidirish',
      filter: 'Filtr',
      export: 'Eksport',
      import: 'Import',
      refresh: 'Yangilash',
      loading: 'Yuklanmoqda...',
      saving: 'Saqlanmoqda...',
    },
    status: {
      success: 'Muvaffaqiyatli',
      error: 'Xato',
      warning: 'Ogohlantirish',
      info: 'Ma\'lumot',
      saved: 'Muvaffaqiyatli saqlandi',
      deleted: 'Muvaffaqiyatli o\'chirildi',
      updated: 'Muvaffaqiyatli yangilandi',
      created: 'Muvaffaqiyatli yaratildi',
      failed: 'Amal muvaffaqiyatsiz',
    },
    orderStatus: {
      pending: 'Kutilmoqda',
      confirmed: 'Tasdiqlangan',
      preparing: 'Tayyorlanmoqda',
      ready: 'Tayyor',
      out_for_delivery: 'Yo\'lda',
      delivered: 'Yetkazib berilgan',
      cancelled: 'Bekor qilingan',
    },
    dashboard: {
      title: 'Boshqaruv paneli',
      welcome: 'Xush kelibsiz',
      todayOrders: 'Bugungi buyurtmalar',
      revenue: 'Daromad',
      avgOrderValue: 'O\'rtacha buyurtma summasi',
      recentOrders: 'So\'nggi buyurtmalar',
      noOrders: 'Hali buyurtmalar yo\'q',
    },
    orders: {
      title: 'Buyurtmalar',
      allOrders: 'Barcha buyurtmalar',
      orderId: 'Buyurtma ID',
      customer: 'Mijoz',
      items: 'Mahsulotlar',
      itemCount: '{count} mahsulot',
      more: '+{count} yana...',
      subtotal: 'Oraliq jami',
      discount: 'Chegirma',
      deliveryFee: 'Yetkazib berish to\'lovi',
      total: 'Jami',
      status: 'Holat',
      type: 'Turi',
      delivery: 'Yetkazib berish',
      collection: 'Olib ketish',
      date: 'Sana',
      actions: 'Harakatlar',
      viewDetails: 'Tafsilotlar',
      cancelOrder: 'Buyurtmani bekor qilish',
      updateStatus: 'Holatni yangilash',
      noOrders: 'Buyurtmalar topilmadi',
    },
    menu: {
      title: 'Menyu',
      addItem: 'Mahsulot qo\'shish',
      addNewItem: 'Yangi mahsulot qo\'shish',
      editItem: 'Mahsulotni tahrirlash',
      deleteItem: 'Mahsulotni o\'chirish',
      itemName: 'Mahsulot nomi',
      itemNamePlaceholder: 'Margarita pitsa',
      category: 'Kategoriya',
      price: 'Narx',
      sizes: 'O\'lchamlar',
      available: 'Mavjud',
      unavailable: 'Mavjud emas',
      description: 'Tavsif',
      descriptionPlaceholder: 'Yangi pomidor sousi, mozzarella pishloq...',
      pizza: 'Pitsa',
      pizzas: 'Pitssalar',
      sides: 'Garnirlar',
      drinks: 'Ichimliklar',
      desserts: 'Dessertlar',
      confirmDelete: 'O\'chirishni tasdiqlang',
      deleteMessage: 'Haqiqatan ham bu mahsulotni o\'chirmoqchimisiz?',
      itemDeleted: 'Mahsulot o\'chirildi',
      hasSizes: 'Turli o\'lchamlari bor (Kichik, O\'rta, Katta)',
      smallPrice: 'Kichik narxi (so\'m)',
      mediumPrice: 'O\'rta narxi (so\'m)',
      largePrice: 'Katta narxi (so\'m)',
      small: 'Kichik',
      medium: 'O\'rta',
      large: 'Katta',
      availableForOrdering: 'Buyurtma qilish uchun mavjud',
      markAvailable: 'Mavjud qilish',
      markUnavailable: 'Mavjud emasligini belgilash',
      noItems: 'Hali mahsulotlar yo\'q',
      addFirstItem: 'Birinchi mahsulotni yaratish uchun "Mahsulot qo\'shish" tugmasini bosing',
      selectShop: 'Iltimos, do\'konni tanlang',
    },
    settings: {
      title: 'Sozlamalar',
      subtitle: 'Do\'kon sozlamalarini boshqarish',
      shopInfo: 'Do\'kon ma\'lumotlari',
      shopInfoSubtitle: 'Do\'kon haqida asosiy ma\'lumotlar',
      shopName: 'Do\'kon nomi',
      shopPhone: 'Do\'kon telefoni',
      email: 'Email',
      phone: 'Telefon',
      ownerMobile: 'Egasi telefoni',
      address: 'Manzil',
      deliverySettings: 'Yetkazib berish sozlamalari',
      deliverySettingsSubtitle: 'Yetkazib berish hududlari va to\'lovlarni sozlash',
      deliveryFee: 'Yetkazib berish to\'lovi',
      minOrder: 'Minimal buyurtma',
      minDeliveryOrder: 'Minimal yetkazib berish buyurtmasi',
      deliveryTime: 'Yetkazib berish vaqti',
      collectionTime: 'Olib ketish vaqti',
      estimatedDeliveryTime: 'Yetkazib berish vaqti (daqiqa)',
      estimatedCollectionTime: 'Olib ketish vaqti (daqiqa)',
      deliveryAreas: 'Yetkazib berish hududlari',
      deliveryAreasPlaceholder: 'Pochta kodlarini vergul bilan ajrating (masalan: 100000, 100001, 100002)',
      deliveryAreasHelper: 'Bir nechta pochta kodlarini vergul bilan ajrating',
      openingHours: 'Ish vaqti',
      language: 'Til',
      selectLanguage: 'Tilni tanlang',
      english: 'English',
      uzbek: 'O\'zbek',
      voiceSettings: 'Ovozli agent sozlamalari',
      voiceAgentLanguage: 'Ovozli agent tili',
      voiceAgentLanguageSubtitle: 'AI ovozli yordamchi uchun tilni tanlang',
      agentLanguage: 'Agent tili',
      printerSettings: 'Printer sozlamalari',
      printerSettingsSubtitle: 'Chek printerini sozlash',
      printerType: 'Printer turi',
      noPrinter: 'Printer yo\'q',
      networkPrinter: 'Tarmoq printeri',
      printerHost: 'Printer Host/IP',
      printerPort: 'Printer porti',
      orderManagement: 'Buyurtmalarni boshqarish',
      orderManagementSubtitle: 'Buyurtmalarni qabul qilishni boshqarish',
      acceptOrders: 'Buyurtmalarni qabul qilish',
      acceptOrdersHelper: 'Vaqtincha yangi buyurtmalarni qabul qilishni to\'xtatish uchun o\'zgartiring',
      discountSettings: 'Chegirmalar sozlamalari',
      discountSettingsSubtitle: 'Reklama chegirmalarini sozlash',
      apiKeys: 'API kalitlari',
      apiCredentials: 'API hisob ma\'lumotlari',
      apiCredentialsSubtitle: 'Do\'koningizning API kaliti',
      apiKey: 'API kaliti',
      apiKeyHelper: 'Ushbu kalitdan API so\'rovlarini autentifikatsiya qilish uchun foydalaning',
      saveChanges: 'O\'zgarishlarni saqlash',
      saving: 'Saqlanmoqda...',
      changesSaved: 'O\'zgarishlar muvaffaqiyatli saqlandi!',
      saveFailed: 'Sozlamalarni saqlashda xatolik',
      noShopFound: 'Do\'kon topilmadi',
      noShopMessage: 'Do\'kon sozlamalarini yuklab bo\'lmadi. Sahifani yangilashga yoki qo\'llab-quvvatlash xizmatiga murojaat qiling.',
      refresh: 'Yangilash',
    },
    analytics: {
      title: 'Tahlil',
      subtitle: 'Ishlash ko\'rsatkichlari va statistika',
      overview: 'Umumiy ko\'rinish',
      totalRevenue: 'Umumiy daromad',
      totalOrders: 'Umumiy buyurtmalar',
      avgOrderValue: 'O\'rtacha buyurtma summasi',
      topItems: 'Eng ko\'p sotiladigan mahsulotlar',
      ordersByDay: 'Kunlik buyurtmalar',
      ordersByType: 'Tur bo\'yicha buyurtmalar',
      peakHours: 'Eng ko\'p buyurtma vaqtlari',
      dateRange: 'Sana oralig\'i',
      today: 'Bugun',
      thisWeek: 'Bu hafta',
      thisMonth: 'Bu oy',
      custom: 'Boshqa',
      '7days': '7 kun',
      '30days': '30 kun',
      '90days': '90 kun',
      deliveryRate: 'Yetkazib berish darajasi',
      revenueTrend: 'Daromad tendensiyasi',
      lastDays: 'So\'nggi {count} kun',
      popularItems: 'Mashhur mahsulotlar',
      topSelling: 'Eng ko\'p sotiladigan mahsulotlar',
      noData: 'Ma\'lumot yo\'q',
      busiestTimes: 'Eng band vaqtlar',
      orders: 'buyurtma',
      orderTypes: 'Buyurtma turlari',
      deliveryVsCollection: 'Yetkazib berish va olib ketish',
      summary: 'Xulosa',
      deliveryOrders: 'Yetkazib berish buyurtmalari',
      collectionOrders: 'Olib ketish buyurtmalari',
      noDataPeriod: 'Bu davr uchun ma\'lumot yo\'q',
      ordersWillAppear: 'Mijozlar buyurtma berganlarida buyurtmalar bu yerda paydo bo\'ladi',
    },
    callLogs: {
      title: 'Qo\'ng\'iroq jurnali',
      subtitle: 'Ovozli qo\'ng\'iroqlar tarixi va transkriptlar',
      callId: 'Qo\'ng\'iroq ID',
      callSid: 'Qo\'ng\'iroq SID',
      customer: 'Mijoz',
      customerPhone: 'Mijoz telefoni',
      duration: 'Davomiyligi',
      outcome: 'Natija',
      date: 'Sana',
      listen: 'Tinglash',
      transcript: 'Transkript',
      noLogs: 'Hali qo\'ng\'iroqlar yo\'q',
      logsWillAppear: 'Mijozlar qo\'ng\'iroq qilganda qo\'ng\'iroq jurnali bu yerda paydo bo\'ladi',
      totalCalls: 'Jami qo\'ng\'iroqlar',
      completed: 'Bajarilgan',
      missed: 'O\'tkazib yuborilgan',
      avgDuration: 'O\'rtacha davomiyligi',
      status: 'Holat',
      linkedOrder: 'Bog\'langan buyurtma',
      orderId: 'Buyurtma ID',
      orderLinked: 'Buyurtma bog\'langan',
      noTranscript: 'Bu qo\'ng\'iroq uchun transkript mavjud emas',
    },
    login: {
      title: 'Pitsa boshqaruv paneli',
      signInMessage: 'Do\'koningizni boshqarish uchun kiring',
      shopApiKey: 'Do\'kon API kaliti',
      enterApiKey: 'Do\'kon API kalitini kiriting',
      apiKeyHelper: 'Do\'kon sozlamalaridan API kalitini kiriting',
      loginAsShopOwner: 'Kirish',
      shopOwnerInfo: 'Faqat do\'kon egalari uchun. Yordam kerak bo\'lsa, qo\'llab-quvvatlash xizmatiga murojaat qiling.',
      loginSuccess: 'Muvaffaqiyatli kirildi',
      invalidApiKey: 'Noto\'g\'ri API kaliti',
      loginFailed: 'Kirishda xatolik. Iltimos, API kalitingizni tekshiring.',
      email: 'Email',
      password: 'Parol',
      loginButton: 'Kirish',
      forgotPassword: 'Parolni unutdingizmi?',
      dontHaveAccount: 'Hisobingiz yo\'qmi?',
      signUp: 'Ro\'yxatdan o\'tish',
    },
    error: {
      somethingWrong: 'Nimadir noto\'g\'ri ketdi',
      errorOccurred: 'Ma\'lumotlarni yuklashda xatolik yuz berdi. Iltimos, qaytadan urinib ko\'ring.',
      tryAgain: 'Qayta urinish',
      failedToLoad: 'Sahifani yuklashda xatolik',
      unexpectedError: 'Kutilmagan xatolik yuz berdi',
      refreshPage: 'Sahifani yangilash',
      sorryMessage: 'Kechirasiz, kutilmagan xatolik yuz berdi. Iltimos, sahifani yangilashga harakat qiling.',
    },
    notFound: {
      title: '404',
      pageNotFound: 'Sahifa topilmadi',
      message: 'Siz qidirayotgan sahifa mavjud emas.',
      backToDashboard: 'Boshqaruv paneliga qaytish',
    },
    discounts: {
      title: 'Chegirmalar',
      addDiscount: 'Chegirma qo\'shish',
      editDiscount: 'Chegirmani tahrirlash',
      deleteDiscount: 'Chegirmani o\'chirish',
      updateDiscount: 'Chegirmani yangilash',
      name: 'Chegirma nomi',
      description: 'Tavsif',
      type: 'Chegirma turi',
      value: 'Qiymat',
      enabled: 'Yoqilgan',
      disabled: 'O\'chirilgan',
      active: 'Faol',
      inactive: 'Faol emas',
      enable: 'Yoqish',
      disable: 'O\'chirish',
      cancel: 'Bekor qilish',
      conditions: 'Shartlar',
      optional: 'ixtiyoriy',
      percentageOff: 'Foiz chegirma',
      fixedAmountOff: 'Qat\'iy summa chegirma',
      buyXGetY: 'X sotib oling, Y bepul',
      buyQuantity: 'Sotib olish miqdori',
      getQuantity: 'Bepul olish miqdori',
      itemContains: 'Mahsulot o\'z ichiga oladi',
      orderType: 'Buyurtma turi',
      any: 'Har qanday',
      deliveryOnly: 'Faqat yetkazib berish',
      collectionOnly: 'Faqat olib ketish',
      minSubtotal: 'Minimal oraliq jami',
      category: 'Kategoriya',
      anyCategory: 'Har qanday kategoriya',
      itemNameContains: 'Mahsulot nomi o\'z ichiga oladi',
      daysOfWeek: 'Hafta kunlari',
      fillRequired: 'Iltimos, barcha majburiy maydonlarni to\'ldiring',
      addedSuccess: 'Chegirma muvaffaqiyatli qo\'shildi',
      updatedSuccess: 'Chegirma muvaffaqiyatli yangilandi',
      deletedSuccess: 'Chegirma muvaffaqiyatli o\'chirildi',
      deleteConfirm: 'Haqiqatan ham bu chegirmani o\'chirmoqchimisiz?',
      noDiscounts: 'Hech qanday chegirma sozlanmagan',
      addFirstDiscount: 'Mijozlarga takliflar taklif qilishni boshlash uchun birinchi chegirmangizni qo\'shing',
      howDiscountsWork: 'Chegirmalar qanday ishlaydi',
      discountInfo1: 'Bir nechta chegirmalar faol bo\'lishi va shartlar bajarilganda to\'planishi mumkin',
      discountInfo2: 'Foiz chegirmalari oraliq jami yoki mos keladigan mahsulotlarga qo\'llaniladi',
      discountInfo3: 'Qat\'iy summa chegirmalari buyurtma jamidan chiqariladi',
      discountInfo4: 'X sotib oling Y bepul chegirmalari sotib olingan miqdorga qarab bepul mahsulotlar beradi',
      discountInfo5: 'Shartlar aniq stsenariylarni maqsad qilishga yordam beradi (masalan, faqat seshanba olib ketish)',
      discountInfo6: 'Ovozli agent to\'lov paytida tegishli chegirmalarni avtomatik qo\'llaydi',
      off: 'chegirma',
      min: 'min',
      sunday: 'Yakshanba',
      monday: 'Dushanba',
      tuesday: 'Seshanba',
      wednesday: 'Chorshanba',
      thursday: 'Payshanba',
      friday: 'Juma',
      saturday: 'Shanba',
    },
    validation: {
      required: 'Bu maydon to\'ldirilishi shart',
      invalidEmail: 'Noto\'g\'ri email manzil',
      invalidPhone: 'Noto\'g\'ri telefon raqam',
      minLength: 'Minimal uzunlik {min} belgidan iborat',
      maxLength: 'Maksimal uzunlik {max} belgidan iborat',
      passwordMismatch: 'Parollar mos kelmaydi',
    },
    time: {
      minutes: 'daqiqa',
      hours: 'soat',
      days: 'kun',
      weeks: 'hafta',
      months: 'oy',
      years: 'yil',
      ago: 'oldin',
      today: 'Bugun',
      yesterday: 'Kecha',
      tomorrow: 'Ertaga',
    },
  },
};

/**
 * Get translation for a key
 */
export function t(key: string, lang: Language = 'en', params?: Record<string, string | number>): string {
  const keys = key.split('.');
  let value: any = translations[lang];

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      console.warn(`Translation key not found: ${key} for language: ${lang}`);
      return key;
    }
  }

  if (typeof value !== 'string') {
    console.warn(`Translation value is not a string: ${key}`);
    return key;
  }

  // Replace parameters
  if (params) {
    Object.entries(params).forEach(([paramKey, paramValue]) => {
      value = value.replace(`{${paramKey}}`, String(paramValue));
    });
  }

  return value;
}

/**
 * Get current language from localStorage or default
 */
export function getCurrentLanguage(): Language {
  const stored = localStorage.getItem('dashboardLanguage');
  return (stored === 'uz' ? 'uz' : 'en') as Language;
}

/**
 * Set current language in localStorage
 */
export function setCurrentLanguage(lang: Language): void {
  localStorage.setItem('dashboardLanguage', lang);
}
