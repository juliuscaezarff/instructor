import "./wdyr"
import { useEffect, useState, type CSSProperties } from "react"
import { createRoot } from "react-dom/client"
import { LiquidMetal } from "@paper-design/shaders-react"
import { Minus, Square, X } from "lucide-react"
import instructorLogoMask from "./assets/app-icons/instructor-logo-mask.svg?url"
import "./styles/globals.css"

const primaryButtonClass =
  "h-7 w-full px-3 bg-primary text-primary-foreground rounded-lg text-sm font-medium transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.97] shadow-[0_0_0_0.5px_rgb(23,23,23),inset_0_0_0_1px_rgba(255,255,255,0.14)] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/70"

const secondaryButtonClass =
  "h-7 w-full px-3 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium transition-[background-color,transform] duration-150 hover:bg-secondary/80 active:scale-[0.97] border border-input shadow-sm shadow-black/5 outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/70"

function startAuth() {
  if (window.desktopApi?.startAuthFlow) {
    window.desktopApi.startAuthFlow()
    return
  }
  console.error("Desktop API not available")
}

function LoginWindowControls() {
  const [isMaximized, setIsMaximized] = useState(false)
  const [hasNativeFrame, setHasNativeFrame] = useState(false)
  const isWindows = window.desktopApi?.platform === "win32"

  useEffect(() => {
    if (!isWindows || !window.desktopApi?.getWindowFrameState) return
    window.desktopApi
      .getWindowFrameState()
      .then(setHasNativeFrame)
      .catch(() => setHasNativeFrame(false))
  }, [isWindows])

  useEffect(() => {
    if (!isWindows || !window.desktopApi?.windowIsMaximized) return
    const check = async () => {
      setIsMaximized((await window.desktopApi.windowIsMaximized()) ?? false)
    }
    void check()
    window.addEventListener("focus", check)
    return () => window.removeEventListener("focus", check)
  }, [isWindows])

  if (!isWindows || hasNativeFrame) return null

  return (
    <div
      className="absolute inset-x-0 top-0 z-20 flex h-8 items-center"
      style={{ WebkitAppRegion: "drag" } as CSSProperties}
    >
      <div
        className="ml-auto flex h-full items-center"
        style={{ WebkitAppRegion: "no-drag" } as CSSProperties}
      >
        <button
          type="button"
          className="flex h-full w-10 items-center justify-center text-muted-foreground outline-none hover:bg-foreground/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary/70"
          aria-label="Minimize"
          onClick={() => void window.desktopApi?.windowMinimize()}
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="flex h-full w-10 items-center justify-center text-muted-foreground outline-none hover:bg-foreground/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary/70"
          aria-label={isMaximized ? "Restore" : "Maximize"}
          onClick={async () => {
            await window.desktopApi?.windowMaximize()
            setIsMaximized((await window.desktopApi?.windowIsMaximized()) ?? false)
          }}
        >
          <Square className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          className="flex h-full w-10 items-center justify-center text-muted-foreground outline-none hover:bg-red-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary/70"
          aria-label="Close"
          onClick={() => void window.desktopApi?.windowClose()}
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setReduced(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  return reduced
}

function LoginPage() {
  const prefersReducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    if (!window.desktopApi?.onAuthSuccess) return
    return window.desktopApi.onAuthSuccess((user) => {
      console.log("[Login] Auth success received:", user?.email)
    })
  }, [])

  return (
    <div
      className="relative h-full overflow-hidden bg-background text-foreground antialiased"
      style={{ WebkitAppRegion: "drag" } as CSSProperties}
    >
      <LoginWindowControls />

      <main
        className="relative z-10 flex h-full flex-col items-center justify-center px-6"
        style={{ WebkitAppRegion: "no-drag" } as CSSProperties}
      >
        <div className="flex w-[300px] flex-col items-center">
          <div
            className="mb-8 flex h-28 w-full items-center justify-center overflow-visible"
            aria-hidden="true"
          >
            <div className="relative h-28 w-[180px] translate-x-[31px]">
              <LiquidMetal
                className="absolute inset-0 h-full w-full"
                width="100%"
                height="100%"
                image={instructorLogoMask}
                shape="none"
                fit="contain"
                colorBack="rgba(0,0,0,0)"
                colorTint="#e8e8ea"
                softness={0.28}
                repetition={2.2}
                shiftRed={0.12}
                shiftBlue={0.18}
                distortion={0.12}
                contour={0.7}
                angle={72}
                speed={prefersReducedMotion ? 0 : 0.55}
                scale={1}
              />
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <h1 className="m-0 text-[15px] font-semibold uppercase leading-[1.2] tracking-[0.14em] text-white [text-box:trim-both_cap_alphabetic]">
              Instructor
            </h1>
            <p className="m-0 text-pretty text-center text-[18px] font-medium leading-[1.3] text-zinc-400 [text-box:trim-both_cap_alphabetic]">
              Work in parallel with AI agents.
            </p>
          </div>

          <div className="mt-8 flex w-full flex-col gap-3">
            <button type="button" id="loginBtn" className={primaryButtonClass} onClick={startAuth}>
              Log In
            </button>
            <button type="button" className={secondaryButtonClass} onClick={startAuth}>
              Sign Up
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

const root = document.getElementById("root")
if (!root) {
  throw new Error("Login root element not found")
}

createRoot(root).render(<LoginPage />)
