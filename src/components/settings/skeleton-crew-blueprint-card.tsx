import Link from "next/link"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CAFE_MODULES, RETAIL_MODULES, SETTINGS_LABELS } from "@/lib/shift-labels.utils"

interface ModuleColumnProps {
  title: string
  modules: readonly string[]
  href: string
  linkLabel: string
}

function ModuleColumn({ title, modules, href, linkLabel }: ModuleColumnProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-lg border bg-muted/30 p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
        {modules.map((module) => (
          <li key={module} className="flex items-center gap-2">
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-primary" />
            <span className="min-w-0 break-words">{module}</span>
          </li>
        ))}
      </ul>
      <Link
        href={href}
        className="mt-auto inline-flex min-h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {linkLabel}
      </Link>
    </div>
  )
}

export function SkeletonCrewBlueprintCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{SETTINGS_LABELS.blueprintTitle}</CardTitle>
        <CardDescription>{SETTINGS_LABELS.blueprintDescription}</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ModuleColumn
          title={SETTINGS_LABELS.cafeModulesTitle}
          modules={CAFE_MODULES}
          href="/cafe"
          linkLabel={SETTINGS_LABELS.cafeAppLink}
        />
        <ModuleColumn
          title={SETTINGS_LABELS.retailModulesTitle}
          modules={RETAIL_MODULES}
          href="/retail"
          linkLabel={SETTINGS_LABELS.retailAppLink}
        />
      </CardContent>
    </Card>
  )
}
