<script setup lang="ts">
definePageMeta({
  middleware: 'require-teams',
})
</script>

<template>
  <div class="game-shell">
    <RoundsSidebar />
    <main class="game-main">
      <NuxtPage />
    </main>
    <NewRoundModal />
    <EndRoundModal />
    <ScoreRoundModal />
  </div>
</template>

<style scoped>
.game-shell {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 16.5rem 1fr;
}

.game-main {
  min-width: 0;
  min-height: 100vh;
}

@media (max-width: 720px) {
  .game-shell {
    grid-template-columns: 1fr;
  }
}
</style>
