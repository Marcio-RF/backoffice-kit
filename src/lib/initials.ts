/** Initials of a name for an avatar or an image placeholder: first and last word, upper case ("Ana Maria Costa" → "AC"). */
export function initialsOf(text: string) {
  const words = text.split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words.length > 1 ? words[words.length - 1][0] : "")).toUpperCase()
}
