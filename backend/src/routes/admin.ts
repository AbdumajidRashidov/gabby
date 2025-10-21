import { Router, Response } from 'express';
import Shop from '../models/Shop';
import Order from '../models/Order';
import CallLog from '../models/CallLog';
import { authMiddleware } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';
import logger from '../utils/logger';

const router = Router();

// Middleware to ensure only super admins can access these routes
const superAdminOnly = (req: AuthenticatedRequest, res: Response, next: Function) => {
  if (!req.isSuperAdmin) {
    res.status(403).json({
      success: false,
      message: 'Forbidden: Super admin access required',
    });
    return;
  }
  next();
};

// Apply super admin check to all routes
router.use(authMiddleware, superAdminOnly);

/**
 * GET /api/admin/analytics
 * System-wide analytics and statistics
 */
router.get('/analytics', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const [
      totalShops,
      totalOrders,
      totalCallLogs,
      activeShops,
      ordersLast24h,
      ordersLast7d,
      ordersLast30d,
    ] = await Promise.all([
      Shop.countDocuments(),
      Order.countDocuments(),
      CallLog.countDocuments(),
      Shop.countDocuments({ 'settings.acceptingOrders': true }),
      Order.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      }),
      Order.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
      }),
      Order.countDocuments({
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      }),
    ]);

    // Revenue calculations
    const revenueResults = await Order.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$total' },
          avgOrderValue: { $avg: '$total' },
        },
      },
    ]);

    const revenueLast24h = await Order.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$total' },
        },
      },
    ]);

    // Order status breakdown
    const statusBreakdown = await Order.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Call log stats
    const callStats = await CallLog.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          avgDuration: { $avg: '$duration' },
        },
      },
    ]);

    // Top performing shops
    const topShops = await Order.aggregate([
      {
        $group: {
          _id: '$shopId',
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: '$total' },
        },
      },
      {
        $sort: { totalRevenue: -1 },
      },
      {
        $limit: 5,
      },
      {
        $lookup: {
          from: 'shops',
          localField: '_id',
          foreignField: '_id',
          as: 'shop',
        },
      },
      {
        $unwind: '$shop',
      },
      {
        $project: {
          shopId: '$_id',
          shopName: '$shop.name',
          totalOrders: 1,
          totalRevenue: 1,
        },
      },
    ]);

    logger.info('Admin analytics fetched', { adminId: req.shop?._id });

    res.json({
      success: true,
      data: {
        overview: {
          totalShops,
          activeShops,
          inactiveShops: totalShops - activeShops,
          totalOrders,
          totalCallLogs,
        },
        orders: {
          last24Hours: ordersLast24h,
          last7Days: ordersLast7d,
          last30Days: ordersLast30d,
          statusBreakdown: statusBreakdown.reduce(
            (acc, item) => {
              acc[item._id] = item.count;
              return acc;
            },
            {} as Record<string, number>
          ),
        },
        revenue: {
          total: revenueResults[0]?.totalRevenue || 0,
          avgOrderValue: revenueResults[0]?.avgOrderValue || 0,
          last24Hours: revenueLast24h[0]?.revenue || 0,
        },
        callLogs: {
          total: totalCallLogs,
          byStatus: callStats.reduce(
            (acc, item) => {
              acc[item._id] = {
                count: item.count,
                avgDuration: item.avgDuration || 0,
              };
              return acc;
            },
            {} as Record<string, { count: number; avgDuration: number }>
          ),
        },
        topShops,
      },
    });
  } catch (error) {
    logger.error('Admin analytics error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch analytics',
    });
  }
});

/**
 * GET /api/admin/shops/stats
 * Detailed statistics for all shops
 */
router.get('/shops/stats', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const shops = await Shop.find().lean();

    const shopsWithStats = await Promise.all(
      shops.map(async (shop) => {
        const [totalOrders, recentOrders, callLogs, orderStats] = await Promise.all([
          Order.countDocuments({ shopId: shop._id }),
          Order.countDocuments({
            shopId: shop._id,
            createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
          }),
          CallLog.countDocuments({ shopId: shop._id }),
          Order.aggregate([
            { $match: { shopId: shop._id } },
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
                revenue: { $sum: '$total' },
              },
            },
          ]),
        ]);

        const totalRevenue = orderStats.reduce((sum, stat) => sum + (stat.revenue || 0), 0);
        const completedOrders =
          orderStats.find((s) => s._id === 'delivered')?.count || 0;
        const cancelledOrders =
          orderStats.find((s) => s._id === 'cancelled')?.count || 0;
        const activeOrders = orderStats
          .filter((s) => !['delivered', 'cancelled'].includes(s._id))
          .reduce((sum, stat) => sum + stat.count, 0);

        const successRate = totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0;
        const cancellationRate = totalOrders > 0 ? (cancelledOrders / totalOrders) * 100 : 0;

        return {
          shopId: shop._id,
          shopName: shop.name,
          email: shop.email,
          phone: shop.phone,
          isActive: shop.settings?.acceptingOrders || false,
          metrics: {
            totalOrders,
            recentOrders,
            totalRevenue,
            totalCallLogs: callLogs,
            completedOrders,
            cancelledOrders,
            activeOrders,
            successRate,
            cancellationRate,
            avgOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
          },
        };
      })
    );

    logger.info('Admin shops stats fetched', { adminId: req.shop?._id, shopCount: shops.length });

    res.json({
      success: true,
      count: shopsWithStats.length,
      data: shopsWithStats,
    });
  } catch (error) {
    logger.error('Admin shops stats error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch shop statistics',
    });
  }
});

/**
 * GET /api/admin/call-logs
 * Aggregated call logs from all shops
 */
router.get('/call-logs', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const callLogs = await CallLog.find()
      .populate('shopId', 'name')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    logger.info('Admin call logs fetched', { adminId: req.shop?._id, count: callLogs.length });

    res.json({
      success: true,
      count: callLogs.length,
      callLogs,
    });
  } catch (error) {
    logger.error('Admin call logs error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch call logs',
    });
  }
});

/**
 * GET /api/admin/orders
 * All orders across all shops with filtering
 */
router.get('/orders', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { status, shopId, limit = 100 } = req.query;

    const query: any = {};
    if (status) query.status = status;
    if (shopId) query.shopId = shopId;

    const orders = await Order.find(query)
      .populate('shopId', 'name')
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    logger.info('Admin orders fetched', {
      adminId: req.shop?._id,
      count: orders.length,
      filters: { status, shopId },
    });

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    logger.error('Admin orders error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch orders',
    });
  }
});

/**
 * GET /api/admin/system/health
 * Detailed system health information
 */
router.get('/system/health', async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const [shopCount, orderCount, last24hOrders, failedOrders, callLogCount] =
      await Promise.all([
        Shop.countDocuments(),
        Order.countDocuments(),
        Order.countDocuments({
          createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        }),
        Order.countDocuments({
          status: 'cancelled',
          createdAt: { $gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
        }),
        CallLog.countDocuments(),
      ]);

    const activeShops = await Shop.countDocuments({ 'settings.acceptingOrders': true });
    const shopsWithPrinters = await Shop.countDocuments({ printerConfig: { $exists: true } });

    const successRate =
      last24hOrders > 0 ? ((last24hOrders - failedOrders) / last24hOrders) * 100 : 100;

    logger.info('Admin system health checked', { adminId: req.shop?._id });

    res.json({
      success: true,
      data: {
        system: {
          uptime: process.uptime(),
          memoryUsage: process.memoryUsage(),
          nodeVersion: process.version,
        },
        database: {
          connected: true,
          totalShops: shopCount,
          totalOrders: orderCount,
          totalCallLogs: callLogCount,
        },
        shops: {
          total: shopCount,
          active: activeShops,
          inactive: shopCount - activeShops,
          withPrinters: shopsWithPrinters,
        },
        orders: {
          last24Hours: last24hOrders,
          failed: failedOrders,
          successRate,
        },
      },
    });
  } catch (error) {
    logger.error('Admin system health error', { error });
    res.status(500).json({
      success: false,
      message: 'Failed to fetch system health',
    });
  }
});

export default router;
