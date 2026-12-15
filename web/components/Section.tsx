"use client";

// Section: one editorial block. A page number and kicker, a serif title with
// a brass rule, an optional lede, then the content. The head and the body
// rise in once as they enter the viewport.
//
// Fail-safe: the server HTML (and a page with no script) shows everything.
// Only after mount, and only without reduced motion, does an element that is
// not yet in view snap to its hidden start, ready to rise when it arrives.

import { motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";

export type SectionProps = {
  id?: string;
  /** page number shown before the kicker, like a magazine page: "02" */
  pageNo?: string;
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  /** "paper" sits on the page; "raised" gets a lighter band; "night" is the dark band */
  tone?: "paper" | "raised" | "night";
  /** head beside the content on lg (editorial split) instead of above it */
  split?: boolean;
  children?: ReactNode;
  className?: string;
};

const EASE = [0.22, 1, 0.36, 1] as const;

function useRise(delay = 0) {
  const ref = useRef<HTMLElement | null>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.2 });
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!reduce) setArmed(true);
  }, [reduce]);
  const shown = !armed || inView;
  return {
    ref,
    initial: false as const,
    animate: shown
      ? { opacity: 1, y: 0, transition: { duration: armed ? 0.7 : 0, ease: EASE, delay } }
      : { opacity: 0, y: 22, transition: { duration: 0 } },
  };
}

export function Section({
  id,
  pageNo,
  kicker,
  title,
  lede,
  tone = "paper",
  split = false,
  children,
  className = "",
}: SectionProps) {
  const head = useRise();
  const body = useRise(0.08);
  const titleId = id ? `${id}-title` : undefined;

  return (
    <section
      id={id}
      aria-labelledby={titleId}
      data-tone={tone}
      className={`group/section relative scroll-mt-28 py-16 sm:py-20 lg:py-24 ${
        tone === "raised"
          ? "border-y border-hairline bg-paper-raised/70"
          : tone === "night"
            ? "overflow-hidden bg-night text-moon"
            : ""
      } ${className}`}
    >
      <div
        className={`mx-auto w-full max-w-6xl px-5 sm:px-8 ${
          split ? "lg:grid lg:grid-cols-12 lg:gap-x-12" : ""
        }`}
      >
        <motion.header
          ref={head.ref as Ref<HTMLElement>}
          initial={head.initial}
          animate={head.animate}
          className={split ? "lg:col-span-4" : "max-w-3xl"}
        >
          <p
            className={`kicker flex items-center gap-3 border-t-2 pt-4 ${
              tone === "night" ? "border-moon/80 !text-brass" : "border-ink"
            }`}
          >
            {pageNo && (
              <span className={`font-display text-lg italic normal-case tracking-normal ${tone === "night" ? "text-moon" : "text-brass-ink"}`}>
                №&thinsp;{pageNo}
              </span>
            )}
            <span>{kicker}</span>
          </p>
          <h2
            id={titleId}
            className={`mt-5 font-display text-[clamp(2.2rem,1.3rem+3vw,4.1rem)] leading-[0.98] tracking-[-0.025em] [&_em]:italic ${
              tone === "night" ? "text-moon [&_em]:text-brass" : "text-ink [&_em]:text-navy-600"
            }`}
          >
            {title}
          </h2>
          {lede && (
            <div className={`mt-5 max-w-2xl text-lg leading-relaxed ${tone === "night" ? "text-moon-soft" : "text-ink-soft"}`}>{lede}</div>
          )}
        </motion.header>

        {children && (
          <motion.div
            ref={body.ref as Ref<HTMLDivElement>}
            initial={body.initial}
            animate={body.animate}
            className={split ? "mt-10 min-w-0 lg:col-span-8 lg:mt-0" : "mt-10 min-w-0 sm:mt-12"}
          >
            {children}
          </motion.div>
        )}
      </div>
    </section>
  );
}

export default Section;
