var svgKulce = '<svg class="gold-icon-svg" viewBox="0 0 24 24"><path fill="#ffbd03" d="M2,21L4,15H20L22,21H2M20,13.5L18.5,9H5.5L4,13.5H20M17.1,4H6.9L5.9,7H18.1L17.1,4Z"/></svg>';
var svgPara = '<svg class="gold-icon-svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffbd03"/><circle cx="12" cy="12" r="7" fill="none" stroke="#11141a" stroke-width="2"/></svg>';

var sarrafiyeListesi = [
  { id: 'ons', icon: svgKulce, name: 'ONS ALTIN ($)' },
  { id: 'gram', icon: svgKulce, name: 'GRAM ALTIN' },
  { id: 'ceyrek', icon: svgPara, name: 'ÇEYREK ALTIN' },
  { id: 'yarim', icon: svgPara, name: 'YARIM ALTIN' },
  { id: 'cumhuriyet', icon: svgPara, name: 'CUMHURİYET ALTINI' },
  { id: 'has', icon: svgKulce, name: '24 AYAR HAS ALTIN' },
  { id: 'bilezik', icon: svgKulce, name: '22 AYAR BİLEZİK' }
];

function buildGoldRowsHtml(goldList) {
  var html = '';
  for (var i = 0; i < goldList.length; i++) {
    html +=
      '<div class="price-row">' +
        '<div class="asset-name">' + goldList[i].icon + '<span>' + goldList[i].name + '</span></div>' +
        '<div class="asset-price buy-color" id="gold-b-' + goldList[i].id + '">0.000</div>' +
        '<div class="asset-price sell-color" id="gold-s-' + goldList[i].id + '">0.000</div>' +
      '</div>';
  }
  return html;
}

function updateGoldPrices(data, goldList, doc) {
  if (!data) return false;
  var updated = false;
  for (var j = 0; j < goldList.length; j++) {
    var goldItem = goldList[j];
    var bElement = doc.getElementById('gold-b-' + goldItem.id);
    var sElement = doc.getElementById('gold-s-' + goldItem.id);
    if (bElement && data['buy_' + goldItem.id]) { bElement.innerText = data['buy_' + goldItem.id]; updated = true; }
    if (sElement && data['sell_' + goldItem.id]) { sElement.innerText = data['sell_' + goldItem.id]; updated = true; }
  }
  return updated;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    svgKulce: svgKulce,
    svgPara: svgPara,
    sarrafiyeListesi: sarrafiyeListesi,
    buildGoldRowsHtml: buildGoldRowsHtml,
    updateGoldPrices: updateGoldPrices
  };
}
