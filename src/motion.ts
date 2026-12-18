import { createContext, useEffect, useState } from 'react'

export const MotionContext = createContext(false)

export function preferLowerFrameRate() {
  return matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4
}

export function useMotionPreference() {
  const [playing, setPlaying] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setPlaying(!preference.matches)
    preference.addEventListener('change', update)
    return () => preference.removeEventListener('change', update)
  }, [])

  return { playing, setPlaying }
}
