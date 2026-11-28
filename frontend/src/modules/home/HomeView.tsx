import React from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  MessageSquare,
  Ear,
  ShieldCheck,
  Accessibility,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Globe2,
  Zap,
  Layers,
  Settings,
} from 'lucide-react';

export const HomeView: React.FC = () => {
  return (
    <div className="space-y-16 py-4 md:py-8 text-white font-sans">
      {/* ---------------------------------------------------------------- */}
      {/* 1. HERO SECTION (Split Layout) */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="hero-heading" className="relative">
        {/* Subtle ambient background glow */}
        <div
          className="absolute -top-12 left-1/4 w-96 h-96 bg-yellow-400/5 rounded-full blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column: Heading, Description, CTA */}
          <div className="lg:col-span-7 space-y-6">
            {/* Status & Category Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#181818] border border-[#383838] text-xs font-semibold uppercase tracking-wider text-neutral-300">
              <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" aria-hidden="true" />
              <span>AI-Powered Accessibility Platform</span>
              <span className="text-[#383838]">|</span>
              <span className="text-[#FFCC00] font-bold">v1.0 Ready</span>
            </div>

            {/* Main Headline */}
            <h1
              id="hero-heading"
              className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white"
            >
              Breaking Barriers.{' '}
              <span className="block text-[#FFCC00]">Building Independence.</span>
            </h1>

            {/* Subheading / Description */}
            <p className="text-lg sm:text-xl text-[#B8B8B8] leading-relaxed max-w-2xl font-normal">
              An intelligent assistive companion empowering visually impaired, hearing-impaired,
              and speech-impaired individuals to experience greater independence through technology.
            </p>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/see"
                className="inline-flex items-center justify-center gap-3 px-6 py-4 rounded-xl bg-[#FFCC00] text-black font-extrabold text-base transition-all duration-200 hover:bg-yellow-300 hover:shadow-[0_0_24px_rgba(255,204,0,0.35)] focus-visible:ring-4 focus-visible:ring-[#FFCC00] min-h-[52px] shadow-lg active:scale-[0.98]"
                aria-label="Get Started with Visual Assistance (SEE Module)"
              >
                <Eye className="w-5 h-5" aria-hidden="true" />
                <span>Launch SEE Module</span>
                <ArrowRight className="w-5 h-5 ml-1" aria-hidden="true" />
              </Link>

              <a
                href="#modules-section"
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-[#181818] border-2 border-[#383838] hover:border-neutral-500 hover:bg-[#202020] text-white font-bold text-base transition-all duration-200 focus-visible:ring-4 focus-visible:ring-[#FFCC00] min-h-[52px]"
              >
                <Layers className="w-5 h-5 text-neutral-400" aria-hidden="true" />
                <span>Explore All Modules</span>
              </a>
            </div>

            {/* Key Accessibility & Reliability Highlights */}
            <div className="pt-4 border-t border-[#383838]/60 grid grid-cols-3 gap-4 text-left">
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#FFCC00]">WCAG AAA</p>
                <p className="text-xs sm:text-sm text-[#B8B8B8] font-medium">High Contrast (7:1+)</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-white">100% Private</p>
                <p className="text-xs sm:text-sm text-[#B8B8B8] font-medium">On-Device Processing</p>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#10B981]">Bilingual</p>
                <p className="text-xs sm:text-sm text-[#B8B8B8] font-medium">English & हिन्दी Support</p>
              </div>
            </div>
          </div>

          {/* Right Column: Hero Visual Showcase */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl overflow-hidden border-2 border-[#383838] bg-[#181818] shadow-[0_20px_50px_rgba(0,0,0,0.8)] group">
              {/* Hero Image */}
              <img
                src="/images/hero-assistive.jpg"
                alt="Empowered, confident individuals with disabilities using assistive smart technology in a warm, collaborative setting"
                className="w-full h-[380px] sm:h-[460px] object-cover object-center transition-transform duration-700 group-hover:scale-105"
                loading="eager"
              />

              {/* Gradient Overlay for Legibility */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-transparent pointer-events-none"
                aria-hidden="true"
              />

              {/* Floating Highlight Card */}
              <div className="absolute bottom-4 left-4 right-4 p-4 rounded-2xl bg-[#181818]/95 backdrop-blur-md border border-[#383838] shadow-2xl">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] animate-ping" aria-hidden="true" />
                    <span className="text-xs font-black uppercase tracking-wider text-[#FFCC00]">
                      Real-Time Assistance Active
                    </span>
                  </div>
                  <span className="text-xs text-neutral-400 font-mono">Zero Latency Buffer</span>
                </div>
                <p className="text-sm font-semibold text-white">
                  Empowering daily independence with AI-driven vision, speech, and closed captioning.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 2. THREE PREMIUM ASSISTANCE MODULE CARDS */}
      {/* ---------------------------------------------------------------- */}
      <section id="modules-section" aria-labelledby="modules-heading" className="space-y-6 pt-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#383838] pb-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FFCC00] uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Core Assistive Capabilities</span>
            </div>
            <h2 id="modules-heading" className="text-3xl font-black text-white">
              Choose an Assistance Module
            </h2>
          </div>
          <p className="text-sm text-[#B8B8B8] max-w-md">
            Engineered with WCAG 2.1 AAA touch standards, audible screen-reader announcements, and persistent offline workflows.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          {/* Card 1: SEE — Visual Assistance */}
          <div className="bg-[#181818] border-2 border-yellow-400/50 hover:border-yellow-400 rounded-2xl p-6 lg:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] group relative">
            <div className="space-y-5">
              {/* Header with Icon and Category Tag */}
              <div className="flex items-center justify-between">
                <div className="w-16 h-16 rounded-2xl bg-yellow-400/10 border border-yellow-400/30 text-[#FFCC00] flex items-center justify-center transition-colors group-hover:bg-yellow-400 group-hover:text-black">
                  <Eye className="w-8 h-8" aria-hidden="true" />
                </div>
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-yellow-400/10 text-[#FFCC00] border border-yellow-400/20">
                  Visual Assistance
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-[#FFCC00] mb-2 tracking-tight">
                  SEE
                </h3>
                <p className="text-sm text-[#B8B8B8] leading-relaxed">
                  Real-time visual perception for blind and low-vision individuals. Detects objects with spatial orientation, reads printed text aloud, generates scene descriptions, and answers visual questions.
                </p>
              </div>

              {/* Feature Chips */}
              <div className="space-y-2 pt-2 border-t border-[#383838]">
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Real-Time YOLOv8 Object Detection & Spatial Audio</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Tesseract OCR Document Reader (English & हिन्दी)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>BLIP Neural Scene Captioning (100% Grounded)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Visual Question Answering (VQA) with Safety Guardrails</span>
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/see"
                className="w-full inline-flex items-center justify-between px-5 py-3.5 rounded-xl bg-[#FFCC00] text-black font-extrabold text-sm transition-all duration-200 hover:bg-yellow-300 focus-visible:ring-4 focus-visible:ring-yellow-400 min-h-[48px] shadow-md"
                aria-label="Launch SEE Module for Visual Assistance"
              >
                <span>Launch SEE Module</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Card 2: EXPRESS — Communication Assistance */}
          <div className="bg-[#181818] border-2 border-blue-500/50 hover:border-blue-400 rounded-2xl p-6 lg:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] group relative">
            <div className="space-y-5">
              {/* Header with Icon and Category Tag */}
              <div className="flex items-center justify-between">
                <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center transition-colors group-hover:bg-blue-500 group-hover:text-black">
                  <MessageSquare className="w-8 h-8" aria-hidden="true" />
                </div>
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                  Communication Assistance
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-blue-400 mb-2 tracking-tight">
                  EXPRESS
                </h3>
                <p className="text-sm text-[#B8B8B8] leading-relaxed">
                  Augmentative and Alternative Communication (AAC) board for non-verbal and speech-impaired individuals. Features high-contrast phrase cards, predictive word assembly, and instant voice synthesis.
                </p>
              </div>

              {/* Feature Chips */}
              <div className="space-y-2 pt-2 border-t border-[#383838]">
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>High-Contrast AAC Visual Symbol & Category Grid</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>Predictive Sentence Construction & Quick Phrases</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>Natural Multilingual Speech Synthesizer (EN / HI)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>One-Touch Urgent Medical & Assistance Alerts</span>
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/express"
                className="w-full inline-flex items-center justify-between px-5 py-3.5 rounded-xl bg-blue-500 text-black font-extrabold text-sm transition-all duration-200 hover:bg-blue-400 focus-visible:ring-4 focus-visible:ring-blue-400 min-h-[48px] shadow-md"
                aria-label="Launch EXPRESS Module for Communication Assistance"
              >
                <span>Open EXPRESS Module</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Card 3: SPEAK — Hearing Assistance */}
          <div className="bg-[#181818] border-2 border-emerald-500/50 hover:border-emerald-400 rounded-2xl p-6 lg:p-8 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] group relative">
            <div className="space-y-5">
              {/* Header with Icon and Category Tag */}
              <div className="flex items-center justify-between">
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center transition-colors group-hover:bg-emerald-500 group-hover:text-black">
                  <Ear className="w-8 h-8" aria-hidden="true" />
                </div>
                <span className="text-xs font-black uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  Hearing Assistance
                </span>
              </div>

              <div>
                <h3 className="text-2xl font-black text-emerald-400 mb-2 tracking-tight">
                  SPEAK
                </h3>
                <p className="text-sm text-[#B8B8B8] leading-relaxed">
                  Hearing assistance providing real-time speech-to-text transcription, live conversation closed-captions, and environmental acoustic sound cues for deaf and hard-of-hearing users.
                </p>
              </div>

              {/* Feature Chips */}
              <div className="space-y-2 pt-2 border-t border-[#383838]">
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Real-Time Speech-to-Text Live Transcription</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Closed-Caption Dialogue Stream with High Contrast</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Environmental Acoustic Alert Recognition (Doorbell, Horn)</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-neutral-300">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Haptic Vibration & Visual Cue Synchronization</span>
                </div>
              </div>
            </div>

            {/* CTA Button */}
            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/speak"
                className="w-full inline-flex items-center justify-between px-5 py-3.5 rounded-xl bg-emerald-500 text-black font-extrabold text-sm transition-all duration-200 hover:bg-emerald-400 focus-visible:ring-4 focus-visible:ring-emerald-400 min-h-[48px] shadow-md"
                aria-label="Launch SPEAK Module for Hearing Assistance"
              >
                <span>Start SPEAK Module</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 3. MINIMAL FEATURE CARDS / ACCESSIBILITY PILLARS */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="pillars-heading" className="space-y-6 pt-4">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h2 id="pillars-heading" className="text-2xl sm:text-3xl font-black text-white">
            Engineered For True Independence
          </h2>
          <p className="text-sm text-[#B8B8B8]">
            Built from the ground up prioritizing privacy, WCAG 2.1 compliance, and fast on-device inference.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Pillar 1 */}
          <div className="bg-[#181818] border border-[#383838] rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[#10B981] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-white">Edge-First Privacy</h3>
            <p className="text-xs text-[#B8B8B8] leading-relaxed">
              Camera frames and audio are evaluated strictly in volatile device memory. No surveillance or persistent image saving.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="bg-[#181818] border border-[#383838] rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-yellow-400/10 border border-yellow-400/30 text-[#FFCC00] flex items-center justify-center">
              <Accessibility className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-white">WCAG 2.1 AAA Compliant</h3>
            <p className="text-xs text-[#B8B8B8] leading-relaxed">
              Designed with &ge; 48px touch targets, &ge; 7:1 color contrast, full keyboard navigation, and live screen-reader regions.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="bg-[#181818] border border-[#383838] rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center">
              <Globe2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-white">Multilingual Intelligence</h3>
            <p className="text-xs text-[#B8B8B8] leading-relaxed">
              Seamlessly supports English and हिन्दी across OCR document reading, VQA translations, and natural speech synthesis.
            </p>
          </div>

          {/* Pillar 4 */}
          <div className="bg-[#181818] border border-[#383838] rounded-2xl p-5 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center">
              <Zap className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-white">Sub-Second Processing</h3>
            <p className="text-xs text-[#B8B8B8] leading-relaxed">
              Accelerated WebAssembly and multithreaded SIMD models deliver real-time feedback without server bottleneck lag.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 4. HOW IT WORKS (Assistance Workflow) */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="workflow-heading" className="bg-[#181818] border-2 border-[#383838] rounded-3xl p-6 sm:p-10 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <span className="text-xs font-black uppercase tracking-wider text-[#FFCC00]">
            Seamless User Experience
          </span>
          <h2 id="workflow-heading" className="text-2xl sm:text-3xl font-black text-white">
            How SAARTHI Operates
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative">
          {/* Step 1 */}
          <div className="bg-[#121212] border border-[#383838] rounded-2xl p-6 space-y-3 relative">
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-full bg-[#FFCC00] text-black font-black flex items-center justify-center text-sm">
                1
              </span>
              <span className="text-xs font-mono text-neutral-500">INPUT</span>
            </div>
            <h3 className="text-lg font-bold text-white">Capture Surroundings</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">
              Point your camera or use voice / touch inputs. SAARTHI automatically detects lighting conditions and orients the scene.
            </p>
          </div>

          {/* Step 2 */}
          <div className="bg-[#121212] border border-[#383838] rounded-2xl p-6 space-y-3 relative">
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-full bg-[#FFCC00] text-black font-black flex items-center justify-center text-sm">
                2
              </span>
              <span className="text-xs font-mono text-neutral-500">INFERENCE</span>
            </div>
            <h3 className="text-lg font-bold text-white">Neural Processing</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">
              Lightweight neural models parse objects, recognize printed text, synthesize scene understanding, or transcribe spoken words.
            </p>
          </div>

          {/* Step 3 */}
          <div className="bg-[#121212] border border-[#383838] rounded-2xl p-6 space-y-3 relative">
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-full bg-[#FFCC00] text-black font-black flex items-center justify-center text-sm">
                3
              </span>
              <span className="text-xs font-mono text-neutral-500">FEEDBACK</span>
            </div>
            <h3 className="text-lg font-bold text-white">Accessible Feedback</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed">
              Information is delivered via clear synthesized voice, high-contrast bounding boxes, or live screen-reader announcements.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 5. HOMEPAGE PROFESSIONAL FOOTER */}
      {/* ---------------------------------------------------------------- */}
      <footer className="pt-8 border-t border-[#383838] space-y-8 text-neutral-400">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-3 text-2xl font-black text-[#FFCC00]">
              <span className="bg-[#FFCC00] text-black px-2.5 py-1 rounded-md text-xl font-extrabold">
                S
              </span>
              <span>SAARTHI</span>
            </div>
            <p className="text-sm text-[#B8B8B8] max-w-md leading-relaxed">
              Dedicated assistive intelligence platform built with accessibility-first design, edge machine learning, and privacy-preserving architecture.
            </p>
            <div className="flex items-center gap-3 pt-2 text-xs font-semibold text-neutral-300">
              <span className="px-2.5 py-1 rounded-md bg-[#181818] border border-[#383838]">
                WCAG 2.1 AAA
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#181818] border border-[#383838]">
                Zero-Telemetry
              </span>
              <span className="px-2.5 py-1 rounded-md bg-[#181818] border border-[#383838]">
                Offline Capable
              </span>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-white uppercase tracking-wider">
              Assistance Modules
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/see" className="hover:text-[#FFCC00] transition-colors flex items-center gap-2">
                  <Eye className="w-4 h-4 text-yellow-400" aria-hidden="true" />
                  <span>SEE (Vision & OCR)</span>
                </Link>
              </li>
              <li>
                <Link to="/express" className="hover:text-blue-400 transition-colors flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-400" aria-hidden="true" />
                  <span>EXPRESS (AAC Board)</span>
                </Link>
              </li>
              <li>
                <Link to="/speak" className="hover:text-emerald-400 transition-colors flex items-center gap-2">
                  <Ear className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>SPEAK (Hearing & Captions)</span>
                </Link>
              </li>
              <li>
                <Link to="/settings" className="hover:text-white transition-colors flex items-center gap-2">
                  <Settings className="w-4 h-4 text-neutral-400" aria-hidden="true" />
                  <span>Settings & Preferences</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Safety & Assistive Disclaimer */}
          <div className="space-y-3">
            <p className="text-sm font-bold text-white uppercase tracking-wider">
              Safety Commitment
            </p>
            <p className="text-xs text-neutral-400 leading-relaxed">
              SAARTHI is an auxiliary assistive aid designed to support personal perception. It does not replace mobility tools (such as white canes or service animals), medical devices, or independent judgment.
            </p>
          </div>
        </div>

        {/* Copyright and Bottom Status */}
        <div className="pt-6 border-t border-[#383838]/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} SAARTHI AI Platform. Designed for universal accessibility and inclusion.</p>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5 text-neutral-400">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
              <span>All Systems Operational</span>
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};
