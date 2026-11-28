import React from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  MessageSquare,
  Ear,
  ArrowRight,
  Shield,
  Heart,
  Compass,
  CheckCircle2,
  Settings,
} from 'lucide-react';

export const HomeView: React.FC = () => {
  return (
    <div className="space-y-20 py-4 md:py-10 text-white font-sans selection:bg-[#FFCC00] selection:text-black">
      {/* ---------------------------------------------------------------- */}
      {/* 1. HERO SECTION (Asymmetric Editorial Two-Column Layout) */}
      {/* ---------------------------------------------------------------- */}
      <section aria-labelledby="hero-heading" className="relative">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          {/* Left Column (Editorial Typography & Purpose) */}
          <div className="lg:col-span-6 space-y-6">
            {/* Small Label */}
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
              <p className="text-xs font-bold uppercase tracking-widest text-[#B8B8B8]">
                Technology for Everyone
              </p>
            </div>

            {/* Headline */}
            <h1
              id="hero-heading"
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-black tracking-tight leading-[1.12] text-white"
            >
              Accessibility isn't a privilege.{' '}
              <span className="block text-[#FFCC00] mt-1">It's a right.</span>
            </h1>

            {/* Description */}
            <p className="text-lg sm:text-xl text-[#B8B8B8] leading-relaxed max-w-xl font-normal">
              Everyone deserves the freedom to see, communicate, and connect. SAARTHI brings
              intelligent assistance closer to the people who need it.
            </p>

            {/* Editorial Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-3">
              <a
                href="#modules-section"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-[#FFCC00] text-black font-extrabold text-base transition-all duration-200 hover:bg-yellow-300 hover:shadow-[0_0_20px_rgba(255,204,0,0.25)] focus-visible:ring-4 focus-visible:ring-[#FFCC00] min-h-[52px] active:scale-[0.98]"
              >
                <span>Explore SAARTHI</span>
                <ArrowRight className="w-4 h-4 ml-0.5" aria-hidden="true" />
              </a>

              <a
                href="#mission-section"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-[#181818] border border-[#383838] hover:border-neutral-500 hover:bg-[#222222] text-white font-bold text-base transition-all duration-200 focus-visible:ring-4 focus-visible:ring-[#FFCC00] min-h-[52px]"
              >
                <span>Our Mission</span>
              </a>
            </div>

            {/* Human-Centered Metrics */}
            <div className="pt-8 border-t border-[#383838] grid grid-cols-3 gap-6">
              <div>
                <p className="text-2xl font-black text-white">100%</p>
                <p className="text-xs text-[#B8B8B8] mt-0.5 font-medium">On-Device Privacy</p>
              </div>
              <div>
                <p className="text-2xl font-black text-[#FFCC00]">AAA</p>
                <p className="text-xs text-[#B8B8B8] mt-0.5 font-medium">WCAG 2.1 Standard</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">Bilingual</p>
                <p className="text-xs text-[#B8B8B8] mt-0.5 font-medium">English & हिन्दी</p>
              </div>
            </div>
          </div>

          {/* Right Column: Authentic Editorial Photograph (No floating fake cards) */}
          <div className="lg:col-span-6">
            <figure className="m-0 space-y-2">
              <div className="relative rounded-2xl overflow-hidden border border-[#383838] bg-[#181818] shadow-2xl">
                <img
                  src="/images/hero-authentic.jpg"
                  alt="A candid, documentary photograph showing visually impaired students and a mentor engaged in an accessible perception workshop at the University of Delhi"
                  className="w-full h-[400px] sm:h-[480px] object-cover object-center"
                  loading="eager"
                />
              </div>
              <figcaption className="text-xs text-neutral-500 font-medium px-1 flex items-center justify-between">
                <span>Inclusive perception workshop, University of Delhi</span>
                <span>Editorial Documentary Photography</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 2. ASSISTANCE MODULES (Clean, Premium, Human-Centric Presentation) */}
      {/* ---------------------------------------------------------------- */}
      <section id="modules-section" aria-labelledby="modules-heading" className="space-y-8 pt-6">
        <div className="space-y-2 border-b border-[#383838] pb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFCC00]">
            Core Assistance
          </p>
          <h2 id="modules-heading" className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Designed for Real Lives
          </h2>
          <p className="text-base text-[#B8B8B8] max-w-2xl font-normal">
            Three dedicated modules built to enhance daily autonomy with zero unnecessary friction.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Module 1: SEE */}
          <article className="bg-[#181818] border border-[#383838] hover:border-yellow-400/80 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-yellow-400/10 border border-yellow-400/30 text-[#FFCC00] flex items-center justify-center">
                <Eye className="w-6 h-6" aria-hidden="true" />
              </div>

              <div>
                <span className="text-xs font-bold text-[#B8B8B8] uppercase tracking-wider">
                  Visual Assistance
                </span>
                <h3 className="text-2xl font-black text-[#FFCC00] mt-1">SEE</h3>
              </div>

              <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
                Helps blind and low-vision individuals understand their surroundings. Identifies obstacles with spatial audio, reads printed documents in English and Hindi, and describes complex scenes.
              </p>

              <ul className="space-y-2 pt-3 border-t border-[#383838]/70 text-xs text-neutral-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Real-time object detection & direction alerts</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Document and sign reading (OCR)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FFCC00] shrink-0" aria-hidden="true" />
                  <span>Visual question answering with safety guardrails</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/see"
                className="w-full inline-flex items-center justify-between px-5 py-3 rounded-xl bg-[#FFCC00] text-black font-extrabold text-sm transition-all duration-150 hover:bg-yellow-300 focus-visible:ring-4 focus-visible:ring-yellow-400 min-h-[48px]"
                aria-label="Open SEE Module for Visual Assistance"
              >
                <span>Open SEE</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Module 2: EXPRESS */}
          <article className="bg-[#181818] border border-[#383838] hover:border-blue-500/80 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/30 text-blue-400 flex items-center justify-center">
                <MessageSquare className="w-6 h-6" aria-hidden="true" />
              </div>

              <div>
                <span className="text-xs font-bold text-[#B8B8B8] uppercase tracking-wider">
                  Communication Assistance
                </span>
                <h3 className="text-2xl font-black text-blue-400 mt-1">EXPRESS</h3>
              </div>

              <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
                Enables non-verbal and speech-impaired individuals to express needs, feelings, and ideas with dignity. Features an intuitive AAC board and instant natural speech output.
              </p>

              <ul className="space-y-2 pt-3 border-t border-[#383838]/70 text-xs text-neutral-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>High-contrast symbol and phrase boards</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>Predictive sentence formation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0" aria-hidden="true" />
                  <span>One-touch urgent medical & emergency alerts</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/express"
                className="w-full inline-flex items-center justify-between px-5 py-3 rounded-xl bg-blue-500 text-black font-extrabold text-sm transition-all duration-150 hover:bg-blue-400 focus-visible:ring-4 focus-visible:ring-blue-400 min-h-[48px]"
                aria-label="Open EXPRESS Module for Communication Assistance"
              >
                <span>Open EXPRESS</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </article>

          {/* Module 3: SPEAK */}
          <article className="bg-[#181818] border border-[#383838] hover:border-emerald-500/80 rounded-2xl p-7 flex flex-col justify-between transition-all duration-200 group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
                <Ear className="w-6 h-6" aria-hidden="true" />
              </div>

              <div>
                <span className="text-xs font-bold text-[#B8B8B8] uppercase tracking-wider">
                  Hearing Assistance
                </span>
                <h3 className="text-2xl font-black text-emerald-400 mt-1">SPEAK</h3>
              </div>

              <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
                Supports deaf and hard-of-hearing individuals in active conversations. Provides continuous live speech-to-text captions and acoustic awareness of important environmental sounds.
              </p>

              <ul className="space-y-2 pt-3 border-t border-[#383838]/70 text-xs text-neutral-300">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Live speech-to-text conversation transcription</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>High-contrast subtitle presentation</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                  <span>Environmental sound awareness cues</span>
                </li>
              </ul>
            </div>

            <div className="mt-8 pt-4 border-t border-[#383838]">
              <Link
                to="/speak"
                className="w-full inline-flex items-center justify-between px-5 py-3 rounded-xl bg-emerald-500 text-black font-extrabold text-sm transition-all duration-150 hover:bg-emerald-400 focus-visible:ring-4 focus-visible:ring-emerald-400 min-h-[48px]"
                aria-label="Open SPEAK Module for Hearing Assistance"
              >
                <span>Open SPEAK</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 3. OUR MISSION & HUMAN VALUES SECTION */}
      {/* ---------------------------------------------------------------- */}
      <section id="mission-section" aria-labelledby="mission-heading" className="bg-[#181818] border border-[#383838] rounded-3xl p-8 sm:p-12 space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-bold uppercase tracking-widest text-[#FFCC00]">
            Our Purpose
          </p>
          <h2 id="mission-heading" className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Why We Built SAARTHI
          </h2>
          <p className="text-base text-[#B8B8B8] leading-relaxed">
            True accessibility is not charity. It is the recognition that every individual possesses inherent dignity, agency, and the right to fully participate in social, academic, and economic life.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4 border-t border-[#383838]">
          {/* Pillar 1 */}
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#222222] border border-[#383838] text-[#FFCC00] flex items-center justify-center">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-white">Independence & Agency</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
              Designed to support personal autonomy rather than replace individual judgment. SAARTHI assists quietly, providing clear information when asked.
            </p>
          </div>

          {/* Pillar 2 */}
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#222222] border border-[#383838] text-[#10B981] flex items-center justify-center">
              <Shield className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-white">Privacy by Default</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
              Camera feeds and audio are processed directly on your device. We do not store, monetize, or harvest personal recordings of your life.
            </p>
          </div>

          {/* Pillar 3 */}
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#222222] border border-[#383838] text-blue-400 flex items-center justify-center">
              <Heart className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-white">Equal Participation</h3>
            <p className="text-sm text-[#B8B8B8] leading-relaxed font-normal">
              Whether navigating a university campus, reading a printed notice, or conversing with friends, everyone deserves equal opportunity to participate.
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* 4. PROFESSIONAL ACCESSIBLE FOOTER (Homepage-specific) */}
      {/* ---------------------------------------------------------------- */}
      <footer className="pt-8 border-t border-[#383838] space-y-8 text-neutral-400">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand Info */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5 text-2xl font-black text-white">
              <span className="bg-[#FFCC00] text-black px-2 py-0.5 rounded text-lg font-black">
                S
              </span>
              <span>SAARTHI</span>
            </div>
            <p className="text-sm text-[#B8B8B8] max-w-md leading-relaxed">
              An intelligent, privacy-first assistive platform built for blind, non-verbal, and deaf individuals. Engineered with high-contrast accessibility standards.
            </p>
            <div className="flex items-center gap-2.5 pt-1 text-xs text-neutral-400">
              <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#383838]">WCAG 2.1 AAA</span>
              <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#383838]">Zero-Telemetry</span>
              <span className="px-2.5 py-1 rounded bg-[#181818] border border-[#383838]">On-Device Inference</span>
            </div>
          </div>

          {/* Direct Navigation */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-white uppercase tracking-wider">
              Assistance Modules
            </p>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/see" className="hover:text-[#FFCC00] transition-colors flex items-center gap-2">
                  <Eye className="w-4 h-4 text-yellow-400" aria-hidden="true" />
                  <span>SEE (Visual Assistance)</span>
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
                  <span>SPEAK (Hearing Support)</span>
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

          {/* Safety Notice */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-white uppercase tracking-wider">
              Safety Commitment
            </p>
            <p className="text-xs text-neutral-400 leading-relaxed">
              SAARTHI is an auxiliary assistive aid designed to support personal perception. It does not replace mobility tools (such as white canes or service animals), medical devices, or independent judgment.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-[#383838]/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} SAARTHI Accessibility Project. Designed for real people and everyday independence.</p>
          <div className="flex items-center gap-2 text-neutral-400">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" aria-hidden="true" />
            <span>Systems Online & Accessible</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
