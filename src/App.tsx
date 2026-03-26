import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bell, 
  LayoutDashboard, 
  Rss, 
  Sparkles, 
  Settings as SettingsIcon, 
  Plus, 
  ArrowLeft, 
  Share2, 
  Send, 
  Bookmark,
  Terminal,
  Globe,
  FileText,
  Link as LinkIcon,
  ChevronDown,
  X,
  Info,
  Zap,
  Shield,
  Clock,
  Languages,
  Save,
  LogIn,
  LogOut,
  Loader2,
  AlertCircle,
  CheckCircle,
  Trash2,
  Search,
  Activity,
  ExternalLink
} from 'lucide-react';
import { 
  auth, 
  db, 
  googleProvider, 
  signInWithPopup, 
  onAuthStateChanged, 
  collection, 
  doc, 
  setDoc, 
  onSnapshot, 
  query, 
  where, 
  orderBy, 
  addDoc, 
  deleteDoc,
  updateDoc,
  User,
  OperationType,
  handleFirestoreError
} from './firebase';
import { Screen, NewsItem, Source, UserSettings } from './types';
import axios from 'axios';
import { GoogleGenAI, Type } from "@google/genai";

// Initialize Gemini AI in the frontend
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

// --- Components ---

const TopAppBar = ({ user, onLogout }: { user: User | null, onLogout: () => void }) => (
  <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-low/80 backdrop-blur-md flex justify-between items-center px-6 py-3 border-b border-outline-variant/10">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-full bg-primary-container flex items-center justify-center overflow-hidden">
        {user?.photoURL ? (
          <img alt="Profile" className="w-full h-full object-cover" src={user.photoURL} referrerPolicy="no-referrer" />
        ) : (
          <div className="w-full h-full bg-primary flex items-center justify-center text-white font-bold">
            {user?.displayName?.[0] || 'U'}
          </div>
        )}
      </div>
      <div>
        <h1 className="text-xl font-bold text-primary tracking-tighter font-headline leading-none">The Curator</h1>
        <p className="text-[9px] font-bold text-on-surface-variant uppercase tracking-widest opacity-60 mt-0.5">Gaucho Digital Intelligence</p>
      </div>
    </div>
    <div className="flex items-center gap-2">
      <button className="p-2 rounded-full hover:bg-surface-container-high transition-colors text-primary">
        <Bell size={24} />
      </button>
      <button onClick={onLogout} className="p-2 rounded-full hover:bg-surface-container-high transition-colors text-on-surface-variant">
        <LogOut size={20} />
      </button>
    </div>
  </header>
);

const BottomNavBar = ({ currentScreen, setScreen }: { currentScreen: Screen, setScreen: (s: Screen) => void }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'sources', label: 'Sources', icon: Rss },
    { id: 'automation', label: 'Automation', icon: Sparkles },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center px-4 pb-6 pt-3 bg-surface-container-lowest/80 backdrop-blur-xl shadow-[0_-10px_40px_rgba(45,42,81,0.04)] rounded-t-3xl border-t border-outline-variant/15">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentScreen === item.id;
        return (
          <button
            key={item.id}
            onClick={() => setScreen(item.id as Screen)}
            className={`flex flex-col items-center justify-center transition-all duration-300 px-5 py-1 rounded-full ${
              isActive 
                ? 'text-primary bg-secondary-container' 
                : 'text-on-surface-variant opacity-70 hover:opacity-100'
            }`}
          >
            <Icon size={24} fill={isActive ? 'currentColor' : 'none'} />
            <span className="text-[11px] font-semibold uppercase tracking-wider mt-0.5">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
};

// --- Screens ---

const DashboardScreen = ({ news, onArticleClick, onNotifyDiscord, onDeleteNews, onClearAll, showConfirm, setShowConfirm }: { news: NewsItem[], onArticleClick: (a: NewsItem) => void, onNotifyDiscord: (a: NewsItem) => void, onDeleteNews: (id: string) => void, onClearAll: () => void, showConfirm: boolean, setShowConfirm: (v: boolean) => void }) => {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  const filteredNews = news.filter(n => {
    const matchesSearch = n.title.toLowerCase().includes(search.toLowerCase()) || 
                         (n.aiInsight && n.aiInsight.toLowerCase().includes(search.toLowerCase()));
    if (filter === 'all') return matchesSearch;
    if (filter === 'high') return n.isHighImpact && matchesSearch;
    return matchesSearch;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-7xl mx-auto px-6 pt-24 pb-32"
    >
      <header className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary-container rounded-2xl flex items-center justify-center text-primary shadow-lg">
              <Sparkles size={24} fill="currentColor" />
            </div>
            <h1 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface">Intelligence Feed</h1>
          </div>
          <p className="text-on-surface-variant font-medium text-lg">Curated insights for Gaucho Digital strategic growth.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <div className="relative group">
            <input 
              type="text" 
              placeholder="Search insights..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-12 pl-12 pr-6 bg-surface-container-low border-0 rounded-2xl text-on-surface font-medium placeholder:text-outline focus:ring-2 focus:ring-primary transition-all outline-none w-64"
            />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors" size={20} />
          </div>
          <div className="flex bg-surface-container-low p-1.5 rounded-2xl border border-outline-variant/20">
            <button 
              onClick={() => setFilter('all')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${filter === 'all' ? 'bg-primary text-on-primary shadow-lg shadow-primary/20' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
            >
              All Signals
            </button>
            <button 
              onClick={() => setFilter('high')}
              className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${filter === 'high' ? 'bg-secondary text-on-secondary shadow-lg shadow-secondary/20' : 'text-on-surface-variant hover:bg-surface-container-high'}`}
            >
              High Impact
            </button>
          </div>
          {news.length > 0 && (
            <button 
              onClick={() => setShowConfirm(true)}
              className="h-12 px-6 bg-error-container text-on-error-container rounded-2xl font-bold flex items-center gap-2 hover:bg-error hover:text-white transition-all shadow-lg shadow-error/10"
            >
              <Trash2 size={20} />
              Clear All
            </button>
          )}
        </div>
      </header>

      <AnimatePresence>
        {showConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowConfirm(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative bg-surface-container-highest rounded-[32px] p-8 max-w-md w-full shadow-2xl border border-outline-variant/20"
            >
              <div className="w-16 h-16 bg-error/10 rounded-2xl flex items-center justify-center text-error mb-6">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-2xl font-bold text-on-surface mb-2">¿Borrar todo?</h3>
              <p className="text-on-surface-variant mb-8 leading-relaxed">Esta acción eliminará permanentemente todas las noticias analizadas. No podrás deshacer este cambio.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setShowConfirm(false)}
                  className="flex-1 h-14 rounded-2xl font-bold text-on-surface hover:bg-surface-container-high transition-all"
                >
                  Cancelar
                </button>
                <button 
                  onClick={() => { onClearAll(); }}
                  className="flex-1 h-14 bg-error text-white rounded-2xl font-bold shadow-lg shadow-error/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                >
                  Sí, borrar todo
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {filteredNews.length === 0 ? (
        <div className="py-32 text-center space-y-6 bg-surface-container-lowest rounded-[40px] border-2 border-dashed border-outline-variant/30">
          <div className="w-24 h-24 bg-surface-container-low rounded-full flex items-center justify-center text-outline mx-auto">
            <Activity size={48} />
          </div>
          <div className="space-y-2">
            <h3 className="text-2xl font-bold text-on-surface">No insights found yet</h3>
            <p className="text-on-surface-variant max-w-sm mx-auto">Add sources or adjust your filters to start populating your intelligence feed.</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {filteredNews.map((item) => {
            return (
              <article 
                key={item.id}
                onClick={() => onArticleClick(item)}
                className="group relative overflow-hidden rounded-xl bg-surface-container-lowest border-l-4 border-tertiary shadow-[0_10px_20px_rgba(45,42,81,0.04)] cursor-pointer hover:shadow-xl transition-all duration-300 flex flex-col h-full p-4"
              >
                <div className="flex items-center justify-between mb-3 gap-2">
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="flex gap-1 shrink-0">
                      {item.isLive && (
                        <span className="bg-tertiary-container text-on-tertiary-container text-[8px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1">
                          <span className="w-1 h-1 rounded-full bg-on-tertiary-container animate-pulse"></span>
                          LIVE
                        </span>
                      )}
                      {item.isHighImpact && (
                        <span className="bg-secondary-container text-on-secondary-container text-[8px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">High Impact</span>
                      )}
                    </div>
                    <div className="h-3 w-px bg-outline-variant/30 shrink-0"></div>
                    <div className="text-[9px] font-bold text-on-surface-variant uppercase truncate opacity-50">
                      {item.source}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex items-center gap-0.5 text-tertiary font-bold text-[11px]">
                      <Sparkles size={10} fill="currentColor" />
                      {item.relevance}%
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); onDeleteNews(item.id); }}
                      className="p-1 text-outline hover:text-error transition-all"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col justify-between flex-grow">
                  <div>
                    <h2 className="text-[14px] font-bold leading-snug mb-2 text-on-background group-hover:text-primary transition-colors line-clamp-2">{item.title}</h2>
                    <div className="space-y-3">
                      <p className="text-on-surface-variant text-[11.5px] leading-relaxed line-clamp-5">{item.description}</p>
                      <div className="p-2 bg-surface-container-low rounded-lg border-l-2 border-primary/30">
                        <p className="text-[9px] font-bold text-primary uppercase mb-0.5">AI Summary</p>
                        <p className="text-[10px] text-on-surface leading-relaxed line-clamp-2 italic">
                          {item.aiInsight ? item.aiInsight.substring(0, 120) + '...' : 'Analizando implicancias estratégicas...'}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    {item.isRead ? (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onNotifyDiscord(item); }}
                        className="flex items-center gap-1.5 bg-[#5865F2] hover:bg-[#4752C4] text-white px-4 py-1.5 rounded-full font-bold text-xs transition-all active:scale-95 shadow-lg shadow-[#5865F2]/20"
                      >
                        <Send size={14} />
                        Discord
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 text-on-surface-variant text-[10px] font-medium">
                        <Clock size={12} />
                        Pendiente de lectura
                      </div>
                    )}
                    <button className="p-1.5 text-on-surface-variant hover:text-primary transition-colors">
                      <Bookmark size={18} />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="mt-12 flex justify-center">
        <button className="bg-surface-container-high text-primary px-8 py-3 rounded-full font-bold flex items-center gap-2 hover:bg-primary-container hover:text-on-primary-container transition-all">
          <ChevronDown size={20} />
          Load More Insights
        </button>
      </div>
    </motion.div>
  );
};

const SourcesScreen = ({ sources, onAddSource, onToggleSource, onSyncSource, onDeleteSource, isAnalyzing, error, setError }: { sources: Source[], onAddSource: (name: string, url: string) => void, onToggleSource: (id: string, active: boolean) => void, onSyncSource: (source: Source) => void, onDeleteSource: (id: string) => void, isAnalyzing: boolean, error: string | null, setError: (v: string | null) => void }) => {
  const [newUrl, setNewUrl] = useState('');
  const [newName, setNewName] = useState('');

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="max-w-4xl mx-auto px-6 pt-24 pb-32"
    >
      <section className="mb-12">
        <div className="mb-6">
          <h2 className="text-3xl font-extrabold font-headline tracking-tight text-on-surface mb-2">Sources Management</h2>
          <p className="text-on-surface-variant text-sm font-medium">Add and manage the signals that power your curation engine.</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-error-container text-on-error-container rounded-2xl border border-error/20 flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
            <AlertCircle size={20} className="shrink-0" />
            <p className="text-sm font-bold">{error}</p>
          </div>
        )}

        <div className="bg-surface-container-low rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row gap-4 items-end shadow-[0_20px_40px_rgba(45,42,81,0.04)]">
          <div className="w-full flex-grow space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-3 ml-1">Source Name</label>
              <input 
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full h-14 bg-surface-container-lowest border-0 rounded-2xl px-6 text-on-surface font-medium placeholder:text-outline focus:ring-2 focus:ring-tertiary transition-all outline-none" 
                placeholder="e.g. TechCrunch" 
                type="text"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-3 ml-1">Add URL (RSS or Blog)</label>
              <div className="relative group">
                <input 
                  value={newUrl}
                  onChange={(e) => {
                    setNewUrl(e.target.value);
                    if (error) setError(null);
                  }}
                  className="w-full h-14 bg-surface-container-lowest border-0 rounded-2xl px-6 text-on-surface font-medium placeholder:text-outline focus:ring-2 focus:ring-tertiary transition-all outline-none" 
                  placeholder="https://news.example.com/feed or https://blog.google" 
                  type="text"
                />
                <div className="absolute inset-y-0 right-4 flex items-center">
                  <LinkIcon size={20} className="text-tertiary opacity-50" />
                </div>
              </div>
            </div>
          </div>
          <button 
            onClick={() => { onAddSource(newName, newUrl); setNewUrl(''); setNewName(''); }}
            disabled={isAnalyzing}
            className="h-14 px-8 bg-gradient-to-tr from-primary to-primary-dim text-on-primary font-bold rounded-2xl flex items-center gap-2 hover:scale-[0.98] active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
          >
            {isAnalyzing ? <Loader2 className="animate-spin" /> : <Plus size={20} />}
            <span>Add Source</span>
          </button>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-bold font-headline tracking-tight text-on-surface">Active Sources</h3>
          <div className="flex items-center gap-2 px-3 py-1 bg-tertiary-container/30 rounded-full border border-tertiary/10">
            <span className="w-2 h-2 bg-tertiary rounded-full animate-pulse"></span>
            <span className="text-[10px] font-bold text-tertiary uppercase tracking-wider">Live Processing</span>
          </div>
        </div>

        <div className="grid gap-4">
          {sources.map((source) => (
            <div key={source.id} className={`group bg-surface-container-lowest hover:bg-surface-container-low p-5 rounded-3xl flex items-center justify-between transition-all duration-300 relative overflow-hidden ${!source.isActive ? 'opacity-80 grayscale-[0.5]' : ''}`}>
              {source.isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-tertiary"></div>}
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 bg-surface-container rounded-2xl flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                  <Terminal size={28} />
                </div>
                <div>
                  <h4 className="font-bold text-on-surface text-lg">{source.name}</h4>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs font-semibold text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md">
                      {source.isActive ? `Active` : 'Paused'}
                    </span>
                    <span className="text-[10px] text-outline">•</span>
                    <span className={`text-xs font-medium ${source.isActive ? 'text-tertiary' : 'text-on-surface-variant'}`}>
                      {source.url}
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-6">
                <button 
                  onClick={() => onSyncSource(source)}
                  disabled={isAnalyzing || !source.isActive}
                  className="p-3 rounded-xl bg-surface-container hover:bg-tertiary/10 text-on-surface-variant hover:text-tertiary transition-all disabled:opacity-30"
                  title="Sync Now"
                >
                  <Clock size={20} />
                </button>
                <button 
                  onClick={() => onDeleteSource(source.id)}
                  className="p-3 rounded-xl bg-surface-container hover:bg-error/10 text-on-surface-variant hover:text-error transition-all"
                  title="Delete Source"
                >
                  <Trash2 size={20} />
                </button>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input type="checkbox" checked={source.isActive} className="sr-only peer" onChange={() => onToggleSource(source.id, !source.isActive)} />
                  <div className="w-12 h-6 bg-outline-variant/30 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[4px] after:start-[4px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-tertiary"></div>
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
};

const AutomationScreen = ({ settings, onSaveSettings }: { settings: UserSettings | null, onSaveSettings: (s: UserSettings) => void }) => {
  const [webhook, setWebhook] = useState(settings?.discordWebhook || '');
  const [minRel, setMinRel] = useState(settings?.minRelevance || 75);
  const [keywords, setKeywords] = useState<string[]>(settings?.keywords || []);
  const [newKeyword, setNewKeyword] = useState('');
  const [agencyContext, setAgencyContext] = useState(settings?.agencyContext || '');

  const addKeyword = () => {
    if (newKeyword && !keywords.includes(newKeyword)) {
      setKeywords([...keywords, newKeyword]);
      setNewKeyword('');
    }
  };

  const removeKeyword = (k: string) => {
    setKeywords(keywords.filter(kw => kw !== k));
  };

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      className="pt-24 px-6 max-w-4xl mx-auto pb-40"
    >
      <section className="mb-10">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-semibold mb-4 tracking-wide uppercase">
          <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
          Automation Engine
        </span>
        <h2 className="text-4xl font-headline font-extrabold tracking-tight text-on-surface mb-2">Configure Intelligence</h2>
        <p className="text-on-surface-variant max-w-xl">Fine-tune how your curated content flows into your workspaces using AI-powered relevance filtering and secure webhooks.</p>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        <div className="md:col-span-12 lg:col-span-7 bg-surface-container-lowest rounded-xl p-8 border-l-4 border-tertiary relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <SettingsIcon size={96} />
          </div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-primary/10 rounded-xl text-primary">
                <LinkIcon size={24} />
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg text-on-surface">Discord Webhook</h3>
                <p className="text-sm text-on-surface-variant">Push curated insights directly to channels</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant ml-1">Discord Webhook URL</label>
                <input 
                  value={webhook}
                  onChange={(e) => setWebhook(e.target.value)}
                  className="w-full bg-surface-container-low border-0 focus:ring-2 focus:ring-tertiary rounded-xl px-4 py-3 text-on-surface placeholder:text-outline transition-all" 
                  placeholder="https://discord.com/api/webhooks/..." 
                  type="text"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-12 lg:col-span-5 bg-surface-container-low rounded-xl p-8 flex flex-col justify-between">
          <div>
            <h4 className="font-headline font-bold text-on-surface mb-1">Active Flow</h4>
            <p className="text-sm text-on-surface-variant mb-6">Your curator is currently processing sources.</p>
          </div>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-xs font-bold uppercase text-on-surface-variant">Daily Capacity</span>
              <span className="text-2xl font-headline font-extrabold text-primary">84%</span>
            </div>
            <div className="w-full h-2 bg-surface-container-highest rounded-full overflow-hidden">
              <div className="h-full bg-tertiary w-[84%] rounded-full"></div>
            </div>
          </div>
        </div>

        <div className="md:col-span-12 bg-surface-container-lowest rounded-xl p-8 border-l-4 border-primary">
          <div className="flex items-center gap-3 mb-8">
            <div className="p-3 bg-tertiary/10 rounded-xl text-tertiary">
              <Sparkles size={24} />
            </div>
            <div>
              <h3 className="font-headline font-bold text-lg text-on-surface">AI Filtering Criteria</h3>
              <p className="text-sm text-on-surface-variant">Define keywords and entities to prioritize</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-4">
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant ml-1">Target Keywords</label>
              <div className="min-h-[120px] p-4 bg-surface-container-low rounded-xl focus-within:ring-2 focus-within:ring-primary transition-all">
                <div className="flex flex-wrap gap-2 mb-3">
                  {keywords.map(tag => (
                    <span key={tag} className="px-3 py-1 bg-secondary-container text-on-secondary-container rounded-full text-xs font-medium flex items-center gap-1">
                      {tag}
                      <X size={14} className="cursor-pointer" onClick={() => removeKeyword(tag)} />
                    </span>
                  ))}
                </div>
                <input 
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addKeyword()}
                  className="bg-transparent border-0 focus:ring-0 p-0 text-sm w-full outline-none" 
                  placeholder="Add more..." 
                  type="text"
                />
              </div>
            </div>
            <div className="space-y-6">
              <div className="flex justify-between items-center px-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">Minimum Relevance Score</label>
                <span className="text-xl font-headline font-bold text-primary">{minRel}</span>
              </div>
              <div className="relative pt-2">
                <input 
                  value={minRel}
                  onChange={(e) => setMinRel(parseInt(e.target.value))}
                  className="w-full h-2 bg-surface-container-high rounded-lg appearance-none cursor-pointer accent-primary" 
                  max="100" 
                  min="0" 
                  type="range" 
                />
              </div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-xl p-8 border-l-4 border-primary mt-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-3 bg-tertiary/10 rounded-xl text-tertiary">
                <Terminal size={24} />
              </div>
              <div>
                <h3 className="font-headline font-bold text-lg text-on-surface">Agency Context</h3>
                <p className="text-sm text-on-surface-variant">Describe your agency so the AI can interpret news strategically</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant ml-1">Context / Value Proposition</label>
                <textarea 
                  value={agencyContext}
                  onChange={(e) => setAgencyContext(e.target.value)}
                  className="w-full bg-surface-container-low border-0 focus:ring-2 focus:ring-primary rounded-xl px-4 py-3 text-on-surface placeholder:text-outline transition-all min-h-[160px] text-sm leading-relaxed" 
                  placeholder="Describe your agency, focus areas, and how you want news interpreted..." 
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="fixed bottom-28 left-0 w-full flex justify-center px-6 pointer-events-none">
        <button 
          onClick={() => onSaveSettings({ discordWebhook: webhook, minRelevance: minRel, keywords, agencyContext, authorUid: settings?.authorUid || '' })}
          className="pointer-events-auto bg-primary text-white font-bold px-10 py-4 rounded-full shadow-2xl flex items-center gap-3 active:scale-95 transition-all"
        >
          Save All Changes
          <Save size={20} />
        </button>
      </div>
    </motion.div>
  );
};

const DetailScreen = ({ article, onBack, onDelete, onNotifyDiscord }: { article: NewsItem, onBack: () => void, onDelete: (id: string) => void, onNotifyDiscord: (item: NewsItem) => void }) => {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 40 }}
      className="bg-background min-h-screen"
    >
      <header className="bg-surface-container-low sticky top-0 z-50 flex justify-between items-center w-full px-6 py-3 transition-all">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="flex items-center justify-center w-10 h-10 rounded-full hover:bg-surface-container-high transition-colors active:scale-95">
            <ArrowLeft size={24} className="text-on-surface" />
          </button>
          <h1 className="text-xl font-headline font-bold text-primary tracking-tighter">The Curator</h1>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => { onDelete(article.id); onBack(); }}
            className="p-2 rounded-full hover:bg-error/10 text-on-surface-variant hover:text-error transition-colors active:scale-95"
            title="Borrar noticia"
          >
            <Trash2 size={24} />
          </button>
          <button className="p-2 rounded-full hover:bg-surface-container-high transition-colors active:scale-95">
            <Share2 size={24} className="text-on-surface" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-8 pb-40">
        <div className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <span className="bg-secondary-container text-on-secondary-container px-3 py-1 rounded-full text-xs font-semibold tracking-wide uppercase">Technology</span>
            <span className="text-on-surface-variant text-sm font-medium">8 min read</span>
            <span className="text-on-surface-variant text-sm">•</span>
            <span className="text-on-surface-variant text-sm">{new Date(article.createdAt).toLocaleDateString()}</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-headline font-extrabold text-on-surface tracking-tight leading-[1.1] mb-8">
            {article.title}
          </h2>
          <div className="relative w-full aspect-[21/9] rounded-xl overflow-hidden mb-10 shadow-2xl">
            <img 
              alt={article.title} 
              className="w-full h-full object-cover" 
              src={article.image || `https://picsum.photos/seed/${article.id}/1200/600`}
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-on-surface/40 to-transparent"></div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-12">
          <div className="md:col-span-8 space-y-6">
            <p className="text-xl text-on-surface leading-relaxed font-medium">
              {article.description}
            </p>
            <div className="space-y-4 text-on-surface-variant leading-loose text-lg">
              <p>{article.aiInsight}</p>
              <blockquote className="border-l-4 border-primary pl-6 py-2 my-8 italic text-on-surface text-xl font-headline">
                "{article.keyTakeaway}"
              </blockquote>
              <p>{article.strategicFit}</p>
              
              {article.link && (
                <div className="pt-12">
                  <a 
                    href={article.link} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-3 bg-primary text-on-primary px-8 py-4 rounded-2xl font-bold shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
                  >
                    <ExternalLink size={20} />
                    Leer noticia completa
                  </a>
                </div>
              )}
            </div>
          </div>

          <aside className="md:col-span-4 space-y-6">
            <div className="bg-surface-container-lowest p-6 rounded-xl automation-glow shadow-[0_20px_40px_rgba(45,42,81,0.06)] border border-outline-variant/15">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles size={20} className="text-tertiary" fill="currentColor" />
                <h3 className="font-headline font-bold text-on-surface text-lg">AI Insight</h3>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed mb-4 font-medium">
                Relevance Score: <span className="text-primary font-bold">{article.relevance}%</span>
              </p>
              <div className="space-y-3">
                <div className="bg-surface-container-low p-3 rounded-lg text-xs">
                  <span className="font-bold text-on-surface block mb-1">Key Takeaway</span>
                  {article.keyTakeaway}
                </div>
                <div className="bg-surface-container-low p-3 rounded-lg text-xs">
                  <span className="font-bold text-on-surface block mb-1">Strategic Fit</span>
                  {article.strategicFit}
                </div>
              </div>
            </div>

            <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/10">
              <h4 className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-4">Source Intelligence</h4>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary-container flex items-center justify-center">
                  <Terminal size={20} className="text-on-primary-container" />
                </div>
                <div>
                  <p className="text-sm font-bold text-on-surface leading-none">{article.source}</p>
                  <p className="text-xs text-on-surface-variant">Verified Technical Source</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <div className="fixed bottom-0 left-0 w-full z-40 px-6 pb-8 pt-4 bg-gradient-to-t from-background via-background/95 to-transparent">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-4">
          <button 
            onClick={() => onNotifyDiscord(article)}
            className="w-full md:flex-1 bg-gradient-to-r from-primary to-primary-dim text-on-primary py-4 px-8 rounded-full font-headline font-bold text-lg shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-3"
          >
            <Send size={24} fill="currentColor" />
            Send to Discord Now
          </button>
          <button className="w-full md:w-auto bg-surface-container-lowest text-on-surface-variant px-8 py-4 rounded-full font-semibold border border-outline-variant/20 hover:bg-surface-container-high transition-colors flex items-center justify-center gap-2">
            <Bookmark size={24} />
            Save to Read Later
          </button>
        </div>
      </div>
    </motion.div>
  );
};

// --- Main App ---

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [screen, setScreen] = useState<Screen>('dashboard');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setUser(u);
      setIsAuthReady(true);
    });
  }, []);

  useEffect(() => {
    if (!user) return;

    // Listen for News
    const qNews = query(collection(db, 'news'), where('authorUid', '==', user.uid), orderBy('createdAt', 'desc'));
    const unsubNews = onSnapshot(qNews, (snap) => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as NewsItem)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'news'));

    // Listen for Sources
    const qSources = query(collection(db, 'sources'), where('authorUid', '==', user.uid));
    const unsubSources = onSnapshot(qSources, (snap) => {
      setSources(snap.docs.map(d => ({ id: d.id, ...d.data() } as Source)));
    }, (err) => handleFirestoreError(err, OperationType.LIST, 'sources'));

    // Listen for Settings
    const unsubSettings = onSnapshot(doc(db, 'settings', user.uid), (snap) => {
      if (snap.exists()) {
        setSettings(snap.data() as UserSettings);
      } else {
        // Initialize settings with Gaucho Digital context
        const initialSettings: UserSettings = { 
          minRelevance: 75, 
          keywords: ['Meta Ads', 'Google Ads', 'TikTok Ads', 'AI Marketing', 'E-commerce', 'ROAS', 'CPA', 'CRO'], 
          agencyContext: `Gaucho Digital is a performance marketing agency focused on concrete business results: leads, sales, and measurable growth.
          We act as a strategic partner integrated into the client's team.
          Focus areas:
          1. Digital Advertising & Platforms (Meta Ads, Google Ads, TikTok Ads).
          2. AI applied to marketing (creatives, automation, agents, workflows).
          3. E-commerce, conversion, and user behavior (CRO, UX, funnels).
          4. Real cases and benchmarks.
          Strategic approach: Don't just share news; interpret them and relate them to business impact (e.g., how to lower CPA or improve ROAS).`,
          authorUid: user.uid 
        };
        setDoc(doc(db, 'settings', user.uid), initialSettings);
      }
    }, (err) => handleFirestoreError(err, OperationType.GET, `settings/${user.uid}`));

    return () => {
      unsubNews();
      unsubSources();
      unsubSettings();
    };
  }, [user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login Error:", error);
    }
  };

  const handleLogout = () => auth.signOut();

  const analyzeSource = async (url: string) => {
    if (!user) return [];
    console.log(`[AnalyzeSource] Fetching URL: ${url}`);
    
    // 1. Fetch raw source content from backend
    let fetchResponse;
    try {
      fetchResponse = await axios.post('/api/fetch-source', { url });
    } catch (err: any) {
      console.error("[AnalyzeSource] Fetch Error:", err);
      const backendError = err.response?.data?.error;
      const backendDetails = err.response?.data?.details;
      const rawData = err.response?.data;
      
      let msg = backendError || err.message || "Error al conectar con el servidor";
      if (backendDetails) msg += `: ${backendDetails}`;
      if (!backendError && rawData) {
        msg += ` (Respuesta: ${typeof rawData === 'object' ? JSON.stringify(rawData) : rawData})`;
      }
      throw new Error(`Error de red: ${msg}`);
    }

    const { type, sourceTitle, items: rssItems, content } = fetchResponse.data;
    
    let itemsToAnalyze = [];
    
    if (type === 'rss') {
      itemsToAnalyze = rssItems;
    } else {
      // For HTML, use Gemini to extract articles
      const extractionPrompt = `
        Analiza el siguiente contenido del sitio web ${url} para la agencia de performance marketing "Gaucho Digital".
        
        TAREA:
        1. Determina si esta página es una "LIST" (lista de entradas de blog/artículos) o un "SINGLE_ARTICLE" (un solo artículo).
        2. Si es una "LIST", extrae los títulos y enlaces de las últimas 5-8 entradas de blog que sean sobre marketing digital, pauta publicitaria (Meta/Google Ads), analítica de datos, estrategia de negocios, INTELIGENCIA ARTIFICIAL o tecnología aplicada al crecimiento empresarial. 
           - IMPORTANTE: Los enlaces están en formato [texto](enlace). Extrae el enlace exacto que acompaña al título.
        3. Si es un "SINGLE_ARTICLE", extrae el título y un resumen sustancial del contenido en español.
        
        REGLAS CRÍTICAS:
        - NO inventes contenido. Si no hay artículos relevantes, devuelve una lista vacía.
        - Incluye noticias sobre IA si tienen potencial de uso en marketing o automatización.
        - Asegúrate de que los enlaces sean ABSOLUTOS (incluyendo https://...). Si el enlace es relativo (ej: /blog/post), concaténalo con la base: ${url}.
        - Ignora menús, pies de página, avisos legales o contenido técnico que NO tenga aplicación comercial o creativa.
        
        CONTENIDO DEL SITIO WEB (Los enlaces están marcados como [texto](url)):
        ${content}
        
        Devuelve un objeto JSON con:
        {
          "type": "LIST" | "SINGLE_ARTICLE",
          "articles": [{"title": "...", "link": "..."}] // Solo si es LIST
          "article": {"title": "...", "contentSnippet": "..."} // Solo si es SINGLE_ARTICLE
        }
        
        IMPORTANTE: Los títulos y resúmenes deben estar en ESPAÑOL.
      `;

      let extractionResponse;
      try {
        extractionResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: extractionPrompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                type: { type: Type.STRING, enum: ["LIST", "SINGLE_ARTICLE"] },
                articles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      title: { type: Type.STRING },
                      link: { type: Type.STRING },
                    },
                    required: ["title", "link"],
                  }
                },
                article: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    contentSnippet: { type: Type.STRING },
                  },
                  required: ["title", "contentSnippet"],
                }
              },
              required: ["type"],
            },
          },
        });
      } catch (aiErr: any) {
        console.error("[AnalyzeSource] AI Extraction Error:", aiErr);
        throw new Error(`Error de IA (Extracción): ${aiErr.message || "Fallo al procesar el contenido con IA"}`);
      }

      const result = JSON.parse(extractionResponse.text || "{}");
      
      if (result.type === "LIST") {
        itemsToAnalyze = (result.articles || []).map((a: any) => {
          let absoluteLink = a.link;
          if (absoluteLink && !absoluteLink.startsWith('http')) {
            const baseUrl = new URL(url).origin;
            absoluteLink = absoluteLink.startsWith('/') 
              ? `${baseUrl}${absoluteLink}` 
              : `${url.endsWith('/') ? url : url + '/'}${absoluteLink}`;
          }
          return { ...a, link: absoluteLink };
        });
      } else if (result.type === "SINGLE_ARTICLE" && result.article) {
        itemsToAnalyze = [{
          title: result.article.title,
          link: url,
          contentSnippet: result.article.contentSnippet
        }];
      }
    }

    const analyzedItems = [];
    const minRel = settings?.minRelevance || 75;
    const keywords = settings?.keywords || [];
    const agencyCtx = settings?.agencyContext || "Gaucho Digital es una agencia de marketing estratégico enfocada en el crecimiento de sus clientes a través de la innovación y el análisis de datos.";

    // 2. Analyze each item with Gemini
    for (const item of itemsToAnalyze) {
      try {
        const prompt = `
          Eres un Analista Estratégico Senior para la agencia de marketing "Gaucho Digital".
          
          CONTEXTO DE LA AGENCIA:
          ${agencyCtx}
          
          ENFOQUE OBJETIVO:
          ${keywords.length > 0 ? `Céntrate específicamente en estas palabras clave: ${keywords.join(", ")}` : "Analiza basándote en el Contexto de la Agencia proporcionado anteriormente. Identifica cambios relevantes en la industria, actualizaciones de plataformas o oportunidades estratégicas que se alineen con los objetivos de Gaucho Digital."}
          
          ARTÍCULO A ANALIZAR:
          Título: ${item.title || "Sin título"}
          Resumen del contenido: ${item.contentSnippet || ""}
          Enlace: ${item.link || ""}
          
          TAREA:
          1. Calcula la RELEVANCIA (0-100) basándote en cuánto impacta esta noticia al sector de performance marketing o al negocio de una agencia digital. 
             - NOTA: Los avances en IA (modelos, herramientas, automatización) son MUY RELEVANTES.
             - Sé estricto con noticias de política o tecnología de consumo general sin aplicación comercial clara.
          2. Proporciona un AI INSIGHT (Perspectiva de IA): Realiza un análisis estratégico de la noticia. Explica las implicaciones técnicas o de negocio (ej: impacto en CPA, ROAS, automatización, privacidad). 
             - IMPORTANTE: NO menciones a "Gaucho Digital" en el texto. Habla de la industria o de "la agencia" en general. Céntrate en los DATOS de la nota.
          3. KEY TAKEAWAY (Conclusión clave): Una frase objetiva con lo más importante que un profesional debe saber.
          4. STRATEGIC FIT (Ajuste estratégico): Explica brevemente por qué esta noticia es relevante para los servicios de marketing digital y IA.
          5. IS HIGH IMPACT (Es de alto impacto): ¿Es un cambio estructural en la industria?
          
          REGLA DE ORO: NO INVENTES información que no esté en la nota. No asumas procesos internos de la agencia.
          IMPORTANTE: Todas las respuestas deben estar en ESPAÑOL.
          Devuelve un objeto JSON.
        `;

        const aiResponse = await ai.models.generateContent({
          model: "gemini-3-flash-preview",
          contents: prompt,
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                relevance: { type: Type.INTEGER },
                aiInsight: { type: Type.STRING },
                keyTakeaway: { type: Type.STRING },
                strategicFit: { type: Type.STRING },
                isHighImpact: { type: Type.BOOLEAN },
              },
              required: ["relevance", "aiInsight", "keyTakeaway", "strategicFit", "isHighImpact"],
            },
          },
        });

        const analysis = JSON.parse(aiResponse.text || "{}");
        
        if (analysis.relevance >= minRel) {
          analyzedItems.push({
            ...item,
            ...analysis,
            source: sourceTitle,
            createdAt: new Date().toISOString(),
          });
        }
      } catch (itemError) {
        console.error("Error analyzing individual item:", itemError);
      }
    }

    return analyzedItems;
  };

  const handleAddSource = async (name: string, url: string) => {
    if (!user || !name || !url) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      // 1. Add source to Firestore
      await addDoc(collection(db, 'sources'), {
        name,
        url,
        isActive: true,
        authorUid: user.uid,
        createdAt: new Date().toISOString()
      });

      // 2. Trigger analysis
      const analyzedItems = await analyzeSource(url);

      // 3. Save analyzed items (avoiding duplicates)
      const existingNewsLinks = news.map(n => n.link);
      for (const item of analyzedItems) {
        if (item.link && existingNewsLinks.includes(item.link)) {
          console.log(`[AddSource] Skipping duplicate: ${item.title}`);
          continue;
        }
        await addDoc(collection(db, 'news'), {
          ...item,
          authorUid: user.uid,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      console.error("Add Source Error:", err);
      const backendError = err.response?.data?.error;
      const backendDetails = err.response?.data?.details;
      const rawData = err.response?.data;
      
      let msg = backendError || err.message || "Error al agregar la fuente";
      if (backendDetails) msg += `: ${backendDetails}`;
      if (!backendError && rawData) {
        msg += ` (Respuesta: ${typeof rawData === 'object' ? JSON.stringify(rawData) : rawData})`;
      }
      setError(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSyncSource = async (source: Source) => {
    if (!user) return;
    setIsAnalyzing(true);
    setError(null);
    try {
      const analyzedItems = await analyzeSource(source.url);

      if (analyzedItems.length === 0) {
        setError("No relevant news found in this source based on your context.");
      }

      const existingNewsLinks = news.map(n => n.link);
      for (const item of analyzedItems) {
        if (item.link && existingNewsLinks.includes(item.link)) {
          console.log(`[SyncSource] Skipping duplicate: ${item.title}`);
          continue;
        }
        await addDoc(collection(db, 'news'), {
          ...item,
          authorUid: user.uid,
          createdAt: new Date().toISOString()
        });
      }
    } catch (err: any) {
      console.error("Sync Source Error:", err);
      const backendError = err.response?.data?.error;
      const backendDetails = err.response?.data?.details;
      const rawData = err.response?.data;
      const displayUrl = source.url.length > 30 ? source.url.substring(0, 30) + '...' : source.url;
      
      let msg = backendError || err.message || "Error desconocido";
      if (backendDetails) msg += `: ${backendDetails}`;
      if (!backendError && rawData) {
        msg += ` (Respuesta: ${typeof rawData === 'object' ? JSON.stringify(rawData) : rawData})`;
      }
      
      setError(`${msg} (URL: ${displayUrl})`);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleToggleSource = async (id: string, active: boolean) => {
    try {
      await updateDoc(doc(db, 'sources', id), { isActive: active });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `sources/${id}`);
    }
  };

  const handleDeleteSource = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'sources', id));
      setToast({ message: "Fuente eliminada correctamente.", type: 'success' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `sources/${id}`);
    }
  };

  const handleSaveSettings = async (s: UserSettings) => {
    if (!user) return;
    try {
      await setDoc(doc(db, 'settings', user.uid), { ...s, authorUid: user.uid });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `settings/${user.uid}`);
    }
  };

  const handleDeleteNews = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'news', id));
      setToast({ message: "Noticia eliminada correctamente.", type: 'success' });
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `news/${id}`);
    }
  };

  const handleClearAllNews = async () => {
    setIsAnalyzing(true);
    try {
      const newsToDelete = [...news];
      // Use batches for better performance and reliability
      const batchSize = 500;
      for (let i = 0; i < newsToDelete.length; i += batchSize) {
        // Since we can't easily use writeBatch with the current firebase.ts setup without importing more
        // we'll stick to individual deletes but handle them more robustly
        const chunk = newsToDelete.slice(i, i + batchSize);
        await Promise.all(chunk.map(item => deleteDoc(doc(db, 'news', item.id))));
      }
      setToast({ message: "Todas las noticias han sido eliminadas.", type: 'success' });
    } catch (error) {
      console.error("Clear All Error:", error);
      setToast({ message: "Error al borrar las noticias.", type: 'error' });
    } finally {
      setIsAnalyzing(false);
      setShowClearConfirm(false);
    }
  };

  const handleNotifyDiscord = async (article: NewsItem) => {
    if (!settings?.discordWebhook) {
      setToast({ message: "Please configure a Discord Webhook in Automation settings first.", type: 'error' });
      return;
    }
    try {
      await axios.post('/api/notify-discord', {
        webhookUrl: settings.discordWebhook,
        article
      });
      setToast({ message: "Notification sent to Discord!", type: 'success' });
    } catch (error) {
      console.error("Discord Error:", error);
      setToast({ message: "Failed to send notification.", type: 'error' });
    }
  };

  const handleArticleClick = async (article: NewsItem) => {
    const updatedArticle = { ...article, isRead: true };
    setSelectedArticle(updatedArticle);
    setScreen('detail');
    if (!article.isRead) {
      try {
        await updateDoc(doc(db, 'news', article.id), { isRead: true });
      } catch (error) {
        console.error("Error marking as read:", error);
      }
    }
  };

  if (!isAuthReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="animate-spin text-primary" size={48} />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6">
        <div className="max-w-md w-full text-center space-y-8">
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-primary-container rounded-3xl flex items-center justify-center text-primary shadow-xl">
              <Sparkles size={48} fill="currentColor" />
            </div>
          </div>
          <div className="space-y-2">
            <h1 className="text-4xl font-headline font-extrabold tracking-tight">The Curator</h1>
            <p className="text-on-surface-variant">Your AI-powered news intelligence feed.</p>
          </div>
          <button 
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-3 bg-primary text-on-primary py-4 rounded-2xl font-bold text-lg shadow-xl shadow-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
          >
            <LogIn size={24} />
            Sign in with Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-on-background selection:bg-primary-container selection:text-on-primary-container">
      {toast && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-4 duration-300 ${
          toast.type === 'success' ? 'bg-primary text-white' : 'bg-error text-white'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          <span className="font-medium text-sm">{toast.message}</span>
        </div>
      )}

      {screen !== 'detail' && <TopAppBar user={user} onLogout={handleLogout} />}
      
      <main>
        <AnimatePresence mode="wait">
          {screen === 'dashboard' && (
            <DashboardScreen 
              key="dashboard" 
              news={news} 
              onArticleClick={handleArticleClick} 
              onNotifyDiscord={handleNotifyDiscord}
              onDeleteNews={handleDeleteNews}
              onClearAll={handleClearAllNews}
              showConfirm={showClearConfirm}
              setShowConfirm={setShowClearConfirm}
            />
          )}
          {screen === 'sources' && (
            <SourcesScreen 
              key="sources" 
              sources={sources} 
              onAddSource={handleAddSource} 
              onToggleSource={handleToggleSource}
              onSyncSource={handleSyncSource}
              onDeleteSource={handleDeleteSource}
              isAnalyzing={isAnalyzing}
              error={error}
              setError={setError}
            />
          )}
          {screen === 'automation' && (
            <AutomationScreen 
              key="automation" 
              settings={settings} 
              onSaveSettings={handleSaveSettings} 
            />
          )}
          {screen === 'detail' && selectedArticle && (
            <DetailScreen 
              key="detail" 
              article={selectedArticle} 
              onBack={() => setScreen('dashboard')} 
              onDelete={handleDeleteNews}
              onNotifyDiscord={handleNotifyDiscord}
            />
          )}
        </AnimatePresence>
      </main>

      {screen !== 'detail' && (
        <BottomNavBar currentScreen={screen} setScreen={setScreen} />
      )}
    </div>
  );
}
