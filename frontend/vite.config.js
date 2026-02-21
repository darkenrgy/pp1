import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// Vite configuration for SmartTask AI frontend.
export default defineConfig({
	// Enable React fast-refresh and JSX transformation.
	plugins: [react()],

	// Development server behavior.
	server: {
		// Use the default Vite React port requested in the spec.
		port: 5173,

		// Proxy API calls so frontend can call /api/* without CORS issues.
		// Requests like /api/tasks are forwarded to the Flask backend.
		proxy: {
			'/api': {
				target: 'http://localhost:5000',
				changeOrigin: true,
			},
		},
	},

	// Path aliases for cleaner imports across the src directory.
	resolve: {
		alias: {
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},

	// Pre-bundle frequently used dependencies for faster dev startup.
	optimizeDeps: {
		include: ['react', 'react-dom', 'axios', 'date-fns', 'recharts', 'lucide-react'],
	},
})
