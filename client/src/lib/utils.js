import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Utility function to merge Tailwind CSS classes without conflicts
 * Combines clsx for conditional classes and tailwind-merge for deduplication
 * 
 * @param {...(string|object|array)} inputs - Class names or conditions
 * @returns {string} Merged class names
 * 
 * @example
 * cn('px-2 py-1', 'px-4') // => 'py-1 px-4'
 * cn('text-red-500', condition && 'text-blue-500') // Conditionally applies classes
 */
export function cn(...inputs) {
  return twMerge(clsx(inputs))
}
