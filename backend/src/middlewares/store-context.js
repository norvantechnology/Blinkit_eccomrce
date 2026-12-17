const storeContext = require('../config/store-context');
const env = require('../config/env');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const storeContextMiddleware = (req, _res, next) => {
  const headerId = req.headers['x-store-id'];
  const queryId = req.query?.storeId;
  const candidate = typeof headerId === 'string' && UUID_RE.test(headerId.trim())
    ? headerId.trim()
    : typeof queryId === 'string' && UUID_RE.test(queryId.trim())
      ? queryId.trim()
      : env.defaultStoreId || null;

  storeContext.runWithStore(candidate, () => next());
};

module.exports = storeContextMiddleware;

