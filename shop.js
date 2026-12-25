export const SHOP_CATALOG = [
  // 1. Рулоны туалетной бумаги
  {
    id: 'paper_white', category: 'paper', price: 0,
    name: { ru: 'Классика 2 слоя', en: 'Classic 2-Ply' },
    colors: { roll: '#f1f5f9', sheet: '#ffffff', dash: '#94a3b8' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="12" y="14" width="32" height="24" rx="5" fill="#fff" stroke="#000" stroke-width="3"/><ellipse cx="44" cy="26" rx="5" ry="12" fill="#e2e8f0" stroke="#000" stroke-width="3"/><path d="M14 38 L14 52 L42 52 L42 38" fill="#fff" stroke="#000" stroke-width="3"/></svg>`
  },
  {
    id: 'paper_gold', category: 'paper', price: 3,
    name: { ru: 'Золотой слиток', en: 'Gold Bullion' },
    colors: { roll: '#f59e0b', sheet: '#fef08a', dash: '#d97706' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="12" y="14" width="32" height="24" rx="5" fill="#facc15" stroke="#000" stroke-width="3"/><ellipse cx="44" cy="26" rx="5" ry="12" fill="#eab308" stroke="#000" stroke-width="3"/><path d="M14 38 L14 52 L42 52 L42 38" fill="#fef08a" stroke="#000" stroke-width="3"/></svg>`
  },
  {
    id: 'paper_cyber', category: 'paper', price: 6,
    name: { ru: 'Киберпанк Неон', en: 'Cyberpunk Neon' },
    colors: { roll: '#0f172a', sheet: '#1e1b4b', dash: '#38bdf8' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="12" y="14" width="32" height="24" rx="5" fill="#1e1b4b" stroke="#38bdf8" stroke-width="3"/><ellipse cx="44" cy="26" rx="5" ry="12" fill="#0f172a" stroke="#f43f5e" stroke-width="3"/><path d="M14 38 L14 52 L42 52 L42 38" fill="#1e1b4b" stroke="#38bdf8" stroke-width="3"/></svg>`
  },

  // 2. Штаны на полу
  {
    id: 'pants_jeans', category: 'pants', price: 0,
    name: { ru: 'Синие джинсы', en: 'Blue Jeans' },
    colors: { main: '#1e40af', cuff: '#2563eb', stripe: '#93c5fd' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="10" y="18" width="40" height="16" rx="7" fill="#1e40af" stroke="#000" stroke-width="3"/><rect x="12" y="30" width="36" height="14" rx="6" fill="#2563eb" stroke="#000" stroke-width="3"/></svg>`
  },
  {
    id: 'pants_adidas', category: 'pants', price: 3,
    name: { ru: 'Чёрные треники', en: 'Track Pants' },
    colors: { main: '#0f172a', cuff: '#1e293b', stripe: '#ffffff' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="10" y="18" width="40" height="16" rx="7" fill="#0f172a" stroke="#000" stroke-width="3"/><rect x="12" y="30" width="36" height="14" rx="6" fill="#1e293b" stroke="#000" stroke-width="3"/><line x1="16" y1="26" x2="44" y2="26" stroke="#fff" stroke-width="2.5"/></svg>`
  },
  {
    id: 'pants_duck', category: 'pants', price: 6,
    name: { ru: 'Шорты с утками', en: 'Ducky Shorts' },
    colors: { main: '#ec4899', cuff: '#f472b6', stripe: '#facc15' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="10" y="18" width="40" height="16" rx="7" fill="#ec4899" stroke="#000" stroke-width="3"/><rect x="12" y="30" width="36" height="14" rx="6" fill="#f472b6" stroke="#000" stroke-width="3"/><circle cx="30" cy="27" r="4" fill="#facc15"/></svg>`
  },

  // 3. Чехлы смартфона
  {
    id: 'phone_dark', category: 'phone', price: 0,
    name: { ru: 'Чёрный карбон', en: 'Carbon Black' },
    colors: { body: '#0f172a', screen: '#1e293b' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="18" y="8" width="24" height="44" rx="6" fill="#0f172a" stroke="#000" stroke-width="3"/><rect x="21" y="13" width="18" height="34" fill="#334155"/></svg>`
  },
  {
    id: 'phone_gold', category: 'phone', price: 3,
    name: { ru: 'Золотой VIP', en: 'Gold VIP' },
    colors: { body: '#eab308', screen: '#422006' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="18" y="8" width="24" height="44" rx="6" fill="#facc15" stroke="#000" stroke-width="3"/><rect x="21" y="13" width="18" height="34" fill="#422006"/></svg>`
  },
  {
    id: 'phone_neon', category: 'phone', price: 6,
    name: { ru: 'Хакерский неон', en: 'Hacker Neon' },
    colors: { body: '#06b6d4', screen: '#090d16' },
    previewSvg: `<svg viewBox="0 0 60 60" width="46" height="46"><rect x="18" y="8" width="24" height="44" rx="6" fill="#06b6d4" stroke="#000" stroke-width="3"/><rect x="21" y="13" width="18" height="34" fill="#090d16"/></svg>`
  }
];
export class ShopManager {
  constructor() {
    this.owned = JSON.parse(localStorage.getItem('tbb_owned') || '["paper_white","pants_jeans","phone_dark"]');
    this.equipped = JSON.parse(localStorage.getItem('tbb_equipped') || '{"paper":"paper_white","pants":"pants_jeans","phone":"phone_dark"}');
    this.spentStars = parseInt(localStorage.getItem('tbb_spent') || '0', 10);
  }

  getAvailableStars(savedStarsObj) {
    const totalEarned = Object.values(savedStarsObj).reduce((acc, v) => acc + (v || 0), 0);
    return Math.max(0, totalEarned - this.spentStars);
  }

  getEquippedSkins() {
    const find = (id) => SHOP_CATALOG.find(item => item.id === id) || SHOP_CATALOG[0];
    return {
      paper: find(this.equipped.paper),
      pants: find(this.equipped.pants),
      phone: find(this.equipped.phone)
    };
  }

  renderShop(containerEl, balanceEl, lang, savedStarsObj, onUpdateCallback) {
    const balance = this.getAvailableStars(savedStarsObj);
    balanceEl.textContent = `${balance} ⭐`;
    containerEl.innerHTML = '';

    SHOP_CATALOG.forEach(item => {
      const isOwned = this.owned.includes(item.id);
      const isEquipped = this.equipped[item.category] === item.id;

      const card = document.createElement('div');
      card.className = 'shop-item-card' + (isEquipped ? ' equipped' : '');

      let btnText = lang === 'ru' ? 'НАДЕТЬ' : 'EQUIP';
      let btnClass = 'shop-action-btn equip';
      if (isEquipped) {
        btnText = lang === 'ru' ? 'НАДЕТО' : 'EQUIPPED';
        btnClass = 'shop-action-btn active';
      } else if (!isOwned) {
        btnText = `${item.price} ⭐`;
        btnClass = balance >= item.price ? 'shop-action-btn buy' : 'shop-action-btn locked';
      }

      card.innerHTML = `
        <div class="shop-preview">${item.previewSvg}</div>
        <div class="shop-info">
          <div class="shop-name">${item.name[lang]}</div>
          <button type="button" class="${btnClass}">${btnText}</button>
        </div>
      `;

      card.querySelector('button').addEventListener('click', () => {
        if (isOwned) {
          this.equipped[item.category] = item.id;
          localStorage.setItem('tbb_equipped', JSON.stringify(this.equipped));
          this.renderShop(containerEl, balanceEl, lang, savedStarsObj, onUpdateCallback);
          if (onUpdateCallback) onUpdateCallback();
        } else if (balance >= item.price) {
          this.spentStars += item.price;
          this.owned.push(item.id);
          this.equipped[item.category] = item.id;
          localStorage.setItem('tbb_spent', String(this.spentStars));
          localStorage.setItem('tbb_owned', JSON.stringify(this.owned));
          localStorage.setItem('tbb_equipped', JSON.stringify(this.equipped));
          this.renderShop(containerEl, balanceEl, lang, savedStarsObj, onUpdateCallback);
          if (onUpdateCallback) onUpdateCallback();
        }
      });

      containerEl.appendChild(card);
    });
  }
}

