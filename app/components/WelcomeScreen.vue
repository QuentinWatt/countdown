<template>
  <section class="welcome">
    <div class="clock" aria-hidden="true">
      <span class="clock-face">30</span>
    </div>
    <h1 class="wordmark">
      <span v-for="(letter, index) in 'COUNTDOWN'" :key="index" class="tile">{{ letter }}</span>
    </h1>
    <p class="tagline">Letters. Numbers. Thirty seconds on the clock.</p>
    <NuxtLink to="/rounds" class="start">Start</NuxtLink>
  </section>
</template>

<style scoped>
.welcome {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.75rem;
  padding: 2rem;
  text-align: center;
}

.clock {
  width: 7.5rem;
  height: 7.5rem;
  border-radius: 50%;
  border: 8px solid var(--studio-gold);
  background:
    conic-gradient(from -90deg, var(--studio-cream) 0 12%, transparent 12%),
    radial-gradient(circle at 50% 50%, #1c3f9a, #081433);
  box-shadow:
    0 0 0 4px #081433,
    0 12px 40px rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: center;
}

.clock-face {
  font-size: 2rem;
  font-weight: 700;
  color: var(--studio-cream);
  letter-spacing: 0.04em;
}

.wordmark {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.4rem;
  margin: 0;
}

.tile {
  display: grid;
  place-items: center;
  width: 3.1rem;
  height: 3.6rem;
  background: linear-gradient(180deg, var(--studio-blue-bright), var(--studio-tile));
  border: 2px solid #7aa4ff;
  border-radius: 0.35rem;
  box-shadow: 0 6px 0 #081433;
  font-size: 1.7rem;
  font-weight: 700;
  color: var(--studio-white);
}

.tagline {
  margin: 0;
  color: var(--studio-cream);
  letter-spacing: 0.08em;
  text-transform: uppercase;
  font-size: 0.85rem;
}

.start {
  margin-top: 0.5rem;
  appearance: none;
  border: none;
  text-decoration: none;
  cursor: pointer;
  padding: 0.9rem 3.2rem;
  border-radius: 999px;
  font-size: 1.15rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--studio-navy);
  background: linear-gradient(180deg, #ffe58a, var(--studio-gold) 55%, #c9a22a);
  box-shadow: 0 6px 0 #8a6d12, 0 12px 28px rgba(0, 0, 0, 0.35);
}

.start:hover {
  filter: brightness(1.06);
}

.start:active {
  transform: translateY(2px);
  box-shadow: 0 4px 0 #8a6d12, 0 8px 18px rgba(0, 0, 0, 0.3);
}
</style>
