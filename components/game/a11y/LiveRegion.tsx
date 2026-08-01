"use client";

import { useEffect, useRef } from "react";

import styles from "./A11y.module.css";

export interface LiveRegionProps {
  message: string;
  deferInitialAnnouncement?: boolean;
  className?: string;
}

export function LiveRegion({
  message,
  deferInitialAnnouncement = false,
  className,
}: LiveRegionProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  const classes = className
    ? `${styles.visuallyHidden} ${className}`
    : styles.visuallyHidden;

  useEffect(() => {
    if (!deferInitialAnnouncement || regionRef.current === null) {
      return;
    }
    if (regionRef.current.textContent !== message) {
      regionRef.current.textContent = message;
    }
  }, [deferInitialAnnouncement, message]);

  return (
    <div
      aria-atomic="true"
      aria-live="polite"
      className={classes}
      ref={regionRef}
      role="status"
    >
      {deferInitialAnnouncement ? null : message}
    </div>
  );
}
