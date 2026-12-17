const { AsyncLocalStorage } = require('async_hooks');

const storage = new AsyncLocalStorage();

const runWithStore = (storeId, fn) => storage.run({ storeId: storeId || null }, fn);

const getStoreId = () => storage.getStore()?.storeId || null;

module.exports = { runWithStore, getStoreId };

