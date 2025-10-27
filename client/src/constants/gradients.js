/**
 * Predefined gradient definitions for consistent styling
 * Use these classes with Tailwind or inline styles
 */

export const gradients = {
  // Primary gradients
  blue: 'linear-gradient(135deg, #007AFF 0%, #5856D6 100%)',
  purple: 'linear-gradient(135deg, #5856D6 0%, #AF52DE 100%)',
  pink: 'linear-gradient(135deg, #FF2D55 0%, #FF375F 100%)',
  orange: 'linear-gradient(135deg, #FF9500 0%, #FF3B30 100%)',
  green: 'linear-gradient(135deg, #34C759 0%, #30D158 100%)',
  
  // Neutral gradients
  gray: 'linear-gradient(135deg, #F5F5F7 0%, #E8E8ED 100%)',
  dark: 'linear-gradient(135deg, #1C1C1E 0%, #2C2C2E 100%)',
  
  // Mesh gradients for hero sections
  mesh: {
    blue: 'radial-gradient(at 0% 0%, rgba(0, 122, 255, 0.3) 0%, transparent 50%), radial-gradient(at 100% 0%, rgba(88, 86, 214, 0.3) 0%, transparent 50%), radial-gradient(at 100% 100%, rgba(175, 82, 222, 0.3) 0%, transparent 50%)',
    purple: 'radial-gradient(at 0% 0%, rgba(88, 86, 214, 0.3) 0%, transparent 50%), radial-gradient(at 100% 0%, rgba(175, 82, 222, 0.3) 0%, transparent 50%), radial-gradient(at 100% 100%, rgba(255, 45, 85, 0.3) 0%, transparent 50%)',
  },
  
  // Text gradients
  text: {
    blue: 'linear-gradient(90deg, #007AFF 0%, #5856D6 100%)',
    purple: 'linear-gradient(90deg, #5856D6 0%, #AF52DE 100%)',
    rainbow: 'linear-gradient(90deg, #007AFF 0%, #5856D6 25%, #AF52DE 50%, #FF2D55 75%, #FF9500 100%)',
  }
}

/**
 * Get gradient style object for inline styling
 * @param {string} gradientKey - Key from gradients object (e.g., 'blue', 'purple')
 * @returns {object} Style object with backgroundImage
 */
export const getGradientStyle = (gradientKey) => {
  return {
    backgroundImage: gradients[gradientKey] || gradients.blue
  }
}

/**
 * Tailwind gradient classes
 */
export const gradientClasses = {
  blue: 'bg-gradient-blue',
  purple: 'bg-gradient-purple',
  pink: 'bg-gradient-pink',
  orange: 'bg-gradient-orange',
  green: 'bg-gradient-green',
  gray: 'bg-gradient-gray',
  dark: 'bg-gradient-dark',
}
