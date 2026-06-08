import { View, Input } from '@tarojs/components'
import { assets } from '../../../constants/assets'
import { FigmaIcon } from '../FigmaIcon'
import { cn } from '../../../utils/helpers'
import styles from './SearchBar.module.scss'

export interface SearchBarProps {
  className?: string
  value?: string
  placeholder?: string
  iconSrc?: string
  onInput?: (value: string) => void
  onSearch?: (value: string) => void
}

export function SearchBar({
  className,
  value = '',
  placeholder = '搜索姓名、公司、职位、标签',
  iconSrc = assets.icons.search,
  onInput,
  onSearch,
}: SearchBarProps) {
  return (
    <View className={cn(styles.wrap, className)}>
      <View className={styles.icon}>
        <FigmaIcon src={iconSrc} size={15} />
      </View>
      <Input
        className={styles.input}
        type="text"
        placeholder={placeholder}
        value={value}
        adjustPosition={false}
        confirmType="search"
        onInput={(e) => onInput?.(String(e.detail.value))}
        onConfirm={() => onSearch?.(value)}
      />
    </View>
  )
}
