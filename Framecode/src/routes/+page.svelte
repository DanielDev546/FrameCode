<script lang="ts">
  import { fly, fade, scale } from 'svelte/transition';
  import { onMount } from 'svelte';
  import {
    reveal,
    tilt,
    scroll3d,
    parallax,
    magnetic,
    countUp,
    inView,
    onScroll,
    spy,
    ms,
    prefersReducedMotion
  } from '$lib/motion';

  // ── State ──────────────────────────────────────────────────────
  let stage = $state(0); // hero entrance: 1 tag · 2 title · 3 copy · 4 buttons · 5 terminal
  let terminalStep = $state(0);
  let mobileMenuOpen = $state(false);
  let scrolled = $state(false);
  let active = $state('top');
  let meterIn = $state(false);
  let progressEl: HTMLDivElement;

  // ── Data ───────────────────────────────────────────────────────
  const navLinks = [
    { label: 'Features', href: '#features', id: 'features' },
    { label: 'AI Meter', href: '#ai-meter', id: 'ai-meter' },
    { label: 'Templates', href: '#templates', id: 'templates' },
    { label: 'ForkTools', href: '#fork-tools', id: 'fork-tools' },
    { label: 'Dashboard', href: '/dashboard', id: '' }
  ];

  const meterBars = [
    { label: 'CTA Visibility', value: 94, color: 'green' },
    { label: 'Copy Clarity', value: 87, color: 'green' },
    { label: 'Load Performance', value: 71, color: 'amber' },
    { label: 'Mobile UX', value: 58, color: 'amber' },
    { label: 'Trust Signals', value: 32, color: 'red' }
  ];

  const features = [
    { num: '01', tag: 'TEMPLATES', name: 'Landing Page Library', badge: 'LIVE PREVIEW',
      desc: '300+ production-ready layouts. SaaS, portfolio, agency, e-commerce. Tailwind + Next.js by default.' },
    { num: '02', tag: 'DASHBOARDS', name: 'User Dashboard Hub', badge: 'PLUG & PLAY',
      desc: 'Fully wired admin panels, user portals, and analytics views. Auth-ready with role-based access patterns.' },
    { num: '03', tag: 'AI', name: 'Conversion Meter', badge: 'GPT-POWERED',
      desc: 'AI-powered CRO scoring on any template. Real-time suggestions, A/B variant generation, heatmap preview.' },
    { num: '04', tag: 'FORK', name: 'ForkTooling Suite', badge: 'GITHUB NATIVE',
      desc: 'One-click GitHub fork, automatic PR templates, CI/CD wiring, branch strategy presets.' },
    { num: '05', tag: 'DESIGN', name: 'Design Hub', badge: 'FIGMA SYNC',
      desc: 'Token system editor, component explorer, Figma sync, and design-to-code diffing in real time.' },
    { num: '06', tag: 'IDE', name: 'Integrated IDE', badge: 'BROWSER-NATIVE',
      desc: 'Browser-based editor with LSP support, terminal, GitHub integration, and zero-install deployment pipeline.' }
  ];

  const templates = [
    { name: 'SaaS Hero', stack: 'NEXT.JS · TAILWIND', accent: 'rgba(0,255,136,0.4)' },
    { name: 'Admin Dashboard', stack: 'REACT · SHADCN', accent: 'rgba(0,212,255,0.35)' },
    { name: 'Portfolio Grid', stack: 'ASTRO · CSS', accent: 'rgba(255,179,64,0.4)' },
    { name: 'Blog Starter', stack: 'REMIX · MDX', accent: 'rgba(0,255,136,0.3)' },
    { name: 'API Boilerplate', stack: 'NODE · EXPRESS', accent: 'rgba(255,179,64,0.25)' },
    { name: 'Auth Flow', stack: 'NEXT.JS · CLERK', accent: 'rgba(0,212,255,0.25)' }
  ];

  const forkTools = [
    { id: '01', name: 'FORK.INIT',
      desc: 'One-click GitHub fork with automatic upstream tracking, branch protection rules, and issue label presets configured from your template.' },
    { id: '02', name: 'FORK.CI',
      desc: 'Auto-generated GitHub Actions workflows for lint, test, and deploy. Supports Vercel, Netlify, Railway, and Fly.io out of the box.' },
    { id: '03', name: 'FORK.DIFF',
      desc: 'Visual diff tool that tracks upstream template changes. Pull updates selectively without overwriting your custom code.' },
    { id: '04', name: 'FORK.COLLAB',
      desc: 'Shared workspaces, PR review templates, and co-authoring sessions. Built for teams shipping together in real time.' }
  ];

  const termLines = [
    { cls: 'text-[#00d4ff]', text: '◆ Fetching template registry...' },
    { cls: 'text-[#00ff88]', text: '✓ Template resolved: saas-dashboard v3.1.2' },
    { cls: 'text-[#00ff88]', text: '✓ GitHub fork linked → github.com/you/my-app' },
    { cls: 'text-[#00ff88]', text: '✓ AI conversion meter calibrated (baseline: 2.3%)' },
    { cls: 'text-[#8b95a9]', text: '→ Starting dev server on http://localhost:3000' }
  ];

  const githubStats = [
    { to: 12.4, decimals: 1, suffix: 'k', label: 'Stars' },
    { to: 3.1, decimals: 1, suffix: 'k', label: 'Forks' },
    { to: 218, decimals: 0, suffix: '', label: 'Contributors' }
  ];

  function barColor(color: string) {
    if (color === 'green') return 'bg-[#00ff88]';
    if (color === 'amber') return 'bg-[#ffb340]';
    return 'bg-[#ff4f4f]';
  }

  // ── Lifecycle ──────────────────────────────────────────────────
  onMount(() => {
    if (prefersReducedMotion()) meterIn = true;

    // Hero entrance schedule: one array instead of ten separate timers
    const stageTimes = [120, 280, 620, 850, 1100];
    const timers: ReturnType<typeof setTimeout>[] = [];
    stageTimes.forEach((t, i) => timers.push(setTimeout(() => (stage = i + 1), ms(t))));
    termLines.forEach((_, i) =>
      timers.push(setTimeout(() => (terminalStep = i + 1), ms(1400 + i * 250)))
    );

    // One shared scroll subscription: nav state + progress bar
    const offScroll = onScroll((y) => {
      scrolled = y > 20;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressEl) progressEl.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
    });

    const offSpy = spy(['top', 'features', 'ai-meter', 'templates', 'fork-tools'], (id) => (active = id));

    return () => {
      timers.forEach(clearTimeout);
      offScroll();
      offSpy();
    };
  });
</script>

<!-- Scroll progress -->
<div
  bind:this={progressEl}
  class="fixed top-0 inset-x-0 z-[60] h-[2px] origin-left bg-[#00ff88] pointer-events-none"
  style="transform: scaleX(0);"
></div>

<!-- ═══════════════════════════════ NAV ═══════════════════════════════ -->
<nav
  class="fixed top-0 inset-x-0 z-50 transition-all duration-300
         {scrolled
    ? 'border-b border-white/[0.06] bg-[#070b12]/80 backdrop-blur-xl'
    : 'border-b border-transparent bg-transparent'}"
>
  <div class="max-w-[1120px] mx-auto px-6 sm:px-8 flex items-center justify-between h-[64px]">
    <a href="#top" class="flex items-center gap-2 no-underline group">
      <span class="font-mono text-[17px] font-bold tracking-tight text-[#00ff88]">
        <span class="text-[#5a6478] group-hover:text-[#00ff88]/60 transition-colors">[</span>FC<span
          class="text-[#5a6478] group-hover:text-[#00ff88]/60 transition-colors">]</span
        >
        FrameCode
        <span
          class="inline-block w-[9px] h-[15px] bg-[#00ff88] ml-[3px] align-middle
                 animate-[blink_1.1s_step-end_infinite]"
        ></span>
      </span>
    </a>

    <div class="hidden md:flex items-center gap-8">
      {#each navLinks as link}
        <a
          href={link.href}
          aria-current={active === link.id && link.id ? 'true' : undefined}
          class="relative font-mono text-[11px] uppercase tracking-[0.1em] no-underline transition-colors
                 {active === link.id && link.id ? 'text-[#e8edf5]' : 'text-[#8b95a9] hover:text-[#e8edf5]'}"
        >
          {link.label}
          <span
            class="absolute -bottom-1.5 left-0 h-px w-full origin-left bg-[#00ff88] transition-transform duration-300
                   {active === link.id && link.id ? 'scale-x-100' : 'scale-x-0'}"
          ></span>
        </a>
      {/each}
    </div>

    <div class="hidden md:flex items-center gap-3">
      <a
        href="/auth/signup"
        use:magnetic
        class="font-mono text-[11px] uppercase tracking-[0.1em] px-4 py-2
               border border-[#00ff88]/40 text-[#00ff88] bg-[#00ff88]/[0.06]
               hover:bg-[#00ff88] hover:text-black hover:border-[#00ff88]
               transition-all duration-200 no-underline rounded-md"
      >
        Start Free →
      </a>
    </div>

    <button
      type="button"
      class="md:hidden font-mono text-[18px] text-[#8b95a9] hover:text-[#00ff88] transition-colors"
      onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
      aria-label="Toggle menu"
      aria-expanded={mobileMenuOpen}
    >
      {mobileMenuOpen ? '✕' : '☰'}
    </button>
  </div>

  {#if mobileMenuOpen}
    <div
      transition:fly={{ y: -8, duration: ms(200) }}
      class="md:hidden border-t border-white/[0.06] bg-[#070b12]/95 backdrop-blur-xl
             px-6 py-6 flex flex-col gap-5"
    >
      {#each navLinks as link}
        <a
          href={link.href}
          class="font-mono text-[12px] uppercase tracking-[0.1em] no-underline transition-colors
                 {active === link.id && link.id ? 'text-[#00ff88]' : 'text-[#8b95a9] hover:text-[#00ff88]'}"
          onclick={() => (mobileMenuOpen = false)}
        >
          {link.label}
        </a>
      {/each}
      <a
        href="/auth/signup"
        class="font-mono text-[11px] uppercase tracking-[0.1em] px-4 py-2.5 mt-1 w-fit
               border border-[#00ff88]/40 text-[#00ff88] bg-[#00ff88]/[0.06]
               hover:bg-[#00ff88] hover:text-black transition-all no-underline rounded-md"
        onclick={() => (mobileMenuOpen = false)}
      >
        Start Free →
      </a>
    </div>
  {/if}
</nav>

<!-- ═══════════════════════════════ PAGE ═══════════════════════════════ -->
<div class="relative min-h-screen bg-[#070b12] text-[#e8edf5] overflow-x-hidden">
  <!-- Ambient glow (drifts slower than the page) -->
  <div
    use:parallax={-0.08}
    class="pointer-events-none fixed -top-40 inset-x-0 mx-auto h-[520px] w-[900px] max-w-full rounded-full blur-3xl"
    style="background: radial-gradient(ellipse at center, rgba(0,255,136,0.11), transparent 70%);"
  ></div>
  <div
    class="pointer-events-none fixed inset-0 opacity-[0.35]"
    style="background:
      radial-gradient(ellipse 60% 40% at 100% 50%, rgba(0,212,255,0.04), transparent),
      radial-gradient(ellipse 50% 30% at 0% 80%, rgba(0,255,136,0.03), transparent);"
  ></div>
  <div
    class="pointer-events-none fixed inset-0 opacity-[0.03]"
    style="background-image:
      linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px);
      background-size: 64px 64px;"
  ></div>

  <div class="relative max-w-[1120px] mx-auto px-6 sm:px-8">
    <!-- ─────────────────── HERO ─────────────────── -->
    <section id="top" class="relative pt-32 pb-20 sm:pt-36 sm:pb-24">
      <!-- 3D perspective floor -->
      <div class="floor" aria-hidden="true"></div>

      <div class="relative z-10">
        {#if stage >= 1}
          <div
            in:fly={{ y: 12, duration: ms(450) }}
            class="flex items-center gap-2.5 font-mono text-[11px] text-[#00ff88]
                   uppercase tracking-[0.2em] mb-7"
          >
            <span class="text-[#5a6478]">&gt;</span>
            <span class="inline-block w-[5px] h-[5px] rounded-full bg-[#00ff88] animate-pulse"></span>
            Full-Stack Engineering Platform — v1.1.0
          </div>
        {/if}

        <h1
          class="font-display text-[clamp(48px,8vw,84px)] font-extrabold leading-[0.92]
                 tracking-[-0.04em] mb-8 min-h-[2em]"
        >
          {#if stage >= 2}
            <span in:fly={{ y: 18, duration: ms(550) }} class="block text-[#e8edf5]">Build without</span>
            <span
              in:fly={{ y: 24, duration: ms(600), delay: ms(80) }}
              class="block"
              style="-webkit-text-stroke: 1px rgba(255,255,255,0.22); color: transparent;"
            >
              starting from
              <span
                in:scale={{ duration: ms(450), delay: ms(280), start: 0.92 }}
                class="text-[#00ff88]"
                style="-webkit-text-stroke: 0; color: #00ff88;"
              >
                zero.
              </span>
            </span>
          {/if}
        </h1>

        {#if stage >= 3}
          <p
            in:fly={{ y: 16, duration: ms(450) }}
            class="text-[15px] sm:text-[16px] text-[#8b95a9] leading-[1.7] max-w-[540px] mb-10"
          >
            Production-ready landing pages, dashboard templates, AI conversion tools, and GitHub-native
            fork workflows — all in one terminal-grade IDE.
          </p>
        {/if}

        {#if stage >= 4}
          <div in:fly={{ y: 14, duration: ms(400) }} class="flex flex-wrap items-center gap-3 sm:gap-4 mb-14">
            <a
              href="/auth/login"
              use:magnetic
              class="inline-flex items-center font-mono text-[12px] uppercase tracking-[0.1em]
                     px-6 sm:px-7 py-[13px] bg-[#00ff88] text-black font-bold
                     hover:brightness-110 active:brightness-95 transition-all rounded-md
                     shadow-[0_0_32px_-6px_rgba(0,255,136,0.55)]"
            >
              Launch IDE
            </a>
            <a
              href="#templates"
              class="inline-flex items-center font-mono text-[12px] uppercase tracking-[0.1em]
                     px-6 sm:px-7 py-[12px] border border-white/15 text-[#8b95a9]
                     hover:border-[#00d4ff]/60 hover:text-[#00d4ff] transition-all rounded-md"
            >
              Browse Templates
            </a>
            <div class="flex items-center gap-5 ml-1 sm:ml-3">
              <span class="font-mono text-[11px] text-[#8b95a9]">
                <strong class="text-[#e8edf5]" use:countUp={{ to: 4200, suffix: '+' }}>4,200+</strong> templates
              </span>
              <span class="font-mono text-[11px] text-[#8b95a9]">
                <strong class="text-[#e8edf5]" use:countUp={{ to: 98.7, decimals: 1, suffix: '%' }}>98.7%</strong> uptime
              </span>
            </div>
          </div>
        {/if}

        <!-- Terminal: the one big 3D moment. Follows the cursor. -->
        {#if stage >= 5}
          <div in:fly={{ y: 20, duration: ms(500) }}>
            <div
              use:tilt={{ max: 4, scale: 1.01, perspective: 1400 }}
              class="border border-white/[0.1] bg-black/50 backdrop-blur-xl
                     rounded-xl overflow-hidden
                     shadow-[0_30px_80px_-30px_rgba(0,255,136,0.25),0_0_0_1px_rgba(0,255,136,0.05)]"
            >
              <div class="flex items-center gap-2 px-4 py-[11px] bg-white/[0.03] border-b border-white/[0.06]">
                <span class="w-[10px] h-[10px] rounded-full bg-[#ff5f57]"></span>
                <span class="w-[10px] h-[10px] rounded-full bg-[#ffbd2e]"></span>
                <span class="w-[10px] h-[10px] rounded-full bg-[#28ca41]"></span>
                <span class="font-mono text-[11px] text-[#8b95a9] mx-auto">framecode — bash — 80×24</span>
              </div>

              <div class="p-5 sm:p-6 font-mono text-[12px] leading-[1.85] min-h-[190px]" aria-live="polite">
                <div class="flex gap-3">
                  <span class="text-[#00ff88] shrink-0">❯</span>
                  <span class="text-[#e8edf5]">npx create-framecode@latest my-app --template=saas-dashboard</span>
                </div>

                {#each termLines.slice(0, terminalStep) as line}
                  <div in:fade={{ duration: ms(200) }} class="flex gap-3 {line.cls}">
                    <span class="shrink-0 text-transparent">❯</span>
                    {line.text}
                  </div>
                {/each}

                {#if terminalStep >= termLines.length}
                  <div in:fade={{ duration: ms(200) }} class="flex items-center gap-3 mt-1">
                    <span class="text-[#00ff88]">❯</span>
                    <span class="inline-block w-[7px] h-[13px] bg-[#8b95a9] animate-[blink_1.1s_step-end_infinite]"></span>
                  </div>
                {/if}
              </div>
            </div>
          </div>
        {/if}
      </div>
    </section>

    <div class="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"></div>

    <!-- ─────────────────── FEATURES ─────────────────── -->
    <section id="features" class="py-20 sm:py-24">
      <p class="font-mono text-[10px] text-[#00ff88] uppercase tracking-[0.28em] mb-3">// Core Modules</p>
      <h2 class="font-display text-[clamp(26px,4vw,42px)] font-bold tracking-[-0.03em] leading-[1.12] mb-3">
        Everything you need.<br class="hidden sm:block" /> Nothing you don't.
      </h2>
      <p class="text-[14px] sm:text-[15px] text-[#8b95a9] max-w-[480px] leading-[1.65] mb-12">
        Each module is independently deployable, composable, and built for production from day one.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        {#each features as feat, i}
          <!-- outer: entrance. inner: tilt + card. They never share a transform. -->
          <div use:reveal={{ delay: (i % 3) * 90 }}>
            <div
              use:tilt={{ max: 5, scale: 1.015 }}
              class="group relative h-full overflow-hidden rounded-xl border border-white/[0.07]
                     bg-white/[0.02] p-7 sm:p-8 transition-colors duration-300
                     hover:border-[#00ff88]/30 hover:bg-[#0c121c]"
            >
              <div
                class="spot pointer-events-none absolute inset-0 opacity-0 transition-opacity
                       duration-300 group-hover:opacity-100"
              ></div>

              <span class="relative font-mono text-[11px] text-[#00ff88]/80 tracking-[0.14em] mb-4 block">
                {feat.num} // {feat.tag}
              </span>
              <h3 class="relative font-display text-[16px] sm:text-[17px] font-bold tracking-[-0.02em] mb-2.5">
                {feat.name}
              </h3>
              <p class="relative text-[13px] text-[#8b95a9] leading-[1.65] mb-5">{feat.desc}</p>
              <span
                class="relative inline-block font-mono text-[10px] px-2 py-[3px] rounded
                       border border-white/[0.08] text-[#8b95a9] tracking-[0.08em]
                       group-hover:border-[#00ff88]/30 group-hover:text-[#00ff88]/80 transition-colors"
              >
                {feat.badge}
              </span>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <div class="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"></div>

    <!-- ─────────────────── AI METER ─────────────────── -->
    <section id="ai-meter" class="py-20 sm:py-24">
      <p class="font-mono text-[10px] text-[#00ff88] uppercase tracking-[0.28em] mb-3">// AI Conversion Meter</p>
      <h2 class="font-display text-[clamp(26px,4vw,42px)] font-bold tracking-[-0.03em] leading-[1.12] mb-3">
        Know exactly<br class="hidden sm:block" /> what converts.
      </h2>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-14 items-center mt-12">
        <div>
          <p class="text-[14px] sm:text-[15px] text-[#8b95a9] leading-[1.65] mb-8">
            Run any URL or template through the AI engine. Get a conversion score, bottleneck breakdown,
            and instant variant suggestions — in under 3 seconds.
          </p>
          <div class="flex flex-col gap-3">
            {#each ['CTA placement scoring', 'Readability & hierarchy audit', 'Mobile experience regression check', 'A/B variant generation'] as item}
              <div class="flex items-center gap-3 font-mono text-[12px] text-[#8b95a9]">
                <span class="text-[#00ff88] text-[13px]">✓</span>
                {item}
              </div>
            {/each}
          </div>
        </div>

        <!-- Panel leans in 3D as it travels through the viewport; bars fill on entry -->
        <div
          use:scroll3d={{ rx: 5, ry: 9 }}
          use:inView={{ onEnter: () => (meterIn = true) }}
          class="border border-white/[0.08] bg-black/40 backdrop-blur-xl p-6 sm:p-7 rounded-xl
                 shadow-[0_30px_80px_-40px_rgba(0,255,136,0.2),0_0_0_1px_rgba(0,255,136,0.03)]"
        >
          <p class="font-mono text-[10px] text-[#8b95a9] tracking-[0.14em] mb-6">
            CONVERSION ANALYSIS — saas-hero-v2
          </p>

          {#each meterBars as bar, i}
            <div class="flex justify-between items-center mb-1.5">
              <span class="font-mono text-[11px] text-[#8b95a9]">{bar.label}</span>
              <span class="font-mono text-[11px] text-[#00ff88] tabular-nums" use:countUp={{ to: bar.value, suffix: '%', duration: 1100 }}>
                {bar.value}%
              </span>
            </div>
            <div class="h-[3px] bg-white/[0.06] mb-4 rounded-full overflow-hidden">
              <div
                class="h-full {barColor(bar.color)} rounded-full"
                style="width: {meterIn ? bar.value : 0}%;
                       transition: width 1100ms cubic-bezier(.2,.7,.2,1) {i * 110}ms;"
              ></div>
            </div>
          {/each}

          <div class="grid grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/[0.06] text-center">
            <div>
              <p class="font-mono text-[17px] font-bold text-[#e8edf5] tabular-nums">
                <span use:countUp={{ to: 76 }}>76</span><span class="text-[11px] text-[#00ff88]">/100</span>
              </p>
              <p class="font-mono text-[9px] text-[#8b95a9] tracking-[0.1em] mt-1">OVERALL</p>
            </div>
            <div>
              <p class="font-mono text-[17px] font-bold text-[#ffb340] tabular-nums" use:countUp={{ to: 3 }}>3</p>
              <p class="font-mono text-[9px] text-[#8b95a9] tracking-[0.1em] mt-1">ISSUES</p>
            </div>
            <div>
              <p class="font-mono text-[17px] font-bold text-[#00ff88] tabular-nums" use:countUp={{ to: 28, prefix: '+', suffix: '%' }}>+28%</p>
              <p class="font-mono text-[9px] text-[#8b95a9] tracking-[0.1em] mt-1">PROJ. CVR</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <div class="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"></div>

    <!-- ─────────────────── TEMPLATES ─────────────────── -->
    <section id="templates" class="py-20 sm:py-24">
      <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-6 mb-10">
        <div>
          <p class="font-mono text-[10px] text-[#00ff88] uppercase tracking-[0.28em] mb-3">// Template Library</p>
          <h2 class="font-display text-[clamp(24px,3.5vw,34px)] font-bold tracking-[-0.03em] leading-[1.15]">
            300+ frameworks.<br />One command.
          </h2>
        </div>
        <a
          href="/templates"
          class="font-mono text-[12px] uppercase tracking-[0.1em] px-5 py-2.5
                 border border-white/15 text-[#8b95a9] hover:border-[#00d4ff]/60
                 hover:text-[#00d4ff] transition-all rounded-md w-fit"
        >
          Browse All →
        </a>
      </div>

      <!-- py-4 / -my-4 leaves room for the cards to rotate without being clipped -->
      <div
        class="flex gap-4 overflow-x-auto py-4 -my-4 -mx-1 px-1 snap-x snap-proximity
               [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
      >
        {#each templates as tmpl}
          <div class="shrink-0 w-[190px] sm:w-[210px] snap-start">
            <div
              use:tilt={{ max: 9, scale: 1.04, perspective: 700 }}
              class="group cursor-pointer overflow-hidden rounded-xl border border-white/[0.07]
                     bg-white/[0.025] transition-colors duration-300
                     hover:border-[#00ff88]/50 hover:bg-white/[0.04]"
            >
              <div class="h-[100px] bg-black/40 p-3.5 flex flex-col gap-[5px]">
                <div
                  class="h-[2px] rounded-full transition-all duration-300 group-hover:!w-[70%]"
                  style="width: 55%; background: {tmpl.accent};"
                ></div>
                <div class="h-[2px] rounded-full bg-white/[0.08]" style="width: 38%"></div>
                <div class="h-[2px] rounded-full bg-white/[0.08]" style="width: 85%"></div>
                <div class="h-[2px] rounded-full bg-white/[0.08]" style="width: 62%"></div>
                <div class="h-[3px] rounded-full mt-2.5" style="width: 28%; background: {tmpl.accent};"></div>
              </div>
              <div class="p-3.5">
                <p class="font-display text-[12px] font-bold mb-1">{tmpl.name}</p>
                <p class="font-mono text-[10px] text-[#8b95a9] tracking-[0.06em]">{tmpl.stack}</p>
              </div>
            </div>
          </div>
        {/each}
      </div>
    </section>

    <div class="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"></div>

    <!-- ─────────────────── FORK TOOLS ─────────────────── -->
    <section id="fork-tools" class="py-20 sm:py-24">
      <p class="font-mono text-[10px] text-[#00ff88] uppercase tracking-[0.28em] mb-3">// ForkTooling Suite</p>
      <h2 class="font-display text-[clamp(26px,4vw,42px)] font-bold tracking-[-0.03em] leading-[1.12] mb-3">
        GitHub-native.<br class="hidden sm:block" /> Zero friction.
      </h2>
      <p class="text-[14px] sm:text-[15px] text-[#8b95a9] max-w-[480px] leading-[1.65] mb-12">
        ForkTools wires your fork, CI pipeline, and deployment in one command. Ship on day one.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {#each forkTools as tool}
          <div
            use:tilt={{ max: 4, scale: 1.01 }}
            class="group relative overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.025]
                   p-6 sm:p-7 transition-colors duration-300
                   hover:border-[#00d4ff]/40 hover:bg-white/[0.04]"
          >
            <div
              class="spot spot-cyan pointer-events-none absolute inset-0 opacity-0 transition-opacity
                     duration-300 group-hover:opacity-100"
            ></div>
            <span
              class="absolute right-4 bottom-1 font-display text-[64px] sm:text-[72px] font-extrabold
                     text-white/[0.025] leading-none pointer-events-none select-none
                     group-hover:text-white/[0.05] transition-colors"
            >
              {tool.id}
            </span>
            <p class="relative font-mono text-[11px] text-[#00d4ff] tracking-[0.14em] mb-3">{tool.name}</p>
            <p class="relative text-[13px] text-[#8b95a9] leading-[1.65] max-w-[90%]">{tool.desc}</p>
          </div>
        {/each}
      </div>
    </section>

    <div class="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent"></div>

    <!-- ─────────────────── GITHUB CARD ─────────────────── -->
    <section class="py-16 sm:py-20">
      <div
        class="border border-white/[0.08] bg-white/[0.025] backdrop-blur-xl p-6 sm:p-7
               grid grid-cols-1 md:grid-cols-[auto_1fr_auto] items-center gap-6 rounded-xl"
      >
        <div class="w-11 h-11 border border-white/[0.08] bg-white/[0.04] flex items-center justify-center shrink-0 rounded-lg">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.55)"
               stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
          </svg>
        </div>

        <div>
          <h3 class="font-display text-[15px] sm:text-[16px] font-bold mb-1">GitHub Collaboration</h3>
          <p class="text-[13px] text-[#8b95a9] leading-[1.55]">
            Every FrameCode project is a real GitHub repo. No lock-in, no proprietary formats. Your code, your rules.
          </p>
        </div>

        <div class="flex gap-6 font-mono text-[11px] text-[#8b95a9]">
          {#each githubStats as s}
            <div class="text-center">
              <strong
                class="text-[#e8edf5] block text-[15px] tabular-nums"
                use:countUp={{ to: s.to, decimals: s.decimals, suffix: s.suffix }}
              >
                {s.to}{s.suffix}
              </strong>
              {s.label}
            </div>
          {/each}
        </div>
      </div>
    </section>

    <!-- ─────────────────── CTA BANNER ─────────────────── -->
    <section class="pb-20 sm:pb-24">
      <div use:reveal={{ y: 28 }}>
        <div
          class="border border-white/[0.1] py-14 sm:py-16 px-8 sm:px-12 text-center
                 relative overflow-hidden rounded-2xl"
          style="background: linear-gradient(145deg, rgba(0,255,136,0.05), rgba(0,212,255,0.03));"
        >
          <div
            class="absolute -top-24 inset-x-0 mx-auto w-[420px] h-[420px] rounded-full pointer-events-none"
            style="background: radial-gradient(circle, rgba(0,255,136,0.09), transparent 70%);"
          ></div>

          <h2 class="font-display text-[clamp(28px,5vw,38px)] font-extrabold tracking-[-0.03em] mb-3 relative z-10">
            Ready to ship?
          </h2>
          <p class="text-[14px] text-[#8b95a9] mb-8 relative z-10 max-w-md mx-auto">
            Start with a template. Customize in the IDE. Deploy in minutes.
          </p>

          <div class="flex justify-center gap-3 flex-wrap relative z-10">
            <a
              href="/auth/signup"
              use:magnetic
              class="inline-flex items-center font-mono text-[12px] uppercase tracking-[0.1em]
                     px-6 sm:px-7 py-[13px] bg-[#00ff88] text-black font-bold
                     hover:brightness-110 active:brightness-95 transition-all rounded-md
                     shadow-[0_0_32px_-6px_rgba(0,255,136,0.55)]"
            >
              Start Free — No card required
            </a>
            <a
              href="/docs"
              class="inline-flex items-center font-mono text-[12px] uppercase tracking-[0.1em]
                     px-6 sm:px-7 py-[12px] border border-white/15 text-[#8b95a9]
                     hover:border-[#00d4ff]/60 hover:text-[#00d4ff] transition-all rounded-md"
            >
              View Documentation
            </a>
          </div>

          <p class="font-mono text-[10px] text-[#5a6478] tracking-[0.12em] mt-7 relative z-10">
            $ npx create-framecode@latest my-app
          </p>
        </div>
      </div>
    </section>
  </div>
</div>

<style>
  /* -global- so Tailwind's animate-[blink_…] can find it (Svelte otherwise hashes the name) */
  @keyframes -global-blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }

  /* Cursor-tracking spotlight; --mx/--my are written by the tilt action */
  .spot {
    background: radial-gradient(
      420px circle at var(--mx, 50%) var(--my, 0%),
      rgba(0, 255, 136, 0.09),
      transparent 45%
    );
  }
  .spot-cyan {
    background: radial-gradient(
      420px circle at var(--mx, 50%) var(--my, 0%),
      rgba(0, 212, 255, 0.09),
      transparent 45%
    );
  }

  /* Perspective grid "floor" behind the terminal */
  .floor {
    position: absolute;
    left: 50%;
    bottom: -40px;
    width: 140%;
    height: 420px;
    transform: translateX(-50%) perspective(600px) rotateX(62deg);
    transform-origin: bottom;
    background-image:
      linear-gradient(rgba(0, 255, 136, 0.18) 1px, transparent 1px),
      linear-gradient(90deg, rgba(0, 255, 136, 0.18) 1px, transparent 1px);
    background-size: 56px 56px;
    -webkit-mask-image: linear-gradient(to top, black, transparent 85%);
    mask-image: linear-gradient(to top, black, transparent 85%);
    opacity: 0.35;
    pointer-events: none;
  }

  /* Smooth anchor scrolling, offset for the fixed nav. Better placed in app.css. */
  @media (prefers-reduced-motion: no-preference) {
    :global(html) {
      scroll-behavior: smooth;
    }
  }
  :global(html) {
    scroll-padding-top: 80px;
  }
</style>