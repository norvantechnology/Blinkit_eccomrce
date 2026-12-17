const searchService = require('./search.service');
const { success } = require('../../utils/response');

const search = async (req, res, next) => {
  try {
    const userId = req.user?.id || null;
    return success(res, await searchService.search(req.query.q, req.query, userId));
  } catch (err) { next(err); }
};
const suggestions = async (req, res, next) => {
  try { return success(res, { suggestions: await searchService.suggestions(req.query.q) }); }
  catch (err) { next(err); }
};
const recent = async (req, res, next) => {
  try { return success(res, { recent: await searchService.recent(req.user.id) }); }
  catch (err) { next(err); }
};
const clearRecent = async (req, res, next) => {
  try { return success(res, await searchService.clearRecent(req.user.id)); }
  catch (err) { next(err); }
};
const popular = async (_req, res, next) => {
  try { return success(res, { popular: await searchService.popular() }); }
  catch (err) { next(err); }
};
const voiceStub = async (req, res, next) => {
  try {
    const q = req.body?.q || req.body?.transcript;
    if (!q) return res.status(501).json({ success: false, message: 'Voice search not configured - send { q } text for now' });
    return success(res, await searchService.search(q, req.query, req.user?.id || null));
  } catch (err) { next(err); }
};
const imageStub = async (_req, res) => {
  return res.status(501).json({ success: false, message: 'Image search not configured yet - use text search' });
};
module.exports = { search, suggestions, recent, clearRecent, popular, voiceStub, imageStub };
