import React, { useState, useEffect, Suspense, lazy } from 'react';
import {
  BookOpen,
  Sparkles,
  Sun,
  Moon,
  User,
  ArrowUpRight,
  Download,
  WifiOff,
  CheckCircle2,
  Smartphone
} from 'lucide-react';
import { CATALOG_COUNTS } from './data/catalogCounts';
import type { KnowledgeSubTab } from './components/KnowledgeBase';

const KnowledgeBase = lazy(() =>
  import('./components/KnowledgeBase').then((m) => ({ default: m.KnowledgeBase }))
);

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const VALID_TABS: KnowledgeSubTab[] = [
  'fuses',
  'atlas',
  'procedures',
  'manual',
  'dtc',
  'specs',
  'glossary',
  'articles',
];

function getTabFromHash(): KnowledgeSubTab {
  const hash = window.location.hash.replace(/^#/, '');
  if (!hash) return 'fuses';
  const params = new URLSearchParams(hash);
  if (params.get('article')) return 'articles';
  const tab = params.get('tab') as KnowledgeSubTab | null;
  if (tab && VALID_TABS.includes(tab)) return tab;
  return 'fuses';
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('cs55_wiki_theme_v2');
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'light';
  });

  const [activeTab, setActiveTab] = useState<KnowledgeSubTab>(() => getTabFromHash());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [offlineStatus, setOfflineStatus] = useState<'idle' | 'caching' | 'ready'>(() =>
    localStorage.getItem('cs55_wiki_offline_ready') === '1' ? 'ready' : 'idle'
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('cs55_wiki_theme_v2', theme);
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => setActiveTab(getTabFromHash());
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => setInstallPrompt(null);

    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    }
  };

  // Pre-cache all async data chunks & schematic diagrams into browser/SW cache for garage use
  const handleCacheForOffline = async () => {
    if (offlineStatus === 'caching') return;
    setOfflineStatus('caching');
    try {
      await Promise.all([
        import('./data/dtcCodesData'),
        import('./data/schemesCatalogData'),
        import('./data/serviceProceduresData'),
        import('./data/manualNavigationData'),
        import('./data/vehicleSpecsData'),
        import('./data/articles'),
        import('./components/ArticleContentRenderer'),
        fetch('./schemes/p01_cabin.jpg').catch(() => null),
        fetch('./schemes/c09_underhood.jpg').catch(() => null),
        fetch('./schemes/c08_battery.jpg').catch(() => null),
      ]);
      localStorage.setItem('cs55_wiki_offline_ready', '1');
      setOfflineStatus('ready');
    } catch {
      setOfflineStatus('idle');
    }
  };

  const handleHeroCardClick = (tab: KnowledgeSubTab) => {
    setActiveTab(tab);
    const el = document.getElementById('knowledge-base-anchor');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const heroStats: {
    tab: KnowledgeSubTab;
    value: string;
    label: string;
    valueClass: string;
  }[] = [
    {
      tab: 'dtc',
      value: CATALOG_COUNTS.dtc.toLocaleString('ru-RU'),
      label: 'Кодов DTC',
      valueClass: 'text-white dark:text-brand-400',
    },
    {
      tab: 'atlas',
      value: String(CATALOG_COUNTS.schemes),
      label: 'Схем WebP',
      valueClass: 'text-emerald-300 dark:text-emerald-400',
    },
    {
      tab: 'procedures',
      value: String(CATALOG_COUNTS.procedures),
      label: 'Калибровок',
      valueClass: 'text-amber-300 dark:text-amber-400',
    },
    {
      tab: 'articles',
      value: String(CATALOG_COUNTS.articles),
      label: 'Статей & DIY',
      valueClass: 'text-rose-300 dark:text-rose-400',
    },
    {
      tab: 'manual',
      value: '1 719',
      label: 'Стр. мануала',
      valueClass: 'text-purple-200 dark:text-purple-400',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-dark-900 text-slate-900 dark:text-slate-100 transition-colors duration-200">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-dark-850/90 backdrop-blur-md border-b border-slate-200 dark:border-dark-750">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-brand-500 to-sky-600 flex items-center justify-center text-white shadow-md shadow-brand-500/20 flex-shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-2 flex-wrap">
                <span className="font-extrabold text-sm sm:text-lg tracking-tight text-slate-900 dark:text-white truncate">
                  Changan CS55 Plus / UNI-S
                </span>
                <span className="inline-flex px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-brand-500/15 to-sky-500/15 text-brand-600 dark:text-brand-400 rounded-md border border-brand-500/25">
                  Wiki v2.2
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 hidden xs:block truncate">
                База знаний, интерактивные схемы, артикулы, DTC и диагностика
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2 flex-shrink-0">
            {/* Offline status indicator */}
            {!isOnline && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                <WifiOff className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Оффлайн</span>
              </span>
            )}

            {/* Offline Garage Cache Button */}
            <button
              type="button"
              onClick={handleCacheForOffline}
              disabled={offlineStatus === 'caching'}
              title="Загрузить все справочники и схемы предохранителей в память для работы в гараже без интернета"
              className={`inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                offlineStatus === 'ready'
                  ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                  : 'bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-750 text-slate-700 dark:text-slate-200 border-slate-200/70 dark:border-dark-700'
              }`}
            >
              {offlineStatus === 'ready' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              ) : (
                <Download className={`w-3.5 h-3.5 text-brand-500 ${offlineStatus === 'caching' ? 'animate-bounce' : ''}`} />
              )}
              <span className="hidden md:inline">
                {offlineStatus === 'caching'
                  ? 'Кэширую...'
                  : offlineStatus === 'ready'
                  ? 'Оффлайн (Гараж)'
                  : 'Для гаража'}
              </span>
            </button>

            {/* PWA Install Button (when browser supports prompt) */}
            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="inline-flex items-center space-x-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold bg-brand-600 hover:bg-brand-700 text-white shadow-sm transition"
                title="Установить как приложение на телефон / ПК"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Установить</span>
              </button>
            )}

            {/* Project Author Attribution Pill */}
            <div
              className="hidden lg:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-dark-800 text-slate-600 dark:text-slate-300 border border-slate-200/70 dark:border-dark-700"
              title="Автор проекта"
            >
              <User className="w-3.5 h-3.5 text-brand-500" />
              <span>Автор проекта: Александр Щеголев (scanek)</span>
            </div>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-dark-750 border border-slate-200/60 dark:border-transparent transition"
              title="Переключить тему оформления"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-slate-700" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Compact Hero Banner with Clickable Stats */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-600 via-brand-700 to-indigo-800 dark:from-slate-900 dark:via-dark-850 dark:to-slate-900 border border-brand-500/30 dark:border-dark-750 text-white p-4 sm:p-5 shadow-lg shadow-brand-500/5 dark:shadow-none">
          <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-white/10 dark:bg-brand-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-xl">
              <div className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full bg-white/15 dark:bg-brand-500/20 border border-white/20 dark:border-brand-500/30 text-white dark:text-brand-300 text-[11px] font-bold backdrop-blur-sm">
                <Sparkles className="w-3 h-3" />
                <span>Официальные сервисные данные Changan CS55 Plus & UNI-S</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight">
                База знаний и сервисный справочник
              </h1>
              <p className="text-xs text-sky-100 dark:text-slate-300 leading-relaxed">
                Интерактивные схемы предохранителей, артикулы подвески и колодок, {CATALOG_COUNTS.dtc.toLocaleString('ru-RU')} кодов DTC, {CATALOG_COUNTS.procedures} калибровок, мануал 1 719 стр. и {CATALOG_COUNTS.articles} практических статей.
              </p>
            </div>

            {/* Interactive clickable KPI cards */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-shrink-0">
              {heroStats.map((stat, idx) => {
                const isSelected = activeTab === stat.tab;
                const colSpanClass = idx === heroStats.length - 1 ? 'col-span-2 sm:col-span-1' : '';
                return (
                  <button
                    key={stat.tab}
                    type="button"
                    onClick={() => handleHeroCardClick(stat.tab)}
                    title={`Перейти в раздел: ${stat.label}`}
                    className={`group relative px-2.5 py-2 rounded-xl backdrop-blur-sm text-center transition-all duration-150 cursor-pointer border ${colSpanClass} ${
                      isSelected
                        ? 'bg-white/25 dark:bg-white/15 border-white/70 dark:border-brand-400/70 ring-2 ring-white/40 dark:ring-brand-400/30 shadow-md -translate-y-0.5'
                        : 'bg-white/10 dark:bg-white/5 border-white/15 dark:border-white/10 hover:bg-white/20 dark:hover:bg-white/10 hover:border-white/40 hover:-translate-y-0.5'
                    }`}
                  >
                    <ArrowUpRight className="w-3 h-3 text-white/50 group-hover:text-white absolute top-1.5 right-1.5 transition-opacity opacity-60 group-hover:opacity-100" />
                    <div className={`text-base sm:text-lg font-black ${stat.valueClass}`}>
                      {stat.value}
                    </div>
                    <div className="text-[10px] text-sky-100 dark:text-slate-300 font-medium">
                      {stat.label}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Anchor for smooth scroll from Hero stat cards */}
        <div id="knowledge-base-anchor" className="scroll-mt-20">
          <Suspense
            fallback={
              <div className="bg-white dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-2xl p-8 text-center text-xs font-bold text-slate-500">
                Загрузка базы знаний...
              </div>
            }
          >
            <KnowledgeBase activeTab={activeTab} onTabChange={setActiveTab} />
          </Suspense>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-dark-750 bg-white dark:bg-dark-850 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-center gap-2 text-slate-700 dark:text-slate-200 font-bold">
            <span>Changan CS55 Plus / UNI-S Community Wiki</span>
            <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-md bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              v2.2 PWA
            </span>
          </div>
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Автор и куратор проекта: <span className="text-brand-600 dark:text-brand-400">Александр Щеголев (scanek)</span>
          </p>
          <p className="max-w-xl mx-auto text-[11px] leading-relaxed text-slate-400 dark:text-slate-500">
            Схемы, каталоги артикулов, технические регламенты и диагностические процедуры собраны из официальных сервисных руководств и опыта сообщества владельцев. Работает оффлайн как PWA-приложение.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default App;
