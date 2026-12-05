import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({ plugins: [react(), tailwindcss()], server: { allowedHosts: ['6ce5-2a09-bac1-3680-00-2a7-98.ngrok-free.app', '5a9f-2a09-bac5-3ad9-1aaa-00-2a8-72.ngrok-free.app'], proxy: { '/api': 'http://localhost:8080' } } });
