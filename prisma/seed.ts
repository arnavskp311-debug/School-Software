import { PrismaClient, StaffRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed with section-wise McDelivery + Royal Rasoi catalog...');

  // 1. Clear existing data
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.table.deleteMany();
  await prisma.staffUser.deleteMany();

  // 2. Seed Staff Users
  const adminPassword = await bcrypt.hash('admin123', 10);
  const kitchenPassword = await bcrypt.hash('chef123', 10);
  const waiterPassword = await bcrypt.hash('waiter123', 10);

  await prisma.staffUser.createMany({
    data: [
      {
        name: 'Manager Rahul',
        email: 'admin@restaurant.com',
        passwordHash: adminPassword,
        role: StaffRole.ADMIN,
      },
      {
        name: 'Head Chef Sanjeev',
        email: 'chef@restaurant.com',
        passwordHash: kitchenPassword,
        role: StaffRole.KITCHEN,
      },
      {
        name: 'Captain Amit',
        email: 'waiter@restaurant.com',
        passwordHash: waiterPassword,
        role: StaffRole.WAITER,
      },
    ],
  });
  console.log('✅ Staff users created (Admin, Kitchen, Waiter)');

  // 3. Seed Tables (T01 - T08)
  const tables = [
    { tableNumber: 'T01', qrToken: 'T01' },
    { tableNumber: 'T02', qrToken: 'T02' },
    { tableNumber: 'T03', qrToken: 'T03' },
    { tableNumber: 'T04', qrToken: 'T04' },
    { tableNumber: 'T05', qrToken: 'T05' },
    { tableNumber: 'T06', qrToken: 'T06' },
    { tableNumber: 'T07', qrToken: 'T07' },
    { tableNumber: 'T08', qrToken: 'T08' },
  ];

  for (const t of tables) {
    await prisma.table.create({
      data: t,
    });
  }
  console.log('✅ Tables seeded (T01 to T08)');

  // 4. Section-Wise Menu Data (Inspired by McDelivery India + Royal Rasoi Flagship)
  const categoriesData = [
    {
      name: 'Super Value Meals & Combos',
      sortOrder: 1,
      items: [
        {
          name: 'McSpicy Chicken Burger Meal',
          description: 'Spicy crunchy chicken burger served with golden medium French fries and chilled Coca-Cola.',
          priceInr: 369,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McAloo Tikki Value Meal',
          description: 'Crispy spiced potato & green peas burger paired with medium French fries and a chilled soft drink.',
          priceInr: 199,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McSpicy Paneer Meal',
          description: 'Crispy spicy cottage cheese patty burger + golden medium French fries + chilled Coca-Cola.',
          priceInr: 349,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Big Spicy Chicken Wrap Meal',
          description: 'Warm tortilla wrapped around crunchy fried chicken strips, served with medium fries and a cold drink.',
          priceInr: 379,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'Burgers & Wraps (Veg)',
      sortOrder: 2,
      items: [
        {
          name: 'McAloo Tikki Burger',
          description: 'Golden crispy potato and green peas patty, seasoned with Indian spices and topped with signature tomato mayo.',
          priceInr: 65,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McVeggie Burger',
          description: 'Batter-fried wholesome vegetable patty with green peas, carrots, beans, topped with lettuce & creamy mayo.',
          priceInr: 145,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McSpicy Paneer Burger',
          description: 'Thick crispy paneer patty marinated in hot spicy batter, dressed with habanero sauce and iceberg lettuce.',
          priceInr: 215,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Veg Maharaja Mac',
          description: 'Double decker burger with crispy corn and cheese patties, cocktail sauce, jalapeños, and sliced cheese.',
          priceInr: 245,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Big Spicy Paneer Wrap',
          description: 'Crunchy battered paneer block wrapped in soft warm flatbread with crisp lettuce and tangy mustard relish.',
          priceInr: 230,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'Burgers & Wraps (Non-Veg)',
      sortOrder: 3,
      items: [
        {
          name: 'McChicken Burger',
          description: 'Classic breaded chicken patty coated in golden crumbs, layered with velvety mayonnaise and crisp shredded lettuce.',
          priceInr: 155,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McSpicy Chicken Burger',
          description: 'Fiery whole muscle chicken patty infused with red chili and paprika marinade, crowned with creamy mayo.',
          priceInr: 225,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1625813506062-0aeb1d7a094b?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Chicken Maharaja Mac',
          description: 'The King of Burgers: Double grilled chicken patties, fiery habanero sauce, melted cheddar, and crunchy onions.',
          priceInr: 265,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1586190848861-99aa4a171e90?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Filet-O-Fish Burger',
          description: 'Steamed bun with crispy breaded fish fillet patty, topped with tangy tartar sauce and half a cheddar slice.',
          priceInr: 195,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Big Spicy Chicken Wrap',
          description: 'Crispy fried chicken breast fillet sliced and wrapped with crunchy salad and spicy chipotle sauce.',
          priceInr: 245,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'Fries, Nuggets & Sides',
      sortOrder: 4,
      items: [
        {
          name: 'World Famous French Fries (Medium)',
          description: 'Crispy golden potato fries lightly salted, made with selected quality potatoes.',
          priceInr: 125,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Peri Peri Shake Shake Fries',
          description: 'Hot French fries served with a special shaker pouch of zesty, fiery Peri Peri spice blend.',
          priceInr: 140,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Chicken McNuggets (6 Pcs)',
          description: 'Tender chicken nuggets in golden tempura batter, served with tangy mustard and BBQ dips.',
          priceInr: 175,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Chicken McNuggets (9 Pcs)',
          description: 'Crispy bite-sized tempura chicken nuggets with two gourmet dipping sauces.',
          priceInr: 235,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McSpicy Fried Chicken (2 Pcs)',
          description: 'Bone-in juicy chicken pieces with an intensely crunchy, spicy Indian marinade crust.',
          priceInr: 260,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Veg Pizza McPuff',
          description: 'Crispy golden flaky pastry pocket bursting with pizza tomato sauce, carrots, beans, and mozzarella.',
          priceInr: 55,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'McCafé & Cold Beverages',
      sortOrder: 5,
      items: [
        {
          name: 'McCafé Cold Coffee with Soft Serve',
          description: 'Rich dark espresso shot blended with chilled milk and topped with creamy vanilla soft serve.',
          priceInr: 205,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Thick Chocolate Shake',
          description: 'Indulgent thick dairy shake infused with rich Dutch chocolate syrup.',
          priceInr: 190,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'McCafé Classic Cappuccino',
          description: 'Bold Arabica espresso crowned with dense velvety steamed milk foam and cocoa dusting.',
          priceInr: 185,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Chilled Coca-Cola Glass',
          description: 'Sparkling, effervescent Coca-Cola served ice-cold with fresh ice cubes.',
          priceInr: 70,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'Desserts & Soft Serves',
      sortOrder: 6,
      items: [
        {
          name: 'McFlurry Oreo',
          description: 'Smooth vanilla soft serve swirled with crispy crushed chocolate Oreo cookie crumble.',
          priceInr: 125,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1563805042-7684c019e1cb?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Hot Fudge Sundae',
          description: 'Warm, thick chocolate fudge generously poured over chilled velvety vanilla soft serve.',
          priceInr: 110,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1579954115545-a95591f28bfc?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Soft Serve Cone',
          description: 'Classic creamy vanilla soft serve swirled tall into a crisp wafer cone.',
          priceInr: 45,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1501443762994-82bd5dace89a?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
    {
      name: 'Royal Rasoi Tandoor Heritage',
      sortOrder: 7,
      items: [
        {
          name: 'Paneer Tikka Charcoal',
          description: 'Clay-tandoor grilled cottage cheese cubes marinated in Kashmiri chili and whole spices.',
          priceInr: 280,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Dal Makhani Bukhara',
          description: 'Black lentils slow-simmered 18 hours overnight over charcoal coals with white butter & cream.',
          priceInr: 290,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Old Delhi Butter Chicken',
          description: 'Charred clay-oven chicken in a decadent silky tomato, cashew and fenugreek gravy.',
          priceInr: 420,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Garlic Butter Naan',
          description: 'Fresh tandoor-baked leavened bread brushed with melted butter and roasted minced garlic.',
          priceInr: 75,
          isVeg: true,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1626074353765-517a681e40be?w=600&auto=format&fit=crop&q=80',
        },
        {
          name: 'Awadhi Chicken Biryani',
          description: 'Aged basmati rice cooked in a sealed clay pot with tender chicken pieces, saffron, and fried onions.',
          priceInr: 380,
          isVeg: false,
          isAvailable: true,
          imageUrl: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&auto=format&fit=crop&q=80',
        },
      ],
    },
  ];

  for (const cat of categoriesData) {
    const createdCat = await prisma.menuCategory.create({
      data: {
        name: cat.name,
        sortOrder: cat.sortOrder,
        items: {
          create: cat.items,
        },
      },
    });
    console.log(`✅ Category "${createdCat.name}" with ${cat.items.length} items created.`);
  }

  console.log('🎉 Database re-seeded with section-wise McDelivery catalog successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
