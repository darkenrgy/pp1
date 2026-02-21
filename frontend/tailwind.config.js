/** @type {import('tailwindcss').Config} */
export default {
	// Files Tailwind scans for class usage.
	content: ['./index.html', './src/**/*.{js,jsx}'],

	theme: {
		extend: {
			// SmartTask AI brand colors.
			colors: {
				primary: {
					50: '#eff6ff',
					100: '#dbeafe',
					500: '#3b82f6',
					600: '#2563eb',
					700: '#1d4ed8',
				},
				secondary: {
					50: '#f5f3ff',
					100: '#ede9fe',
					500: '#8b5cf6',
					600: '#7c3aed',
					700: '#6d28d9',
				},
				accent: {
					50: '#ecfdf5',
					100: '#d1fae5',
					500: '#10b981',
					600: '#059669',
					700: '#047857',
				},
				danger: {
					50: '#fef2f2',
					100: '#fee2e2',
					500: '#ef4444',
					600: '#dc2626',
					700: '#b91c1c',
				},
			},

			// System font stack for UI consistency and performance.
			fontFamily: {
				sans: [
					'Inter',
					'ui-sans-serif',
					'system-ui',
					'-apple-system',
					'Segoe UI',
					'Roboto',
					'Helvetica Neue',
					'Arial',
					'Noto Sans',
					'sans-serif',
				],
			},

			// Custom keyframes and animation utilities.
			keyframes: {
				fadeIn: {
					'0%': { opacity: '0' },
					'100%': { opacity: '1' },
				},
				slideUp: {
					'0%': { opacity: '0', transform: 'translateY(12px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' },
				},
			},
			animation: {
				fadeIn: 'fadeIn 250ms ease-out',
				slideUp: 'slideUp 300ms ease-out',
			},
		},
	},

	// Add plugins here (e.g. @tailwindcss/forms) if form styling utilities are needed.
	plugins: [],
}
