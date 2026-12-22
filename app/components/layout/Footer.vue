<template>
  <UFooter>
    <template #left>
      <UButton label="Privacy" to="/privacy" variant="link" color="neutral" />
      <UButton label="Terms" to="/terms" variant="link" color="neutral" />
    </template>

    <template #right>
      <UButton
        label="GitHub"
        icon="i-carbon-logo-github"
        to="https://github.com/gillid/bragdepot"
        target="_blank"
        variant="link"
        color="neutral"
      />
    </template>
  </UFooter>
</template>
