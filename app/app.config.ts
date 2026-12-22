export default defineAppConfig({
  ui: {
    button: {
      slots: {
        base: 'font-bold tracking-wide uppercase transition-none',
      },
      compoundVariants: [
        {
          color: 'neutral',
          variant: 'link',
          class: 'focus-visible:outline-primary',
        },
        {
          color: 'neutral',
          variant: 'outline',
          class: 'focus-visible:outline-primary focus-visible:ring-primary',
        },
        {
          variant: 'link',
          class:
            'font-normal tracking-normal normal-case underline text-default hover:text-primary active:text-primary',
        },
        {
          color: 'primary',
          variant: 'solid',
          class:
            'disabled:bg-depot-800 disabled:text-muted disabled:opacity-100 aria-disabled:bg-depot-800 aria-disabled:text-muted aria-disabled:opacity-100',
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
    header: {
      slots: {
        root: 'bg-default backdrop-blur-none',
      },
    },
    dropdownMenu: {
      slots: {
        content:
          'shadow-none data-[state=open]:animate-none data-[state=closed]:animate-none',
        item: 'uppercase tracking-wide data-highlighted:before:ring data-highlighted:before:ring-inset data-highlighted:before:ring-primary',
      },
      variants: {
        active: {
          true: {
            item: 'font-bold before:bg-transparent data-highlighted:before:bg-elevated',
            itemLeadingIcon: 'text-primary',
          },
          false: {
            item: 'transition-none before:transition-none data-highlighted:before:bg-elevated',
            itemLeadingIcon: 'text-default transition-none',
          },
        },
        size: {
          // Carbon's 32px grid renders sharper at 16px than at the default 20px.
          md: { itemLeadingIcon: 'my-0.5 size-4' },
        },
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
