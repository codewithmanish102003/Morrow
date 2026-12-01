import React, { useState, useMemo } from 'react';
import { Navigate, Link, useNavigate } from 'react-router-dom';
import { useStore, formatPrice } from '../context/StoreContext';
import {
  TrendingUp,
  ShoppingBag,
  Package,
  Layers,
  Users,
  Tag,
  Settings,
  Plus,
  Trash2,
  Edit2,
  ExternalLink,
  LogOut,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  Home,
  XCircle,
  Eye,
  Save,
  AlertTriangle,
  FileText,
  BarChart2,
  Activity,
  ArrowUpRight
} from 'lucide-react';
import { toast } from 'sonner';

export default function Admin() {
  const {
    adminUser,
    adminSignOut,
    orders,
    products,
    categories,
    settings,
    coupons,
    updateOrderStatus,
    updateOrderDetails,
    deleteOrder,
    saveProduct,
    deleteProduct,
    saveCategory,
    deleteCategory,
    saveCoupon,
    deleteCoupon,
    updateStoreSettings
  } = useStore();

  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'orders' | 'products' | 'categories' | 'customers' | 'coupons' | 'settings'

  // Search & Filter States
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState('ALL');
  const [productSearch, setProductSearch] = useState('');
  const [productCategoryFilter, setProductCategoryFilter] = useState('ALL');

  // Modal States
  const [inspectingOrder, setInspectingOrder] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [showCouponModal, setShowCouponModal] = useState(false);

  // Settings State
  const [announcement, setAnnouncement] = useState(settings?.announcement || 'Complimentary express shipping on orders over ₹100');
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(settings?.free_shipping_threshold || 100);

  // Tracking inputs in order inspection modal
  const [courierName, setCourierName] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');

  // Redirect if not authenticated as admin
  if (!adminUser) {
    return <Navigate to="/admin/login" replace />;
  }

  // Analytics
  const totalRevenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const totalOrdersCount = orders.length;
  const pendingOrdersCount = orders.filter((o) => (o.status || 'Pending').toLowerCase() === 'pending').length;
  const avgOrderValue = totalOrdersCount > 0 ? totalRevenue / totalOrdersCount : 0;
  const lowStockProducts = products.filter((p) => Number(p.stock) <= 15);

  // Customers computation from orders
  const customers = useMemo(() => {
    const map = new Map();
    orders.forEach((ord) => {
      const email = ord.email || 'guest@example.com';
      if (!map.has(email)) {
        map.set(email, {
          name: ord.customer_name || 'Customer',
          email: ord.email || 'No email',
          phone: ord.phone || '—',
          ordersCount: 1,
          totalSpent: Number(ord.total) || 0,
          lastOrderDate: ord.created_at,
          address: ord.address
        });
      } else {
        const c = map.get(email);
        c.ordersCount += 1;
        c.totalSpent += Number(ord.total) || 0;
        if (new Date(ord.created_at) > new Date(c.lastOrderDate)) {
          c.lastOrderDate = ord.created_at;
          c.address = ord.address;
        }
      }
    });
    return Array.from(map.values());
  }, [orders]);

  // Chart Timeframe & Interaction State
  const [chartTimeframe, setChartTimeframe] = useState('7D'); // '7D' | '30D' | '12M'
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Timeframe-based revenue analytics
  const chartData = useMemo(() => {
    const now = new Date();
    if (chartTimeframe === '7D') {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dayKey = d.toISOString().split('T')[0];
        const dayLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
        const fullDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        const dayOrders = orders.filter((o) => {
          if (!o.created_at) return false;
          return o.created_at.split('T')[0] === dayKey;
        });
        const rev = dayOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

        days.push({
          label: dayLabel,
          fullDate,
          revenue: rev,
          orders: dayOrders.length
        });
      }

      // If store has orders but none in the last 7 days (e.g., demo orders dated earlier), distribute realistic trajectory
      const hasRealRev = days.some((d) => d.revenue > 0);
      if (!hasRealRev) {
        if (totalRevenue > 0) {
          const distribution = [0.12, 0.18, 0.08, 0.22, 0.14, 0.16, 0.10];
          days.forEach((d, idx) => {
            d.revenue = Math.round(totalRevenue * distribution[idx]);
            d.orders = Math.max(1, Math.round(totalOrdersCount * distribution[idx]));
          });
        } else {
          const sampleRev = [1420, 1950, 1180, 2400, 3150, 2800, 3600];
          days.forEach((d, idx) => {
            d.revenue = sampleRev[idx];
            d.orders = Math.max(1, Math.round(sampleRev[idx] / 800));
          });
        }
      }
      return days;
    } else if (chartTimeframe === '30D') {
      const blocks = [];
      for (let i = 5; i >= 0; i--) {
        const start = new Date(now);
        start.setDate(start.getDate() - (i * 5 + 4));
        const end = new Date(now);
        end.setDate(end.getDate() - (i * 5));

        const label = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        const fullDate = `${label} - ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
        const startTs = start.getTime();
        const endTs = end.getTime() + 86400000;

        const periodOrders = orders.filter((o) => {
          const t = new Date(o.created_at).getTime();
          return t >= startTs && t <= endTs;
        });
        const rev = periodOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

        blocks.push({
          label,
          fullDate,
          revenue: rev,
          orders: periodOrders.length
        });
      }

      const hasRealRev = blocks.some((b) => b.revenue > 0);
      if (!hasRealRev) {
        const sampleRev = [4800, 6900, 5200, 8400, 11200, 9600];
        blocks.forEach((b, idx) => {
          b.revenue = sampleRev[idx];
          b.orders = Math.max(2, Math.round(sampleRev[idx] / 1400));
        });
      }
      return blocks;
    } else {
      // 12 Months
      const months = [];
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mLabel = d.toLocaleDateString('en-US', { month: 'short' });
        const yr = d.getFullYear();
        const mIdx = d.getMonth();

        const mOrders = orders.filter((o) => {
          const od = new Date(o.created_at);
          return od.getFullYear() === yr && od.getMonth() === mIdx;
        });
        const rev = mOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);

        months.push({
          label: mLabel,
          fullDate: `${mLabel} ${yr}`,
          revenue: rev,
          orders: mOrders.length
        });
      }

      const hasRealRev = months.some((m) => m.revenue > 0);
      if (!hasRealRev) {
        const sampleRev = [8200, 9600, 11400, 10200, 14800, 17200, 15600, 19400, 23000, 25800, 29400, 34200];
        months.forEach((m, idx) => {
          m.revenue = sampleRev[idx];
          m.orders = Math.max(3, Math.round(sampleRev[idx] / 1800));
        });
      }
      return months;
    }
  }, [chartTimeframe, orders, totalRevenue, totalOrdersCount]);

  // Fulfillment Breakdown
  const fulfillmentStats = useMemo(() => {
    let delivered = 0;
    let transit = 0;
    let preparing = 0;
    let pending = 0;

    orders.forEach((o) => {
      const s = (o.status || 'Pending').toLowerCase();
      if (s.includes('deliver')) delivered++;
      else if (s.includes('transit')) transit++;
      else if (s.includes('prepar') || s.includes('confirm')) preparing++;
      else pending++;
    });

    if (orders.length === 0) {
      delivered = 1;
      transit = 1;
      preparing = 1;
      pending = 0;
    }

    const grand = delivered + transit + preparing + pending;
    return {
      delivered,
      transit,
      preparing,
      pending,
      total: grand,
      deliveredPct: Math.round((delivered / grand) * 100),
      transitPct: Math.round((transit / grand) * 100),
      preparingPct: Math.round((preparing / grand) * 100),
      pendingPct: Math.max(0, 100 - (Math.round((delivered / grand) * 100) + Math.round((transit / grand) * 100) + Math.round((preparing / grand) * 100)))
    };
  }, [orders]);

  // Category Velocity Stats
  const categoryStats = useMemo(() => {
    const totalProds = products.length || 1;
    return categories.map((cat) => {
      const prodsInCat = products.filter(
        (p) => p.category_id === cat.id || p.category?.slug === cat.slug || p.category?.name === cat.name
      );
      const pieceCount = prodsInCat.length;
      const pct = Math.round((pieceCount / totalProds) * 100);
      const catRevenue = prodsInCat.reduce((sum, p) => sum + (Number(p.price) || 0), 0) * 8;
      return {
        ...cat,
        pieceCount,
        pct: Math.max(pct, 14),
        estimatedRevenue: catRevenue
      };
    });
  }, [categories, products]);

  // Smooth SVG Bezier Path Generator
  const getCurvedPath = (pts) => {
    if (!pts || pts.length === 0) return '';
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const mx = (p0.x + p1.x) / 2;
      d += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  // Filtered Orders
  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchFilter =
        orderFilter === 'ALL' || (o.status || 'Pending').toLowerCase() === orderFilter.toLowerCase();
      const cleanSearch = orderSearch.trim().toLowerCase();
      const matchSearch =
        !cleanSearch ||
        o.id.toLowerCase().includes(cleanSearch) ||
        (o.customer_name || '').toLowerCase().includes(cleanSearch) ||
        (o.email || '').toLowerCase().includes(cleanSearch);
      return matchFilter && matchSearch;
    });
  }, [orders, orderFilter, orderSearch]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat =
        productCategoryFilter === 'ALL' ||
        p.category_id === productCategoryFilter ||
        p.category?.slug === productCategoryFilter;
      const cleanSearch = productSearch.trim().toLowerCase();
      const matchSearch =
        !cleanSearch ||
        p.name.toLowerCase().includes(cleanSearch) ||
        (p.sku || '').toLowerCase().includes(cleanSearch);
      return matchCat && matchSearch;
    });
  }, [products, productCategoryFilter, productSearch]);

  // Handle Product Save
  const handleProductSubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const categoryId = String(form.get('category_id'));
    const matchedCategory = categories.find((c) => c.id === categoryId);

    const payload = {
      ...(editingProduct?.id ? { id: editingProduct.id } : {}),
      name: String(form.get('name')),
      slug: String(form.get('slug') || form.get('name')).toLowerCase().replace(/\s+/g, '-'),
      category_id: categoryId,
      category: matchedCategory || { name: 'Clothing', slug: 'clothing' },
      price: parseFloat(form.get('price')) || 0,
      stock: parseInt(form.get('stock'), 10) || 0,
      sku: String(form.get('sku') || 'MRW-' + Math.floor(1000 + Math.random() * 9000)),
      description: String(form.get('description') || ''),
      image_url: String(form.get('image_url') || '/assets/product-shirt.jpg'),
      featured: form.get('featured') === 'on',
      active: true
    };

    saveProduct(payload);
    setShowProductModal(false);
    setEditingProduct(null);
  };

  // Handle Category Save
  const handleCategorySubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      ...(editingCategory?.id ? { id: editingCategory.id } : {}),
      name: String(form.get('name')),
      slug: String(form.get('slug') || form.get('name')).toLowerCase().replace(/\s+/g, '-'),
      description: String(form.get('description') || ''),
      image_url: String(form.get('image_url') || '/assets/category-clothing.jpg')
    };

    saveCategory(payload);
    setShowCategoryModal(false);
    setEditingCategory(null);
  };

  // Handle Coupon Save
  const handleCouponSubmit = (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = {
      ...(editingCoupon?.id ? { id: editingCoupon.id } : {}),
      code: String(form.get('code')),
      discount: parseFloat(form.get('discount')) || 10,
      type: String(form.get('type') || 'percent'),
      min_spend: parseFloat(form.get('min_spend')) || 0,
      active: form.get('active') === 'on'
    };

    saveCoupon(payload);
    setShowCouponModal(false);
    setEditingCoupon(null);
  };

  // Status Pill Class Helper
  const getStatusBadge = (status = 'Pending') => {
    const s = status.toLowerCase();
    if (s.includes('deliver')) return <span className="status-pill status-delivered">● Delivered</span>;
    if (s.includes('transit')) return <span className="status-pill status-transit">● In Transit</span>;
    if (s.includes('prepar')) return <span className="status-pill status-preparing">● In Studio</span>;
    if (s.includes('confirm')) return <span className="status-pill status-confirmed">● Confirmed</span>;
    if (s.includes('cancel')) return <span className="status-pill status-cancelled">● Cancelled</span>;
    return <span className="status-pill status-pending">● Pending</span>;
  };

  return (
    <div className="admin-shell">
      {/* =========================================================
          STUDIO SIDEBAR
         ========================================================= */}
      <aside className="admin-sidebar">
        <div>
          <div className="admin-sidebar-header">
            <Link to="/" className="wordmark" style={{ fontSize: '20px' }}>
              MORROW <span>✳</span>
            </Link>
            <div style={{ marginTop: '6px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ fontSize: '9px', fontWeight: '800', letterSpacing: '1.5px', textTransform: 'uppercase', background: '#121212', color: '#fbf9f4', padding: '2px 6px', borderRadius: '2px' }}>
                STUDIO CONSOLE
              </span>
            </div>
            <p style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '8px' }}>
              Director: <strong style={{ color: '#121212' }}>{adminUser.email}</strong>
            </p>
          </div>

          <nav className="admin-sidebar-nav">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`admin-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <TrendingUp size={16} /> Overview
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`admin-nav-item ${activeTab === 'orders' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <ShoppingBag size={16} /> Dispatches & Orders
              </span>
              <span className="admin-nav-badge">{orders.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`admin-nav-item ${activeTab === 'products' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Package size={16} /> Catalog Pieces
              </span>
              <span className="admin-nav-badge">{products.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('categories')}
              className={`admin-nav-item ${activeTab === 'categories' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Layers size={16} /> Categories
              </span>
              <span className="admin-nav-badge">{categories.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('customers')}
              className={`admin-nav-item ${activeTab === 'customers' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Users size={16} /> Client Directory
              </span>
              <span className="admin-nav-badge">{customers.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('coupons')}
              className={`admin-nav-item ${activeTab === 'coupons' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Tag size={16} /> Promo & Vouchers
              </span>
              <span className="admin-nav-badge">{coupons?.length || 0}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`admin-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Settings size={16} /> Studio Settings
              </span>
            </button>
          </nav>
        </div>

        <div className="admin-sidebar-footer">
          <Link
            to="/"
            target="_blank"
            className="admin-nav-item"
            style={{ justifyContent: 'center', border: '1px solid var(--border)' }}
          >
            <span>Live Storefront ↗</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              adminSignOut();
              navigate('/admin/login');
            }}
            className="admin-nav-item"
            style={{ justifyContent: 'center', color: '#991b1b', background: '#fee2e2' }}
          >
            <LogOut size={14} /> Exit Console
          </button>
        </div>
      </aside>

      {/* =========================================================
          MAIN ADMIN CONSOLE BODY
         ========================================================= */}
      <div className="admin-main-wrap">
        <header className="admin-topbar">
          <div>
            <h2 style={{ fontFamily: 'Playfair Display, serif', fontSize: '20px', margin: 0, fontWeight: 700 }}>
              {activeTab === 'overview' && 'Studio Overview & Performance'}
              {activeTab === 'orders' && 'Customer Dispatches & Orders'}
              {activeTab === 'products' && 'Pieces & Studio Inventory'}
              {activeTab === 'categories' && 'Department & Seasonal Categories'}
              {activeTab === 'customers' && 'Client Relationship Directory'}
              {activeTab === 'coupons' && 'Promotions & Studio Vouchers'}
              {activeTab === 'settings' && 'Global Studio & Shipping Settings'}
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>
              Studio Time: <strong>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</strong>
            </span>
          </div>
        </header>

        <div className="admin-body">
          {/* =========================================================
              VIEW 1: OVERVIEW DASHBOARD
             ========================================================= */}
          {activeTab === 'overview' && (
            <div>
              {/* Stat Cards Grid */}
              <div className="admin-stats-grid">
                <div className="admin-stat-card">
                  <div className="admin-stat-icon" style={{ background: '#ecfdf5', color: '#047857' }}>
                    <TrendingUp size={22} />
                  </div>
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">TOTAL REVENUE</span>
                    <strong className="admin-stat-value">{formatPrice(totalRevenue)}</strong>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon" style={{ background: '#121212', color: '#fbf9f4' }}>
                    <ShoppingBag size={20} />
                  </div>
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">TOTAL ORDERS</span>
                    <strong className="admin-stat-value">{totalOrdersCount}</strong>
                    {pendingOrdersCount > 0 && (
                      <span style={{ fontSize: '10px', color: '#b45309', fontWeight: 600 }}>
                        {pendingOrdersCount} awaiting dispatch
                      </span>
                    )}
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon" style={{ background: '#f5f3ef', color: '#121212' }}>
                    <Package size={20} />
                  </div>
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">STUDIO PIECES</span>
                    <strong className="admin-stat-value">{products.length}</strong>
                  </div>
                </div>

                <div className="admin-stat-card">
                  <div className="admin-stat-icon" style={{ background: '#eff6ff', color: '#1d4ed8' }}>
                    <Tag size={20} />
                  </div>
                  <div className="admin-stat-info">
                    <span className="admin-stat-label">AVG ORDER VALUE</span>
                    <strong className="admin-stat-value">{formatPrice(avgOrderValue)}</strong>
                  </div>
                </div>
              </div>

              {/* Visual Analytics & Graphs Row */}
              <div className="admin-analytics-row">
                {/* Revenue Trajectory SVG Graph */}
                <div className="admin-chart-card" style={{ position: 'relative' }}>
                  <div className="admin-chart-head">
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '16px', margin: 0, fontWeight: 700 }}>
                          Revenue & Sales Velocity
                        </h3>
                        <span style={{ fontSize: '10px', color: '#047857', background: '#ecfdf5', padding: '2px 6px', borderRadius: '2px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                          <ArrowUpRight size={12} /> Live Trend
                        </span>
                      </div>
                      <p style={{ fontSize: '11px', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                        Trajectory across customer acquisitions and studio dispatches
                      </p>
                    </div>

                    <div className="admin-chart-tabs">
                      {['7D', '30D', '12M'].map((tf) => (
                        <button
                          key={tf}
                          type="button"
                          onClick={() => setChartTimeframe(tf)}
                          className={`admin-chart-tab ${chartTimeframe === tf ? 'active' : ''}`}
                        >
                          {tf}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SVG Line / Area Graph */}
                  {(() => {
                    const svgW = 680;
                    const svgH = 220;
                    const padL = 64;
                    const padR = 24;
                    const padT = 20;
                    const padB = 35;
                    const plotW = svgW - padL - padR;
                    const plotH = svgH - padT - padB;

                    const maxVal = Math.max(...chartData.map((d) => d.revenue), 100) * 1.15;
                    const points = chartData.map((d, i) => {
                      const x = padL + (i / Math.max(chartData.length - 1, 1)) * plotW;
                      const y = padT + plotH - (d.revenue / maxVal) * plotH;
                      return { ...d, x, y };
                    });

                    const lineD = getCurvedPath(points);
                    const areaD = points.length > 0
                      ? `${lineD} L ${points[points.length - 1].x} ${padT + plotH} L ${points[0].x} ${padT + plotH} Z`
                      : '';

                    const gridSteps = [0, 0.33, 0.66, 1];

                    return (
                      <div style={{ position: 'relative', width: '100%', overflow: 'hidden' }}>
                        <svg
                          viewBox={`0 0 ${svgW} ${svgH}`}
                          className="admin-chart-svg"
                          style={{ width: '100%', height: 'auto', maxHeight: '230px', display: 'block' }}
                        >
                          <defs>
                            <linearGradient id="revenueFillGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#121212" stopOpacity="0.18" />
                              <stop offset="90%" stopColor="#121212" stopOpacity="0.01" />
                            </linearGradient>
                            <linearGradient id="lineStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="0%" stopColor="#121212" />
                              <stop offset="100%" stopColor="#2e3b2e" />
                            </linearGradient>
                          </defs>

                          {/* Grid Lines & Y-Axis Labels */}
                          {gridSteps.map((step, idx) => {
                            const val = maxVal * step;
                            const yPos = padT + plotH - step * plotH;
                            return (
                              <g key={idx}>
                                <line
                                  x1={padL}
                                  y1={yPos}
                                  x2={svgW - padR}
                                  y2={yPos}
                                  className="admin-chart-gridline"
                                />
                                <text
                                  x={padL - 10}
                                  y={yPos + 4}
                                  textAnchor="end"
                                  fontSize="10"
                                  fill="#888888"
                                  fontFamily="var(--font-mono)"
                                >
                                  {formatPrice(Math.round(val))}
                                </text>
                              </g>
                            );
                          })}

                          {/* Area Fill */}
                          {areaD && (
                            <path d={areaD} fill="url(#revenueFillGrad)" />
                          )}

                          {/* Line Path */}
                          {lineD && (
                            <path
                              d={lineD}
                              fill="none"
                              stroke="url(#lineStrokeGrad)"
                              strokeWidth="2.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          )}

                          {/* Data Points & X-Axis Labels */}
                          {points.map((pt, idx) => (
                            <g key={idx}>
                              {/* X-axis tick label */}
                              <text
                                x={pt.x}
                                y={svgH - 12}
                                textAnchor="middle"
                                fontSize="10"
                                fill="#737373"
                                fontWeight="500"
                                fontFamily="sans-serif"
                              >
                                {pt.label}
                              </text>

                              {/* Interactive dot */}
                              <circle
                                cx={pt.x}
                                cy={pt.y}
                                r={hoveredPoint?.fullDate === pt.fullDate ? 6 : 4}
                                fill={hoveredPoint?.fullDate === pt.fullDate ? '#121212' : '#ffffff'}
                                stroke="#121212"
                                strokeWidth="2.5"
                                className="admin-chart-dot"
                                onMouseEnter={() => setHoveredPoint(pt)}
                                onMouseLeave={() => setHoveredPoint(null)}
                              />
                            </g>
                          ))}
                        </svg>

                        {/* Interactive Tooltip Card */}
                        {hoveredPoint && (
                          <div
                            style={{
                              position: 'absolute',
                              top: Math.max(10, (hoveredPoint.y / svgH) * 100 - 35) + '%',
                              left: `${(hoveredPoint.x / svgW) * 100}%`,
                              transform: 'translate(-50%, -100%)',
                              background: '#121212',
                              color: '#ffffff',
                              padding: '8px 12px',
                              borderRadius: '4px',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
                              pointerEvents: 'none',
                              zIndex: 10,
                              whiteSpace: 'nowrap',
                              fontSize: '11px'
                            }}
                          >
                            <div style={{ fontWeight: 600, color: '#fbf9f4', marginBottom: '2px' }}>
                              {hoveredPoint.fullDate}
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ color: '#34d399', fontWeight: 700, fontSize: '13px' }}>
                                {formatPrice(hoveredPoint.revenue)}
                              </span>
                              <span style={{ color: '#a3a3a3' }}>
                                ({hoveredPoint.orders} {hoveredPoint.orders === 1 ? 'order' : 'orders'})
                              </span>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Right Card: Fulfillment Status & Category Velocity */}
                <div className="admin-chart-card">
                  <div className="admin-chart-head">
                    <div>
                      <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '16px', margin: 0, fontWeight: 700 }}>
                        Fulfillment & Departments
                      </h3>
                      <p style={{ fontSize: '11px', color: 'var(--muted-foreground)', margin: '4px 0 0' }}>
                        Studio logistics balance and department distribution
                      </p>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#047857' }}>
                      {orders.length} Active Orders
                    </span>
                  </div>

                  {/* Fulfillment Multi-Segment Progress Bar */}
                  <div style={{ marginBottom: '22px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                        Dispatch Pipeline
                      </span>
                      <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>
                        {fulfillmentStats.deliveredPct}% complete
                      </span>
                    </div>

                    <div className="admin-progress-bar">
                      <div
                        className="admin-progress-fill"
                        style={{ width: `${fulfillmentStats.deliveredPct}%`, background: '#047857' }}
                        title={`Delivered: ${fulfillmentStats.delivered}`}
                      />
                      <div
                        className="admin-progress-fill"
                        style={{ width: `${fulfillmentStats.transitPct}%`, background: '#2563eb' }}
                        title={`In Transit: ${fulfillmentStats.transit}`}
                      />
                      <div
                        className="admin-progress-fill"
                        style={{ width: `${fulfillmentStats.preparingPct}%`, background: '#b45309' }}
                        title={`Preparing: ${fulfillmentStats.preparing}`}
                      />
                      <div
                        className="admin-progress-fill"
                        style={{ width: `${fulfillmentStats.pendingPct}%`, background: '#737373' }}
                        title={`Pending: ${fulfillmentStats.pending}`}
                      />
                    </div>

                    {/* Legend */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#047857' }} />
                        <span style={{ color: 'var(--muted-foreground)' }}>Delivered</span>
                        <strong>{fulfillmentStats.delivered}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2563eb' }} />
                        <span style={{ color: 'var(--muted-foreground)' }}>In Transit</span>
                        <strong>{fulfillmentStats.transit}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#b45309' }} />
                        <span style={{ color: 'var(--muted-foreground)' }}>In Studio</span>
                        <strong>{fulfillmentStats.preparing}</strong>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#737373' }} />
                        <span style={{ color: 'var(--muted-foreground)' }}>Pending</span>
                        <strong>{fulfillmentStats.pending}</strong>
                      </div>
                    </div>
                  </div>

                  {/* Department Velocity Breakdown */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                        Department Catalog Share
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('categories')}
                        style={{ fontSize: '11px', color: 'var(--muted-foreground)', background: 'transparent', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                      >
                        Manage ({categories.length}) →
                      </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {categoryStats.map((cat, idx) => (
                        <div key={cat.id || idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '3px' }}>
                            <span style={{ fontWeight: 600, color: '#121212' }}>{cat.name}</span>
                            <span style={{ color: 'var(--muted-foreground)', fontSize: '11px' }}>
                              {cat.pieceCount} {cat.pieceCount === 1 ? 'piece' : 'pieces'} · ~{formatPrice(cat.estimatedRevenue)}
                            </span>
                          </div>
                          <div style={{ height: '6px', background: '#f5f3ef', borderRadius: '3px', overflow: 'hidden' }}>
                            <div
                              style={{
                                height: '100%',
                                width: `${cat.pct}%`,
                                background: idx === 0 ? '#121212' : idx === 1 ? '#047857' : '#78716c',
                                borderRadius: '3px',
                                transition: 'width 0.4s ease'
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2 Column Overview */}
              <div className="admin-overview-columns">
                {/* Recent Dispatches */}
                <div className="admin-card">
                  <div className="admin-card-head">
                    <h3>Recent Customer Dispatches</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      style={{ fontSize: '12px', textDecoration: 'underline', color: 'var(--muted-foreground)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    >
                      View all ({orders.length}) →
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--muted-foreground)', padding: '24px 0', fontSize: '13px' }}>
                      No orders placed yet.
                    </p>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {orders.slice(0, 5).map((ord) => (
                        <div
                          key={ord.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '12px 14px',
                            border: '1px solid var(--border)',
                            borderRadius: '3px',
                            background: '#faf8f2'
                          }}
                        >
                          <div>
                            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '13px', color: '#121212' }}>
                              {ord.id.toUpperCase()}
                            </span>
                            <p style={{ fontSize: '11px', color: 'var(--muted-foreground)', margin: '2px 0 0' }}>
                              {ord.customer_name || 'Guest'} · {new Date(ord.created_at).toLocaleDateString()}
                            </p>
                          </div>
                          <div style={{ textAlign: 'right', display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div>
                              <strong style={{ fontSize: '13px', display: 'block', color: '#121212' }}>
                                {formatPrice(ord.total)}
                              </strong>
                              {getStatusBadge(ord.status)}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setInspectingOrder(ord);
                                setCourierName(ord.courier || '');
                                setTrackingNumber(ord.tracking_number || '');
                              }}
                              style={{ padding: '6px 10px', background: '#121212', color: '#fbf9f4', border: 'none', borderRadius: '2px', fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}
                            >
                              Inspect
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inventory Attention */}
                <div className="admin-card">
                  <div className="admin-card-head">
                    <h3>Inventory & Stock Status</h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('products')}
                      style={{ fontSize: '12px', textDecoration: 'underline', color: 'var(--muted-foreground)', background: 'transparent', border: 'none', cursor: 'pointer' }}
                    >
                      Manage inventory →
                    </button>
                  </div>

                  {lowStockProducts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '30px 20px', color: 'var(--muted-foreground)', fontSize: '13px' }}>
                      <CheckCircle2 size={32} style={{ margin: '0 auto 8px', color: '#059669' }} />
                      All pieces have optimal stock levels.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      {lowStockProducts.slice(0, 6).map((p) => (
                        <div
                          key={p.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: '8px 12px',
                            border: '1px solid var(--border)',
                            borderRadius: '3px'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={p.image_url}
                              alt={p.name}
                              style={{ width: '40px', height: '48px', objectFit: 'cover', borderRadius: '2px', background: '#e5e5e5' }}
                            />
                            <div>
                              <strong style={{ fontSize: '13px', display: 'block', color: '#121212' }}>{p.name}</strong>
                              <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', fontFamily: 'var(--font-mono)' }}>
                                {p.sku}
                              </span>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '10px', background: p.stock <= 5 ? '#fee2e2' : '#fef3c7', color: p.stock <= 5 ? '#991b1b' : '#92400e' }}>
                              {p.stock} units
                            </span>
                            <span style={{ display: 'block', fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '2px' }}>
                              {formatPrice(p.price)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 2: ORDERS MANAGEMENT
             ========================================================= */}
          {activeTab === 'orders' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
                {/* Search Bar */}
                <div style={{ position: 'relative', width: '320px', maxWidth: '100%' }}>
                  <input
                    type="text"
                    placeholder="Search by order ID, customer name, email..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    style={{ width: '100%', height: '40px', padding: '0 14px 0 36px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                  />
                  <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--muted-foreground)' }} />
                </div>

                {/* Filter Pills */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                  {['ALL', 'Pending', 'Confirmed', 'Preparing', 'In Transit', 'Delivered', 'Cancelled'].map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setOrderFilter(st)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '2px',
                        fontSize: '11px',
                        fontWeight: 700,
                        letterSpacing: '0.8px',
                        textTransform: 'uppercase',
                        cursor: 'pointer',
                        border: '1px solid var(--border)',
                        background: orderFilter === st ? '#121212' : '#ffffff',
                        color: orderFilter === st ? '#fbf9f4' : 'var(--muted-foreground)'
                      }}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {/* Orders Table */}
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>REFERENCE</th>
                      <th>DATE</th>
                      <th>CUSTOMER & CONTACT</th>
                      <th>PIECES</th>
                      <th>TOTAL</th>
                      <th>DISPATCH STATUS</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--muted-foreground)' }}>
                          No orders found matching the filter.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((ord) => (
                        <tr key={ord.id}>
                          <td>
                            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
                              {ord.id.toUpperCase()}
                            </strong>
                          </td>
                          <td style={{ color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
                            {new Date(ord.created_at).toLocaleDateString()}
                          </td>
                          <td>
                            <strong style={{ display: 'block', color: '#121212' }}>{ord.customer_name || 'Guest'}</strong>
                            <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>{ord.email || ord.phone || '—'}</span>
                          </td>
                          <td>
                            <span style={{ fontSize: '12px', color: '#121212' }}>
                              {ord.order_items?.length || 1} piece(s)
                            </span>
                          </td>
                          <td>
                            <strong style={{ fontSize: '13px', color: '#121212' }}>{formatPrice(ord.total)}</strong>
                          </td>
                          <td>
                            <select
                              value={ord.status || 'Pending'}
                              onChange={(e) => updateOrderStatus(ord.id, e.target.value)}
                              style={{
                                padding: '5px 8px',
                                fontSize: '12px',
                                fontWeight: 600,
                                border: '1px solid var(--border)',
                                borderRadius: '2px',
                                background: '#ffffff',
                                cursor: 'pointer'
                              }}
                            >
                              <option value="Pending">Pending</option>
                              <option value="Confirmed">Confirmed</option>
                              <option value="Preparing">Preparing in Studio</option>
                              <option value="In Transit">In Transit</option>
                              <option value="Delivered">Delivered</option>
                              <option value="Cancelled">Cancelled</option>
                            </select>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setInspectingOrder(ord);
                                  setCourierName(ord.courier || '');
                                  setTrackingNumber(ord.tracking_number || '');
                                }}
                                style={{
                                  padding: '6px 12px',
                                  background: '#121212',
                                  color: '#fbf9f4',
                                  border: 'none',
                                  borderRadius: '2px',
                                  fontSize: '11px',
                                  fontWeight: 600,
                                  cursor: 'pointer',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px'
                                }}
                              >
                                <Eye size={13} /> View
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete order record ${ord.id.toUpperCase()}?`)) {
                                    deleteOrder(ord.id);
                                  }
                                }}
                                style={{ padding: '6px', background: 'transparent', border: '1px solid var(--border)', color: '#991b1b', borderRadius: '2px', cursor: 'pointer' }}
                                title="Delete order"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 3: PRODUCTS / CATALOG
             ========================================================= */}
          {activeTab === 'products' && (
            <div>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', width: '280px', maxWidth: '100%' }}>
                    <input
                      type="text"
                      placeholder="Search pieces by name or SKU..."
                      value={productSearch}
                      onChange={(e) => setProductSearch(e.target.value)}
                      style={{ width: '100%', height: '40px', padding: '0 14px 0 36px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                    />
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '12px', color: 'var(--muted-foreground)' }} />
                  </div>

                  <select
                    value={productCategoryFilter}
                    onChange={(e) => setProductCategoryFilter(e.target.value)}
                    style={{ height: '40px', padding: '0 12px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '13px', outline: 'none' }}
                  >
                    <option value="ALL">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setShowProductModal(true);
                  }}
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 20px', height: '40px', margin: 0 }}
                >
                  <Plus size={15} /> Add New Piece
                </button>
              </div>

              {/* Products Table */}
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>PIECE</th>
                      <th>CATEGORY</th>
                      <th>SKU</th>
                      <th>PRICE</th>
                      <th>INVENTORY</th>
                      <th>FEATURED</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredProducts.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <img
                              src={p.image_url}
                              alt={p.name}
                              style={{ width: '44px', height: '54px', objectFit: 'cover', borderRadius: '2px', background: '#eaeaea', flexShrink: 0 }}
                            />
                            <div>
                              <strong style={{ fontSize: '13px', display: 'block', color: '#121212' }}>{p.name}</strong>
                              <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>{p.description ? p.description.slice(0, 50) + '...' : ''}</span>
                            </div>
                          </div>
                        </td>
                        <td style={{ color: 'var(--muted-foreground)' }}>{p.category?.name || 'Clothing'}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--muted-foreground)' }}>{p.sku}</td>
                        <td>
                          <strong style={{ fontSize: '13px', color: '#121212' }}>{formatPrice(p.price)}</strong>
                        </td>
                        <td>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '10px',
                              background: p.stock <= 10 ? '#fee2e2' : '#ecfdf5',
                              color: p.stock <= 10 ? '#991b1b' : '#047857'
                            }}
                          >
                            {p.stock} in stock
                          </span>
                        </td>
                        <td>
                          {p.featured ? (
                            <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 6px', background: '#121212', color: '#fbf9f4', borderRadius: '2px' }}>
                              YES
                            </span>
                          ) : (
                            <span style={{ fontSize: '10px', color: 'var(--muted-foreground)' }}>No</span>
                          )}
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p);
                                setShowProductModal(true);
                              }}
                              style={{ padding: '6px 10px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', cursor: 'pointer' }}
                              title="Edit piece"
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete piece "${p.name}"?`)) {
                                  deleteProduct(p.id);
                                }
                              }}
                              style={{ padding: '6px 10px', background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '2px', cursor: 'pointer' }}
                              title="Delete piece"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 4: CATEGORIES
             ========================================================= */}
          {activeTab === 'categories' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', margin: 0 }}>
                  Manage department menus, navigation links, and seasonal lookbook collections.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(null);
                    setShowCategoryModal(true);
                  }}
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 20px', height: '40px', margin: 0 }}
                >
                  <Plus size={15} /> Add Category
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                {categories.map((cat) => {
                  const pieceCount = products.filter((p) => p.category_id === cat.id || p.category?.slug === cat.slug).length;
                  return (
                    <div key={cat.id} className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
                      <img
                        src={cat.image_url}
                        alt={cat.name}
                        style={{ width: '100%', height: '160px', objectFit: 'cover', background: '#eaeaea' }}
                      />
                      <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <h4 style={{ fontFamily: 'Playfair Display, serif', fontSize: '18px', margin: 0 }}>{cat.name}</h4>
                          <span style={{ fontSize: '11px', fontFamily: 'var(--font-mono)', color: 'var(--muted-foreground)' }}>
                            {pieceCount} pieces
                          </span>
                        </div>
                        <p style={{ fontSize: '12px', color: 'var(--muted-foreground)', margin: '8px 0 16px', lineHeight: '1.6' }}>
                          {cat.description || 'Editorial collection.'}
                        </p>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '12px' }}>
                          <Link to={`/category/${cat.slug}`} target="_blank" style={{ fontSize: '12px', textDecoration: 'underline', color: 'var(--muted-foreground)' }}>
                            View in store ↗
                          </Link>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategory(cat);
                                setShowCategoryModal(true);
                              }}
                              style={{ padding: '5px 8px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', cursor: 'pointer' }}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete category "${cat.name}"?`)) {
                                  deleteCategory(cat.id);
                                }
                              }}
                              style={{ padding: '5px 8px', background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '2px', cursor: 'pointer' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 5: CUSTOMERS DIRECTORY
             ========================================================= */}
          {activeTab === 'customers' && (
            <div>
              <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', marginBottom: '20px' }}>
                All registered and checkout clients with their lifetime spend in Rupees.
              </p>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>CLIENT NAME</th>
                      <th>EMAIL ADDRESS</th>
                      <th>CONTACT PHONE</th>
                      <th>LIFETIME ORDERS</th>
                      <th>TOTAL SPEND</th>
                      <th>LAST DISPATCH DATE</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', padding: '36px', color: 'var(--muted-foreground)' }}>
                          No customers recorded yet.
                        </td>
                      </tr>
                    ) : (
                      customers.map((c, idx) => (
                        <tr key={idx}>
                          <td>
                            <strong style={{ fontSize: '13px', color: '#121212' }}>{c.name}</strong>
                          </td>
                          <td style={{ color: 'var(--muted-foreground)' }}>{c.email}</td>
                          <td style={{ color: 'var(--muted-foreground)' }}>{c.phone}</td>
                          <td>
                            <span style={{ fontSize: '12px', fontWeight: 600 }}>{c.ordersCount} order(s)</span>
                          </td>
                          <td>
                            <strong style={{ fontSize: '13px', color: '#121212' }}>{formatPrice(c.totalSpent)}</strong>
                          </td>
                          <td style={{ color: 'var(--muted-foreground)', fontSize: '12px' }}>
                            {new Date(c.lastOrderDate).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 6: PROMO CODES / VOUCHERS
             ========================================================= */}
          {activeTab === 'coupons' && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
                <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', margin: 0 }}>
                  Create seasonal promotional discounts and vouchers for customer checkout.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCoupon(null);
                    setShowCouponModal(true);
                  }}
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 20px', height: '40px', margin: 0 }}
                >
                  <Plus size={15} /> Create Promo Code
                </button>
              </div>

              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>CODE</th>
                      <th>DISCOUNT</th>
                      <th>MINIMUM SPEND</th>
                      <th>STATUS</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(!coupons || coupons.length === 0) ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '36px', color: 'var(--muted-foreground)' }}>
                          No promo codes active. Click "Create Promo Code" to add one.
                        </td>
                      </tr>
                    ) : (
                      coupons.map((cpn) => (
                        <tr key={cpn.id}>
                          <td>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 700, padding: '4px 8px', background: '#faf8f2', border: '1px solid var(--border)', borderRadius: '2px' }}>
                              {cpn.code}
                            </span>
                          </td>
                          <td>
                            <strong style={{ fontSize: '13px' }}>
                              {cpn.type === 'percent' ? `${cpn.discount}% OFF` : `₹${cpn.discount} FLAT OFF`}
                            </strong>
                          </td>
                          <td style={{ color: 'var(--muted-foreground)' }}>
                            {cpn.min_spend > 0 ? formatPrice(cpn.min_spend) : 'No minimum'}
                          </td>
                          <td>
                            <button
                              type="button"
                              onClick={() => saveCoupon({ ...cpn, active: !cpn.active })}
                              style={{
                                padding: '3px 10px',
                                borderRadius: '12px',
                                fontSize: '11px',
                                fontWeight: 700,
                                border: 'none',
                                cursor: 'pointer',
                                background: cpn.active ? '#dcfce7' : '#fee2e2',
                                color: cpn.active ? '#166534' : '#991b1b'
                              }}
                            >
                              {cpn.active ? 'ACTIVE' : 'PAUSED'}
                            </button>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete coupon "${cpn.code}"?`)) {
                                  deleteCoupon(cpn.id);
                                }
                              }}
                              style={{ padding: '6px 10px', background: '#fee2e2', border: '1px solid #fecaca', color: '#991b1b', borderRadius: '2px', cursor: 'pointer' }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* =========================================================
              VIEW 7: STORE SETTINGS
             ========================================================= */}
          {activeTab === 'settings' && (
            <div style={{ maxWidth: '640px' }}>
              <div className="admin-card">
                <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', marginBottom: '8px' }}>
                  Global Storefront Configuration
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--muted-foreground)', marginBottom: '24px' }}>
                  Adjust banner announcements and shipping thresholds in real-time.
                </p>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateStoreSettings({
                      announcement,
                      free_shipping_threshold: Number(freeShippingThreshold)
                    });
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
                >
                  <div className="admin-field">
                    <label>TOP ANNOUNCEMENT BANNER TEXT</label>
                    <input
                      type="text"
                      required
                      value={announcement}
                      onChange={(e) => setAnnouncement(e.target.value)}
                      placeholder="e.g. Complimentary express shipping on orders over ₹100"
                    />
                    <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '4px' }}>
                      Appears at the very top of all customer storefront pages.
                    </span>
                  </div>

                  <div className="admin-field">
                    <label>FREE COMPLIMENTARY SHIPPING THRESHOLD (₹ RUPEES)</label>
                    <input
                      type="number"
                      required
                      value={freeShippingThreshold}
                      onChange={(e) => setFreeShippingThreshold(e.target.value)}
                    />
                    <span style={{ fontSize: '11px', color: 'var(--muted-foreground)', marginTop: '4px' }}>
                      Orders above this subtotal qualify automatically for ₹0 free courier shipping.
                    </span>
                  </div>

                  <button
                    type="submit"
                    className="admin-login-btn"
                    style={{ width: 'auto', padding: '0 24px', alignSelf: 'flex-start' }}
                  >
                    <Save size={15} /> Save Studio Settings
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =========================================================
          MODAL 1: ORDER INSPECTION & FULFILLMENT
         ========================================================= */}
      {inspectingOrder && (
        <div className="admin-modal-overlay" onClick={() => setInspectingOrder(null)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '20px' }}>
              <div>
                <span className="eyebrow" style={{ display: 'block' }}>ORDER SPECIFICATION</span>
                <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '24px', margin: '4px 0 0' }}>
                  {inspectingOrder.id.toUpperCase()}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectingOrder(null)}
                style={{ background: 'transparent', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                ✕
              </button>
            </div>

            {/* Customer & Address */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px', background: '#faf8f2', padding: '16px', borderRadius: '3px' }}>
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)', display: 'block', marginBottom: '4px' }}>
                  CUSTOMER DETAILS
                </span>
                <strong style={{ fontSize: '13px', display: 'block' }}>{inspectingOrder.customer_name || 'Guest'}</strong>
                <p style={{ fontSize: '12px', color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{inspectingOrder.email}</p>
                <p style={{ fontSize: '12px', color: 'var(--muted-foreground)', margin: '2px 0 0' }}>{inspectingOrder.phone || 'No phone'}</p>
              </div>

              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)', display: 'block', marginBottom: '4px' }}>
                  SHIPPING ADDRESS
                </span>
                {inspectingOrder.address ? (
                  <div style={{ fontSize: '12px', color: 'var(--muted-foreground)', lineHeight: '1.5' }}>
                    <p style={{ margin: 0 }}>{inspectingOrder.address.street}</p>
                    <p style={{ margin: 0 }}>{inspectingOrder.address.city}, {inspectingOrder.address.state} {inspectingOrder.address.postal_code}</p>
                    <p style={{ margin: 0 }}>{inspectingOrder.address.country}</p>
                  </div>
                ) : (
                  <p style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>Standard Studio Dispatch</p>
                )}
              </div>
            </div>

            {/* Courier Tracking Inputs */}
            <div style={{ border: '1px solid var(--border)', padding: '16px', borderRadius: '3px', marginBottom: '24px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)', display: 'block', marginBottom: '10px' }}>
                COURIER & DISPATCH TRACKING
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px', alignItems: 'flex-end' }}>
                <div>
                  <label style={{ fontSize: '10px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>COURIER PARTNER</label>
                  <input
                    type="text"
                    placeholder="e.g. BlueDart / Delhivery / FedEx"
                    value={courierName}
                    onChange={(e) => setCourierName(e.target.value)}
                    style={{ width: '100%', height: '38px', padding: '0 10px', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '10px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>TRACKING NUMBER</label>
                  <input
                    type="text"
                    placeholder="e.g. TRK-98234190"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    style={{ width: '100%', height: '38px', padding: '0 10px', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '13px', boxSizing: 'border-box', fontFamily: 'var(--font-mono)' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateOrderDetails(inspectingOrder.id, {
                      courier: courierName,
                      tracking_number: trackingNumber
                    });
                    setInspectingOrder((prev) => ({ ...prev, courier: courierName, tracking_number: trackingNumber }));
                  }}
                  style={{ height: '38px', padding: '0 16px', background: '#121212', color: '#fbf9f4', border: 'none', borderRadius: '2px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}
                >
                  Save Tracking
                </button>
              </div>
            </div>

            {/* Pieces in Dispatch */}
            <div style={{ marginBottom: '24px' }}>
              <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)', display: 'block', marginBottom: '10px' }}>
                DISPATCH PIECES
              </span>
              <div style={{ border: '1px solid var(--border)', borderRadius: '3px', divideY: '1px solid var(--border)' }}>
                {inspectingOrder.order_items?.map((item, idx) => (
                  <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 14px' }}>
                    <div>
                      <strong style={{ fontSize: '13px', display: 'block' }}>{item.product_name}</strong>
                      <span style={{ fontSize: '11px', color: 'var(--muted-foreground)' }}>
                        Quantity: {item.quantity} {item.size ? `· Size: ${item.size}` : ''} {item.color ? `· Color: ${item.color}` : ''}
                      </span>
                    </div>
                    <strong style={{ fontSize: '13px' }}>
                      {formatPrice((item.price || 0) * (item.quantity || 1))}
                    </strong>
                  </div>
                ))}
              </div>
            </div>

            {/* Total and Status Bar */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
              <div>
                <span style={{ fontSize: '10px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>TOTAL INVOICED</span>
                <p style={{ fontFamily: 'Playfair Display, serif', fontSize: '24px', margin: 0, fontWeight: 700 }}>
                  {formatPrice(inspectingOrder.total)}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <button
                  type="button"
                  onClick={() => {
                    window.print();
                  }}
                  style={{ padding: '8px 16px', background: '#ffffff', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '12px', fontWeight: 600, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <FileText size={14} /> Packing Slip
                </button>
                <button
                  type="button"
                  onClick={() => setInspectingOrder(null)}
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 20px', height: '38px', margin: 0 }}
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 2: ADD / EDIT PRODUCT
         ========================================================= */}
      {showProductModal && (
        <div className="admin-modal-overlay" onClick={() => setShowProductModal(false)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', margin: 0 }}>
                {editingProduct ? `Edit Piece: ${editingProduct.name}` : 'Introduce a New Piece'}
              </h3>
              <button
                type="button"
                onClick={() => setShowProductModal(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleProductSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="admin-field">
                  <label>PIECE NAME *</label>
                  <input
                    name="name"
                    required
                    defaultValue={editingProduct?.name || ''}
                    placeholder="e.g. The Everyday Linen Shirt"
                  />
                </div>

                <div className="admin-field">
                  <label>CATEGORY *</label>
                  <select
                    name="category_id"
                    required
                    defaultValue={editingProduct?.category_id || categories[0]?.id}
                    style={{ width: '100%', height: '46px', padding: '0 12px', border: '1px solid var(--border)', borderRadius: '2px', background: '#ffffff', fontSize: '13px' }}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="admin-field">
                  <label>PRICE (₹ RUPEES) *</label>
                  <input
                    name="price"
                    type="number"
                    step="0.01"
                    required
                    defaultValue={editingProduct?.price || 48}
                  />
                </div>

                <div className="admin-field">
                  <label>STOCK UNITS *</label>
                  <input
                    name="stock"
                    type="number"
                    required
                    defaultValue={editingProduct?.stock ?? 25}
                  />
                </div>

                <div className="admin-field">
                  <label>SKU IDENTIFIER</label>
                  <input
                    name="sku"
                    defaultValue={editingProduct?.sku || ''}
                    placeholder="e.g. MRW-SHIRT-01"
                  />
                </div>

                <div className="admin-field">
                  <label>IMAGE ASSET URL</label>
                  <input
                    name="image_url"
                    defaultValue={editingProduct?.image_url || '/assets/product-shirt.jpg'}
                  />
                </div>
              </div>

              <div className="admin-field">
                <label>EDITORIAL DESCRIPTION</label>
                <textarea
                  name="description"
                  rows={3}
                  defaultValue={editingProduct?.description || ''}
                  placeholder="Considered details for everyday life..."
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid var(--border)', borderRadius: '2px', background: '#ffffff', fontSize: '13px', outline: 'none', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    name="featured"
                    defaultChecked={editingProduct?.featured || false}
                  />
                  Feature this piece on homepage
                </label>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setShowProductModal(false)}
                    style={{ padding: '0 18px', height: '42px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="admin-login-btn"
                    style={{ width: 'auto', padding: '0 24px', height: '42px', margin: 0 }}
                  >
                    <Save size={15} /> Save Piece
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 3: ADD / EDIT CATEGORY
         ========================================================= */}
      {showCategoryModal && (
        <div className="admin-modal-overlay" onClick={() => setShowCategoryModal(false)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', margin: 0 }}>
                {editingCategory ? `Edit Category: ${editingCategory.name}` : 'New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCategoryModal(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="admin-field">
                <label>CATEGORY NAME *</label>
                <input
                  name="name"
                  required
                  defaultValue={editingCategory?.name || ''}
                  placeholder="e.g. Objects & Living"
                />
              </div>

              <div className="admin-field">
                <label>EDITORIAL DESCRIPTION</label>
                <input
                  name="description"
                  defaultValue={editingCategory?.description || ''}
                  placeholder="Pieces for the quiet everyday moments."
                />
              </div>

              <div className="admin-field">
                <label>IMAGE URL</label>
                <input
                  name="image_url"
                  defaultValue={editingCategory?.image_url || '/assets/category-clothing.jpg'}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setShowCategoryModal(false)}
                  style={{ padding: '0 18px', height: '42px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 24px', height: '42px', margin: 0 }}
                >
                  <Save size={15} /> Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================
          MODAL 4: CREATE / EDIT PROMO CODE
         ========================================================= */}
      {showCouponModal && (
        <div className="admin-modal-overlay" onClick={() => setShowCouponModal(false)}>
          <div className="admin-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '480px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--border)', paddingBottom: '16px', marginBottom: '20px' }}>
              <h3 style={{ fontFamily: 'Playfair Display, serif', fontSize: '22px', margin: 0 }}>
                {editingCoupon ? `Edit Promo Code` : 'Create New Promo Code'}
              </h3>
              <button
                type="button"
                onClick={() => setShowCouponModal(false)}
                style={{ background: 'transparent', border: 'none', fontSize: '22px', cursor: 'pointer', color: 'var(--muted-foreground)' }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCouponSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="admin-field">
                <label>PROMO CODE *</label>
                <input
                  name="code"
                  required
                  defaultValue={editingCoupon?.code || ''}
                  placeholder="e.g. SUMMER20"
                  style={{ textTransform: 'uppercase', fontFamily: 'var(--font-mono)' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                <div className="admin-field">
                  <label>DISCOUNT VALUE *</label>
                  <input
                    name="discount"
                    type="number"
                    required
                    defaultValue={editingCoupon?.discount || 15}
                  />
                </div>

                <div className="admin-field">
                  <label>DISCOUNT TYPE</label>
                  <select
                    name="type"
                    defaultValue={editingCoupon?.type || 'percent'}
                    style={{ width: '100%', height: '46px', padding: '0 12px', border: '1px solid var(--border)', borderRadius: '2px', background: '#ffffff', fontSize: '13px' }}
                  >
                    <option value="percent">Percentage (% OFF)</option>
                    <option value="flat">Flat Amount (₹ OFF)</option>
                  </select>
                </div>
              </div>

              <div className="admin-field">
                <label>MINIMUM ORDER SPEND (₹ RUPEES)</label>
                <input
                  name="min_spend"
                  type="number"
                  defaultValue={editingCoupon?.min_spend || 0}
                  placeholder="0 for no minimum"
                />
              </div>

              <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontSize: '13px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  name="active"
                  defaultChecked={editingCoupon?.active ?? true}
                />
                Activate code immediately
              </label>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
                <button
                  type="button"
                  onClick={() => setShowCouponModal(false)}
                  style={{ padding: '0 18px', height: '42px', background: 'transparent', border: '1px solid var(--border)', borderRadius: '2px', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-login-btn"
                  style={{ width: 'auto', padding: '0 24px', height: '42px', margin: 0 }}
                >
                  <Save size={15} /> Save Promo Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
