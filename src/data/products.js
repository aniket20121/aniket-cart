// Demo catalogue. Prices stored as integer paise. Images: Unsplash CDN (royalty-free)
// with a local gradient+emoji fallback in the UI if an image fails to load.
const img = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&q=80`

const REVIEW_TEXTS = [
  ['Aarav S.', 'Quality is better than expected for this price. Delivery was quick.'],
  ['Priya M.', 'Looks premium, works exactly as described. Happy with the purchase.'],
  ['Rohan K.', 'Good value for money. Packaging could be slightly better.'],
  ['Sneha D.', 'Bought it during the sale — totally worth it. Recommended.'],
  ['Vikram T.', 'Using it daily for two weeks now, no complaints so far.'],
  ['Ishita R.', 'Nice finish and sturdy build. Would buy again.'],
]

function seedReviews(i, base) {
  const n = 2 + (i % 4)
  return Array.from({ length: n }, (_, k) => ({
    id: `seed-${i}-${k}`,
    userName: REVIEW_TEXTS[(i + k) % REVIEW_TEXTS.length][0],
    rating: Math.max(3, Math.min(5, base + ((i + k) % 3) - 1)),
    text: REVIEW_TEXTS[(i + k) % REVIEW_TEXTS.length][1],
    createdAt: Date.now() - (k + 3) * 86400000,
    verified: true,
  }))
}

// [name, category, brand, mrp₹, price₹, stock, gst%, emoji, gradient, unsplashId, baseRating]
const RAW = [
  ['Aurora Wireless Headphones', 'Electronics', 'SoundWave', 4999, 2499, 24, 18, '🎧', 'linear-gradient(150deg,#831843,#1c0a05)', '1505740420928-5e560c06d30e', 5],
  ['Pulse Smart Watch Series 5', 'Electronics', 'PulseFit', 7999, 3999, 18, 18, '⌚', 'linear-gradient(150deg,#155e75,#04141c)', '1546868871-7041f2a55e12', 4],
  ['Nebula True-Wireless Earbuds', 'Electronics', 'SoundWave', 3499, 1499, 40, 18, '🎵', 'linear-gradient(150deg,#4c1d95,#12071f)', '1590658268037-6bf12165a8df', 4],
  ['Vision 4K Action Camera', 'Electronics', 'VisionX', 12999, 8999, 9, 18, '📷', 'linear-gradient(150deg,#7c2d12,#1c0a05)', '1526170375885-4d8ecf77b99f', 5],
  ['Boom Portable Speaker', 'Electronics', 'SoundWave', 2999, 1799, 31, 18, '🔊', 'linear-gradient(150deg,#14532d,#03150a)', '1608043152269-423dbba4e7e1', 4],
  ['Mech RGB Gaming Keyboard', 'Electronics', 'KeyForge', 5499, 3299, 15, 18, '⌨️', 'linear-gradient(150deg,#831843,#170310)', '1587829741301-dc798b83add3', 5],
  ['Glide Wireless Mouse', 'Electronics', 'KeyForge', 1999, 999, 52, 18, '🖱️', 'linear-gradient(150deg,#155e75,#04141c)', '1527864550417-7fd91fc51a46', 4],
  ['AeroBook 14" Laptop Stand', 'Electronics', 'DeskLab', 2499, 1299, 27, 18, '💻', 'linear-gradient(150deg,#334155,#0b0f1e)', '1496181133206-80ce9b88a853', 4],
  ['Pro Controller Wireless Gamepad', 'Electronics', 'PlayZone', 5999, 4499, 12, 18, '🎮', 'linear-gradient(150deg,#4c1d95,#12071f)', '1606144042614-b2417e99c4e3', 5],
  ['Echo Home Smart Speaker', 'Electronics', 'HomeIQ', 4499, 2999, 20, 18, '🏠', 'linear-gradient(150deg,#0f766e,#04201c)', '1545454675-3531b543be5d', 4],
  ['Scorpio Graphic Hoodie', 'Fashion', 'Aniket Originals', 1999, 1499, 35, 12, '🦂', 'linear-gradient(150deg,#7c2d12,#1c0a05)', '1556821840-3a63f95609a7', 5],
  ['Island Runner Sneakers', 'Fashion', 'StrideX', 3999, 2999, 22, 12, '👟', 'linear-gradient(150deg,#14532d,#03150a)', '1542291026-7eec264c27ff', 4],
  ['Classic White Sneakers', 'Fashion', 'StrideX', 2999, 1999, 28, 12, '👟', 'linear-gradient(150deg,#475569,#0b0f1e)', '1560343090-f0409e92791a', 4],
  ['Liquid Glass Sunglasses', 'Fashion', 'ShadeCo', 1499, 799, 44, 18, '🕶️', 'linear-gradient(150deg,#155e75,#04141c)', '1572635196237-14b3f281503f', 4],
  ['Urban Travel Backpack 25L', 'Fashion', 'Nomad', 2799, 1699, 19, 18, '🎒', 'linear-gradient(150deg,#713f12,#1c1205)', '1553062407-98eeb64c6a62', 5],
  ['Essential Cotton T-Shirt (Pack of 2)', 'Fashion', 'Basics', 1299, 699, 80, 5, '👕', 'linear-gradient(150deg,#831843,#170310)', '1521572163474-6864f9cf17ab', 4],
  ['Slim-Fit Stretch Jeans', 'Fashion', 'DenimCo', 2499, 1499, 33, 12, '👖', 'linear-gradient(150deg,#1e3a8a,#070b1a)', '1542272604-787c3835535d', 4],
  ['Elegant Handbag — Rose', 'Fashion', 'Maison', 4999, 2799, 11, 18, '👜', 'linear-gradient(150deg,#9d174d,#2a0512)', '1584917865442-de89df76afd3', 5],
  ['Minimal Analog Watch', 'Fashion', 'Timely', 5999, 3499, 14, 18, '⌚', 'linear-gradient(150deg,#334155,#0b0f1e)', '1523275335684-37898b6baf30', 5],
  ['Winter Puffer Jacket', 'Fashion', 'NorthPeak', 4499, 2699, 16, 12, '🧥', 'linear-gradient(150deg,#7c2d12,#1c0a05)', '1591047139829-d91aecb6caea', 4],
  ['Halo Table Lamp', 'Home & Kitchen', 'Lumina', 2199, 1199, 26, 18, '💡', 'linear-gradient(150deg,#713f12,#1c1205)', '1507473885765-e6ed057f782c', 4],
  ['CloudSoft 3-Seater Sofa Cover', 'Home & Kitchen', 'HomeIQ', 3499, 1899, 13, 12, '🛋️', 'linear-gradient(150deg,#155e75,#04141c)', '1555041469-a586c61ea9bc', 4],
  ['BrewMaster Coffee Maker', 'Home & Kitchen', 'BrewLab', 6999, 4299, 10, 18, '☕', 'linear-gradient(150deg,#451a03,#170a02)', '1517668808822-9ebb02f2a0e6', 5],
  ['Ceramic Dinner Set — 18 Pieces', 'Home & Kitchen', 'KilnHouse', 2999, 1649, 21, 12, '🍽️', 'linear-gradient(150deg,#0f766e,#04201c)', '1603199506016-b9a594b593c0', 4],
  ['Aroma Diffuser + Essential Oils', 'Home & Kitchen', 'Lumina', 1799, 899, 38, 18, '🌿', 'linear-gradient(150deg,#14532d,#03150a)', '1608571423902-eed4a5ad8108', 4],
  ['Ergo Comfort Chair Cushion', 'Home & Kitchen', 'DeskLab', 1599, 849, 29, 12, '🪑', 'linear-gradient(150deg,#334155,#0b0f1e)', '1586023492125-27b2c045efd7', 4],
  ['HydraGlow Vitamin C Serum', 'Beauty', 'GlowLab', 1299, 749, 46, 18, '✨', 'linear-gradient(150deg,#9d174d,#2a0512)', '1620916566398-39f1143ab7be', 5],
  ['Velvet Matte Lipstick Set', 'Beauty', 'Maison Beauty', 999, 549, 58, 18, '💄', 'linear-gradient(150deg,#831843,#170310)', '1586495777744-4413f21062fa', 4],
  ['Gentle Foam Face Wash', 'Beauty', 'GlowLab', 499, 299, 90, 18, '🧴', 'linear-gradient(150deg,#155e75,#04141c)', '1556228720-195a672e8a03', 4],
  ['Luxury Perfume — Midnight Oud 50ml', 'Beauty', 'Maison', 3499, 1999, 17, 18, '🌙', 'linear-gradient(150deg,#4c1d95,#12071f)', '1541643600914-78b084683601', 5],
  ['Complete Makeup Brush Kit', 'Beauty', 'Maison Beauty', 1499, 799, 34, 18, '🖌️', 'linear-gradient(150deg,#9d174d,#2a0512)', '1596462502278-27bfdc403348', 4],
  ['ProGrip Yoga Mat 6mm', 'Sports & Fitness', 'FlexFit', 1499, 799, 41, 12, '🧘', 'linear-gradient(150deg,#0f766e,#04201c)', '1544367567-0f2fcb009e0b', 4],
  ['Adjustable Dumbbell Set 10kg', 'Sports & Fitness', 'IronCore', 3999, 2499, 8, 18, '🏋️', 'linear-gradient(150deg,#7c2d12,#1c0a05)', '1517836357463-d25dfeac3438', 5],
  ['Resistance Bands — Set of 5', 'Sports & Fitness', 'FlexFit', 999, 499, 63, 12, '💪', 'linear-gradient(150deg,#14532d,#03150a)', '1598289431512-b97b0917affc', 4],
  ['Insulated Steel Bottle 1L', 'Sports & Fitness', 'Hydra', 899, 499, 72, 18, '🍶', 'linear-gradient(150deg,#155e75,#04141c)', '1602143407151-7111542de6e8', 4],
  ['The Silent Ocean — Novel', 'Books & Toys', 'PageTurner', 599, 399, 55, 0, '📖', 'linear-gradient(150deg,#1e3a8a,#070b1a)', '1541963463532-d68292c34b19', 5],
  ['Atomic Habits — Bestseller', 'Books & Toys', 'PageTurner', 799, 549, 48, 0, '📚', 'linear-gradient(150deg,#713f12,#1c1205)', '1512820790803-83ca734da794', 5],
  ['Building Blocks Creative Set 500pc', 'Books & Toys', 'PlayZone', 1999, 1199, 23, 12, '🧩', 'linear-gradient(150deg,#831843,#170310)', '1558060370-d644479cb6f7', 4],
  ['Remote Control Stunt Car', 'Books & Toys', 'PlayZone', 2499, 1399, 15, 18, '🏎️', 'linear-gradient(150deg,#7c2d12,#1c0a05)', '1596461404969-9ae70f2830c1', 4],
  ['Organic Honey 500g', 'Grocery', 'FarmPure', 449, 329, 66, 5, '🍯', 'linear-gradient(150deg,#713f12,#1c1205)', '1587049352846-4a222e784d38', 5],
  ['Premium Roasted Almonds 500g', 'Grocery', 'FarmPure', 899, 649, 39, 5, '🥜', 'linear-gradient(150deg,#451a03,#170a02)', '1508061253366-f7da158b6d46', 4],
  ['Cold-Pressed Olive Oil 1L', 'Grocery', 'FarmPure', 1199, 849, 25, 5, '🫒', 'linear-gradient(150deg,#14532d,#03150a)', '1474979266404-7eaacbcd87c5', 4],
  ['Arabica Coffee Beans 250g', 'Grocery', 'BrewLab', 699, 479, 44, 5, '☕', 'linear-gradient(150deg,#451a03,#170a02)', '1559056199-641a0ac8b55e', 5],
  ['Trail Mix Energy Pack 400g', 'Grocery', 'FarmPure', 549, 379, 0, 5, '🥗', 'linear-gradient(150deg,#0f766e,#04201c)', '1599599810769-bcde5a160d32', 4],
]

export const CATEGORIES = [...new Set(RAW.map((r) => r[1]))]

export function seedProducts() {
  return RAW.map((r, i) => ({
    id: `p${i + 1}`,
    name: r[0],
    category: r[1],
    brand: r[2],
    mrpPaise: r[3] * 100,
    pricePaise: r[4] * 100,
    stock: r[5],
    gstRate: r[6],
    emoji: r[7],
    gradient: r[8],
    image: img(r[9]),
    description: `${r[0]} by ${r[2]}. Premium quality, carefully checked before dispatch. Demo listing — no real product will be shipped.`,
    highlights: ['Premium build quality', 'Easy 7-day return (demo)', 'GST-inclusive price', 'Checked & packed with care'],
    reviews: seedReviews(i, r[10]),
    createdAt: Date.now() - (RAW.length - i) * 86400000,
  }))
}

export function seedCoupons() {
  return [
    { code: 'WELCOME10', type: 'percent', value: 10, minOrderPaise: 99900, maxDiscountPaise: 30000, active: true, label: '10% off above ₹999 (max ₹300)' },
    { code: 'CART20', type: 'percent', value: 20, minOrderPaise: 199900, maxDiscountPaise: 60000, active: true, label: '20% off above ₹1,999 (max ₹600)' },
    { code: 'FLAT150', type: 'flat', value: 15000, minOrderPaise: 149900, maxDiscountPaise: 15000, active: true, label: '₹150 off above ₹1,499' },
  ]
}
