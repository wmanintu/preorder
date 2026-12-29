import { cva } from 'class-variance-authority'

export { default as Alert } from './Alert.vue'
export { default as AlertDescription } from './AlertDescription.vue'
export { default as AlertTitle } from './AlertTitle.vue'

export const alertVariants = cva(
  'relative grid w-full grid-cols-[0_1fr] items-start gap-y-0.5 rounded-lg border px-4 py-3 text-sm has-[>svg]:grid-cols-[1rem_1fr] has-[>svg]:gap-x-3 [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current',
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        muted: 'dots bg-card text-foreground',
        destructive: 'border-destructive bg-card text-destructive',
        warning: 'border-brand-foreground bg-pink text-brand-foreground',
        success: 'border-brand-foreground bg-sky text-brand-foreground',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)
