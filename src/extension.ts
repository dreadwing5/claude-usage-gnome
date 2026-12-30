import Gio from 'gi://Gio'
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js'
import {UsageButton} from './UsageButton.js'

export default class ClaudeUsage extends Extension {
  #button: UsageButton | null = null

  override enable(): void {
    this.#button = new UsageButton(Gio.icon_new_for_string(`${this.path}/icons/claude-symbolic.svg`))
  }

  override disable(): void {
    this.#button?.destroy()
    this.#button = null
  }
}
