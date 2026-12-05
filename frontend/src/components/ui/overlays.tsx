/* Radix-based overlays: Dialog, DropdownMenu, Tooltip, Select, Tabs, Accordion. */
import * as AccordionPrimitive from "@radix-ui/react-accordion";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import * as SelectPrimitive from "@radix-ui/react-select";
import * as TabsPrimitive from "@radix-ui/react-tabs";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { Check, ChevronDown, X } from "lucide-react";
import { type ComponentProps, type ReactNode, useState } from "react";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/* ---------- Dialog ---------- */
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className, children, side, ...p
}: ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right" }) {
  const { t } = useTranslation();
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] ds-overlay" />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 flex flex-col border bg-card shadow-2xl outline-none",
          side === "left"
            ? "ds-sheet-left inset-y-0 left-0 w-72 max-w-[85vw]"
            : side === "right"
              ? "ds-sheet-right inset-y-0 right-0 w-full max-w-xl overscroll-contain"
              : "ds-pop left-1/2 top-1/2 max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto overscroll-contain rounded-xl sm:max-h-[90dvh] sm:w-[calc(100%-2rem)]",
          className,
        )}
        {...p}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-3 top-3 z-10 cursor-pointer rounded-md p-1.5 text-muted-foreground hover:bg-muted pointer-coarse:p-2.5" aria-label={t("common.close")}>
          <X className="size-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
export function DialogHeader({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 border-b p-5 pr-12", className)} {...p} />;
}
export function DialogTitle({ className, ...p }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("text-lg font-semibold", className)} {...p} />;
}
export function DialogDescription({ className, ...p }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn("text-sm text-muted-foreground", className)} {...p} />;
}

/* ---------- Dropdown ---------- */
export const DropdownMenu = DropdownPrimitive.Root;
export const DropdownMenuTrigger = DropdownPrimitive.Trigger;
export function DropdownMenuContent({ className, align = "end", ...p }: ComponentProps<typeof DropdownPrimitive.Content>) {
  return (
    <DropdownPrimitive.Portal>
      <DropdownPrimitive.Content
        align={align}
        sideOffset={6}
        collisionPadding={8}
        className={cn("ds-menu z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-48 overflow-y-auto overscroll-contain rounded-lg border bg-card p-1 text-card-foreground shadow-lg", className)}
        {...p}
      />
    </DropdownPrimitive.Portal>
  );
}
export function DropdownMenuItem({ className, ...p }: ComponentProps<typeof DropdownPrimitive.Item>) {
  return (
    <DropdownPrimitive.Item
      className={cn("flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-sm outline-none pointer-coarse:min-h-11 data-[highlighted]:bg-muted [&_svg]:size-4", className)}
      {...p}
    />
  );
}
export function DropdownMenuLabel({ className, ...p }: ComponentProps<typeof DropdownPrimitive.Label>) {
  return <DropdownPrimitive.Label className={cn("px-2 py-1.5 text-xs font-semibold text-muted-foreground", className)} {...p} />;
}
export function DropdownMenuSeparator({ className, ...p }: ComponentProps<typeof DropdownPrimitive.Separator>) {
  return <DropdownPrimitive.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} {...p} />;
}

/* ---------- Tooltip ---------- */
export const TooltipProvider = TooltipPrimitive.Provider;
/** `tapToOpen`: a click/tap toggles the tooltip, so information is reachable on touch screens (which have no hover). */
export function Tooltip({ content, children, side = "top", tapToOpen = false }: { content: ReactNode; children: ReactNode; side?: "top" | "right" | "bottom" | "left"; tapToOpen?: boolean }) {
  const [open, setOpen] = useState(false);
  const control = tapToOpen ? { open, onOpenChange: setOpen } : {};
  return (
    <TooltipPrimitive.Root {...control}>
      <TooltipPrimitive.Trigger asChild onClick={tapToOpen ? (e) => { e.preventDefault(); setOpen((o) => !o); } : undefined}>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content side={side} sideOffset={6} className="ds-menu z-50 max-w-xs rounded-md bg-foreground px-2.5 py-1.5 text-xs text-background shadow-md">
          {content}
          <TooltipPrimitive.Arrow className="fill-foreground" />
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

/* ---------- Select ---------- */
export interface Option { value: string; label: string }
export function Select({
  value, onValueChange, options, placeholder, className, ariaLabel, disabled,
}: { value: string; onValueChange: (v: string) => void; options: Option[]; placeholder?: string; className?: string; ariaLabel?: string; disabled?: boolean }) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onValueChange} disabled={disabled}>
      <SelectPrimitive.Trigger
        aria-label={ariaLabel}
        className={cn("flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-md border pointer-coarse:h-11 pointer-coarse:text-base border-input bg-card px-3 text-sm shadow-xs transition-[border-color,box-shadow] duration-150 hover:border-foreground/25 focus-visible:outline-2 focus-visible:outline-ring data-[placeholder]:text-muted-foreground", className)}
      >
        <span className="min-w-0 truncate"><SelectPrimitive.Value placeholder={placeholder} /></span>
        <SelectPrimitive.Icon><ChevronDown className="size-4 shrink-0 opacity-60" /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" sideOffset={4} collisionPadding={8} className="ds-menu z-50 max-h-[min(18rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border bg-card shadow-lg">
          <SelectPrimitive.Viewport className="p-1">
            {options.map((o) => (
              <SelectPrimitive.Item
                key={o.value}
                value={o.value}
                className="relative flex cursor-pointer select-none items-center rounded-md py-1.5 pl-7 pr-2 text-sm outline-none pointer-coarse:py-3 data-[highlighted]:bg-muted"
              >
                <SelectPrimitive.ItemIndicator className="absolute left-2"><Check className="size-3.5" /></SelectPrimitive.ItemIndicator>
                <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}

/* ---------- Tabs ---------- */
export const Tabs = TabsPrimitive.Root;
export function TabsList({ className, ...p }: ComponentProps<typeof TabsPrimitive.List>) {
  return <TabsPrimitive.List className={cn("inline-flex h-10 max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-muted p-1 ring-1 ring-inset ring-border/70 scroll-thin pointer-coarse:h-auto", className)} {...p} />;
}
export function TabsTrigger({ className, ...p }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn("inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm pointer-coarse:min-w-11 pointer-coarse:justify-center pointer-coarse:py-3 font-medium text-muted-foreground transition-[color,background-color,box-shadow] duration-200 hover:text-foreground data-[state=active]:bg-card data-[state=active]:text-foreground data-[state=active]:shadow-sm [&_svg]:size-4", className)}
      {...p}
    />
  );
}
export function TabsContent({ className, ...p }: ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn("ds-tab mt-4 outline-none", className)} {...p} />;
}

/* ---------- Accordion ---------- */
export const Accordion = AccordionPrimitive.Root;
export function AccordionItem({ className, ...p }: ComponentProps<typeof AccordionPrimitive.Item>) {
  return <AccordionPrimitive.Item className={cn("border-b last:border-b-0", className)} {...p} />;
}
export function AccordionTrigger({ className, children, ...p }: ComponentProps<typeof AccordionPrimitive.Trigger>) {
  return (
    <AccordionPrimitive.Header className="flex">
      <AccordionPrimitive.Trigger
        className={cn("group flex flex-1 cursor-pointer items-center justify-between py-3.5 text-left pointer-coarse:min-h-11 text-sm font-medium hover:text-primary", className)}
        {...p}
      >
        {children}
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" />
      </AccordionPrimitive.Trigger>
    </AccordionPrimitive.Header>
  );
}
export function AccordionContent({ className, ...p }: ComponentProps<typeof AccordionPrimitive.Content>) {
  return <AccordionPrimitive.Content className={cn("pb-4 text-sm text-muted-foreground", className)} {...p} />;
}
