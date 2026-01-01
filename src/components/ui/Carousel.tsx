"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import styles from "./Carousel.module.css";

type CarouselProps = {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  itemCount: number;
  scrollStep?: number;
  isLoading?: boolean;
};

export function Carousel({
  title,
  actions,
  children,
  itemCount,
  scrollStep = 320,
  isLoading = false,
}: CarouselProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [showArrows, setShowArrows] = useState(false);

  useLayoutEffect(() => {
    if (isLoading) {
      setShowArrows(false);
      return;
    }

    const updateArrows = () => {
      if (!containerRef.current) return;
      setShowArrows(
        containerRef.current.scrollWidth >
          containerRef.current.clientWidth
      );
    };

    updateArrows();
    window.addEventListener("resize", updateArrows);
    return () => window.removeEventListener("resize", updateArrows);
  }, [isLoading, itemCount]);

  const scrollCarousel = (direction: "left" | "right") => {
    if (!containerRef.current) return;
    containerRef.current.scrollBy({
      left: direction === "left" ? -scrollStep : scrollStep,
      behavior: "smooth",
    });
  };

  return (
    <section className={styles.carouselSection}>
      <div className={styles.sectionHeader}>
        <div>{title}</div>
        <div className={styles.carouselControls}>
          {showArrows && (
            <>
              <button
                onClick={() => scrollCarousel("left")}
                className={styles.carouselButton}
                aria-label="Scroll left"
                type="button"
              >
                <LuChevronLeft size={20} />
              </button>
              <button
                onClick={() => scrollCarousel("right")}
                className={styles.carouselButton}
                aria-label="Scroll right"
                type="button"
              >
                <LuChevronRight size={20} />
              </button>
            </>
          )}
          {actions}
        </div>
      </div>
      <div className={styles.carouselContainer} ref={containerRef}>
        {children}
      </div>
    </section>
  );
}
