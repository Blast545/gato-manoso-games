import { defineConfig } from 'vitest/config';
import { siteConfig } from 'gato-manoso-template/config/vite';

export default defineConfig(siteConfig(import.meta.url));
