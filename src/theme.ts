import * as THREE from 'three'

export interface Theme { white: string; black: string; light: string; dark: string }

export const PRESETS: { name: string; theme: Theme }[] = [
  { name: 'Classic', theme: { white: '#f4ead2', black: '#3d3752', light: '#d8cdb4', dark: '#2d4a50' } },
  { name: 'Sakura', theme: { white: '#ffd6e6', black: '#4a2c5a', light: '#f7e3ea', dark: '#7a4b6b' } },
  { name: 'Jade', theme: { white: '#e6f5e8', black: '#1e4d3f', light: '#d4e4cf', dark: '#2f5d4a' } },
  { name: 'Ember', theme: { white: '#ffd9a0', black: '#8a2424', light: '#e8d4b0', dark: '#4a2a22' } },
  { name: 'Neon', theme: { white: '#8ff7ff', black: '#ff5ad9', light: '#3a3f78', dark: '#161a38' } },
  { name: 'Ink', theme: { white: '#ffffff', black: '#1a1a22', light: '#cfcfd6', dark: '#3a3a44' } },
]

const hex = (css: string) => `#${new THREE.Color(css).getHexString()}`

export const randomTheme = (): Theme => {
  const h = Math.floor(Math.random() * 360), h2 = (h + 150 + Math.random() * 100) % 360
  return {
    white: hex(`hsl(${h}, 70%, 84%)`), black: hex(`hsl(${h2}, 50%, 30%)`),
    light: hex(`hsl(${h}, 30%, 76%)`), dark: hex(`hsl(${h2}, 35%, 24%)`),
  }
}
