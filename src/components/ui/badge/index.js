import { cva } from 'class-variance-authority'

export { default as Badge } from './Badge.vue'

export const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 border px-1.5 py-0.5 label-mono text-xs whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'bg-card text-card-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
        outline: 'border-current',
        success: 'border-brand-foreground bg-brand text-brand-foreground',
        warning: 'border-brand-foreground bg-pink text-brand-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)
