import type { InputHTMLAttributes } from 'react'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './SearchBar.module.css'

export interface SearchBarProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  onSearch?: (value: string) => void
  iconSrc?: string
}

export function SearchBar({
  className,
  placeholder = '搜索姓名、公司、职位、标签',
  iconSrc = assets.icons.search,
  onSearch,
  onKeyDown,
  ...rest
}: SearchBarProps) {
  return (
    <label className={cn(styles.wrap, className)}>
      <span className={styles.icon} aria-hidden>
        <FigmaIcon src={iconSrc} size={15} />
      </span>
      <input
        type="search"
        className={styles.input}
        placeholder={placeholder}
        onKeyDown={(e) => {
          onKeyDown?.(e)
          if (e.key === 'Enter') {
            onSearch?.((e.target as HTMLInputElement).value)
          }
        }}
        {...rest}
      />
    </label>
  )
}
