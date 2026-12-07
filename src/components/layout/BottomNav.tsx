"use client";

import React from 'react';
import { Bookmark, BookOpen, Home, List, Video, Library } from 'lucide-react';
import { useAppStore, NavTab } from '@/stores/useAppStore';
import { useHadithStore } from '@/stores/useHadithStore';
import { getSectionHref } from '@/lib/routes';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const BottomNav = () => {
  const { mobileTab, activeSurah, setMobileTab, setDesktopTab, setActiveSurah } = useAppStore();
  const { activeCollectionId } = useHadithStore();

  const isHomePage = !activeSurah && !activeCollectionId && mobileTab === 'discover';
  if (isHomePage) return null;

  const tabs: Array<{ id: NavTab; label: string; icon: React.ComponentType<any> }> = [
    { id: 'discover', label: 'Home', icon: Home },
    { id: 'surahs', label: 'Surahs', icon: List },
    { id: 'hadith', label: 'Hadith', icon: BookOpen },
    { id: 'media', label: 'Media', icon: Video },
    { id: 'library', label: 'Library', icon: Library },
    { id: 'bookmarks', label: 'Saved', icon: Bookmark },
  ];

  const handleTabClick = (tabId: NavTab) => {
    setMobileTab(tabId);
    setDesktopTab(tabId);
    setActiveSurah(null);
    useHadithStore.getState().setActiveCollectionId(null);
  };

  return (
    <nav aria-label="Mobile Navigation" className="fixed bottom-0 left-0 right-0 z-[60] md:hidden bg-brand-background/95 backdrop-blur-xl border-t border-stone-200/70 px-3 h-[76px] flex items-center justify-between">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive =
          mobileTab === tab.id || (tab.id === 'surahs' && mobileTab === 'quran-pdfs');

        return (
          <a
            key={tab.id}
            href={getSectionHref(tab.id)}
            onClick={(e) => {
              if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
                e.preventDefault();
                handleTabClick(tab.id);
              }
            }}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'relative flex flex-col items-center gap-1 flex-1 py-2 transition-colors',
              isActive ? 'text-brand-accent' : 'text-stone-400 hover:text-stone-700'
            )}
          >
            <Icon size={20} strokeWidth={isActive ? 2.25 : 1.75} />
            <span className="text-[10px] font-semibold tracking-wide">{tab.label}</span>
            {isActive && (
              <span className="w-4 h-0.5 rounded-full bg-brand-accent mt-0.5" aria-hidden="true" />
            )}
          </a>
        );
      })}
    </nav>
  );
};
