const crypto = require('crypto');
const prisma = require('../../config/database');
const env = require('../../config/env');
const { AppError } = require('../../utils/errors');

const requireStoreId = () => {
  if (!env.defaultStoreId) throw new AppError('DEFAULT_STORE_ID is not configured', 500);
  return env.defaultStoreId;
};

const getSettingJson = async (key, fallback = null) => {
  const storeId = requireStoreId();
  const row = await prisma.storeSetting.findUnique({
    where: { storeId_key: { storeId, key } },
  });
  if (!row?.value) return fallback;
  try {
    return JSON.parse(row.value);
  } catch {
    return fallback;
  }
};

const saveSettingJson = async (key, data) => {
  const storeId = requireStoreId();
  const value = JSON.stringify(data);
  await prisma.storeSetting.upsert({
    where: { storeId_key: { storeId, key } },
    update: { value },
    create: { storeId, key, value },
  });
  return data;
};

const getOrderReview = async (orderId, userId) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId },
    select: { id: true, status: true },
  });
  if (!order) throw new AppError('Order not found', 404);
  const review = await getSettingJson(`order_review:${orderId}`, null);
  return { eligible: order.status === 'delivered', review };
};

const submitOrderReview = async (orderId, user, body) => {
  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: user.id },
    select: { id: true, orderNumber: true, status: true },
  });
  if (!order) throw new AppError('Order not found', 404);
  if (order.status !== 'delivered') {
    throw new AppError('You can rate & review only after the order is delivered', 400);
  }

  const rating = Number(body.rating);
  if (!(rating >= 1 && rating <= 5)) throw new AppError('Rating must be between 1 and 5', 400);

  const title = String(body.title || '').trim();
  const comment = String(body.comment || '').trim();

  const review = {
    id: crypto.randomUUID(),
    orderId: order.id,
    orderNumber: order.orderNumber,
    userId: user.id,
    userName: user.name || 'Customer',
    rating,
    title: title || `${rating}★ Delivery Experience`,
    comment,
    createdAt: new Date().toISOString(),
  };

  await saveSettingJson(`order_review:${orderId}`, review);
  return { eligible: true, review };
};

const getOrderReviewForAdmin = async (orderId) => {
  return getSettingJson(`order_review:${orderId}`, null);
};

const getPrescriptions = async (userId) => {
  const list = await getSettingJson(`prescriptions:${userId}`, []);
  return Array.isArray(list) ? list : [];
};

const addPrescription = async (userId, body) => {
  const patientName = String(body.patientName || '').trim();
  const doctorName = String(body.doctorName || '').trim();
  const notes = String(body.notes || '').trim();
  const fileName = String(body.fileName || '').trim();
  const imageDataUrl =
    typeof body.imageDataUrl === 'string' && body.imageDataUrl.startsWith('data:image/')
      ? body.imageDataUrl.slice(0, 500_000)
      : null;

  if (!patientName) throw new AppError('Patient name is required', 400);
  const key = `prescriptions:${userId}`;
  const existing = await getPrescriptions(userId);
  const entry = {
    id: crypto.randomUUID(),
    patientName,
    doctorName: doctorName || 'Self / Clinic',
    notes,
    fileName: fileName || 'prescription.png',
    imageDataUrl,
    status: 'verified',
    createdAt: new Date().toISOString(),
  };
  const updated = [entry, ...existing].slice(0, 20);
  await saveSettingJson(key, updated);
  return entry;
};

const deletePrescription = async (userId, id) => {
  const existing = await getPrescriptions(userId);
  const updated = existing.filter((p) => p.id !== id);
  await saveSettingJson(`prescriptions:${userId}`, updated);
  return updated;
};

module.exports = {
  getOrderReview,
  submitOrderReview,
  getOrderReviewForAdmin,
  getPrescriptions,
  addPrescription,
  deletePrescription,
};
