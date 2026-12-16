"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useLenis } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function UserMotion() {
  const pathname = usePathname();
  const lenis = useLenis();

  useEffect(() => {
    if (!lenis) return;
    const update = () => ScrollTrigger.update();
    lenis.on("scroll", update);
    return () => {
      lenis.off("scroll", update);
    };
  }, [lenis]);

  useEffect(() => {
    const content = document.querySelector<HTMLElement>("[data-user-content]");
    if (!content) return;

    let ctx: gsap.Context | null = null;
    let raf = 0;
    let ready = false;

    const clear = () => {
      ctx?.revert();
      ctx = null;
      ready = false;
    };

    const setup = () => {
      raf = 0;
      if (content.querySelector("[data-user-skeleton]")) {
        clear();
        return;
      }
      if (ready || !content.querySelector("section")) return;
      ready = true;

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

      ctx = gsap.context(() => {
        const blocks = Array.from(content.querySelectorAll<HTMLElement>("section > *")).filter((element) => {
          if (element.tagName === "STYLE" || element.tagName === "SCRIPT") return false;
          const position = window.getComputedStyle(element).position;
          return position !== "fixed" && position !== "absolute" && position !== "sticky";
        });
        if (blocks.length === 0) return;

        gsap.set(blocks, { y: 18, autoAlpha: 0 });

        const fold = window.innerHeight * 0.92;
        const inView = blocks.filter((element) => element.getBoundingClientRect().top < fold);
        const below = blocks.filter((element) => !inView.includes(element));

        if (inView.length > 0) {
          gsap.to(inView, {
            y: 0,
            autoAlpha: 1,
            duration: 0.55,
            ease: "power3.out",
            stagger: 0.06,
            overwrite: "auto",
          });
        }

        if (below.length > 0) {
          ScrollTrigger.batch(below, {
            start: "top 92%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, {
                y: 0,
                autoAlpha: 1,
                duration: 0.55,
                ease: "power3.out",
                stagger: 0.06,
                overwrite: "auto",
              }),
          });
        }
      }, content);
    };

    const schedule = () => {
      if (raf) return;
      raf = requestAnimationFrame(setup);
    };

    const observer = new MutationObserver(schedule);
    observer.observe(content, { childList: true, subtree: true });
    setup();

    return () => {
      observer.disconnect();
      if (raf) cancelAnimationFrame(raf);
      clear();
    };
  }, [pathname]);

  return null;
}
