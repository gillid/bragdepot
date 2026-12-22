<template>
  <footer>
    <UContainer class="flex flex-wrap items-center justify-between gap-3 py-4">
      <nav aria-label="Legal" class="flex gap-2">
        <UButton label="Privacy" to="/privacy" variant="link" color="neutral" />
        <UButton label="Terms" to="/terms" variant="link" color="neutral" />
      </nav>

      <UButton
        label="GitHub"
        icon="i-carbon-logo-github"
        to="https://github.com/gillid/bragdepot"
        target="_blank"
        variant="link"
        color="neutral"
      />
    </UContainer>
  </footer>
</template>
