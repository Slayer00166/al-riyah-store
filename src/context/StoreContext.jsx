import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api.js';
import { cartKey, hasTrackedStock, isSoldOut } from '../lib/format.js';

const CART_KEY = 'al_riyah_cart_v1';
const StoreContext = createContext(null);

function readStoredCart() {
  try {
    const raw = JSON.parse(window.localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw
      .map((entry) => ({
        productId: Number(entry?.productId),
        size: String(entry?.size || ''),
        quantity: Number(entry?.quantity),
      }))
      .filter(
        (entry) =>
          Number.isInteger(entry.productId) &&
          entry.productId > 0 &&
          entry.size &&
          Number.isInteger(entry.quantity) &&
          entry.quantity >= 1 &&
          entry.quantity <= 20,
      );
  } catch {
    return [];
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [productsReady, setProductsReady] = useState(false);
  const [cart, setCart] = useState(readStoredCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const [studio, setStudio] = useState({ ready: false, authenticated: false });
  const toastTimer = useRef(null);

  const showToast = useCallback((message, tone = 'success') => {
    window.clearTimeout(toastTimer.current);
    setToast({ message, tone, id: Date.now() });
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const dismissToast = useCallback(() => {
    window.clearTimeout(toastTimer.current);
    setToast(null);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const refreshProducts = useCallback(async ({ quiet = false } = {}) => {
    if (!quiet) setProductsLoading(true);
    try {
      const data = await api.listProducts();
      setProducts(Array.isArray(data?.products) ? data.products : []);
      setProductsError('');
      setProductsReady(true);
    } catch (error) {
      setProductsError(error.message || 'We could not load the collection.');
    } finally {
      setProductsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProducts();
  }, [refreshProducts]);

  useEffect(() => {
    let active = true;
    api
      .studioSession()
      .then((data) => {
        if (active) setStudio({ ready: true, authenticated: Boolean(data?.authenticated) });
      })
      .catch(() => {
        if (active) setStudio({ ready: true, authenticated: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const studioLogin = useCallback(async (id, password) => {
    const data = await api.studioLogin(id, password);
    setStudio({ ready: true, authenticated: Boolean(data?.authenticated) });
    return data;
  }, []);

  const studioLogout = useCallback(async () => {
    await api.studioLogout();
    setStudio({ ready: true, authenticated: false });
  }, []);

  const studioExpired = useCallback(() => {
    setStudio({ ready: true, authenticated: false });
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
    } catch {
      // Storage may be unavailable in private browsing; the bag still works in memory.
    }
  }, [cart]);

  useEffect(() => {
    if (!productsReady || productsLoading) return;
    const byId = new Map(products.map((product) => [product.id, product]));
    setCart((current) => {
      const next = current.filter((entry) => {
        const product = byId.get(entry.productId);
        return Boolean(product) && !isSoldOut(product) && product.sizes.includes(entry.size);
      });
      return next.length === current.length ? current : next;
    });
  }, [products, productsReady, productsLoading]);

  const addToCart = useCallback(
    (product, size, quantity = 1, { openCart = false } = {}) => {
      if (!product || isSoldOut(product)) return;
      const chosenSize = size && product.sizes.includes(size) ? size : product.sizes[0];
      const limit =
        product.stock_status === 'in_stock' && hasTrackedStock(product)
          ? Math.min(20, Number(product.stock_quantity))
          : 20;
      if (limit < 1) return;
      const key = cartKey(product.id, chosenSize);
      setCart((current) => {
        const existing = current.find((entry) => cartKey(entry.productId, entry.size) === key);
        if (existing) {
          return current.map((entry) =>
            cartKey(entry.productId, entry.size) === key
              ? { ...entry, quantity: Math.min(limit, entry.quantity + quantity) }
              : entry,
          );
        }
        return [
          ...current,
          { productId: product.id, size: chosenSize, quantity: Math.min(limit, Math.max(1, quantity)) },
        ];
      });
      showToast(`${product.name} added to your bag`);
      if (openCart) setCartOpen(true);
    },
    [showToast],
  );

  const updateQuantity = useCallback((productId, size, quantity) => {
    const key = cartKey(productId, size);
    setCart((current) =>
      current.map((entry) =>
        cartKey(entry.productId, entry.size) === key
          ? { ...entry, quantity: Math.min(20, Math.max(1, quantity)) }
          : entry,
      ),
    );
  }, []);

  const removeFromCart = useCallback((productId, size) => {
    const key = cartKey(productId, size);
    setCart((current) => current.filter((entry) => cartKey(entry.productId, entry.size) !== key));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartItems = useMemo(() => {
    const byId = new Map(products.map((product) => [product.id, product]));
    return cart
      .map((entry) => {
        const product = byId.get(entry.productId);
        if (!product) return null;
        return {
          key: cartKey(entry.productId, entry.size),
          product,
          size: entry.size,
          quantity: entry.quantity,
          lineTotal: product.price * entry.quantity,
        };
      })
      .filter(Boolean);
  }, [cart, products]);

  const cartCount = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);
  const cartSubtotal = useMemo(() => cartItems.reduce((sum, item) => sum + item.lineTotal, 0), [cartItems]);

  const value = useMemo(
    () => ({
      products,
      productsLoading,
      productsError,
      refreshProducts,
      cart,
      cartItems,
      cartCount,
      cartSubtotal,
      cartOpen,
      setCartOpen,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toast,
      showToast,
      dismissToast,
      studioReady: studio.ready,
      studioAuthed: studio.authenticated,
      studioLogin,
      studioLogout,
      studioExpired,
    }),
    [
      products,
      productsLoading,
      productsError,
      refreshProducts,
      cart,
      cartItems,
      cartCount,
      cartSubtotal,
      cartOpen,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toast,
      showToast,
      dismissToast,
      studio,
      studioLogin,
      studioLogout,
      studioExpired,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) throw new Error('useStore must be used inside StoreProvider.');
  return context;
}
