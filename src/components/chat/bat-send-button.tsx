"use client"

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react"
import { cn } from "@/lib/utils"

export interface BatSendHandle {
  /** Plays the fly-out-and-return animation. Ignored while a flight is running. */
  launch: () => void
}

interface BatSendButtonProps {
  ref?: Ref<BatSendHandle>
  onSend: () => void
  disabled: boolean
  ariaLabel: string
  className?: string
}

const BAT_SLEEP_SRC = "/bat-sleep.png"
const BAT_FLY_UP_SRC = "/bat-fly-up.png"
const BAT_FLY_DOWN_SRC = "/bat-fly-down.png"

const FLY_FRAME_CLASS =
  "absolute left-1/2 top-1 h-auto w-16 max-w-none -translate-x-1/2 object-contain drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)]"

function framesLoaded(image: HTMLImageElement | null): boolean {
  return image !== null && image.complete && image.naturalWidth > 0
}

const FLIGHT_MS = 1650
const FLAP_INTERVAL_MS = 105

/** Curved path with tilt and depth: lets go, climbs right, fades out, returns from the upper left. */
const FLIGHT_KEYFRAMES: Keyframe[] = [
  { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1, offset: 0 },
  { transform: "translate(-6px, 8px) scale(0.96) rotate(-14deg)", opacity: 1, offset: 0.12 },
  { transform: "translate(65px, -85px) scale(0.84) rotate(18deg)", opacity: 1, offset: 0.32 },
  { transform: "translate(150px, -195px) scale(0.58) rotate(24deg)", opacity: 0, offset: 0.48 },
  { transform: "translate(-165px, -170px) scale(0.6) rotate(-22deg)", opacity: 0, offset: 0.56 },
  { transform: "translate(-75px, -85px) scale(0.86) rotate(-16deg)", opacity: 1, offset: 0.74 },
  { transform: "translate(-14px, -18px) scale(0.98) rotate(8deg)", opacity: 1, offset: 0.9 },
  { transform: "translate(0, 0) scale(1) rotate(0deg)", opacity: 1, offset: 1 },
]

/**
 * Dark-mode send button: an illustrated bat hanging from the input box edge.
 * Sending happens immediately on click; the flight is decoration only.
 */
export function BatSendButton({ ref, onSend, disabled, ariaLabel, className }: BatSendButtonProps) {
  const flightRef = useRef<HTMLSpanElement>(null)
  const flyUpRef = useRef<HTMLImageElement>(null)
  const flyDownRef = useRef<HTMLImageElement>(null)
  const animationRef = useRef<Animation | null>(null)
  const flapTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const [flying, setFlying] = useState(false)
  const [wingsUp, setWingsUp] = useState(true)

  // Stop timers and animations if the input unmounts mid-flight.
  useEffect(() => {
    return () => {
      if (flapTimerRef.current) clearInterval(flapTimerRef.current)
      animationRef.current?.cancel()
    }
  }, [])

  useImperativeHandle(ref, () => ({
    launch: () => {
      const el = flightRef.current
      if (!el) return

      // A new send restarts the flight from the beginning. Detach the old handlers first:
      // the cancel event fires asynchronously and would otherwise end the new flight.
      const previous = animationRef.current
      if (previous) {
        previous.onfinish = null
        previous.oncancel = null
        previous.cancel()
      }
      if (flapTimerRef.current) clearInterval(flapTimerRef.current)

      // The flapping frames sit in the DOM from the start, so they are normally loaded by now.
      // On a slow connection they may not be: then the sleeping bat itself flies, so the bat
      // never vanishes into an empty space.
      if (framesLoaded(flyUpRef.current) && framesLoaded(flyDownRef.current)) {
        setWingsUp(true)
        setFlying(true)
        flapTimerRef.current = setInterval(() => setWingsUp((up) => !up), FLAP_INTERVAL_MS)
      }

      const animation = el.animate(FLIGHT_KEYFRAMES, { duration: FLIGHT_MS, easing: "ease-in-out" })
      animationRef.current = animation
      const finish = (): void => {
        if (animationRef.current !== animation) return
        if (flapTimerRef.current) clearInterval(flapTimerRef.current)
        flapTimerRef.current = null
        animationRef.current = null
        setFlying(false)
      }
      animation.onfinish = finish
      animation.oncancel = finish
    },
  }))

  return (
    <button
      type="button"
      onClick={onSend}
      disabled={disabled}
      aria-label={ariaLabel}
      className={cn(
        "group flex cursor-pointer justify-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed",
        className
      )}
    >
      {/* Fixed box sized by the sleeping bat, so the button never jumps when frames swap. */}
      <span ref={flightRef} className="pointer-events-none relative block origin-center">
        <span
          className={cn(
            "block origin-top animate-[bat-sway_3.6s_ease-in-out_infinite]",
            flying && "invisible"
          )}
        >
          {/* Plain <img>: tiny static sprites, no next/image optimization needed. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BAT_SLEEP_SRC}
            alt=""
            aria-hidden="true"
            draggable={false}
            className={cn(
              "h-11 w-auto origin-top object-contain opacity-100 drop-shadow-[0_3px_4px_rgba(0,0,0,0.35)] transition-transform duration-300",
              !disabled && "group-hover:scale-105"
            )}
          />
        </span>
        {/* Both wing frames are always mounted (hidden) so the browser loads them up front. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={flyUpRef}
          src={BAT_FLY_UP_SRC}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={cn(FLY_FRAME_CLASS, !(flying && wingsUp) && "invisible")}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={flyDownRef}
          src={BAT_FLY_DOWN_SRC}
          alt=""
          aria-hidden="true"
          draggable={false}
          className={cn(FLY_FRAME_CLASS, !(flying && !wingsUp) && "invisible")}
        />
      </span>
    </button>
  )
}
