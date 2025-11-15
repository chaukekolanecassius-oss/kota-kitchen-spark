export interface Store {
  id: string;
  name: string;
  menu: string;
  contact: string;
}

export const stores: Record<string, Store> = {
  mavambe: {
    id: 'mavambe',
    name: 'Kota Kings – Mavambe',
    menu: '/menu',
    contact: '/contact'
  },
  blocka: {
    id: 'blocka',
    name: 'Kota Kings – Block A',
    menu: '/menu',
    contact: '/contact'
  },
  town: {
    id: 'town',
    name: 'Kota Kings – Town CBD',
    menu: '/menu',
    contact: '/contact'
  },
  makhuva: {
    id: 'makhuva',
    name: 'Kota Kings – Makhuva',
    menu: '/menu',
    contact: '/contact'
  },
  maniini: {
    id: 'maniini',
    name: 'Kota Kings – Maniini',
    menu: '/menu',
    contact: '/contact'
  },
  tshakhuma: {
    id: 'tshakhuma',
    name: 'Kota Kings – Tshakhuma',
    menu: '/menu',
    contact: '/contact'
  }
};

export const storeOptions = Object.values(stores).map(store => ({
  value: store.id,
  label: store.name
}));

export const getStoreById = (id: string | null | undefined): Store | null => {
  if (!id) return null;
  return stores[id] || null;
};
