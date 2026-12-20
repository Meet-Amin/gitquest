import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import type { ReactNode, ReactElement } from "react";
import { Button } from "./button";
export function Modal({
  title,
  description,
  trigger,
  children,
}: {
  title: string;
  description: string;
  trigger: ReactElement;
  children: ReactNode;
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/75" />
        <Dialog.Content className="fixed left-1/2 top-1/2 w-[min(92vw,480px)] max-h-[85dvh] overflow-auto -translate-1/2 rounded-xl border bg-card p-6">
          <Dialog.Title className="pr-9 text-2xl font-bold">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 mb-5 text-muted-foreground">
            {description}
          </Dialog.Description>
          {children}
          <Dialog.Close asChild>
            <Button
              aria-label="Close"
              className="absolute top-3 right-3"
              size="icon"
              variant="ghost"
            >
              <X />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
