const env = require('../../config/env');
const addressesRepository = require('./addresses.repository');
const mapsProvider = require('../../integrations/maps-provider');
const { AppError } = require('../../utils/errors');

const list = (userId) => addressesRepository.findByUserId(userId);

const search = async (query) => {
  if (!query || query.trim().length < 2) {
    throw new AppError('Search query must be at least 2 characters', 400);
  }
  const results = await mapsProvider.searchAddresses(query.trim());
  return results;
};

const reverse = (lat, lng) => mapsProvider.reverseGeocode(Number(lat), Number(lng));

const serviceability = async (lat, lng) => {
  const storeId = env.defaultStoreId;
  if (!storeId) {
    return { serviceable: true, distanceKm: 0, deliveryRadiusKm: 10, etaMinutes: 8 };
  }
  const info = await addressesRepository.checkServiceability(storeId, Number(lat), Number(lng));
  if (!info) {
    return { serviceable: true, distanceKm: 0, deliveryRadiusKm: 10, etaMinutes: 8 };
  }
  const distanceKm = Math.max(0, Number(info.distanceKm) || 0);
  const deliveryRadiusKm = Number(info.deliveryRadiusKm) || 10;
  const serviceable = distanceKm <= deliveryRadiusKm;
  const etaMinutes = Math.min(45, Math.max(8, Math.round(8 + distanceKm * 2.5)));
  return {
    serviceable,
    distanceKm: Number(distanceKm.toFixed(2)),
    deliveryRadiusKm,
    etaMinutes,
  };
};

const create = (userId, data) => addressesRepository.create(userId, data);

const update = async (userId, id, data) => {
  const address = await addressesRepository.update(id, userId, data);
  if (!address) {
    throw new AppError('Address not found', 404);
  }
  return address;
};

const remove = async (userId, id) => {
  const address = await addressesRepository.remove(id, userId);
  if (!address) {
    throw new AppError('Address not found', 404);
  }
  return { message: 'Address deleted successfully' };
};

const setDefault = async (userId, id) => {
  const address = await addressesRepository.setDefault(id, userId);
  if (!address) {
    throw new AppError('Address not found', 404);
  }
  return address;
};

module.exports = { list, search, reverse, serviceability, create, update, remove, setDefault };
