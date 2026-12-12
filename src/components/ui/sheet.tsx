"use client";

import { AnimatePresence, motion, useDragControls } from "framer-motion";
import { X } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useIsMobile, useMounted } from "@/hooks/use-media";
import { cn } from "@/lib/utils";
import { useOverlays } from "@/stores/ui";
import { Button, IconButton } from "./button";

/**
 * Where sheets render. Inside the phone frame they are placed over the frame
 * only; everywhere else they are portalled to the page body.
 */
interface OverlayRoot {
  el: HTMLElement | null;
  framed: boolean;
}

const OverlayRootContext = createContext<OverlayRoot>({ el: null, framed: false });

export const OverlayRootProvider = OverlayRootContext.Provider;

type Size = "sm" | "md" | "lg" | "xl";

const dialogWidth: Record<Size, string> = {
  sm: "max-w-[400px]",
  md: "max-w-[480px]",
  lg: "max-w-[640px]",
  xl: "max-w-[880px]",
};

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: Size;
  /** `full` takes the whole height on phones. */
  height?: "auto" | "full";
  dismissible?: boolean;
  className?: string;
  bodyClassName?: string;
}

export function Sheet(props: SheetProps) {
  const mounted = useMounted();
  const root = useContext(OverlayRootContext);
  if (!mounted || (root.framed && !root.el)) return null;
  const target = root.el ?? document.body;
  return createPortal(
    <AnimatePresence>{props.open ? <SheetPanel key="panel" {...props} framed={root.framed} /> : null}</AnimatePresence>,
    target,
  );
}

function SheetPanel({
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = "md",
  height = "auto",
  dismissible = true,
  framed,
  className,
  bodyClassName,
}: SheetProps & { framed: boolean }) {
  const id = useId();
  const isMobile = useIsMobile();
  const asSheet = framed || isMobile;
  const controls = useDragControls();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const push = useOverlays((s) => s.push);
  const remove = useOverlays((s) => s.remove);
  const isTop = useOverlays((s) => s.stack[s.stack.length - 1] === id);

  useEffect(() => {
    push(id);
    return () => remove(id);
  }, [id, push, remove]);

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true });
  }, []);

  const close = useCallback(() => {
    if (dismissible) onCloseRef.current();
  }, [dismissible]);

  useEffect(() => {
    if (!isTop) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isTop, close]);

  return (
    <motion.div
      className={cn(
        framed ? "absolute" : "fixed",
        "inset-0 z-[80] flex",
        asSheet ? "items-end" : "items-center justify-center p-6",
        isTop ? "pointer-events-auto" : "pointer-events-none invisible",
      )}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.18 } }}
      transition={{ duration: 0.2 }}
    >
      <div
        className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
        onClick={close}
        aria-hidden
      />
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          "relative flex min-h-0 w-full flex-col overflow-hidden border border-line bg-surface shadow-2xl outline-none",
          asSheet
            ? cn("rounded-t-[28px] border-b-0", height === "full" ? "h-[94%]" : "max-h-[92%]")
            : cn("rounded-3xl", dialogWidth[size], height === "full" ? "h-[min(760px,90dvh)]" : "max-h-[88dvh]"),
          className,
        )}
        initial={asSheet ? { y: "100%" } : { opacity: 0, scale: 0.95, y: 12 }}
        animate={asSheet ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
        exit={asSheet ? { y: "100%" } : { opacity: 0, scale: 0.97, y: 8 }}
        transition={{ type: "spring", stiffness: 420, damping: 40, mass: 0.9 }}
        drag={asSheet && dismissible ? "y" : false}
        dragControls={controls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.55 }}
        onDragEnd={(_, info) => {
          if (info.offset.y > 110 || info.velocity.y > 600) close();
        }}
      >
        {asSheet ? (
          <div
            className="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1"
            onPointerDown={(event) => dismissible && controls.start(event)}
          >
            <span className="h-1.5 w-10 rounded-full bg-white/20" />
          </div>
        ) : null}

        {title ? (
          <div
            className="flex shrink-0 touch-none items-start gap-3 px-5 pt-3 pb-3"
            onPointerDown={(event) => asSheet && dismissible && controls.start(event)}
          >
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold leading-snug">{title}</h2>
              {subtitle ? <p className="mt-0.5 text-sm text-ink-2">{subtitle}</p> : null}
            </div>
            {dismissible ? (
              <IconButton label="Close" tone="surface" className="-mr-1 size-9" onClick={close} onPointerDown={(e) => e.stopPropagation()}>
                <X className="size-[18px]" />
              </IconButton>
            ) : null}
          </div>
        ) : null}

        <div
          className={cn(
            "scroll-area min-h-0 flex-1 px-5",
            footer ? "pb-4" : "pb-[max(20px,env(safe-area-inset-bottom))]",
            !title && !asSheet && "pt-5",
            bodyClassName,
          )}
        >
          {children}
        </div>

        {footer ? (
          <div className="shrink-0 border-t border-line px-5 pt-3.5 pb-[max(16px,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        ) : null}
      </motion.div>
    </motion.div>
  );
}

export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  danger,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  text?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet
      open={open}
      onClose={loading ? () => {} : onClose}
      size="sm"
      dismissible={!loading}
      footer={
        <div className="flex gap-3">
          <Button variant="secondary" block onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button variant={danger ? "danger" : "primary"} block onClick={onConfirm} loading={loading}>
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="pt-1 pb-2">
        <h2 className="text-lg font-bold">{title}</h2>
        {text ? <div className="mt-2 text-sm leading-relaxed text-ink-2">{text}</div> : null}
      </div>
    </Sheet>
  );
}
