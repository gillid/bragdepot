export default defineAppConfig({
  ui: {
    // Nuxt UI sets these states per color and variant, so what holds for every button has no condition.
    button: {
      slots: {
        base: 'cursor-pointer font-bold tracking-wide uppercase transition-[color,background-color,outline-color,box-shadow] hover:ease-switch focus-visible:ease-switch active:ease-switch',
      },
      compoundVariants: [
        {
          class: 'focus-visible:outline-primary focus-visible:ring-primary',
        },
        // Loading keeps the normal look, so that it never passes for disabled.
        {
          loading: true,
          class:
            'disabled:cursor-progress disabled:opacity-100 aria-disabled:cursor-progress aria-disabled:opacity-100',
        },
        {
          color: 'neutral',
          variant: ['outline', 'ghost'],
          class: 'active:text-default/75',
        },
        {
          color: 'error',
          variant: 'outline',
          class: 'active:text-error/75',
        },
        {
          variant: 'link',
          class:
            'font-normal tracking-normal normal-case underline text-default hover:text-primary active:text-primary/80',
        },
        {
          color: 'primary',
          variant: 'solid',
          class:
            'hover:bg-primary/90 active:bg-primary/80 disabled:bg-depot-800 disabled:text-muted disabled:opacity-100 aria-disabled:bg-depot-800 aria-disabled:text-muted aria-disabled:opacity-100',
        },
        {
          color: 'primary',
          variant: 'solid',
          loading: true,
          class:
            'disabled:bg-primary disabled:text-inverted aria-disabled:bg-primary aria-disabled:text-inverted',
        },
      ],
    },
    // Flat, like the rest; see docs/design-system.md.
    toast: { slots: { root: 'shadow-none' } },
    select: {
      slots: {
        base: 'group',
        trailingIcon:
          'transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none',
        content:
          'shadow-none motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none',
      },
    },
    header: {
      slots: {
        root: 'bg-default backdrop-blur-none',
      },
    },
    dropdownMenu: {
      slots: {
        content:
          'shadow-none motion-reduce:data-[state=closed]:animate-none motion-reduce:data-[state=open]:animate-none',
        item: 'cursor-pointer uppercase tracking-wide before:ring before:ring-transparent before:ring-inset data-highlighted:ease-switch data-highlighted:before:ring-primary data-highlighted:before:ease-switch',
      },
      variants: {
        active: {
          true: {
            item: 'font-bold transition-colors before:transition-[color,background-color,box-shadow] before:bg-transparent data-highlighted:before:bg-elevated',
            itemLeadingIcon: 'text-primary',
          },
          false: {
            item: 'before:transition-[color,background-color,box-shadow] data-highlighted:before:bg-elevated',
            itemLeadingIcon: 'text-default',
          },
        },
        size: {
          // Carbon's 32px grid renders sharper at 16px than at the default 20px.
          md: { itemLeadingIcon: 'my-0.5 size-4' },
        },
      },
    },
    // Nuxt UI adds a shadow and a scale animation, which docs/design-system.md rules out.
    modal: {
      variants: {
        transition: {
          true: {
            overlay:
              'data-[state=closed]:animate-none data-[state=open]:animate-none',
            content:
              'data-[state=closed]:animate-none data-[state=open]:animate-none',
          },
        },
        fullscreen: { false: { content: 'shadow-none' } },
      },
    },
    colors: {
      primary: 'safety',
      neutral: 'depot',
      success: 'green',
      error: 'red',
      warning: 'safety',
      info: 'depot',
    },
    icons: {
      arrowDown: 'i-carbon-arrow-down',
      arrowLeft: 'i-carbon-arrow-left',
      arrowRight: 'i-carbon-arrow-right',
      arrowUp: 'i-carbon-arrow-up',
      caution: 'i-carbon-warning-alt',
      check: 'i-carbon-checkmark',
      chevronDoubleLeft: 'i-carbon-page-first',
      chevronDoubleRight: 'i-carbon-page-last',
      chevronDown: 'i-carbon-chevron-down',
      chevronLeft: 'i-carbon-chevron-left',
      chevronRight: 'i-carbon-chevron-right',
      chevronUp: 'i-carbon-chevron-up',
      close: 'i-carbon-close',
      copy: 'i-carbon-copy',
      copyCheck: 'i-carbon-checkmark-outline',
      drag: 'i-carbon-draggable',
      edit: 'i-carbon-edit',
      ellipsis: 'i-carbon-overflow-menu-horizontal',
      error: 'i-carbon-close-outline',
      external: 'i-carbon-arrow-up-right',
      eye: 'i-carbon-view',
      eyeOff: 'i-carbon-view-off',
      file: 'i-carbon-document',
      folder: 'i-carbon-folder',
      folderOpen: 'i-carbon-folder-open',
      hash: 'i-carbon-tag',
      info: 'i-carbon-information',
      loading: 'i-carbon-circle-dash',
      menu: 'i-carbon-menu',
      minus: 'i-carbon-subtract',
      panelClose: 'i-carbon-side-panel-close',
      panelOpen: 'i-carbon-side-panel-open',
      plus: 'i-carbon-add',
      reload: 'i-carbon-renew',
      search: 'i-carbon-search',
      stop: 'i-carbon-stop-filled',
      star: 'i-carbon-star',
      success: 'i-carbon-checkmark-outline',
      tip: 'i-carbon-idea',
      trash: 'i-carbon-trash-can',
      upload: 'i-carbon-upload',
      warning: 'i-carbon-warning-alt',
    },
  },
});
