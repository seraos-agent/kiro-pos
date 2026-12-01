---
inclusion: always
---

# Tech Stack & Code Standards

## Official Tech Stack
- **Framework:** Next.js (App Router). All routing uses `src/app/`.
- **Language:** TypeScript with `strict: true`. REQUIRED for every `.ts` and `.tsx` file.
- **Styling:** Tailwind CSS v4 + shadcn/ui (base color: Zinc, style: new-york).
- **Icons:** lucide-react.
- **State management:** Zustand (lightweight, no Redux). Most stores use `persist` with `localStorage`.
- **Testing:** Vitest + fast-check (property-based tests). Run `npm test`.
- **AI (optional):** an OpenAI-compatible API called only from the `/api/chat` route handler. The key stays on the server (`AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL`). The app must work with no key.

## Clean Code Rules
- Use **named exports** for every component except `page.tsx` and `layout.tsx`.
- Component names: **PascalCase** (for example `ProductCard`, `CartItem`).
- File names: **kebab-case** (for example `product-card.tsx`, `cart-store.ts`).
- Variables and functions: **camelCase**.
- One component per file.
- Separate logic from UI: put complex logic in custom hooks under `src/lib/hooks/`.
- **Do not branch on the preset name** (`preset === "fnb"`) for business behavior. Read the app's config with `getAppConfig(preset)` from `src/lib/app-registry.ts` (`serviceChargeRate`, `taxRate`, `features`, `activeModules`).

## Strict Prohibitions
- ❌ NEVER use the `any` type. Use `unknown` or define an explicit type.
- ❌ NEVER use `// @ts-ignore` or `// @ts-nocheck`.
- ❌ NEVER use inline styles. Use Tailwind classes.
- ❌ NEVER edit files in `src/components/ui/` by hand. Always use the shadcn/ui CLI.
- ❌ NEVER hardcode UI label strings. Keep them in constants (`*-labels.utils.ts`) so the UI can be translated later.
- ❌ NEVER commit secrets. `.env.local` stays out of git; `.env.example` documents the variables.

## Component Pattern
```tsx
// ✅ Correct
export function ProductCard({ name, price }: ProductCardProps) {
  return <div>...</div>
}

// ❌ Wrong
export default function ({ name, price }: any) {
  return <div>...</div>
}
```

## Zustand Store Pattern
- One store per domain (for example `cart-store.ts`, `catalog-store.ts`).
- Put every store in `src/store/`.
- Describe state and actions with a TypeScript interface.

```ts
// ✅ Example of a correct store
import { create } from "zustand"

interface CartState {
  items: CartItem[]
  addItem: (item: CartItem) => void
  removeItem: (id: string) => void
  clearCart: () => void
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  addItem: (item) => set((state) => ({ items: [...state.items, item] })),
  removeItem: (id) => set((state) => ({ items: state.items.filter((i) => i.id !== id) })),
  clearCart: () => set({ items: [] }),
}))
```

## Testing
- Money, stock and invoice rules are covered by property-based tests (`*.test.ts` next to the code). Change those rules and the tests together.
- Tests run in Node. `vitest.setup.ts` provides an in-memory `localStorage` for stores that use `persist`.
- Before submitting a change, run `npm test`, `npx tsc --noEmit`, `npm run lint` and `npm run build`.
