"use client";

import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";

import {
  PIXEL_ASSET_MANIFEST,
  withDeploymentBasePath,
} from "@/lib/visual";

import styles from "./Dialog.module.css";

export type DialogLayout = "desktop" | "mobile";
export type DialogVariant = "help" | "stage-clear" | "confirm-reset";
export type DialogEscapeAction = "close" | "block";
export type ModalStateHandler = (isOpen: boolean) => void;

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

const GAME_INPUT_KEYS = new Set([
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
  "ArrowLeft",
  "w",
  "a",
  "s",
  "d",
  "W",
  "A",
  "S",
  "D",
]);

function focusOrder(element: HTMLElement): number {
  const value = Number(element.dataset.modalFocusOrder);
  return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
}

export function getDialogFocusableElements(
  dialog: HTMLElement,
): readonly HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((element) => !element.hasAttribute("disabled"))
    .sort((first, second) => focusOrder(first) - focusOrder(second));
}

export interface ModalDialogProps {
  open: boolean;
  ariaLabel: string;
  children: ReactNode;
  variant: DialogVariant;
  sourceNodeId: string;
  layout?: DialogLayout;
  initialFocusOrder?: number;
  escapeAction?: DialogEscapeAction;
  onRequestClose?: () => void;
  onModalState?: ModalStateHandler;
  returnFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

export function ModalDialog({
  open,
  ariaLabel,
  children,
  variant,
  sourceNodeId,
  layout = "desktop",
  initialFocusOrder = 1,
  escapeAction = "block",
  onRequestClose,
  onModalState,
  returnFocusRef,
  className,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const originFocusRef = useRef<HTMLElement | null>(null);
  const closeHandlerRef = useRef(onRequestClose);
  const modalStateHandlerRef = useRef(onModalState);

  useEffect(() => {
    closeHandlerRef.current = onRequestClose;
    modalStateHandlerRef.current = onModalState;
  });

  useEffect(() => {
    if (!open) {
      return;
    }

    const dialog = dialogRef.current;
    if (dialog === null) {
      return;
    }
    const dialogElement: HTMLDivElement = dialog;

    originFocusRef.current =
      returnFocusRef?.current ??
      (document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null);
    modalStateHandlerRef.current?.(true);

    const focusable = getDialogFocusableElements(dialogElement);
    const initialFocus =
      focusable.find(
        (element) => focusOrder(element) === initialFocusOrder,
      ) ?? focusable[0] ?? dialogElement;
    initialFocus.focus();

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === "Tab") {
        event.preventDefault();
        event.stopPropagation();

        const elements = getDialogFocusableElements(dialogElement);
        if (elements.length === 0) {
          dialogElement.focus();
          return;
        }

        const activeIndex = elements.indexOf(
          document.activeElement as HTMLElement,
        );
        const nextIndex = event.shiftKey
          ? activeIndex <= 0
            ? elements.length - 1
            : activeIndex - 1
          : activeIndex < 0 || activeIndex === elements.length - 1
            ? 0
            : activeIndex + 1;
        elements[nextIndex].focus();
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        if (escapeAction === "close") {
          closeHandlerRef.current?.();
        }
        return;
      }

      if (GAME_INPUT_KEYS.has(event.key)) {
        event.stopPropagation();
      }
    }

    function handleFocusIn(event: FocusEvent): void {
      if (!dialogElement.contains(event.target as Node)) {
        const first =
          getDialogFocusableElements(dialogElement)[0] ?? dialogElement;
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown, true);
    document.addEventListener("focusin", handleFocusIn);

    return () => {
      document.removeEventListener("keydown", handleKeyDown, true);
      document.removeEventListener("focusin", handleFocusIn);
      modalStateHandlerRef.current?.(false);

      const originFocus = originFocusRef.current;
      if (originFocus?.isConnected) {
        originFocus.focus();
      }
      originFocusRef.current = null;
    };
  }, [escapeAction, initialFocusOrder, open, returnFocusRef]);

  if (!open) {
    return null;
  }

  const dialogClasses = [
    styles.dialog,
    layout === "mobile" ? styles.dialogMobile : styles.dialogDesktop,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  function stopClick(event: ReactMouseEvent<HTMLDivElement>): void {
    event.stopPropagation();
  }

  function stopPointer(event: ReactPointerEvent<HTMLDivElement>): void {
    event.stopPropagation();
  }

  function stopKey(event: ReactKeyboardEvent<HTMLDivElement>): void {
    event.stopPropagation();
  }

  return (
    <div
      className={styles.modalLayer}
      data-dialog-open="true"
      onClick={stopClick}
      onKeyDown={stopKey}
      onKeyUp={stopKey}
      onPointerDown={stopPointer}
      onPointerUp={stopPointer}
    >
      <div
        aria-hidden="true"
        className={styles.scrim}
        data-figma-node-id={PIXEL_ASSET_MANIFEST.effects.scrim.figmaNodeId}
        data-testid="modal-scrim"
        style={{
          backgroundImage: `url("${withDeploymentBasePath(PIXEL_ASSET_MANIFEST.effects.scrim.path)}")`,
        }}
      />
      <div
        aria-label={ariaLabel}
        aria-modal="true"
        className={dialogClasses}
        data-dialog-layout={layout}
        data-dialog-variant={variant}
        data-figma-node-id="100:8098"
        data-source-node-id={sourceNodeId}
        ref={dialogRef}
        role="dialog"
        tabIndex={-1}
      >
        {children}
      </div>
    </div>
  );
}
