"use client";

import { useEffect, useRef } from "react";

import styles from "./A11y.module.css";

export interface LiveRegionProps {
  message: string;
  announcementKey?: string | number;
  deferInitialAnnouncement?: boolean;
  className?: string;
}

export function LiveRegion({
  message,
  announcementKey,
  deferInitialAnnouncement = false,
  className,
}: LiveRegionProps) {
  const regionRef = useRef<HTMLDivElement>(null);
  const announcementRef = useRef<{
    key: string | number | undefined;
    message: string;
  } | null>(null);
  const pendingUpdateRef = useRef(0);
  const classes = className
    ? `${styles.visuallyHidden} ${className}`
    : styles.visuallyHidden;

  useEffect(() => {
    const region = regionRef.current;
    if (region === null) {
      return;
    }

    const updateId = pendingUpdateRef.current + 1;
    pendingUpdateRef.current = updateId;
    const previous = announcementRef.current;
    announcementRef.current = { key: announcementKey, message };

    if (previous === null || previous.message !== message) {
      if (deferInitialAnnouncement) {
        region.textContent = message;
      }
      return;
    }
    if (
      previous.message === message &&
      Object.is(previous.key, announcementKey)
    ) {
      return;
    }

    region.textContent = "";
    window.setTimeout(() => {
      if (
        pendingUpdateRef.current === updateId &&
        region.isConnected &&
        regionRef.current === region
      ) {
        region.textContent = message;
      }
    }, 50);
  }, [announcementKey, deferInitialAnnouncement, message]);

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
