// plugins/vuetify.js - Optimized Vuetify configuration
import { createVuetify } from 'vuetify'

// Import only the components you actually use
import {
  VApp,
  VMain,
  VContainer,
  VRow,
  VCol,
  VBtn,
  VCard,
  VCardTitle,
  VCardText,
  VCardActions,
  VList,
  VListItem,
  VListItemTitle,
  VListItemSubtitle,
  VTextField,
  VForm,
  VAlert,
  VChip,
  VIcon,
  VMenu,
  VDialog,
  VTabs,
  VTab,
  VTabsWindow,
  VTabsWindowItem,
  VSkeletonLoader,
  VSnackbar,
  VAppBar,
  VAppBarTitle,
  VAppBarNavIcon,
  VNavigationDrawer,
  VToolbar,
  VToolbarTitle,
  VFooter,
  VDivider,
  VProgressLinear,
  VProgressCircular,
  VSelect,
  VCheckbox,
  VRadio,
  VRadioGroup,
  VSwitch,
  VSlider,
} from 'vuetify/components'

// Import only the directives you use
import {
  Ripple,
  Tooltip,
  ClickOutside,
} from 'vuetify/directives'

// Import styles (only what we need)
import 'vuetify/styles'

// Import MDI icons properly
import { aliases, mdi } from 'vuetify/iconsets/mdi'

export default createVuetify({
  components: {
    VApp,
    VMain,
    VContainer,
    VRow,
    VCol,
    VBtn,
    VCard,
    VCardTitle,
    VCardText,
    VCardActions,
    VList,
    VListItem,
    VListItemTitle,
    VListItemSubtitle,
    VTextField,
    VForm,
    VAlert,
    VChip,
    VIcon,
    VMenu,
    VDialog,
    VTabs,
    VTab,
    VTabsWindow,
    VTabsWindowItem,
    VSkeletonLoader,
    VSnackbar,
    VAppBar,
    VAppBarTitle,
    VAppBarNavIcon,
    VNavigationDrawer,
    VToolbar,
    VToolbarTitle,
    VFooter,
    VDivider,
    VProgressLinear,
    VProgressCircular,
    VSelect,
    VCheckbox,
    VRadio,
    VRadioGroup,
    VSwitch,
    VSlider,
  },
  directives: {
    Ripple,
    Tooltip,
    ClickOutside,
  },
  icons: {
    defaultSet: 'mdi',
    aliases,
    sets: {
      mdi,
    },
  },
  theme: {
    defaultTheme: 'light',
    themes: {
      light: {
        colors: {
          primary: '#1976D2',
          secondary: '#424242',
          accent: '#82B1FF',
          error: '#FF5252',
          info: '#2196F3',
          success: '#4CAF50',
          warning: '#FFC107',
        },
      },
    },
  },
  defaults: {
    VBtn: {
      variant: 'elevated',
    },
    VCard: {
      variant: 'elevated',
    },
  },
})
