/**
 * SAUZLE — Single Editable Data & Business Configuration Source
 * Update product details, PKR prices, delivery fees, hours, and contact info here.
 * Any value marked "(Placeholder)" or "(Demo)" should be replaced with confirmed business details before launch.
 */
(function (global) {
  'use strict';

  const SAUZLE_CONFIG = {
    brand: 'SAUZLE',
    tagline: 'Pasta. Wraps. Wings.',
    currency: 'PKR',
    demoMode: true,
    demoModeNotice: 'Demo mode — preview checkout only. No real order is sent and no payment is taken.',

    // Fulfillment options exposed at checkout (set enabled: false to hide an option)
    fulfillment: {
      delivery: {
        enabled: true,
        label: 'Delivery (Demo)',
        fee: 200, // Placeholder PKR delivery fee
        eta: '30–40 mins',
      },
      pickup: {
        enabled: true,
        label: 'Pickup (Demo)',
        fee: 0,
        eta: '15–20 mins',
        address: '[Kitchen Address — Placeholder: Replace with confirmed pickup counter address]',
      },
    },

    // Service areas shown when Delivery is selected
    serviceAreas: [
      'Gulberg (Demo)',
      'DHA Phase 5 (Demo)',
      'Model Town (Demo)',
    ],

    // Payment methods exposed at checkout (demo / pay-on-arrival only until live gateway is connected)
    paymentMethods: [
      'Cash on Delivery / Pickup (Demo)',
      'Card on Arrival (Demo)',
    ],

    // Footer business details (Placeholders — update before launch)
    business: {
      phone: '[Phone / WhatsApp — Placeholder]',
      email: '[Email — hello@sauzle.pk (Placeholder)]',
      address: '[Kitchen Address — Placeholder]',
      instagram: '[Instagram — @sauzle (Placeholder)]',
      tiktok: '[TikTok — @sauzle (Placeholder)]',
      hoursWeekday: '[Mon–Thu: 12:00 – 23:00 (Placeholder)]',
      hoursWeekend: '[Fri–Sun: 12:00 – 01:00 (Placeholder)]',
      copyright: '© 2026 SAUZLE. All rights reserved.',
    },
  };

  /**
   * Menu Category Controls — 5 categories in exact order.
   * Drinks jumps to 05 Lemon Mint Cooler, with 06 Peach Iced Tea next in the track.
   */
  const SAUZLE_CATEGORIES = [
    { key: 'pasta', label: 'Pasta', targetProductId: 'creamy-garlic-pasta' },
    { key: 'wraps', label: 'Wraps', targetProductId: 'toasted-chicken-wrap' },
    { key: 'wings', label: 'Wings', targetProductId: 'crispy-wings' },
    { key: 'fries', label: 'Fries', targetProductId: 'classic-fries' },
    { key: 'drinks', label: 'Drinks', targetProductId: 'lemon-mint-cooler' },
  ];

  /**
   * Menu Products — 6 items in exact order.
   * Items 04–06 use editable draft names and PKR price placeholders pending final pricing.
   * This single array drives the Menu cards, Bag, and Checkout.
   */
  const SAUZLE_PRODUCTS = [
    {
      id: 'creamy-garlic-pasta',
      categoryKey: 'pasta',
      categoryLabel: 'Pasta',
      number: '01',
      name: 'Creamy Garlic Pasta',
      price: 1450,
      description: 'Silky garlic cream fettuccine finished with cracked black pepper and grated parmesan.',
      image: 'https://lh3.googleusercontent.com/aida/ALJJyrC3tvaTg1vqRA1uqEZU3TFkLhTDCcCVlt3-hB6AtzPPJT-wrj7ejmYSFRL5XgKD6HLDvYiAQX7N_RmfmqoMhbmLi5ctGc54arOQuXpFEYKjGMz1G7wh2Sm3Oru5MzvTGB48e_v_O9IKYDYf53OPyFcHluN8_ExRTaVTvz6OVzpxv-M1feSilSKJzgHpNyLY0YopCw7l6A5PW-CQpVsYGZCCf8b3SP53Mv6coin7HRDPgCvZoRNiTpu-GduP3x0d2Wdt3Q',
      alt: 'Creamy Garlic Pasta lifted on a fork over a dark charcoal bowl',
      tiltClass: 'menu-card-tilt-1',
    },
    {
      id: 'toasted-chicken-wrap',
      categoryKey: 'wraps',
      categoryLabel: 'Wraps',
      number: '02',
      name: 'Toasted Chicken Wrap',
      price: 1150,
      description: 'Char-grilled chicken, crisp greens, and house sauce folded inside a golden toasted tortilla.',
      image: 'https://lh3.googleusercontent.com/aida/ALJJyrC4uO4FGLN3Zh4mzfv33udHQrv9vPbgV-1IsKtStCAsI-HGF98Hm15sW4_JTZE6vs0NCObphkzGJIBjbMYKF5BPLmzb9-sgignOCC-03tr9xw4qQEzYAXeLjIc5cuDtWUuFtrnzDjeEKm0DE4aLTC1Wa8FEuLF0mNA1YH4VkKbXEMH45OoyBCTP8y2xD0c2ot0GLj-LTDCYD7AabJ-ObfCtM7Q5N8NrBQ7A4dpVOdqmXDAeX61QZSqbLoNJHJSfq-m43Fk',
      alt: 'Toasted Chicken Wrap cut on a diagonal showing seasoned chicken and crisp greens',
      tiltClass: 'menu-card-tilt-2',
    },
    {
      id: 'crispy-wings',
      categoryKey: 'wings',
      categoryLabel: 'Wings',
      number: '03',
      name: 'Crispy Wings',
      price: 1250,
      description: 'Double-crisped chicken wings with crackly golden skin and a light savory-chili glaze.',
      image: 'https://lh3.googleusercontent.com/aida/ALJJyrCJsg9ljWrl9VgWp9lpIYxvRJNPcUvu_eTptwjyx-ZlfBVQOVIDYMkePaZ9e2YpxlZYk1KLJOR8loCcVDwCLZ9G98QWqtQGN4PVfI_rSb_j8Tj_9OnywFv3kKUHrt0tQeADoQL9zj_4TXyV_VbFRsdt-c8Yh9p0DMDKbYOvxXMF3AmZKZKjYfK-o8L1TQQQUK8a_jO1rSXtJMsvvhbUz10e-roYo3OjD9yzhSOeaiV0rzEOlDTnvP5E9go_',
      alt: 'Crispy Wings stacked in a dark tray with textured crunchy skin and subtle glaze',
      tiltClass: 'menu-card-tilt-3',
    },
    {
      id: 'orange-juice',
      categoryKey: 'drinks',
      categoryLabel: 'Drinks',
      number: '04',
      name: 'Orange Juice', // Editable draft product name
      price: 390, // Editable PKR price placeholder pending final pricing
      pricePlaceholder: true,
      description: 'Fresh, zesty orange juice for an instant mood boost.',
      image: 'assets/fave-juice.png',
      alt: 'Chilled glass of fresh zesty orange juice over ice',
      tiltClass: 'menu-card-tilt-2',
    },
    {
      id: 'classic-fries',
      categoryKey: 'fries',
      categoryLabel: 'Fries',
      number: '04',
      name: 'Classic Fries', // Editable draft product name
      price: 550, // Editable PKR price placeholder pending final pricing
      pricePlaceholder: true,
      description: 'Golden, lightly salted fries cooked crisp on the outside and fluffy inside.',
      image: 'assets/classic-fries.jpg',
      alt: 'Golden lightly salted Classic Fries served in a dark matte bowl on a moody tabletop',
      tiltClass: 'menu-card-tilt-2',
    },
    {
      id: 'lemon-mint-cooler',
      categoryKey: 'drinks',
      categoryLabel: 'Drinks',
      number: '05',
      name: 'Lemon Mint Cooler', // Editable draft product name
      price: 450, // Editable PKR price placeholder pending final pricing
      pricePlaceholder: true,
      description: 'Chilled lemon and fresh crushed mint poured sparkling cold over ice.',
      image: 'assets/lemon-mint-cooler.jpg',
      alt: 'Chilled Lemon Mint Cooler in a clear glass over ice with fresh mint leaves and lemon slices',
      tiltClass: 'menu-card-tilt-1',
    },
    {
      id: 'peach-iced-tea',
      categoryKey: 'drinks',
      categoryLabel: 'Drinks',
      number: '06',
      name: 'Peach Iced Tea', // Editable draft product name
      price: 490, // Editable PKR price placeholder pending final pricing
      pricePlaceholder: true,
      description: 'Cold peach tea steeped smooth and poured over crystal ice with ripe peach.',
      image: 'assets/peach-iced-tea.jpg',
      alt: 'Cold amber Peach Iced Tea over ice with fresh peach slices on a dark tabletop',
      tiltClass: 'menu-card-tilt-3',
    },
  ];

  global.SAUZLE_CONFIG = SAUZLE_CONFIG;
  global.SAUZLE_CATEGORIES = SAUZLE_CATEGORIES;
  global.SAUZLE_PRODUCTS = SAUZLE_PRODUCTS;
})(window);
