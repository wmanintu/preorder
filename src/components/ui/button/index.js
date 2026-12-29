import { cva } from 'class-variance-authority'

export { default as Button } from './Button.vue'

// Sizes are finger-sized (44px) on phones and the usual shadcn height from `md` up.
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-transparent label-mono text-[0.8125rem] whitespace-nowrap transition-colors outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/85',
        destructive: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        outline: 'border-current hover:bg-foreground/10',
        secondary: 'border-border bg-brand text-brand-foreground hover:bg-brand/80',
        ghost: 'hover:bg-foreground/10',
        link: 'underline decoration-1 underline-offset-4 hover:decoration-2',
      },
      size: {
        default: 'h-11 px-5 has-[>svg]:px-4 md:h-10',
        sm: 'h-11 gap-1.5 px-4 has-[>svg]:px-3 md:h-9',
        lg: 'h-13 px-6 text-sm has-[>svg]:px-5 md:h-12',
        icon: 'size-11 md:size-10',
        'icon-sm': 'size-11 md:size-9',
      },
    },
    defaultVariants: { variant: 'default', size: 'default' },
  },
)
