// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@pinia/nuxt'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/countdown.css'],
  runtimeConfig: {
    // Server-only. Loaded from GEMINI_API_KEY / NUXT_GEMINI_API_KEY — never NUXT_PUBLIC_.
    geminiApiKey: '',
  },
})
