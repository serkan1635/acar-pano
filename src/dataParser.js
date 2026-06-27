function parseKurlarData(jsonString) {
  try {
    var data = JSON.parse(jsonString);
    return data;
  } catch (e) {
    return null;
  }
}

function extractBuyPrice(data, assetId) {
  if (!data) return null;
  var key = 'buy_' + assetId;
  return data[key] || null;
}

function extractSellPrice(data, assetId) {
  if (!data) return null;
  var key = 'sell_' + assetId;
  return data[key] || null;
}

function getAllAssetIds(data) {
  if (!data) return [];
  var ids = [];
  var keys = Object.keys(data);
  for (var i = 0; i < keys.length; i++) {
    var parts = keys[i].split('_');
    if (parts.length >= 2) {
      var assetId = parts.slice(1).join('_');
      if (ids.indexOf(assetId) === -1) {
        ids.push(assetId);
      }
    }
  }
  return ids;
}

function validatePriceData(data, requiredIds) {
  if (!data) return { valid: false, missing: requiredIds.slice() };
  var missing = [];
  for (var i = 0; i < requiredIds.length; i++) {
    if (!data['buy_' + requiredIds[i]] || !data['sell_' + requiredIds[i]]) {
      missing.push(requiredIds[i]);
    }
  }
  return { valid: missing.length === 0, missing: missing };
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseKurlarData: parseKurlarData,
    extractBuyPrice: extractBuyPrice,
    extractSellPrice: extractSellPrice,
    getAllAssetIds: getAllAssetIds,
    validatePriceData: validatePriceData
  };
}
