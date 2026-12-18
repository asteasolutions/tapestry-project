import styles from './styles.module.css'
import { CanvasBackgroundSelector } from '../canvas-background-selector'
import { useDispatch, useTapestryData } from '../../pages/tapestry/tapestry-providers'
import { updateTapestry } from '../../pages/tapestry/view-model/store-commands/tapestry'

//Dark theme is temporarily disabled.To restore it add here light/dark toggle
export function ThemeSelector() {
  const dispatch = useDispatch()
  const { background } = useTapestryData(['background'])

  return (
    <div className={styles.root}>
      {/* <IconToggle
        label="Theme"
        value={theme.name}
        onChange={() =>
          dispatch(updateTapestry({ theme: theme.name === 'dark' ? 'light' : 'dark' }))
        }
        options={[
          { icon: 'light_mode', ariaLabel: 'light', value: 'light' },
          { icon: 'dark_mode', ariaLabel: 'dark', value: 'dark' },
        ]}
        className={styles.toggle}
        radioGroup="theme"
      /> */}
      <CanvasBackgroundSelector
        currentColor={background}
        onChange={(background) => dispatch(updateTapestry({ background }))}
      />
    </div>
  )
}
