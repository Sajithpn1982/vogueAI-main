import React, { useState, useEffect, useMemo } from 'react';
import {
  ShoppingBag, Search, Sparkles, TrendingUp, BarChart2,
  LogOut, ArrowDown, Settings, Trash2, ArrowRight
} from 'lucide-react';
import Sidebar from './Sidebar';
import FashionCard from './FashionCard';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useUser } from '../context/UserContext';

const API_BASE =
  'https://api-fashion-ai.blacksky-cb6688f2.southindia.azurecontainerapps.io';

const PAGE_SIZE = 6;

export default function Dashboard({
  wishlist,
  onAddToWishlist,
  onRemoveFromWishlist,
  onReset
}) {
  const { logout, userProfile, threadId, setThreadId } = useUser();
  const navigate = useNavigate();

  /* ---------------- UI STATE ---------------- */
  const [activeTab, setActiveTab] = useState('personal');
  const [menuOpen, setMenuOpen] = useState(false);
  const [showWardrobe, setShowWardrobe] = useState(false);

  /* ---------------- SEARCH STATE ---------------- */
  const [searchQuery, setSearchQuery] = useState('');
  const [searchMode, setSearchMode] = useState('text');
  const [uploadedFile, setUploadedFile] = useState(null);
  const [page, setPage] = useState(1);

  /* ---------------- FILTERS ---------------- */
  const INITIAL_FILTERS = {
    mood: 'Mellow',
    occasion: 'Business Brunch',
    palette: 'High Contrast',
    fabricWeight: 'Breathable'
  };
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  /* ---------------- DATA STATE ---------------- */
  const [recs, setRecs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Curating your feed...');
  const [hasMore, setHasMore] = useState(true);

  /* ---------------- PLACEHOLDER ANIMATION ---------------- */
  const placeholders = [
    'Manifest your drip',
    'Where vision meets wardrobe',
    'Fit check, but make it real',
    'Outfit intelligence, activated',
    'Fashion, but smarter'
  ];
  const [placeholderIndex, setPlaceholderIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setPlaceholderIndex(i => (i + 1) % placeholders.length),
      3000
    );
    return () => clearInterval(id);
  }, []);

  /* ---------------- HELPERS ---------------- */

  const token = useMemo(
    () => localStorage.getItem('vogueAI_token'),
    []
  );

  const serializedFilters = useMemo(
    () => JSON.stringify(filters),
    [filters]
  );

  const buildQuery = () => {
    let query = searchQuery.trim();
    if (!query) return '';

    const extras = [];

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== INITIAL_FILTERS[key]) {
        extras.push(`${key}: ${value}`);
      }
    });

    if (extras.length) {
      query += '. ' + extras.join('. ');
    }

    return query;
  };

  /* ---------------- IMAGE SEARCH ---------------- */

  const handleImageUpload = file => {
    setUploadedFile(file);
    setSearchMode('image');
    setPage(1);
    setRecs([]);
    setHasMore(true);
  };

  /* ---------------- CORE EFFECT ---------------- */

  useEffect(() => {
    if (!token) return;
    if (searchMode !== 'text') return;
    if (!searchQuery.trim()) {
      setRecs([]);
      return;
    }

    const controller = new AbortController();
    const signal = controller.signal;

    const fetchRecs = async () => {
      setIsLoading(true);
      setLoadingMessage(page === 1 ? 'Curating your feed...' : 'Loading more items...');

      try {
        const params = new URLSearchParams({
          k: PAGE_SIZE,
          page,
          query: buildQuery()
        });

        const url = `${API_BASE}/fashion/recommend/text?${params.toString()}`;

        console.log('🔥 API CALL:', url);

        const res = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            accept: 'application/json',
            'x-thread-id': threadId || ''
          },
          signal
        });

        if (!res.ok) throw new Error(res.statusText);

        const data = await res.json();

        if (data.thread_id && data.thread_id !== threadId) {
          setThreadId(data.thread_id);
        }

        const items = Array.isArray(data) ? data : data.results || [];

        setRecs(prev =>
          page === 1
            ? mapItems(items)
            : [...prev, ...mapItems(items)]
        );

        setHasMore(items.length === PAGE_SIZE);
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('❌ Fetch failed:', err);
        }
      } finally {
        setIsLoading(false);
      }
    };

    const debounce = setTimeout(fetchRecs, 400);

    return () => {
      clearTimeout(debounce);
      controller.abort();
    };
  }, [
    searchQuery,
    page,
    searchMode,
    serializedFilters,
    threadId,
    token
  ]);

  /* ---------------- MAPPERS ---------------- */

  const mapItems = items =>
    items.map(item => ({
      name:
        item.style ||
        item.primary_category ||
        'Fashion Item',
      price: item.price
        ? `₹${item.price.toLocaleString()}`
        : '₹4,500',
      match: item.similarity
        ? `${Math.round(item.similarity * 100)}%`
        : 'N/A',
      img:
        item.image_url ||
        'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=400',
      reason: item.description || 'Matched via AI'
    }));

  const handleLoadMore = () => setPage(p => p + 1);

  /* ---------------- UI ---------------- */

  return (
    <div className="flex bg-gray-50 min-h-screen">
      <Sidebar
        filters={filters}
        setFilters={setFilters}
        onReset={onReset}
        onImageUpload={handleImageUpload}
      />

      <main className="flex-1 ml-80 p-12">
        {/* SEARCH */}
        <div className="relative mb-12">
          <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            value={searchQuery}
            onChange={e => {
              setSearchQuery(e.target.value);
              setPage(1);
              setRecs([]);
              setHasMore(true);
            }}
            className="w-full pl-16 pr-16 py-4 rounded-full bg-gray-900 text-white"
          />
        </div>

        {isLoading && (
          <div className="flex items-center text-gray-500">
            <Sparkles className="animate-spin mr-2" />
            {loadingMessage}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-8">
          {recs.map((item, i) => (
            <FashionCard key={i} item={item} onSave={onAddToWishlist} />
          ))}
        </div>

        {!isLoading && hasMore && searchQuery && (
          <div className="flex justify-center mt-6">
            <button
              onClick={handleLoadMore}
              className="px-6 py-3 bg-white border rounded-full"
            >
              View More <ArrowDown size={16} />
            </button>
          </div>
        )}
      </main>
    </div>
  );
}
