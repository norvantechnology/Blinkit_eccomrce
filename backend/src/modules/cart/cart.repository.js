const prisma = require('../../config/database');

const cartInclude = {
  items: {
    include: {
      variant: {
        include: {
          inventory: true,
          product: {
            include: {
              brand: true,
              category: true,
              images: { orderBy: { sortOrder: 'asc' }, take: 1 },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  },
};

const findByUserStore = (userId, storeId) =>
  prisma.cart.findUnique({
    where: { userId_storeId: { userId, storeId } },
    include: cartInclude,
  });

const createCart = (userId, storeId) =>
  prisma.cart.create({ data: { userId, storeId }, include: cartInclude });

const findItem = (id, cartId) =>
  prisma.cartItem.findFirst({ where: { id, cartId }, include: { variant: { include: { inventory: true } } } });

const findItemByVariant = (cartId, variantId) =>
  prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId, variantId } } });

const createItem = (data) => prisma.cartItem.create({ data });
const updateItem = (id, data) => prisma.cartItem.update({ where: { id }, data });
const deleteItem = (id) => prisma.cartItem.delete({ where: { id } });
const clearItems = (cartId) => prisma.cartItem.deleteMany({ where: { cartId } });
const setCoupon = (id, couponCode) => prisma.cart.update({ where: { id }, data: { couponCode } });

const findVariantWithStock = (variantId, storeId) =>
  prisma.productVariant.findFirst({
    where: { id: variantId, isActive: true, product: { storeId, deletedAt: null, isActive: true } },
    include: { inventory: true, product: { include: { images: { orderBy: { sortOrder: 'asc' }, take: 1 }, brand: true } } },
  });

module.exports = {
  findByUserStore,
  createCart,
  findItem,
  findItemByVariant,
  createItem,
  updateItem,
  deleteItem,
  clearItems,
  setCoupon,
  findVariantWithStock,
  cartInclude,
};
