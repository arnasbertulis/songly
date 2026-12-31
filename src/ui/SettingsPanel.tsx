import { INCREMENTS, LANGUAGES, THEMES, type Settings } from '../storage/settings'
import { TEXTS, useText } from '../text/text'
import { ChoiceGroup } from './ChoiceGroup'
import { SidePanel } from './SidePanel'
import { StepLine } from './StepLine'

const SWITCH_STATES = ['on', 'off'] as const

type SettingsPanelProps = {
  settings: Settings
  onChange: (changes: Partial<Settings>) => void
  onClose: () => void
}

export function SettingsPanel({ settings, onChange, onClose }: SettingsPanelProps) {
  const text = useText()

  return (
    <SidePanel title={text.settings} onClose={onClose}>
      <ChoiceGroup
        label={text.theme}
        options={THEMES}
        value={settings.theme}
        describe={(theme) => text.themes[theme]}
        onChange={(theme) => onChange({ theme })}
      />
      <ChoiceGroup
        label={text.language}
        options={LANGUAGES}
        value={settings.language}
        describe={(language) => TEXTS[language].languageName}
        onChange={(language) => onChange({ language })}
      />
      <ChoiceGroup
        label={text.uniqueArtists}
        options={SWITCH_STATES}
        value={settings.uniqueArtists ? 'on' : 'off'}
        describe={(state) => text.switchStates[state]}
        onChange={(state) => onChange({ uniqueArtists: state === 'on' })}
      />
      <StepLine
        label={text.increment}
        options={INCREMENTS}
        value={settings.increment}
        describe={text.seconds}
        onChange={(increment) => onChange({ increment })}
      />
    </SidePanel>
  )
}
