import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { fetchCatalogData } from '../lib/catalog.ts';
import { DEFAULT_BUSINESS_SETTINGS } from '../lib/pricing.ts';
import type { BusinessSettings, Category, Flavor, Product } from '../types/index.ts';

interface StoreContextValue {
  products: Product[];
  categories: Category[];
  flavors: Flavor[];
  settings: BusinessSettings;
  source: 'supabase' | 'preview';
  loading: boolean;
  refreshCatalog: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [flavors, setFlavors] = useState<Flavor[]>([]);
  const [settings, setSettings] = useState<BusinessSettings>(DEFAULT_BUSINESS_SETTINGS);
  const [source, setSource] = useState<'supabase' | 'preview'>('preview');
  const [loading, setLoading] = useState(true);

  const refreshCatalog = useCallback(async () => {
    setLoading(true);
    const data = await fetchCatalogData();
    setProducts(data.products);
    setCategories(data.categories);
    setFlavors(data.flavors);
    setSettings(data.settings);
    setSource(data.source);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  return (
    <StoreContext.Provider
      value={{
        products,
        categories,
        flavors,
        settings,
        source,
        loading,
        refreshCatalog,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
