import { UIElement } from './types.js';
import {buildLibrary} from './designSystem.js';

export const INITIAL_NODES: UIElement[] = [];

export const SCREEN_W = 375;
export const SCREEN_H = 812;
export const SCREEN_GAP = 140;
export const START_X = 80;
export const START_Y = 140;

// Screen positions
export const SCREEN_CONFIGS = [
  { name: 'Home' as const, label: '01 · Home Feed', desc: 'Discovery & featured items', x: START_X + 0 * (SCREEN_W + SCREEN_GAP) },
  { name: 'Search' as const, label: '02 · Search Results', desc: 'Catalog filtering & list view', x: START_X + 1 * (SCREEN_W + SCREEN_GAP) },
  { name: 'Detail' as const, label: '03 · Product Detail', desc: 'Item specification & gallery', x: START_X + 2 * (SCREEN_W + SCREEN_GAP) },
  { name: 'Favorites' as const, label: '04 · Favorites', desc: 'Saved wishlist & quick move', x: START_X + 3 * (SCREEN_W + SCREEN_GAP) },
  { name: 'Cart' as const, label: '05 · Shopping Cart', desc: 'Bag items, quantities & promo', x: START_X + 4 * (SCREEN_W + SCREEN_GAP) },
  { name: 'Checkout' as const, label: '06 · Checkout Flow', desc: 'Address, payment & confirmation', x: START_X + 5 * (SCREEN_W + SCREEN_GAP) }
];

/** 'neutral' is the canvas demo; 'contrast' restores the earlier screen-specific styles so tests can compare real differences. */
export type DemoStyle = 'neutral' | 'contrast';

function buildDataset(style: DemoStyle = 'neutral'): UIElement[] {
  const nodes: UIElement[] = [];

  // Helper to add screen container
  const addScreenFrame = (cfg: typeof SCREEN_CONFIGS[number]) => {
    nodes.push({
      id: `screen-${cfg.name.toLowerCase()}`,
      type: 'screen',
      x: cfg.x,
      y: START_Y,
      w: SCREEN_W,
      h: SCREEN_H,
      label: `${cfg.name} Screen`,
      screen: cfg.name,
      bg: '#fcfaf7',
      radius: 0,
      border: '1px solid #e4e4e7'
    });
  };

  // Status bar helper
  const addStatusBar = (screen: typeof SCREEN_CONFIGS[number]['name'], sx: number, sy: number) => {
    nodes.push({
      id: `statusbar-${screen.toLowerCase()}`,
      type: 'group',
      parent: `screen-${screen.toLowerCase()}`,
      x: sx,
      y: sy,
      w: SCREEN_W,
      h: 44,
      label: 'Status Bar',
      screen,
      bg: 'transparent'
    });
  };

  // Nav bar helper
  const addNavBar = (screen: typeof SCREEN_CONFIGS[number]['name'], sx: number, sy: number, title: string, hasBack = false, rightAction = 'Cart') => {
    const parent = `screen-${screen.toLowerCase()}`;
    const navId = `nav-${screen.toLowerCase()}`;
    nodes.push({
      id: navId,
      type: 'header',
      parent,
      x: sx,
      y: sy + 44,
      w: SCREEN_W,
      h: 52,
      label: 'Navigation Bar',
      screen,
      component: 'NavBar',
      bg: '#ffffff',
      border: '1px solid #f4f4f5'
    });

    if (hasBack) {
      nodes.push({
        id: `${navId}-back`,
        type: 'icon',
        parent: navId,
        x: sx + 16,
        y: sy + 58,
        w: 24,
        h: 24,
        label: 'Back Arrow',
        screen,
        role: 'secondaryCTA',
        text: '←',
        fontSize: 16,
        color: '#18181b'
      });
    }

    nodes.push({
      id: `${navId}-title`,
      type: 'text',
      parent: navId,
      x: sx + (hasBack ? 52 : 20),
      y: sy + 58,
      w: 180,
      h: 24,
      label: 'Nav Title',
      text: title,
      screen,
      role: 'navTitle',
      fontSize: 18,
      fontWeight: '700',
      color: '#09090b'
    });

    nodes.push({
      id: `${navId}-action`,
      type: 'icon',
      parent: navId,
      x: sx + SCREEN_W - 48,
      y: sy + 58,
      w: 28,
      h: 24,
      label: 'Nav Action',
      text: rightAction === 'Cart' ? '🛒' : rightAction === 'Share' ? '↗' : '⋯',
      screen,
      role: 'secondaryCTA',
      fontSize: 15,
      color: '#52525b'
    });
  };

  // Tab bar helper
  const addTabBar = (screen: typeof SCREEN_CONFIGS[number]['name'], sx: number, sy: number, activeIndex = 0) => {
    const parent = `screen-${screen.toLowerCase()}`;
    const tabId = `tab-${screen.toLowerCase()}`;
    const ty = sy + SCREEN_H - 80;

    nodes.push({
      id: tabId,
      type: 'tabbar',
      parent,
      x: sx,
      y: ty,
      w: SCREEN_W,
      h: 80,
      label: 'Tab Bar',
      screen,
      component: 'TabBar',
      bg: '#ffffff',
      border: '1px solid #f4f4f5'
    });

    const items = [
      { name: 'Discover', icon: '✦' },
      { name: 'Search', icon: '🔍' },
      { name: 'Saved', icon: '♥' },
      { name: 'Cart', icon: '🛍' }
    ];

    items.forEach((item, i) => {
      const isActive = i === activeIndex;
      nodes.push({
        id: `${tabId}-item-${i}`,
        type: 'icon',
        parent: tabId,
        x: sx + 20 + i * 85,
        y: ty + 12,
        w: 65,
        h: 40,
        label: `Tab ${item.name}`,
        screen,
        role: 'tabIcon',
        text: `${item.icon} ${item.name}`,
        fontSize: 10,
        fontWeight: isActive ? '700' : '500',
        color: isActive ? '#0d99ff' : '#a1a1aa'
      });
    });
  };

  // Product Card helper (Vertical Grid)
  const addGridProductCard = (
    screen: typeof SCREEN_CONFIGS[number]['name'],
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    data: {
      title: string;
      price: string;
      rating: string;
      tag?: string;
      imageHue: string;
      category: string;
    }
  ) => {
    const parent = `screen-${screen.toLowerCase()}`;

    // Root card container
    nodes.push({
      id,
      type: 'card',
      parent,
      x,
      y,
      w,
      h,
      label: `Product Card (${data.title})`,
      screen,
      component: 'ProductCard',
      role: 'card',
      bg: '#ffffff',
      radius: 16,
      border: '1px solid #e4e4e7'
    });

    // Image container
    const imgH = Math.min(112, h - 130);
    nodes.push({
      id: `${id}-img`,
      type: 'image',
      parent: id,
      x,
      y,
      w,
      h: imgH,
      label: `Image · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'productImage',
      bg: data.imageHue,
      radius: 16,
      text: data.category,
      color: '#71717a',
      fontSize: 11,
      fontWeight: '600'
    });

    // Favorite heart button
    nodes.push({
      id: `${id}-fav`,
      type: 'button',
      parent: id,
      x: x + w - 34,
      y: y + 10,
      w: 24,
      h: 24,
      label: `Wishlist Heart · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'favorite',
      bg: '#ffffff',
      radius: 12,
      text: '♥',
      fontSize: 12,
      color: '#ef4444',
      border: '1px solid #f4f4f5'
    });

    // Badge if present
    if (data.tag) {
      nodes.push({
        id: `${id}-badge`,
        type: 'badge',
        parent: id,
        x: x + 10,
        y: y + 10,
        w: 52,
        h: 20,
        label: `Badge · ${data.tag}`,
        screen,
        component: 'ProductCard',
        role: 'badge',
        bg: '#18181b',
        color: '#ffffff',
        radius: 6,
        text: data.tag,
        fontSize: 9,
        fontWeight: '700'
      });
    }

    // Title
    nodes.push({
      id: `${id}-title`,
      type: 'text',
      parent: id,
      x: x + 10,
      y: y + imgH + 8,
      w: w - 20,
      h: 38,
      label: `Title · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'productTitle',
      text: data.title,
      fontSize: 13,
      fontWeight: '600',
      color: '#18181b'
    });

    // Rating
    nodes.push({
      id: `${id}-rating`,
      type: 'text',
      parent: id,
      x: x + 10,
      y: y + imgH + 50,
      w: 80,
      h: 16,
      label: `Rating · ${data.rating}`,
      screen,
      component: 'ProductCard',
      role: 'rating',
      text: `★ ${data.rating}`,
      fontSize: 11,
      fontWeight: '600',
      color: '#f59e0b'
    });

    // Price
    nodes.push({
      id: `${id}-price`,
      type: 'text',
      parent: id,
      x: x + 10,
      y: y + imgH + 66,
      w: 68,
      h: 24,
      label: `Price · ${data.price}`,
      screen,
      component: 'ProductCard',
      role: 'price',
      text: data.price,
      fontSize: 14,
      fontWeight: '700',
      color: '#09090b'
    });

    // Add to Bag CTA
    nodes.push({
      id: `${id}-cta`,
      type: 'button',
      parent: id,
      x: x + 10,
      y: y + h - 38,
      w: w - 20,
      h: 30,
      label: `Add to Bag CTA · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'primaryCTA',
      bg: '#09090b',
      color: '#ffffff',
      radius: 8,
      text: 'Add to Bag',
      fontSize: 11,
      fontWeight: '600'
    });
  };

  // Product Card helper (Horizontal List View in Search)
  const addListProductCard = (
    screen: typeof SCREEN_CONFIGS[number]['name'],
    id: string,
    x: number,
    y: number,
    w: number,
    h: number,
    data: {
      title: string;
      price: string;
      rating: string;
      imageHue: string;
      subtitle: string;
    }
  ) => {
    const parent = `screen-${screen.toLowerCase()}`;

    // Root card
    nodes.push({
      id,
      type: 'card',
      parent,
      x,
      y,
      w,
      h,
      label: `Product Card (${data.title})`,
      screen,
      component: 'ProductCard',
      role: 'card',
      bg: '#ffffff',
      radius: 14,
      border: '1px solid #e4e4e7'
    });

    // Image (Left)
    nodes.push({
      id: `${id}-img`,
      type: 'image',
      parent: id,
      x: x + 8,
      y: y + 8,
      w: 88,
      h: h - 16,
      label: `Image · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'productImage',
      bg: data.imageHue,
      radius: 10,
      text: 'Product',
      color: '#71717a',
      fontSize: 11
    });

    const cx = x + 106;

    // Title
    nodes.push({
      id: `${id}-title`,
      type: 'text',
      parent: id,
      x: cx,
      y: y + 12,
      w: 160,
      h: 18,
      label: `Title · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'productTitle',
      text: data.title,
      fontSize: 13,
      fontWeight: '600',
      color: '#18181b'
    });

    // Rating
    nodes.push({
      id: `${id}-rating`,
      type: 'text',
      parent: id,
      x: cx,
      y: y + 32,
      w: 132,
      h: 16,
      label: `Rating · ${data.rating}`,
      screen,
      component: 'ProductCard',
      role: 'rating',
      text: `★ ${data.rating}`,
      fontSize: 11,
      fontWeight: '600',
      color: '#f59e0b'
    });

    // Price
    nodes.push({
      id: `${id}-price`,
      type: 'text',
      parent: id,
      x: cx,
      y: y + 58,
      w: 76,
      h: 20,
      label: `Price · ${data.price}`,
      screen,
      component: 'ProductCard',
      role: 'price',
      text: data.price,
      fontSize: 14,
      fontWeight: '700',
      color: '#09090b'
    });

    // Favorite heart
    nodes.push({
      id: `${id}-fav`,
      type: 'button',
      parent: id,
      x: x + w - 34,
      y: y + 10,
      w: 24,
      h: 24,
      label: `Wishlist Heart · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'favorite',
      bg: '#f4f4f5',
      radius: 12,
      text: '♥',
      fontSize: 12,
      color: '#ef4444'
    });

    // Add to Cart button
    nodes.push({
      id: `${id}-cta`,
      type: 'button',
      parent: id,
      x: x + w - 90,
      y: y + h - 34,
      w: 80,
      h: 24,
      label: `Add to Bag CTA · ${data.title}`,
      screen,
      component: 'ProductCard',
      role: 'primaryCTA',
      bg: '#09090b',
      color: '#ffffff',
      radius: 6,
      text: 'Add',
      fontSize: 11,
      fontWeight: '600'
    });
  };

  // ---------------------------------------------
  // 1. SCREEN: HOME
  // ---------------------------------------------
  const sHome = SCREEN_CONFIGS[0];
  addScreenFrame(sHome);
  addStatusBar(sHome.name, sHome.x, START_Y);
  addNavBar(sHome.name, sHome.x, START_Y, 'Rowen Home');

  // Hero Banner
  nodes.push({
    id: 'home-hero',
    type: 'card',
    parent: `screen-home`,
    x: sHome.x + 16,
    y: START_Y + 104,
    w: 343,
    h: 108,
    label: 'Hero Promo Banner',
    screen: 'Home',
    bg: '#18181b',
    color: '#ffffff',
    radius: 18,
    text: 'A quieter kind of home.\nThe autumn edit',
    textAlign: 'left',
    fontSize: 19,
    fontWeight: '700'
  });

  // Filter Chips Row
  const homeCategories = ['Seating', 'Lighting', 'Dining', 'Tableware'];
  homeCategories.forEach((cat, i) => {
    nodes.push({
      id: `home-chip-${i}`,
      type: 'chip',
      parent: `screen-home`,
      x: sHome.x + 16 + i * 86,
      y: START_Y + 224,
      w: 80,
      h: 30,
      label: `Category Filter · ${cat}`,
      screen: 'Home',
      component: 'FilterBar',
      role: 'filterChip',
      bg: i === 0 ? '#09090b' : '#f4f4f5',
      color: i === 0 ? '#ffffff' : '#27272a',
      radius: 8,
      text: cat,
      fontSize: 11,
      fontWeight: '600'
    });
  });

  // 4 Grid Product Cards on Home
  addGridProductCard(sHome.name, 'hc1', sHome.x + 16, START_Y + 264, 165, 220, {
    title: 'Camden Accent Chair',
    price: '$289.00',
    rating: '4.9',
    tag: 'Popular',
    imageHue: '#f1f5f9',
    category: 'Seating'
  });

  addGridProductCard(sHome.name, 'hc2', sHome.x + 194, START_Y + 264, 165, 220, {
    title: 'Angle Task Lamp',
    price: '$85.00',
    rating: '4.7',
    tag: 'Sale',
    imageHue: '#fef3c7',
    category: 'Lighting'
  });

  addGridProductCard(sHome.name, 'hc3', sHome.x + 16, START_Y + 496, 165, 220, {
    title: 'Marlow Dining Chair',
    price: '$195.00',
    rating: '4.8',
    imageHue: '#e2e8f0',
    category: 'Woodwork'
  });

  addGridProductCard(sHome.name, 'hc4', sHome.x + 194, START_Y + 496, 165, 220, {
    title: 'Stoneware Bowl Set',
    price: '$65.00',
    rating: '4.6',
    imageHue: '#e9f5fe',
    category: 'Decor'
  });

  addTabBar(sHome.name, sHome.x, START_Y, 0);

  // ---------------------------------------------
  // 2. SCREEN: SEARCH
  // ---------------------------------------------
  const sSearch = SCREEN_CONFIGS[1];
  addScreenFrame(sSearch);
  addStatusBar(sSearch.name, sSearch.x, START_Y);
  addNavBar(sSearch.name, sSearch.x, START_Y, 'Search Catalog', true);

  // Search input
  nodes.push({
    id: 'search-input-box',
    type: 'input',
    parent: `screen-search`,
    x: sSearch.x + 16,
    y: START_Y + 104,
    w: 343,
    h: 42,
    label: 'Search Field',
    screen: 'Search',
    role: 'searchBar',
    bg: '#f4f4f5',
    color: '#09090b',
    radius: 10,
    text: '🔍  "Furniture & home accessories"',
    fontSize: 13,
    fontWeight: '500'
  });

  // Filter Chips in Search
  const searchFilters = ['In Stock', 'Price < $300', 'Rating 4.5+', 'Free Delivery'];
  searchFilters.forEach((fil, i) => {
    nodes.push({
      id: `search-filter-${i}`,
      type: 'chip',
      parent: `screen-search`,
      x: sSearch.x + 16 + i * 86,
      y: START_Y + 154,
      w: 80,
      h: 28,
      label: `Filter Chip · ${fil}`,
      screen: 'Search',
      component: 'FilterBar',
      role: 'filterChip',
      bg: i === 1 ? '#e2f2fd' : '#ffffff',
      color: i === 1 ? '#0d99ff' : '#52525b',
      border: '1px solid #e4e4e7',
      radius: 14,
      text: fil,
      fontSize: 10,
      fontWeight: '600'
    });
  });

  // 4 Horizontal Product Cards in Search
  addListProductCard(sSearch.name, 'sc1', sSearch.x + 16, START_Y + 194, 343, 110, {
    title: 'Camden Accent Chair',
    price: '$289.00',
    rating: '4.9 (128)',
    imageHue: '#f1f5f9',
    subtitle: 'Linen upholstery · Solid oak legs'
  });

  addListProductCard(sSearch.name, 'sc2', sSearch.x + 16, START_Y + 314, 343, 110, {
    title: 'Marlow Dining Chair',
    price: '$195.00',
    rating: '4.8 (94)',
    imageHue: '#fef3c7',
    subtitle: 'Pebble upholstery · Oak legs'
  });

  addListProductCard(sSearch.name, 'sc3', sSearch.x + 16, START_Y + 434, 343, 110, {
    title: 'Angle Task Lamp',
    price: '$85.00',
    rating: '4.7 (65)',
    imageHue: '#e2e8f0',
    subtitle: 'Pebble upholstery · Oak legs'
  });

  addListProductCard(sSearch.name, 'sc4', sSearch.x + 16, START_Y + 554, 343, 110, {
    title: 'Stoneware Bowl Set',
    price: '$65.00',
    rating: '4.5 (31)',
    imageHue: '#e9f5fe',
    subtitle: 'Pebble upholstery · Oak legs'
  });

  addTabBar(sSearch.name, sSearch.x, START_Y, 1);

  // ---------------------------------------------
  // 3. SCREEN: PRODUCT DETAIL
  // ---------------------------------------------
  const sDetail = SCREEN_CONFIGS[2];
  addScreenFrame(sDetail);
  addStatusBar(sDetail.name, sDetail.x, START_Y);
  addNavBar(sDetail.name, sDetail.x, START_Y, 'Product Overview', true, 'Share');

  // Hero Image
  nodes.push({
    id: 'detail-hero-img',
    type: 'image',
    parent: `screen-detail`,
    x: sDetail.x,
    y: START_Y + 96,
    w: SCREEN_W,
    h: 280,
    label: 'Main Product Showcase Image',
    screen: 'Detail',
    component: 'DetailHero',
    role: 'productImage',
    bg: '#f8fafc',
    text: 'Camden Accent Chair · Natural linen',
    color: '#64748b',
    fontSize: 13,
    fontWeight: '600'
  });

  // Favorite button on Detail image
  nodes.push({
    id: 'detail-fav-btn',
    type: 'button',
    parent: 'detail-hero-img',
    x: sDetail.x + SCREEN_W - 50,
    y: START_Y + 110,
    w: 36,
    h: 36,
    label: 'Wishlist Button (Detail)',
    screen: 'Detail',
    role: 'favorite',
    bg: '#ffffff',
    radius: 18,
    text: '♥',
    fontSize: 16,
    color: '#ef4444',
    border: '1px solid #e2e8f0'
  });

  // Title
  nodes.push({
    id: 'detail-title',
    type: 'text',
    parent: `screen-detail`,
    x: sDetail.x + 20,
    y: START_Y + 390,
    w: 335,
    h: 28,
    label: 'Product Title (Detail)',
    screen: 'Detail',
    role: 'productTitle',
    text: 'Camden Accent Chair',
    fontSize: 20,
    fontWeight: '700',
    color: '#09090b'
  });

  // Rating & Review Count
  nodes.push({
    id: 'detail-rating',
    type: 'text',
    parent: `screen-detail`,
    x: sDetail.x + 20,
    y: START_Y + 418,
    w: 280,
    h: 18,
    label: 'Rating (Detail)',
    screen: 'Detail',
    role: 'rating',
    text: '★ 4.9 · 128 Customer Reviews',
    fontSize: 12,
    fontWeight: '600',
    color: '#f59e0b'
  });

  // Price
  nodes.push({
    id: 'detail-price',
    type: 'text',
    parent: `screen-detail`,
    x: sDetail.x + 20,
    y: START_Y + 444,
    w: 110,
    h: 28,
    label: 'Price (Detail)',
    screen: 'Detail',
    role: 'price',
    text: '$289.00',
    fontSize: 22,
    fontWeight: '800',
    color: '#09090b'
  });

  // Color Swatch Options
  const colors = [
    { name: 'Oatmeal', bg: '#fef3c7' },
    { name: 'Charcoal', bg: '#334155' },
    { name: 'Sage Green', bg: '#cbd5e1' }
  ];
  colors.forEach((c, i) => {
    nodes.push({
      id: `detail-color-${i}`,
      type: 'button',
      parent: `screen-detail`,
      x: sDetail.x + 20 + i * 40,
      y: START_Y + 484,
      w: 30,
      h: 30,
      label: `Color Swatch · ${c.name}`,
      screen: 'Detail',
      role: 'secondaryCTA',
      bg: c.bg,
      radius: 15,
      border: i === 0 ? '2px solid #0d99ff' : '1px solid #cbd5e1'
    });
  });

  // Description snippet
  nodes.push({
    id: 'detail-desc-box',
    type: 'text',
    parent: `screen-detail`,
    x: sDetail.x + 20,
    y: START_Y + 528,
    w: 335,
    h: 60,
    label: 'Description Snippet',
    screen: 'Detail',
    text: 'Crafted with sustainably harvested ash wood and durable recyclable matte composite.',
    fontSize: 12,
    color: '#52525b'
  });

  // Sticky bottom action bar
  nodes.push({
    id: 'detail-bottom-bar',
    type: 'group',
    parent: `screen-detail`,
    x: sDetail.x,
    y: START_Y + SCREEN_H - 96,
    w: SCREEN_W,
    h: 96,
    label: 'Sticky CTA Bar',
    screen: 'Detail',
    bg: '#ffffff',
    border: '1px solid #f4f4f5'
  });

  nodes.push({
    id: 'detail-primary-cta',
    type: 'button',
    parent: 'detail-bottom-bar',
    x: sDetail.x + 20,
    y: START_Y + SCREEN_H - 74,
    w: SCREEN_W - 40,
    h: 52,
    label: 'Add to Bag CTA (Detail)',
    screen: 'Detail',
    role: 'primaryCTA',
    bg: '#09090b',
    color: '#ffffff',
    radius: 16,
    text: 'Add to bag · $289.00',
    fontSize: 14,
    fontWeight: '700'
  });

  // ---------------------------------------------
  // 4. SCREEN: FAVORITES / WISHLIST
  // ---------------------------------------------
  const sFav = SCREEN_CONFIGS[3];
  addScreenFrame(sFav);
  addStatusBar(sFav.name, sFav.x, START_Y);
  const favItems = [
    { id: 'fav1', title: 'Camden Accent Chair', price: '$289.00', rating: '4.9', hue: '#f1f5f9', stock: 'In Stock' },
  ];

  addNavBar(sFav.name, sFav.x, START_Y, `Saved Wishlist (${favItems.length})`);

  favItems.forEach((item, i) => {
    const cy = START_Y + 104 + i * 140;

    nodes.push({
      id: item.id,
      type: 'card',
      parent: `screen-favorites`,
      x: sFav.x + 16,
      y: cy,
      w: 343,
      h: 126,
      label: `Wishlist Item (${item.title})`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'card',
      bg: '#ffffff',
      radius: 14,
      border: '1px solid #e4e4e7'
    });

    nodes.push({
      id: `${item.id}-img`,
      type: 'image',
      parent: item.id,
      x: sFav.x + 24,
      y: cy + 10,
      w: 96,
      h: 106,
      label: `Image · ${item.title}`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'productImage',
      bg: item.hue,
      radius: 10,
      text: 'Item',
      color: '#71717a',
      fontSize: 11
    });

    const tx = sFav.x + 130;

    nodes.push({
      id: `${item.id}-title`,
      type: 'text',
      parent: item.id,
      x: tx,
      y: cy + 14,
      w: 160,
      h: 18,
      label: `Title · ${item.title}`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'productTitle',
      text: item.title,
      fontSize: 13,
      fontWeight: '600',
      color: '#09090b'
    });

    nodes.push({
      id: `${item.id}-price`,
      type: 'text',
      parent: item.id,
      x: tx,
      y: cy + 36,
      w: 80,
      h: 18,
      label: `Price · ${item.price}`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'price',
      text: item.price,
      fontSize: 14,
      fontWeight: '700',
      color: '#09090b'
    });

    nodes.push({
      id: `${item.id}-fav`,
      type: 'button',
      parent: item.id,
      x: sFav.x + 343 - 28,
      y: cy + 12,
      w: 24,
      h: 24,
      label: `Wishlist Heart · ${item.title}`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'favorite',
      bg: '#fee2e2',
      radius: 12,
      text: '♥',
      fontSize: 12,
      color: '#ef4444'
    });

    // Move to Bag CTA
    nodes.push({
      id: `${item.id}-cta`,
      type: 'button',
      parent: item.id,
      x: tx,
      y: cy + 82,
      w: 130,
      h: 30,
      label: `Move to Bag CTA · ${item.title}`,
      screen: 'Favorites',
      component: 'ProductCard',
      role: 'primaryCTA',
      bg: '#09090b',
      color: '#ffffff',
      radius: 8,
      text: 'Move to Bag',
      fontSize: 11,
      fontWeight: '600'
    });
  });

  // Move all button
  nodes.push({
    id: 'fav-move-all-cta',
    type: 'button',
    parent: `screen-favorites`,
    x: sFav.x + 16,
    y: START_Y + 104 + favItems.length * 140,
    w: 343,
    h: 46,
    label: 'Move All to Bag CTA',
    screen: 'Favorites',
    role: 'primaryCTA',
    bg: '#0d99ff',
    color: '#ffffff',
    radius: 12,
    text: `Move all to bag · ${favItems[0].price}`,
    fontSize: 13,
    fontWeight: '700'
  });

  addTabBar(sFav.name, sFav.x, START_Y, 2);

  // ---------------------------------------------
  // 5. SCREEN: SHOPPING CART
  // ---------------------------------------------
  const sCart = SCREEN_CONFIGS[4];
  addScreenFrame(sCart);
  addStatusBar(sCart.name, sCart.x, START_Y);
  addNavBar(sCart.name, sCart.x, START_Y, 'Shopping Cart (3)');

  const cartItems = [
    { id: 'cart1', title: 'Camden Accent Chair', price: '$289.00', qty: '1', hue: '#f1f5f9' },
    { id: 'cart2', title: 'Angle Task Lamp', price: '$85.00', qty: '2', hue: '#fef3c7' },
    { id: 'cart3', title: 'Stoneware Bowl Set', price: '$65.00', qty: '1', hue: '#e9f5fe' }
  ];

  cartItems.forEach((item, i) => {
    const cy = START_Y + 104 + i * 110;

    nodes.push({
      id: item.id,
      type: 'card',
      parent: `screen-cart`,
      x: sCart.x + 16,
      y: cy,
      w: 343,
      h: 96,
      label: `Cart Item (${item.title})`,
      screen: 'Cart',
      component: 'CartItem',
      role: 'card',
      bg: '#ffffff',
      radius: 14,
      border: '1px solid #e4e4e7'
    });

    nodes.push({
      id: `${item.id}-img`,
      type: 'image',
      parent: item.id,
      x: sCart.x + 24,
      y: cy + 10,
      w: 76,
      h: 76,
      label: `Thumbnail · ${item.title}`,
      screen: 'Cart',
      component: 'CartItem',
      role: 'productImage',
      bg: item.hue,
      radius: 8,
      text: 'Thumb',
      color: '#71717a',
      fontSize: 10
    });

    const tx = sCart.x + 110;

    nodes.push({
      id: `${item.id}-title`,
      type: 'text',
      parent: item.id,
      x: tx,
      y: cy + 14,
      w: 160,
      h: 18,
      label: `Title · ${item.title}`,
      screen: 'Cart',
      component: 'CartItem',
      role: 'productTitle',
      text: item.title,
      fontSize: 13,
      fontWeight: '600',
      color: '#09090b'
    });

    nodes.push({
      id: `${item.id}-price`,
      type: 'text',
      parent: item.id,
      x: tx,
      y: cy + 34,
      w: 80,
      h: 18,
      label: `Price · ${item.price}`,
      screen: 'Cart',
      component: 'CartItem',
      role: 'price',
      text: item.price,
      fontSize: 13,
      fontWeight: '700',
      color: '#09090b'
    });

    // Quantity stepper
    nodes.push({
      id: `${item.id}-stepper`,
      type: 'stepper',
      parent: item.id,
      x: tx,
      y: cy + 58,
      w: 88,
      h: 26,
      label: `Quantity Stepper · ${item.qty}`,
      screen: 'Cart',
      component: 'CartItem',
      role: 'stepper',
      bg: '#f4f4f5',
      radius: 6,
      text: `–  ${item.qty}  +`,
      fontSize: 11,
      fontWeight: '600',
      color: '#18181b'
    });
  });

  // Promo code box
  nodes.push({
    id: 'cart-promo-box',
    type: 'input',
    parent: `screen-cart`,
    x: sCart.x + 16,
    y: START_Y + 448,
    w: 343,
    h: 40,
    label: 'Promo Code Field',
    screen: 'Cart',
    bg: '#f4f4f5',
    color: '#71717a',
    radius: 10,
    text: 'WELCOME10 · 10% off your first order',
    fontSize: 11
  });

  // Price Breakdown
  nodes.push({
    id: 'cart-total-price',
    type: 'text',
    parent: `screen-cart`,
    x: sCart.x + 16,
    y: START_Y + 500,
    w: 343,
    h: 22,
    label: 'Total Cart Price ($504.00)',
    screen: 'Cart',
    role: 'price',
    text: 'Total $471.60 · Free delivery',
    fontSize: 15,
    fontWeight: '800',
    color: '#09090b'
  });

  // Checkout CTA
  nodes.push({
    id: 'cart-checkout-cta',
    type: 'button',
    parent: `screen-cart`,
    x: sCart.x + 16,
    y: START_Y + 534,
    w: 343,
    h: 52,
    label: 'Proceed to Checkout CTA',
    screen: 'Cart',
    role: 'primaryCTA',
    bg: '#09090b',
    color: '#ffffff',
    radius: 16,
    text: 'Checkout · $471.60',
    fontSize: 14,
    fontWeight: '700'
  });

  addTabBar(sCart.name, sCart.x, START_Y, 3);

  // ---------------------------------------------
  // 6. SCREEN: CHECKOUT
  // ---------------------------------------------
  const sCheckout = SCREEN_CONFIGS[5];
  addScreenFrame(sCheckout);
  addStatusBar(sCheckout.name, sCheckout.x, START_Y);
  addNavBar(sCheckout.name, sCheckout.x, START_Y, 'Checkout', true);

  // Address card
  nodes.push({
    id: 'chk-address-card',
    type: 'card',
    parent: `screen-checkout`,
    x: sCheckout.x + 16,
    y: START_Y + 104,
    w: 343,
    h: 84,
    label: 'Shipping Address Card',
    screen: 'Checkout',
    component: 'AddressCard',
    role: 'card',
    bg: '#f8fafc',
    radius: 12,
    border: '1px solid #e2e8f0',
    text: 'Deliver to Alex Morgan\n214 Oak Street, Portland, OR 97205',
    fontSize: 12,
    fontWeight: '500'
  });

  // Payment card
  nodes.push({
    id: 'chk-payment-card',
    type: 'card',
    parent: `screen-checkout`,
    x: sCheckout.x + 16,
    y: START_Y + 200,
    w: 343,
    h: 84,
    label: 'Payment Method Card',
    screen: 'Checkout',
    component: 'PaymentCard',
    role: 'card',
    bg: '#f8fafc',
    radius: 12,
    border: '1px solid #e2e8f0',
    text: 'Visa •••• 4242\nExpires 08/28 · Billing address as delivery',
    fontSize: 12,
    fontWeight: '500'
  });

  // Summary breakdown
  nodes.push({
    id: 'chk-summary-card',
    type: 'card',
    parent: `screen-checkout`,
    x: sCheckout.x + 16,
    y: START_Y + 296,
    w: 343,
    h: 110,
    label: 'Price Summary Card',
    screen: 'Checkout',
    component: 'CheckoutCard',
    role: 'card',
    bg: '#ffffff',
    radius: 12,
    border: '1px solid #e4e4e7'
  });

  nodes.push({
    id: 'chk-subtotal-price',
    type: 'text',
    parent: 'chk-summary-card',
    x: sCheckout.x + 28,
    y: START_Y + 310,
    w: 310,
    h: 18,
    label: 'Subtotal ($504.00)',
    screen: 'Checkout',
    role: 'price',
    text: 'Subtotal $524.00 · Welcome −$52.40',
    fontSize: 12,
    color: '#52525b'
  });

  nodes.push({
    id: 'chk-final-price',
    type: 'text',
    parent: 'chk-summary-card',
    x: sCheckout.x + 28,
    y: START_Y + 360,
    w: 310,
    h: 24,
    label: 'Final Grand Total ($504.00)',
    screen: 'Checkout',
    role: 'price',
    text: 'Total $471.60',
    fontSize: 16,
    fontWeight: '800',
    color: '#09090b'
  });

  // Simulated Intentional Exclusion: Error/Warning Alert
  nodes.push({
    id: 'chk-warning-banner',
    type: 'rect',
    parent: `screen-checkout`,
    x: sCheckout.x + 16,
    y: START_Y + 420,
    w: 343,
    h: 56,
    label: 'Excluded Delay Warning Banner',
    screen: 'Checkout',
    role: 'errorBanner',
    bg: '#fef2f2',
    border: '1px solid #fecaca',
    radius: 10,
    text: 'Delivery in 5–7 business days. Furniture ships separately.',
    fontSize: 11,
    color: '#b91c1c',
    fontWeight: '600'
  });

  // Place Order CTA
  nodes.push({
    id: 'chk-place-order-cta',
    type: 'button',
    parent: `screen-checkout`,
    x: sCheckout.x + 16,
    y: START_Y + 490,
    w: 343,
    h: 54,
    label: 'Place Order CTA (Checkout)',
    screen: 'Checkout',
    role: 'primaryCTA',
    bg: '#16a34a',
    color: '#ffffff',
    radius: 16,
    text: 'Place order · $471.60',
    fontSize: 15,
    fontWeight: '700'
  });

  // The Favorites screen authors the wishlist; the same product shows the same state elsewhere.
  const savedTitles = new Set(favItems.map(item => item.title));
  for(const node of nodes){
    if(node.role!=='favorite')continue;
    const title=node.label.replace(/^Wishlist Heart · /,'');
    node.selected=node.screen==='Detail'?savedTitles.has('Camden Accent Chair'):savedTitles.has(title);
    node.color=node.selected?'#ef4444':'#505050';
    node.radius=Math.min(node.w,node.h)/2;
    node.border='1px solid #dddddd';
  }
  if(style==='contrast'){applyContrastStyles(nodes);return nodes;}
  // A neutral, rectangular retail baseline keeps Studio Blue's transformation visible.
  for(const node of nodes){
    if(node.type!=='group'&&node.role!=='favorite')node.radius=0;node.shadow=undefined;
    if(node.text){node.fontFamily='Arial, sans-serif';node.letterSpacing=0;node.fontWeight='400';node.color='#242424';}
    if(node.bg&&node.bg!=='transparent')node.bg='#f3f3f3';
    if(node.border)node.border='1px solid #dddddd';
    if(node.type==='screen'||node.type==='header')node.bg='#ffffff';
    if(node.type==='text'){node.textAlign='left';node.lineHeight=1.3;}
    if(node.type==='card'){node.bg='#fafafa';node.border='1px solid #e1e1e1';if(node.role==='card')node.spacing=10;}
    if(node.role==='productTitle'){node.fontSize=Math.min(node.fontSize||14,15);node.fontWeight='500';}
    if(node.role==='price'){node.color='#242424';node.fontWeight='500';}
    if(node.role==='rating'){node.color='#737373';node.text=node.text?.replace(/^★\s*/, '');}
    if(node.type==='header'){node.fontWeight='600';node.color='#171717';}
    if(node.type==='button'&&node.role==='primaryCTA'){node.bg='#222222';node.color='#ffffff';node.fontWeight='500';}
    if(node.type==='input'){node.bg='#f5f5f5';node.color='#666666';node.border='1px solid #dddddd';}
    if(node.role==='filterChip'){
      const active=node.id==='home-chip-0'||node.id==='search-filter-1';
      node.selected=active;
      node.bg=active?'#242424':'#f5f5f5';node.color=active?'#ffffff':'#606060';node.border=active?'1px solid #242424':'1px solid #e0e0e0';node.fontWeight='500';
    }
    if(node.role==='tabIcon')node.color=node.fontWeight==='700'?'#171717':'#858585';
    if(node.role==='favorite'){node.color=node.selected?'#ef4444':'#505050';node.bg='#ffffff';}
    if(node.type==='badge'){node.bg='#ededed';node.color='#454545';node.fontWeight='500';}
    if(node.id==='home-hero'){node.bg='#eeeeec';node.color='#202020';node.fontWeight='500';node.fontSize=18;node.text='New for your home.\nShop the collection';node.lineHeight=1.3;}
    if(node.id==='search-input')node.text='Search furniture & home';
    if(node.text?.includes('🔍'))node.text='Search furniture & home';
    if(node.id==='detail-hero-img')node.label='Image · Camden Accent Chair';
    if(node.id==='detail-desc-box')node.text='Button-tufted linen upholstery with a supportive seat and solid oak legs. Available in three colours.';
    if(['detail-desc-box','chk-address-card','chk-payment-card','chk-warning-banner'].includes(node.id))node.textAlign='left';
  }
  return nodes;
}

/** The earlier warm, screen-specific styling, where Home and Search cards differ in radius, colour and type. */
function applyContrastStyles(nodes: UIElement[]) {
  for(const node of nodes){
    if(node.text)node.fontFamily='Arial, sans-serif';
    if(node.type==='text'){
      node.textAlign='left';node.lineHeight=1.25;
      if(node.role==='productTitle')node.fontFamily='Georgia, serif';
    }
    if(node.type==='card'&&node.role==='card'){
      node.bg='#fffdf9';node.border='1px solid #e8dfd3';node.spacing=10;
    }
    if(node.type==='button'&&node.role==='primaryCTA'){
      node.bg='#8c5b43';node.radius=node.screen==='Search'?4:6;node.fontWeight='500';node.letterSpacing=0;
    }
    if(node.role==='productImage')node.bg=/lamp/i.test(node.label)?'#fef3c7':/vase|bowl/i.test(node.label)?'#efe1d8':/stool/i.test(node.label)?'#e9e0d2':'#eee7dc';
    if(node.role==='price')node.color='#42352b';
    if(node.role==='rating')node.color='#9a702d';
    if(node.role==='filterChip'){
      const active=node.id==='home-chip-0'||node.id==='search-filter-1';
      node.bg=active?'#ede1d2':'#f5f0e9';node.color=active?'#704b34':'#756958';node.border='1px solid #e6dacc';
    }
    if(node.role==='tabIcon')node.color=node.fontWeight==='700'?'#8c5b43':'#9b9186';
    if(node.id==='home-hero'){node.bg='#e8dfd0';node.color='#4c3b2c';node.fontFamily='Georgia, serif';node.lineHeight=1.3;}
    if(['detail-desc-box','chk-address-card','chk-payment-card','chk-warning-banner'].includes(node.id))node.textAlign='left';
  }
}

export const MOCK_NODES = [...buildDataset(), ...buildLibrary()];

/** Test-only demo with distinct per-screen styles; the canvas always uses MOCK_NODES. */
export function buildContrastNodes(): UIElement[] {
  return [...buildDataset('contrast'), ...buildLibrary()];
}

