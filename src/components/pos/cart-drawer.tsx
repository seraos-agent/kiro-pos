"use client"
import * as Dialog from "@radix-ui/react-dialog"
import { CartPanel } from "@/components/pos/cart-panel"
import { X } from "lucide-react"
interface CartDrawerProps { open: boolean; onClose: () => void }
export function CartDrawer({ open, onClose }: CartDrawerProps) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50 md:hidden" />
        <Dialog.Content className="fixed bottom-0 left-0 right-0 z-50 h-[88vh] rounded-t-2xl overflow-hidden bg-surface border-t border-border md:hidden focus:outline-none" aria-describedby={undefined}>
          <Dialog.Title className="sr-only">Cart</Dialog.Title>
          <div className="flex items-center justify-between px-4 py-2 border-b border-border">
            <div className="w-10 h-1 rounded-full bg-border mx-auto" />
            <Dialog.Close asChild>
              <button onClick={onClose} className="ml-auto text-muted-foreground hover:text-foreground" aria-label="Close cart">
                <X size={18} />
              </button>
            </Dialog.Close>
          </div>
          <CartPanel className="h-[calc(88vh-44px)]" />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
