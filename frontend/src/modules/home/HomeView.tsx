import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, MessageSquare, Ear, ShieldCheck, Accessibility, Cpu } from 'lucide-react';
import { Card } from '@/components/ui/Card';

export const HomeView: React.FC = () => {
  return (
    <div className="space-y-8 py-4">
      {/* Hero Section */}
      <section className="text-center space-y-4 max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-black text-yellow-400 tracking-tight">
          Welcome to SAARTHI
        </h1>
        <p className="text-xl md:text-2xl text-neutral-300 leading-relaxed">
          Your intelligent assistive companion. Accessible, private, and designed for real-world independence.
        </p>
      </section>

      {/* Module Selector Grid */}
      <section aria-labelledby="modules-heading" className="space-y-4">
        <h2 id="modules-heading" className="text-2xl font-bold text-white border-b border-neutral-800 pb-2">
          Select an Assistance Module
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* SEE Module Card */}
          <Link
            to="/see"
            className="group block focus-visible:ring-4 focus-visible:ring-yellow-400 rounded-2xl outline-none"
            aria-label="SEE: Visual Assistance for Blind and Low-Vision Users"
          >
            <div className="bg-neutral-900 border-2 border-yellow-400/60 group-hover:border-yellow-400 rounded-2xl p-6 transition-all duration-200 group-hover:-translate-y-1 shadow-lg h-full flex flex-col justify-between">
              <div>
                <div className="w-16 h-16 bg-yellow-400/20 text-yellow-400 rounded-2xl flex items-center justify-center mb-6 border border-yellow-400/40">
                  <Eye className="w-9 h-9" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-bold text-yellow-400 mb-2">SEE</h3>
                <p className="text-neutral-300 leading-relaxed">
                  Visual assistance for blind and low-vision users. Camera-based perception, document reading, and spatial awareness.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between text-yellow-400 font-bold">
                <span>Open SEE</span>
                <span className="text-xl" aria-hidden="true">→</span>
              </div>
            </div>
          </Link>

          {/* EXPRESS Module Card */}
          <Link
            to="/express"
            className="group block focus-visible:ring-4 focus-visible:ring-yellow-400 rounded-2xl outline-none"
            aria-label="EXPRESS: Communication Assistance for Non-Verbal Users"
          >
            <div className="bg-neutral-900 border-2 border-blue-500/60 group-hover:border-blue-400 rounded-2xl p-6 transition-all duration-200 group-hover:-translate-y-1 shadow-lg h-full flex flex-col justify-between">
              <div>
                <div className="w-16 h-16 bg-blue-500/20 text-blue-400 rounded-2xl flex items-center justify-center mb-6 border border-blue-500/40">
                  <MessageSquare className="w-9 h-9" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-bold text-blue-400 mb-2">EXPRESS</h3>
                <p className="text-neutral-300 leading-relaxed">
                  Augmentative and Alternative Communication (AAC) board for non-verbal individuals with speech synthesis.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between text-blue-400 font-bold">
                <span>Open EXPRESS</span>
                <span className="text-xl" aria-hidden="true">→</span>
              </div>
            </div>
          </Link>

          {/* SPEAK Module Card */}
          <Link
            to="/speak"
            className="group block focus-visible:ring-4 focus-visible:ring-yellow-400 rounded-2xl outline-none"
            aria-label="SPEAK: Hearing Assistance for Deaf and Hard of Hearing Users"
          >
            <div className="bg-neutral-900 border-2 border-emerald-500/60 group-hover:border-emerald-400 rounded-2xl p-6 transition-all duration-200 group-hover:-translate-y-1 shadow-lg h-full flex flex-col justify-between">
              <div>
                <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-2xl flex items-center justify-center mb-6 border border-emerald-500/40">
                  <Ear className="w-9 h-9" aria-hidden="true" />
                </div>
                <h3 className="text-2xl font-bold text-emerald-400 mb-2">SPEAK</h3>
                <p className="text-neutral-300 leading-relaxed">
                  Hearing assistance providing live speech transcription, conversation captions, and environmental sound cues.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-neutral-800 flex items-center justify-between text-emerald-400 font-bold">
                <span>Open SPEAK</span>
                <span className="text-xl" aria-hidden="true">→</span>
              </div>
            </div>
          </Link>
        </div>
      </section>

      {/* Trust & Principles */}
      <section aria-labelledby="principles-heading">
        <h2 id="principles-heading" className="sr-only">Platform Principles</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card title="Privacy First">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0 mt-1" aria-hidden="true" />
              <p className="text-neutral-300 text-sm leading-relaxed">
                Camera and audio streams are processed locally in real time. No images or voice recordings are permanently stored or uploaded without explicit action.
              </p>
            </div>
          </Card>

          <Card title="Universal Access">
            <div className="flex items-start gap-3">
              <Accessibility className="w-6 h-6 text-yellow-400 shrink-0 mt-1" aria-hidden="true" />
              <p className="text-neutral-300 text-sm leading-relaxed">
                Engineered to meet WCAG 2.1 AAA high-contrast standards, full keyboard navigability, and compatibility with screen readers.
              </p>
            </div>
          </Card>

          <Card title="Modular Monolith">
            <div className="flex items-start gap-3">
              <Cpu className="w-6 h-6 text-cyan-400 shrink-0 mt-1" aria-hidden="true" />
              <p className="text-neutral-300 text-sm leading-relaxed">
                Powered by a FastAPI async backend, SQLite local database, and edge-first model inference pipelines.
              </p>
            </div>
          </Card>
        </div>
      </section>
    </div>
  );
};
