import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { NAV_ITEMS, SITE_NAME, SOCIAL_LINKS, EMAIL_HREF } from '../../content/site';
import { CTA } from '../../content/home';
import { RouteLink, useRouter } from '../../lib/router';
import { useLenis } from '../../lib/smoothScroll';
import { EASE } from '../../lib/motion';
import { RollText } from '../ui/Fx';

export default function Navbar() {
  const { page } = useRouter();
  const lenis = useLenis();
  const [open, setOpen] = useState(false);
  const [hover, setHover] = useState(null);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();
  const menuBtn = useRef(null);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setScrolled(y > 12);
    setHidden(y > 240 && y > prev && !open);
  });

  // Lock scroll + Escape to close while the mobile sheet is open.
  useEffect(() => {
    if (!open) return undefined;
    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menuBtn.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      lenis?.start();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, lenis]);

  useEffect(() => setOpen(false), [page]);

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        animate={{ y: hidden ? '-110%' : '0%' }}
        transition={{ duration: 0.5, ease: EASE }}
      >
        <div className="shell pt-3 sm:pt-4">
          <nav
            aria-label="Primary"
            className={`flex h-[58px] items-center justify-between rounded-2xl border pl-3 pr-2 transition-[background-color,border-color,box-shadow] duration-500 ${
              scrolled || open
                ? 'border-white/70 bg-[#F6F3EE]/75 shadow-[0_10px_40px_-18px_rgba(16,18,23,0.35)] backdrop-blur-xl backdrop-saturate-150'
                : 'border-transparent bg-transparent'
            }`}
          >
            <RouteLink to="home" className="group flex items-center gap-3" aria-label={`${SITE_NAME} — home`}>
              <span
                aria-hidden="true"
                className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[11px] bg-gradient-to-br from-[#2E323B] to-[#16181D] font-display text-[13px] font-semibold tracking-[-0.02em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_6px_16px_-6px_rgba(16,18,23,0.6)] transition-transform duration-500 ease-expo group-hover:-rotate-6"
              >
                TB
                <span className="absolute bottom-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-signal" />
              </span>
              <span className="leading-none">
                <span className="block font-display text-[16px] font-semibold tracking-[-0.02em] text-ink">{SITE_NAME}</span>
                <span className="mt-1 hidden font-mono text-[10px] uppercase tracking-[0.16em] text-ink-400 sm:block">AI · Backend · Research</span>
              </span>
            </RouteLink>

            <ul className="relative hidden items-center gap-1 md:flex" onPointerLeave={() => setHover(null)}>
              {NAV_ITEMS.map((item) => {
                const active = page === item.page;
                return (
                  <li key={item.page} className="relative" onPointerEnter={() => setHover(item.page)}>
                    {hover === item.page && (
                      <motion.span
                        layoutId="nav-hover"
                        className="absolute inset-0 rounded-xl bg-white/80 shadow-hair"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <RouteLink
                      to={item.page}
                      aria-current={active ? 'page' : undefined}
                      className={`relative z-10 block rounded-xl px-4 py-2 text-[14px] font-medium transition-colors duration-300 ${
                        active ? 'text-ink' : 'text-ink-500 hover:text-ink'
                      }`}
                    >
                      <RollText>{item.name}</RollText>
                    </RouteLink>
                    {active && (
                      <motion.span
                        layoutId="nav-active"
                        aria-hidden="true"
                        className="absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-signal"
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                      />
                    )}
                  </li>
                );
              })}
            </ul>

            <div className="flex items-center gap-2">
              <a
                href={EMAIL_HREF}
                className="group hidden items-center gap-2.5 rounded-xl bg-ink py-1.5 pl-4 pr-1.5 text-[13.5px] font-semibold text-white shadow-lift transition-[background-color,transform] duration-300 hover:bg-ink-800 active:scale-[0.98] md:inline-flex"
              >
                <RollText>{CTA.primary}</RollText>
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-signal transition-transform duration-500 ease-expo group-hover:rotate-45">
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </a>
              <button
                ref={menuBtn}
                type="button"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-paper transition-transform duration-300 active:scale-95 md:hidden"
                onClick={() => setOpen((v) => !v)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? 'Close menu' : 'Open menu'}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={open ? 'x' : 'menu'}
                    className="absolute inset-0 flex items-center justify-center"
                    initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
                    animate={{ rotate: 0, scale: 1, opacity: 1 }}
                    exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
                    transition={{ duration: 0.4, ease: EASE }}
                  >
                    {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
                  </motion.span>
                </AnimatePresence>
              </button>
            </div>
          </nav>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className="fixed inset-0 z-40 flex flex-col bg-paper/95 px-5 pb-8 pt-28 backdrop-blur-xl md:hidden"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.6, ease: EASE }}
          >
            <ul className="flex flex-col">
              {NAV_ITEMS.map((item, i) => (
                <motion.li
                  key={item.page}
                  className="border-b border-ink/10"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.06, duration: 0.6, ease: EASE }}
                >
                  <RouteLink
                    to={item.page}
                    aria-current={page === item.page ? 'page' : undefined}
                    onClick={() => setOpen(false)}
                    className="flex items-baseline justify-between py-5 font-display text-5xl font-semibold tracking-[-0.022em]"
                  >
                    <span className={page === item.page ? 'text-ink' : 'text-ink-400'}>{item.name}</span>
                    <span className="label text-ink-400" aria-hidden="true">
                      0{i + 1}
                    </span>
                  </RouteLink>
                </motion.li>
              ))}
            </ul>
            <div className="mt-auto flex flex-wrap gap-2">
              {SOCIAL_LINKS.map((s) => (
                <a
                  key={s.id}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-ghost btn-sm"
                >
                  {s.label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
