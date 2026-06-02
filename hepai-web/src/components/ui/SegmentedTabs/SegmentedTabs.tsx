import { cn } from '../../../utils/helpers'
import styles from './SegmentedTabs.module.css'

export interface SegmentedTabItem<T extends string = string> {
  key: T
  label: string
}

export interface SegmentedTabsProps<T extends string = string> {
  items: SegmentedTabItem<T>[]
  value: T
  onChange: (key: T) => void
  className?: string
  fullWidth?: boolean
}

export function SegmentedTabs<T extends string = string>({
  items,
  value,
  onChange,
  className,
  fullWidth = true,
}: SegmentedTabsProps<T>) {
  return (
    <div
      className={cn(styles.track, fullWidth && styles.fullWidth, className)}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.key === value
        return (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn(styles.tab, active && styles.active)}
            onClick={() => onChange(item.key)}
          >
            {item.label}
          </button>
        )
      })}
    </div>
  )
}
