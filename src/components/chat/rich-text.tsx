import { splitBold } from "@/lib/chat/inline-format.utils"

interface RichTextProps {
  text: string
}

/** Renders assistant text with **bold** markers shown as bold. Line breaks are kept by the parent. */
export function RichText({ text }: RichTextProps) {
  return (
    <>
      {splitBold(text).map((segment, index) =>
        segment.bold ? (
          <strong key={index} className="font-semibold">
            {segment.text}
          </strong>
        ) : (
          <span key={index}>{segment.text}</span>
        )
      )}
    </>
  )
}
