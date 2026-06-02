import { NavLink } from 'react-router-dom'
import { TAB_ITEMS } from '../../../constants/assets'
import { FigmaIcon } from '../../ui/FigmaIcon'
import styles from './BottomTabBar.module.css'

/** Figma tab glyph size — per-tab dims match reference ui界面 proportions */
const TAB_ICON_DIMS: Record<string, { width: number; height: number }> = {
  home: { width: 20, height: 22 },
  match: { width: 22, height: 22 },
  meetup: { width: 20, height: 22 },
  crm: { width: 24, height: 16 },
  profile: { width: 18, height: 20 },
}

export function BottomTabBar() {
  return (
    <nav className={styles.tabbar} aria-label="主导航">
      <div className={styles.shadow} aria-hidden />
      <ul className={styles.list}>
        {TAB_ITEMS.map((tab) => (
          <li key={tab.key} className={styles.item}>
            <NavLink
              to={tab.path}
              className={({ isActive }) =>
                [styles.link, isActive ? styles.linkActive : ''].filter(Boolean).join(' ')
              }
            >
              {({ isActive }) => {
                const dims = TAB_ICON_DIMS[tab.key] ?? { width: 24, height: 24 }
                return (
                <>
                  <span className={styles.iconWrap}>
                    <FigmaIcon
                      src={isActive ? tab.iconActive : tab.icon}
                      width={dims.width}
                      height={dims.height}
                      className={styles.icon}
                    />
                  </span>
                  <span className={styles.label}>{tab.label}</span>
                </>
              )}}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
