export default defineNuxtRouteMiddleware(() => {
  const game = useGameStore()
  if (!game.teamsReady) {
    return navigateTo('/teams')
  }
})
