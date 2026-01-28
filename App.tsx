
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Category, Occasion, Weather, WardrobeItem, Outfit, Filters } from './types';
import { CATEGORIES, OCCASIONS, WEATHERS, Icons } from './constants';
import { Button } from './components/Button';
import { WardrobeItemCard } from './components/WardrobeItemCard';
import { OutfitSuggestion } from './components/OutfitSuggestion';
import { analyzeClothingImage } from './geminiService';

const LOCAL_STORAGE_KEY = 'quick_outfit_planner_v1';

export default function App() {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [suggestions, setSuggestions] = useState<Outfit[]>([]);
  const [favorites, setFavorites] = useState<Outfit[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [filters, setFilters] = useState<Filters>({ occasion: 'All', weather: 'All' });
  const [activeTab, setActiveTab] = useState<'planner' | 'wardrobe' | 'favorites'>('planner');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Persistence
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setItems(parsed.items || []);
        setFavorites(parsed.favorites || []);
      } catch (e) {
        console.error("Failed to load state", e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ items, favorites }));
  }, [items, favorites]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    // Explicitly cast to File[] to ensure 'file' is recognized as a Blob in the loop
    const files = Array.from(e.target.files || []) as File[];
    if (files.length === 0) return;

    setIsUploading(true);
    const newItems: WardrobeItem[] = [];

    for (const file of files) {
      try {
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });

        const analysis = await analyzeClothingImage(base64);
        
        newItems.push({
          id: Math.random().toString(36).substr(2, 9),
          url: base64,
          ...analysis
        });
      } catch (err) {
        console.error("Error processing file", err);
      }
    }

    setItems(prev => [...prev, ...newItems]);
    setIsUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const deleteItem = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const toggleFavorite = (outfit: Outfit) => {
    setFavorites(prev => {
      const exists = prev.find(f => f.id === outfit.id);
      if (exists) return prev.filter(f => f.id !== outfit.id);
      return [outfit, ...prev];
    });
  };

  const generateOutfits = useCallback(() => {
    if (items.length < 2) return;

    const filteredItems = items.filter(item => {
      const occasionMatch = filters.occasion === 'All' || item.occasions.includes(filters.occasion as Occasion);
      const weatherMatch = filters.weather === 'All' || item.weather.includes(filters.weather as Weather);
      return occasionMatch && weatherMatch;
    });

    const tops = filteredItems.filter(i => i.category === Category.TOP);
    const bottoms = filteredItems.filter(i => i.category === Category.BOTTOM);
    const shoes = filteredItems.filter(i => i.category === Category.SHOES);
    const accessories = filteredItems.filter(i => i.category === Category.ACCESSORY);

    const newOutfits: Outfit[] = [];
    
    for (let i = 0; i < 4; i++) {
      const outfitItems: WardrobeItem[] = [];
      
      const top = tops[Math.floor(Math.random() * tops.length)];
      const bottom = bottoms[Math.floor(Math.random() * bottoms.length)];
      
      if (top && bottom) {
        outfitItems.push(top, bottom);
        
        const shoe = shoes[Math.floor(Math.random() * shoes.length)];
        if (shoe) outfitItems.push(shoe);

        const accessory = accessories[Math.floor(Math.random() * accessories.length)];
        if (accessory && Math.random() > 0.5) outfitItems.push(accessory);

        newOutfits.push({
          id: `outfit-${Date.now()}-${i}`,
          items: outfitItems,
          timestamp: Date.now()
        });
      }
    }
    setSuggestions(newOutfits);
  }, [items, filters]);

  useEffect(() => {
    if (items.length > 0 && activeTab === 'planner') {
      generateOutfits();
    }
  }, [items, filters, activeTab, generateOutfits]);

  return (
    <div className="min-h-screen pb-24">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-indigo-200 shadow-lg">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
              </svg>
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">StyleGen</h1>
              <p className="text-[10px] text-slate-500 font-medium uppercase tracking-wider">AI Outfit Planner</p>
            </div>
          </div>
          <div className="hidden sm:flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200">
            <button 
              onClick={() => setActiveTab('planner')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'planner' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Planner
            </button>
            <button 
              onClick={() => setActiveTab('wardrobe')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'wardrobe' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Wardrobe
            </button>
            <button 
              onClick={() => setActiveTab('favorites')}
              className={`px-4 py-1.5 rounded-md text-sm font-medium transition-all ${activeTab === 'favorites' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Favorites
            </button>
          </div>
          <Button 
            onClick={() => fileInputRef.current?.click()} 
            isLoading={isUploading}
            size="sm"
          >
            <span className="mr-2"><Icons.Upload /></span>
            Add Clothes
          </Button>
          <input 
            type="file" 
            multiple 
            accept=".jpg,.jpeg,.png" 
            ref={fileInputRef} 
            onChange={handleFileUpload} 
            className="hidden" 
          />
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center px-6">
            <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6 text-slate-300">
              <Icons.Upload />
            </div>
            <h2 className="text-2xl font-bold text-slate-800 mb-2">Build Your Digital Closet</h2>
            <p className="text-slate-500 max-w-md mb-8">
              Upload photos of your clothes and let our AI suggest stylish outfit combinations for any occasion.
            </p>
            <Button size="lg" onClick={() => fileInputRef.current?.click()} isLoading={isUploading}>
              Start Uploading
            </Button>
            <div className="mt-8 flex items-center space-x-4 text-xs text-slate-400">
              <span className="flex items-center"><Icons.Check /><span className="ml-1">Automatic Tagging</span></span>
              <span className="flex items-center"><Icons.Check /><span className="ml-1">Weather Optimized</span></span>
              <span className="flex items-center"><Icons.Check /><span className="ml-1">Style Filtering</span></span>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'planner' && (
              <div className="space-y-8">
                {/* Filters */}
                <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Occasion</label>
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={() => setFilters(f => ({ ...f, occasion: 'All' }))}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filters.occasion === 'All' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                          >
                            All
                          </button>
                          {OCCASIONS.map(occ => (
                            <button 
                              key={occ}
                              onClick={() => setFilters(f => ({ ...f, occasion: occ }))}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filters.occasion === occ ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                            >
                              {occ}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Weather</label>
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={() => setFilters(f => ({ ...f, weather: 'All' }))}
                            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filters.weather === 'All' ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                          >
                            All
                          </button>
                          {WEATHERS.map(w => (
                            <button 
                              key={w}
                              onClick={() => setFilters(f => ({ ...f, weather: w }))}
                              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${filters.weather === w ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                            >
                              {w}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Button variant="secondary" onClick={generateOutfits} className="h-fit">
                      <span className="mr-2"><Icons.Refresh /></span>
                      Regenerate
                    </Button>
                  </div>
                </section>

                {/* Suggestions Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {suggestions.length > 0 ? (
                    suggestions.map(outfit => (
                      <OutfitSuggestion 
                        key={outfit.id} 
                        outfit={outfit} 
                        isFavorite={favorites.some(f => f.id === outfit.id)}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))
                  ) : (
                    <div className="col-span-full py-12 text-center">
                      <div className="mx-auto w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                        <Icons.Info />
                      </div>
                      <h3 className="text-lg font-bold text-slate-700">No combinations found</h3>
                      <p className="text-slate-500">Try changing filters or adding more clothes.</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'wardrobe' && (
              <div className="space-y-12">
                {CATEGORIES.map(cat => {
                  const catItems = items.filter(i => i.category === cat);
                  return (
                    <section key={cat} className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-slate-800 flex items-center">
                          {cat}s
                          <span className="ml-2 px-2 py-0.5 bg-slate-100 rounded text-xs text-slate-500">{catItems.length}</span>
                        </h2>
                      </div>
                      {catItems.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                          {catItems.map(item => (
                            <WardrobeItemCard key={item.id} item={item} onDelete={deleteItem} />
                          ))}
                        </div>
                      ) : (
                        <div className="py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-center text-slate-400 text-sm">
                          No {cat.toLowerCase()}s uploaded yet
                        </div>
                      )}
                    </section>
                  );
                })}
              </div>
            )}

            {activeTab === 'favorites' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-bold text-slate-900">Saved Outfits</h2>
                </div>
                {favorites.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {favorites.map(outfit => (
                      <OutfitSuggestion 
                        key={outfit.id} 
                        outfit={outfit} 
                        isFavorite={true}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="py-20 text-center bg-white rounded-3xl border border-slate-200">
                     <div className="mx-auto w-16 h-16 bg-pink-50 rounded-full flex items-center justify-center text-pink-300 mb-4">
                        <Icons.Heart />
                      </div>
                    <h3 className="text-lg font-bold text-slate-800">No favorites yet</h3>
                    <p className="text-slate-500 mb-6">Heart the outfits you love to save them here.</p>
                    <Button variant="outline" onClick={() => setActiveTab('planner')}>Go to Planner</Button>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Mobile Navigation */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-4 py-3 flex justify-around items-center z-50">
        <button 
          onClick={() => setActiveTab('planner')}
          className={`flex flex-col items-center space-y-1 ${activeTab === 'planner' ? 'text-indigo-600' : 'text-slate-400'}`}
        >
          <div className={`p-1 rounded-lg ${activeTab === 'planner' ? 'bg-indigo-50' : ''}`}>
             <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
             </svg>
          </div>
          <span className="text-[10px] font-bold">Planner</span>
        </button>
        <button 
          onClick={() => setActiveTab('wardrobe')}
          className={`flex flex-col items-center space-y-1 ${activeTab === 'wardrobe' ? 'text-indigo-600' : 'text-slate-400'}`}
        >
          <div className={`p-1 rounded-lg ${activeTab === 'wardrobe' ? 'bg-indigo-50' : ''}`}>
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
            </svg>
          </div>
          <span className="text-[10px] font-bold">Closet</span>
        </button>
        <button 
          onClick={() => setActiveTab('favorites')}
          className={`flex flex-col items-center space-y-1 ${activeTab === 'favorites' ? 'text-indigo-600' : 'text-slate-400'}`}
        >
          <div className={`p-1 rounded-lg ${activeTab === 'favorites' ? 'bg-indigo-50' : ''}`}>
            <Icons.Heart filled={activeTab === 'favorites'} />
          </div>
          <span className="text-[10px] font-bold">Saved</span>
        </button>
      </nav>
    </div>
  );
}
