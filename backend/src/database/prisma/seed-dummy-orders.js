const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const store = await prisma.store.findFirst({ where: { isActive: true } });
  if (!store) throw new Error('No active store found');

  // Ensure 2 dummy riders exist for this store
  let riders = await prisma.rider.findMany({ where: { storeId: store.id } });
  if (riders.length === 0) {
    const r1 = await prisma.rider.create({
      data: {
        storeId: store.id,
        name: 'Ravi Kumar',
        phone: '+919825011223',
        vehicleType: 'Electric Scooter',
        status: 'busy',
        isActive: true,
      },
    });
    const r2 = await prisma.rider.create({
      data: {
        storeId: store.id,
        name: 'Vikram Singh',
        phone: '+919825044556',
        vehicleType: 'Motorcycle',
        status: 'available',
        isActive: true,
      },
    });
    riders = [r1, r2];
    console.log('Created 2 dummy riders:', riders.map((r) => r.name).join(', '));
  }

  // Fetch real active product variants with product names & images
  const variants = await prisma.productVariant.findMany({
    where: { isActive: true },
    take: 25,
    include: {
      product: {
        select: {
          name: true,
          images: { take: 1, orderBy: { sortOrder: 'asc' }, select: { cdnUrl: true } },
        },
      },
    },
  });
  if (variants.length < 6) throw new Error('Not enough product variants seeded');

  // Target users with addresses
  const targetEmailsOrPhones = [
    { key: 'test', where: { email: 'test@gmail.com' } },
    { key: 'rahul', where: { email: 'rahul@example.com' } },
    { key: 'priya', where: { email: 'priya@example.com' } },
    { key: 'amit', where: { phone: '+919876543212' } },
  ];

  const userMap = {};
  for (const t of targetEmailsOrPhones) {
    const u = await prisma.user.findFirst({
      where: t.where,
      include: { addresses: { take: 2 } },
    });
    if (u && u.addresses.length > 0) {
      userMap[t.key] = u;
    }
  }

  const fallbackUser = Object.values(userMap)[0];
  if (!fallbackUser) throw new Error('No user with addresses found');

  const getUserAndAddr = (key, addrIdx = 0) => {
    const u = userMap[key] || fallbackUser;
    const addr = u.addresses[addrIdx % u.addresses.length];
    return { user: u, address: addr };
  };

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60 * 1000);
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
  const daysAgo = (d) => new Date(now - d * 24 * 60 * 60 * 1000);

  const pickItems = (indicesAndQty) => {
    return indicesAndQty.map(([idx, qty]) => {
      const v = variants[idx % variants.length];
      const unitPrice = Number(v.sellingPrice);
      const mrp = Number(v.mrp);
      const itemDiscount = Math.max(0, mrp - unitPrice) * qty;
      return {
        variantId: v.id,
        productNameSnapshot: `${v.product.name} (${v.weightOrSize})`,
        quantity: qty,
        unitPrice,
        discountAmount: itemDiscount,
        totalPrice: unitPrice * qty,
        imageUrlSnapshot: v.product.images[0]?.cdnUrl || null,
      };
    });
  };

  const orderSpecs = [
    {
      orderNumber: 'ORD-2026-1001',
      userKey: 'test',
      addrIdx: 0,
      status: 'out_for_delivery',
      createdAt: minsAgo(14),
      estimatedDeliveryAt: new Date(now + 4 * 60 * 1000),
      deliveryInstructions: 'Please ring the doorbell once, leave at door if no answer.',
      items: pickItems([[0, 1], [3, 2], [7, 1]]),
      deliveryFee: 0,
      handlingFee: 5,
      platformFee: 2,
      discountAmount: 25,
      payment: { method: 'upi', status: 'success', gatewayReference: 'pay_upi_98234101', paidAt: minsAgo(14) },
      riderIdx: 0,
      history: [
        { status: 'placed', note: 'Order placed by customer via UPI', createdAt: minsAgo(14) },
        { status: 'accepted', note: 'Accepted by Tapi Grocery dark store', createdAt: minsAgo(13) },
        { status: 'picking', note: 'Picker assigned in aisle 2', createdAt: minsAgo(11) },
        { status: 'packing', note: 'Order packed and sealed', createdAt: minsAgo(8) },
        { status: 'out_for_delivery', note: 'Picked up by Ravi Kumar', createdAt: minsAgo(5) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1002',
      userKey: 'rahul',
      addrIdx: 0,
      status: 'placed',
      createdAt: minsAgo(3),
      estimatedDeliveryAt: new Date(now + 10 * 60 * 1000),
      deliveryInstructions: 'Call upon arrival at main gate.',
      items: pickItems([[1, 2], [4, 1]]),
      deliveryFee: 25,
      handlingFee: 4,
      platformFee: 2,
      discountAmount: 0,
      payment: { method: 'cod', status: 'pending', gatewayReference: null, paidAt: null },
      riderIdx: null,
      history: [
        { status: 'placed', note: 'Order placed with Cash on Delivery', createdAt: minsAgo(3) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1003',
      userKey: 'priya',
      addrIdx: 0,
      status: 'packing',
      createdAt: minsAgo(9),
      estimatedDeliveryAt: new Date(now + 6 * 60 * 1000),
      deliveryInstructions: 'Handle glass bottle carefully.',
      items: pickItems([[2, 1], [5, 3], [9, 1], [11, 2]]),
      deliveryFee: 0,
      handlingFee: 5,
      platformFee: 2,
      discountAmount: 50,
      payment: { method: 'card', status: 'success', gatewayReference: 'pay_card_77120934', paidAt: minsAgo(9) },
      riderIdx: null,
      history: [
        { status: 'placed', note: 'Order placed via Card', createdAt: minsAgo(9) },
        { status: 'accepted', note: 'Store confirmed order', createdAt: minsAgo(8) },
        { status: 'picking', note: 'Items being picked', createdAt: minsAgo(6) },
        { status: 'packing', note: 'Packing in progress', createdAt: minsAgo(2) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1004',
      userKey: 'amit',
      addrIdx: 0,
      status: 'accepted',
      createdAt: minsAgo(6),
      estimatedDeliveryAt: new Date(now + 9 * 60 * 1000),
      deliveryInstructions: null,
      items: pickItems([[6, 2], [8, 1], [12, 1]]),
      deliveryFee: 0,
      handlingFee: 4,
      platformFee: 2,
      discountAmount: 0,
      payment: { method: 'upi', status: 'success', gatewayReference: 'pay_upi_66541290', paidAt: minsAgo(6) },
      riderIdx: null,
      history: [
        { status: 'placed', note: 'Order placed via UPI', createdAt: minsAgo(6) },
        { status: 'accepted', note: 'Order accepted at dark store', createdAt: minsAgo(5) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1005',
      userKey: 'test',
      addrIdx: 1,
      status: 'delivered',
      createdAt: hoursAgo(5),
      estimatedDeliveryAt: hoursAgo(4.8),
      deliveredAt: hoursAgo(4.82),
      deliveryInstructions: 'Hand over to security guard.',
      items: pickItems([[1, 1], [3, 1], [10, 2], [14, 1]]),
      deliveryFee: 0,
      handlingFee: 5,
      platformFee: 2,
      discountAmount: 30,
      payment: { method: 'upi', status: 'success', gatewayReference: 'pay_upi_55129011', paidAt: hoursAgo(5) },
      riderIdx: 1,
      history: [
        { status: 'placed', note: 'Order placed via UPI', createdAt: hoursAgo(5) },
        { status: 'accepted', note: 'Accepted by store', createdAt: new Date(hoursAgo(5).getTime() + 60000) },
        { status: 'picking', note: 'Picking completed', createdAt: new Date(hoursAgo(5).getTime() + 180000) },
        { status: 'packing', note: 'Order packed', createdAt: new Date(hoursAgo(5).getTime() + 300000) },
        { status: 'out_for_delivery', note: 'Out for delivery with Vikram Singh', createdAt: new Date(hoursAgo(5).getTime() + 420000) },
        { status: 'delivered', note: 'Delivered in 9 minutes', createdAt: hoursAgo(4.82) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1006',
      userKey: 'rahul',
      addrIdx: 1,
      status: 'delivered',
      createdAt: daysAgo(1),
      estimatedDeliveryAt: new Date(daysAgo(1).getTime() + 10 * 60000),
      deliveredAt: new Date(daysAgo(1).getTime() + 8 * 60000),
      deliveryInstructions: 'Leave near reception desk.',
      items: pickItems([[0, 2], [2, 1], [6, 1]]),
      deliveryFee: 0,
      handlingFee: 5,
      platformFee: 2,
      discountAmount: 40,
      payment: { method: 'cod', status: 'success', gatewayReference: 'COD-COLLECTED-1006', paidAt: new Date(daysAgo(1).getTime() + 8 * 60000) },
      riderIdx: 0,
      history: [
        { status: 'placed', note: 'Order placed (COD)', createdAt: daysAgo(1) },
        { status: 'accepted', note: 'Accepted by store', createdAt: new Date(daysAgo(1).getTime() + 60000) },
        { status: 'packing', note: 'Packed', createdAt: new Date(daysAgo(1).getTime() + 240000) },
        { status: 'out_for_delivery', note: 'Out for delivery with Ravi Kumar', createdAt: new Date(daysAgo(1).getTime() + 360000) },
        { status: 'delivered', note: 'Delivered & Cash collected', createdAt: new Date(daysAgo(1).getTime() + 8 * 60000) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1007',
      userKey: 'priya',
      addrIdx: 1,
      status: 'delivered',
      createdAt: daysAgo(3),
      estimatedDeliveryAt: new Date(daysAgo(3).getTime() + 12 * 60000),
      deliveredAt: new Date(daysAgo(3).getTime() + 11 * 60000),
      deliveryInstructions: null,
      items: pickItems([[4, 2], [8, 2], [13, 1]]),
      deliveryFee: 20,
      handlingFee: 4,
      platformFee: 2,
      discountAmount: 0,
      payment: { method: 'card', status: 'success', gatewayReference: 'pay_card_44120089', paidAt: daysAgo(3) },
      riderIdx: 1,
      history: [
        { status: 'placed', note: 'Order placed via Card', createdAt: daysAgo(3) },
        { status: 'accepted', note: 'Accepted by store', createdAt: new Date(daysAgo(3).getTime() + 60000) },
        { status: 'out_for_delivery', note: 'Out for delivery with Vikram Singh', createdAt: new Date(daysAgo(3).getTime() + 360000) },
        { status: 'delivered', note: 'Delivered successfully', createdAt: new Date(daysAgo(3).getTime() + 11 * 60000) },
      ],
    },
    {
      orderNumber: 'ORD-2026-1008',
      userKey: 'test',
      addrIdx: 0,
      status: 'cancelled',
      createdAt: daysAgo(2),
      cancelledAt: new Date(daysAgo(2).getTime() + 2 * 60000),
      cancelReason: 'Ordered wrong address by mistake',
      deliveryInstructions: null,
      items: pickItems([[5, 1], [12, 1]]),
      deliveryFee: 25,
      handlingFee: 4,
      platformFee: 2,
      discountAmount: 0,
      payment: { method: 'upi', status: 'refunded', gatewayReference: 'pay_upi_refund_1008', paidAt: daysAgo(2) },
      riderIdx: null,
      history: [
        { status: 'placed', note: 'Order placed via UPI', createdAt: daysAgo(2) },
        { status: 'cancelled', note: 'Cancelled by customer: Ordered wrong address by mistake', createdAt: new Date(daysAgo(2).getTime() + 2 * 60000) },
      ],
    },
  ];

  const created = [];
  for (const spec of orderSpecs) {
    const existing = await prisma.order.findUnique({ where: { orderNumber: spec.orderNumber } });
    if (existing) {
      console.log(`Skipping ${spec.orderNumber} (already exists)`);
      continue;
    }

    const { user, address } = getUserAndAddr(spec.userKey, spec.addrIdx);
    const subtotal = spec.items.reduce((sum, i) => sum + i.totalPrice, 0);
    const totalAmount = Math.max(
      0,
      subtotal + spec.deliveryFee + spec.handlingFee + spec.platformFee - spec.discountAmount
    );

    const order = await prisma.order.create({
      data: {
        storeId: store.id,
        userId: user.id,
        addressId: address.id,
        orderNumber: spec.orderNumber,
        status: spec.status,
        subtotal,
        deliveryFee: spec.deliveryFee,
        platformFee: spec.platformFee,
        handlingFee: spec.handlingFee,
        smallOrderFee: 0,
        surgeCharge: 0,
        taxAmount: 0,
        discountAmount: spec.discountAmount,
        walletAmountUsed: 0,
        totalAmount,
        deliveryInstructions: spec.deliveryInstructions,
        estimatedDeliveryAt: spec.estimatedDeliveryAt || null,
        deliveredAt: spec.deliveredAt || null,
        cancelledAt: spec.cancelledAt || null,
        cancelReason: spec.cancelReason || null,
        createdAt: spec.createdAt,
        items: {
          create: spec.items,
        },
        history: {
          create: spec.history,
        },
        payment: {
          create: {
            method: spec.payment.method,
            status: spec.payment.status,
            gatewayReference: spec.payment.gatewayReference,
            amount: totalAmount,
            paidAt: spec.payment.paidAt,
          },
        },
        ...(spec.riderIdx !== null && riders[spec.riderIdx]
          ? {
              assignment: {
                create: {
                  riderId: riders[spec.riderIdx].id,
                  assignedAt: spec.createdAt,
                  acceptedAt: spec.createdAt,
                  pickedUpAt: spec.createdAt,
                  deliveredAt: spec.deliveredAt || null,
                  status: spec.status === 'delivered' ? 'delivered' : 'picked_up',
                },
              },
            }
          : {}),
      },
    });

    created.push({
      orderNumber: order.orderNumber,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      customer: user.name || user.email || user.phone,
      payment: `${spec.payment.method.toUpperCase()} (${spec.payment.status})`,
    });
  }

  console.log('Seeded dummy orders:', JSON.stringify(created, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
