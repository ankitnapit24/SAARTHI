import React from 'react';
import { Outlet } from 'react-router-dom';
import { Header } from './Header';
import { SkipToContent } from '@/components/a11y/SkipToContent';
import { AriaLiveRegion } from '@/components/a11y/AriaLiveRegion';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col font-sans">
      <SkipToContent />
      <Header />
      <AriaLiveRegion />

      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6" tabIndex={-1}>
        <Outlet />
      </main>

      <footer className="bg-neutral-950 border-t border-neutral-800 py-6 px-4 text-center text-sm text-neutral-400">
        <div className="max-w-7xl mx-auto space-y-2">
          <p className="font-semibold text-neutral-300">
            SAARTHI — Assistive AI Platform. Designed with Privacy & Accessibility First.
          </p>
          <p className="text-xs text-neutral-500">
            Safety Notice: SAARTHI is an assistive aid. It does not replace a white cane, guide dog, or personal judgment.
          </p>
        </div>
      </footer>
    </div>
  );
};
