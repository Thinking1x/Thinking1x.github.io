// ==========================================
// CONFIG.JS — Appwrite connection & store settings
// ==========================================
// Uses the same Appwrite project and database as the music app.
// The store only needs two extra collections: `products` and `orders`
// (see ECApp/SETUP.md for the attributes and permissions).

const CONFIG = {
    brand: 'W41IT Store',

    appwrite: {
        endpoint: 'https://sgp.cloud.appwrite.io/v1',
        project: '6a1d4acd002390236d37',
        databaseId: '6a1d4af100202f96af67',
        collections: {
            products: 'products',
            orders: 'orders'
        },
        // Appwrite user label that unlocks the admin area.
        // Set it in Appwrite Console → Auth → (user) → Labels.
        adminLabel: 'admin'
    },

    // Same Cloudflare Worker the music app uploads to (PUT /<filename> → { fileUrl })
    uploadWorkerUrl: 'https://mybucket.dinhgiathinh1234567.workers.dev',

    locale: 'vi-VN',
    currency: 'VND',

    shipping: {
        fee: 30000,          // flat delivery fee
        freeOver: 500000     // free delivery from this subtotal
    },

    categories: [
        { id: 'audio', name: 'Audio', icon: 'fa-headphones' },
        { id: 'laptops', name: 'Laptops', icon: 'fa-laptop' },
        { id: 'phones', name: 'Phones', icon: 'fa-mobile-screen' },
        { id: 'accessories', name: 'Accessories', icon: 'fa-keyboard' },
        { id: 'fashion', name: 'Fashion', icon: 'fa-shirt' },
        { id: 'beauty', name: 'Beauty', icon: 'fa-spa' },
        { id: 'home', name: 'Home', icon: 'fa-couch' }
    ],

    paymentMethods: [
        { id: 'cod', name: 'Cash on delivery', icon: 'fa-money-bill-wave' },
        { id: 'qr', name: 'Bank transfer (QR)', icon: 'fa-qrcode' }
    ],

    orderStatuses: ['pending', 'confirmed', 'shipping', 'delivered', 'cancelled']
};

const { Client, Databases, Account, ID, Query, Permission, Role } = Appwrite;

const client = new Client()
    .setEndpoint(CONFIG.appwrite.endpoint)
    .setProject(CONFIG.appwrite.project);

const databases = new Databases(client);
const account = new Account(client);
