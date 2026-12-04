import clsx from 'clsx'
import styles from './styles.module.css'
import { CSSProperties, ReactElement, ReactNode, Ref } from 'react'
import { Tooltip, TooltipProps } from '../tooltip/index.js'
import { compact } from 'lodash-es'
import { useOutsideClick } from '../../lib/hooks/use-outside-click.js'
import { Prev } from 'tapestry-core/src/type-utils'
import { Text } from '../text'

type Direction = 'row' | 'column'
type Separator = 'separator'

export type SubmenuIds<T, D extends number = 10> = [D] extends [never]
  ? never
  : T extends readonly unknown[]
    ? SubmenuIds<T[number], D>
    : T extends { id: infer I extends string; submenu: infer M extends readonly unknown[] }
      ? `${I}${'' | `.${SubmenuIds<M[number], Prev[D]>}`}`
      : never

export interface ToolbarElement {
  element: ReactElement
  key?: string
  tooltip?: TooltipProps
  badge?: string | boolean
}

export type SimpleMenuItem = ReactElement | ToolbarElement | Separator
export interface MenuItemWithSubmenu {
  id: string
  ui: ReactElement | ToolbarElement
  submenu: MenuItems | ReactNode
  direction?: Direction
}
export type MenuItem = SimpleMenuItem | MenuItemWithSubmenu
export type MaybeMenuItem = MenuItem | null | undefined | false
export type MenuItems = MaybeMenuItem[] | MaybeMenuItem[][]

function hasSubmenu(item: MenuItem): item is MenuItemWithSubmenu {
  return (
    Object.prototype.hasOwnProperty.call(item, 'ui') &&
    Object.prototype.hasOwnProperty.call(item, 'submenu')
  )
}

export function isMultiLineMenu(items: MenuItems | ReactNode): items is MaybeMenuItem[][] {
  return Array.isArray(items) && Array.isArray(items[0])
}

function isToolbarElement(elem: SimpleMenuItem): elem is ToolbarElement {
  return !!(elem as ToolbarElement).element
}

function SimpleMenuItem({ ui }: { ui: SimpleMenuItem }) {
  if (ui === 'separator') {
    return <div className="separator" />
  }

  const { element, tooltip, badge } = isToolbarElement(ui) ? ui : { element: ui }

  return (
    <div className="menu-item-wrapper">
      {element}
      {tooltip && <Tooltip {...tooltip} offset={16 + (tooltip.offset ?? 0)} />}
      {badge && (
        <Text component="div" className={styles.badge}>
          {badge}
        </Text>
      )}
    </div>
  )
}

export interface ToolbarRowProps {
  items: MaybeMenuItem[] | ReactNode
  selectedSubmenu?: string[]
}

function filterDuplicateSeparators(items: MenuItem[]) {
  return items.filter(
    (item, index) => index === 0 || item !== 'separator' || items[index - 1] !== 'separator',
  )
}

function ToolbarRow({ items, selectedSubmenu }: ToolbarRowProps) {
  const [openSubmenu, ...openNestedSubmenus] = selectedSubmenu ?? []

  return (
    <div className="toolbar-row">
      {Array.isArray(items)
        ? filterDuplicateSeparators(compact(items)).map((item, index) =>
            hasSubmenu(item) ? (
              <div className={clsx('submenu-item', item.id)} key={index}>
                <SimpleMenuItem ui={item.ui} />
                <Toolbar
                  isOpen={item.id === openSubmenu}
                  items={item.submenu}
                  className="submenu"
                  direction={item.direction}
                  selectedSubmenu={openNestedSubmenus}
                />
              </div>
            ) : (
              <SimpleMenuItem key={(isToolbarElement(item) && item.key) || index} ui={item} />
            ),
          )
        : items}
    </div>
  )
}

export interface ToolbarProps {
  isOpen?: boolean
  items: MenuItems | ReactNode
  selectedSubmenu?: string | string[]
  className?: string
  direction?: Direction
  style?: CSSProperties
  // Called on a click/drag outside the toolbar, Escape or a press on a non-submenu button inside it
  onSubmenuFocusOut?: (source: HTMLElement, target: HTMLElement) => void
  wrapperRef?: Ref<HTMLDivElement | null>
}

export function Toolbar({
  isOpen,
  items,
  className,
  direction = 'row',
  selectedSubmenu,
  style,
  onSubmenuFocusOut,
  wrapperRef,
}: ToolbarProps) {
  const ref = useOutsideClick<HTMLDivElement>(onSubmenuFocusOut)

  if (!isOpen) {
    return null
  }
  const openSubmenu =
    typeof selectedSubmenu === 'string' ? selectedSubmenu.split('.') : selectedSubmenu

  return (
    <div
      className={clsx(styles.root, className)}
      style={style}
      ref={ref}
      onPointerDownCapture={(event) => {
        // Close the open submenu when another button of the same toolbar is pressed
        const target = event.target as HTMLElement
        if (openSubmenu?.[0] && !target.closest('.submenu-item')) {
          onSubmenuFocusOut?.(event.currentTarget, target)
        }
      }}
    >
      <div
        className={clsx(styles.wrapper, { [styles.column]: direction === 'column' }, 'wrapper')}
        data-captures-pointer-events
        ref={wrapperRef}
      >
        {isMultiLineMenu(items) ? (
          items.map((row, index) => (
            <ToolbarRow key={index} items={row} selectedSubmenu={openSubmenu} />
          ))
        ) : (
          <ToolbarRow items={items} selectedSubmenu={openSubmenu} />
        )}
      </div>
    </div>
  )
}
