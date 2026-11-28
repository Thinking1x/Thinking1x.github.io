// ==========================================
// DEMO-DATA.JS — Starter catalogue
// ==========================================
// Used when the Appwrite `products` collection is missing or empty, and by
// Admin → Setup → "Import demo products" to fill the collection.
// Product names are invented; images are optional (a styled tile is shown
// until an image URL is added in the admin area).

const DEMO_PRODUCTS = (() => {
    const hours = h => new Date(Date.now() + h * 3600 * 1000).toISOString();
    const list = [
        { name: 'Aero ANC Wireless Headphones', category: 'audio', price: 1490000, salePrice: 1190000, flashHours: 20, stock: 24, sold: 312, rating: 4.7,
          description: 'Over-ear headphones with active noise cancelling, 40-hour battery and fast USB-C charging. Folds flat for travel.',
          specs: 'Battery: 40 hours\nConnection: Bluetooth 5.3\nNoise cancelling: Hybrid ANC\nWeight: 250 g' },
        { name: 'Pulse Mini True Wireless Earbuds', category: 'audio', price: 690000, salePrice: 490000, flashHours: 20, stock: 60, sold: 845, rating: 4.5,
          description: 'Pocket-size earbuds with touch controls, IPX5 sweat resistance and a charging case good for 24 hours.',
          specs: 'Battery: 6 h + 18 h case\nWater resistance: IPX5\nConnection: Bluetooth 5.3' },
        { name: 'Boom Go Portable Speaker', category: 'audio', price: 890000, stock: 18, sold: 204, rating: 4.6,
          description: 'Rugged portable speaker with punchy bass, 12-hour playtime and a strap for your bike or backpack.',
          specs: 'Battery: 12 hours\nWater resistance: IPX7\nOutput: 10 W' },
        { name: 'Nimbus 14 Ultrabook', category: 'laptops', price: 18990000, salePrice: 16990000, stock: 7, sold: 58, rating: 4.8,
          description: 'A 1.2 kg 14-inch laptop with an all-day battery, sharp 2.8K screen and a quiet, fanless design.',
          specs: 'Screen: 14" 2.8K\nMemory: 16 GB\nStorage: 512 GB SSD\nWeight: 1.2 kg' },
        { name: 'Forge 16 Creator Laptop', category: 'laptops', price: 32990000, stock: 4, sold: 21, rating: 4.7,
          description: 'Powerful 16-inch laptop for video editing and design, with a colour-accurate display and dedicated graphics.',
          specs: 'Screen: 16" 165 Hz\nMemory: 32 GB\nStorage: 1 TB SSD\nGraphics: dedicated 8 GB' },
        { name: 'Lumen X Smartphone 128 GB', category: 'phones', price: 8990000, salePrice: 7990000, flashHours: 20, stock: 15, sold: 402, rating: 4.6,
          description: 'Bright OLED screen, 50 MP main camera and a two-day battery in a slim body.',
          specs: 'Screen: 6.5" OLED 120 Hz\nStorage: 128 GB\nCamera: 50 MP\nBattery: 5000 mAh' },
        { name: 'Lumen X Lite 64 GB', category: 'phones', price: 4490000, stock: 30, sold: 530, rating: 4.3,
          description: 'Everything you need for everyday use: big battery, clear screen and dependable cameras.',
          specs: 'Screen: 6.6" LCD 90 Hz\nStorage: 64 GB\nBattery: 5000 mAh' },
        { name: 'Glide Wireless Mouse', category: 'accessories', price: 390000, salePrice: 290000, stock: 80, sold: 1203, rating: 4.4,
          description: 'Silent-click wireless mouse that pairs with three devices and runs for months on one battery.',
          specs: 'Connection: Bluetooth + 2.4 GHz\nDPI: up to 4000\nBattery: 12 months' },
        { name: 'Tactile 75 Mechanical Keyboard', category: 'accessories', price: 1290000, stock: 12, sold: 167, rating: 4.8,
          description: 'Compact 75% keyboard with hot-swappable switches, a volume knob and warm white backlight.',
          specs: 'Layout: 75%\nSwitches: hot-swappable\nConnection: USB-C / Bluetooth' },
        { name: '65 W GaN Fast Charger', category: 'accessories', price: 590000, salePrice: 450000, flashHours: 20, stock: 45, sold: 690, rating: 4.7,
          description: 'Charges a laptop, phone and earbuds at once from one small plug.',
          specs: 'Output: 65 W total\nPorts: 2 × USB-C, 1 × USB-A' },
        { name: 'Everyday Oversized Tee', category: 'fashion', price: 250000, stock: 120, sold: 980, rating: 4.5,
          description: 'Heavyweight cotton tee with a relaxed fit that keeps its shape after washing.',
          specs: 'Material: 100% cotton, 250 gsm\nSizes: S – XL' },
        { name: 'City Runner Sneakers', category: 'fashion', price: 890000, salePrice: 690000, stock: 3, sold: 410, rating: 4.6,
          description: 'Lightweight everyday sneakers with breathable mesh and a cushioned sole.',
          specs: 'Upper: breathable mesh\nSizes: 36 – 44' },
        { name: 'Canvas Laptop Backpack', category: 'fashion', price: 590000, stock: 25, sold: 288, rating: 4.7,
          description: 'Water-repellent backpack with a padded 15.6" laptop sleeve and a hidden back pocket.',
          specs: 'Fits: 15.6" laptop\nVolume: 22 L\nMaterial: waxed canvas' },
        { name: 'Hydrating Skincare Set', category: 'beauty', price: 279000, salePrice: 249000, stock: 40, sold: 760, rating: 4.6,
          description: 'Gentle three-step routine: cleanser, toner and moisturiser for normal to dry skin.',
          specs: 'Includes: cleanser 100 ml, toner 100 ml, moisturiser 50 ml' },
        { name: 'Daily Sunscreen SPF 50', category: 'beauty', price: 189000, stock: 90, sold: 1540, rating: 4.8,
          description: 'Light, non-greasy sunscreen that sits well under make-up.',
          specs: 'Protection: SPF 50 PA++++\nVolume: 50 ml' },
        { name: 'Aroma Diffuser & Night Light', category: 'home', price: 450000, stock: 22, sold: 134, rating: 4.4,
          description: 'Quiet ultrasonic diffuser with seven soft light colours and an auto-off timer.',
          specs: 'Capacity: 300 ml\nTimer: 1 h / 3 h / 6 h' },
        { name: 'Linen Throw Blanket', category: 'home', price: 520000, salePrice: 420000, stock: 0, sold: 96, rating: 4.7,
          description: 'Soft washed-linen throw that gets better with every wash.',
          specs: 'Size: 130 × 170 cm\nMaterial: 100% linen' }
    ];
    return list.map((p, i) => ({
        demoId: `demo-${i + 1}`,
        images: [],
        featured: i % 4 === 0,
        ...p,
        flashEnds: p.flashHours ? hours(p.flashHours) : null,
        createdAt: new Date(Date.now() - i * 86400000).toISOString()
    }));
})();
