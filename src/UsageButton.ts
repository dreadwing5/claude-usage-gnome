import Clutter from 'gi://Clutter'
import Gio from 'gi://Gio'
import GLib from 'gi://GLib'
import St from 'gi://St'
import * as BoxPointer from 'resource:///org/gnome/shell/ui/boxpointer.js'
import * as Main from 'resource:///org/gnome/shell/ui/main.js'
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js'
import * as PopupMenu from 'resource:///org/gnome/shell/ui/popupMenu.js'
import {claudeProgram, refreshUsage, savedUsage} from './claude.js'
import type {Usage} from './claude.js'
import {age} from './domain/limits.js'
import {isCancelled} from './errors.js'
import {LimitRow} from './LimitRow.js'

const VITALS = 'Vitals@CoreCoding.com'
const LOOK_SECONDS = 60
/** Numbers older than this are asked for again. */
const STALE_MS = 10 * 60_000
/** Sooner than that for someone who is looking at them. */
const STALE_ON_HOVER_MS = 60_000

/** The weekly number in the top bar. Hovering over it shows the session and the week, and when each starts again. */
export class UsageButton {
  readonly #button = new PanelMenu.Button(.5, 'Claude usage', true)
  readonly #number = new St.Label({text: '–', y_align: Clutter.ActorAlign.CENTER})
  readonly #card = new PopupMenu.PopupMenu(this.#button, .5, St.Side.TOP)
  readonly #session = new LimitRow('Current session')
  readonly #week = new LimitRow('This week')
  readonly #age = new St.Label({style_class: 'claude-usage-dim'})
  readonly #cancel = new Gio.Cancellable()
  readonly #timer: number
  readonly #stopListening: () => void
  #usage: Usage | null = null
  #isBusy = false

  constructor(icon: Gio.Icon) {
    const box = new St.BoxLayout({style_class: 'claude-usage'})
    box.add_child(new St.Icon({gicon: icon, style_class: 'system-status-icon claude-usage-icon'}))
    box.add_child(this.#number)
    this.#button.add_child(box)
    this.#fillCard()
    Main.panel.addToStatusArea('claude-usage', this.#button, 1, 'left')
    this.#stopListening = this.#listen()
    this.#standByVitals()
    this.#timer = GLib.timeout_add_seconds(GLib.PRIORITY_LOW, LOOK_SECONDS, () => {
      void this.#update(STALE_MS)
      return GLib.SOURCE_CONTINUE
    })
    void this.#update(STALE_MS)
  }

  destroy(): void {
    GLib.source_remove(this.#timer)
    this.#cancel.cancel()
    this.#stopListening()
    this.#card.destroy()
    this.#button.destroy()
  }

  // NOTE: not the button's own menu, which would open on a click and hold on to the pointer.
  #fillCard(): void {
    this.#card.actor.hide()
    Main.uiGroup.add_child(this.#card.actor)
    for (const child of [this.#session.actor, this.#week.actor, this.#age]) {
      const item = new PopupMenu.PopupBaseMenuItem({reactive: false, can_focus: false})
      item.add_child(child)
      this.#card.addMenuItem(item)
    }
  }

  #listen(): () => void {
    const {extensionManager} = Main
    this.#button.connect('notify::hover', () => this.#onHover())
    const added = extensionManager.connect('extension-state-changed', (_manager: unknown, {uuid}: {uuid: string}) => {
      if (uuid === VITALS) this.#standByVitals()
    })
    return () => extensionManager.disconnect(added)
  }

  /** Moves to the right of the Vitals add-on, whose numbers look the same, if it is there. */
  #standByVitals(): void {
    const {vitalsMenu} = Main.panel.statusArea as {vitalsMenu?: PanelMenu.Button}
    const vitals = vitalsMenu?.container
    const row = vitals?.get_parent()
    if (!vitals || !row) return
    const {container} = this.#button
    container.get_parent()?.remove_child(container)
    row.insert_child_above(container, vitals)
  }

  #onHover(): void {
    if (!this.#button.hover) return this.#card.close(BoxPointer.PopupAnimation.FADE as unknown as boolean)
    this.#show()
    this.#card.open(BoxPointer.PopupAnimation.FULL as unknown as boolean)
    void this.#update(STALE_ON_HOVER_MS)
  }

  /** Shows the saved numbers, and has Claude Code renew them when they are too old. */
  async #update(oldestMs: number): Promise<void> {
    if (this.#isBusy) return
    this.#isBusy = true
    try {
      await this.#read()
      const program = claudeProgram()
      if (program && Date.now() - (this.#usage?.fetchedAtMs ?? 0) > oldestMs) {
        await refreshUsage(program, this.#cancel)
        await this.#read()
      }
    } catch (error) {
      if (!isCancelled(error)) console.warn('Claude Usage could not get the numbers:', error)
    } finally {
      this.#isBusy = false
    }
  }

  async #read(): Promise<void> {
    this.#usage = await savedUsage(this.#cancel)
    this.#show()
  }

  #show(): void {
    const now = Date.now()
    const limits = this.#usage?.utilization
    this.#session.show(limits?.five_hour, now)
    this.#week.show(limits?.seven_day, now)
    this.#number.text = this.#week.percent
    this.#age.text = this.#usage ? age(now - this.#usage.fetchedAtMs) : 'No numbers yet. Open Claude Code once.'
  }
}
