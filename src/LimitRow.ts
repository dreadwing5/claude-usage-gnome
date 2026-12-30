import GLib from 'gi://GLib'
import St from 'gi://St'
import {duration, resetsAt, used} from './domain/limits.js'
import type {Limit} from './domain/limits.js'

const BAR_WIDTH = 260
const DAY_MS = 86_400_000

/** The time of day, with the date in front when it is not within a day. */
function clock(at: number, now: number): string {
  const moment = GLib.DateTime.new_from_unix_local(at / 1000)
  return moment.format(at - now < DAY_MS ? '%-I:%M %p' : '%a %-d %b, %-I:%M %p') ?? ''
}

/** One limit in the panel: its name, how much is used, and when it starts again. */
export class LimitRow {
  readonly actor = new St.BoxLayout({vertical: true, style_class: 'claude-usage-row'})
  readonly #percent = new St.Label({text: '–', style_class: 'claude-usage-bright'})
  readonly #bar = new St.Widget({style_class: 'claude-usage-fill'})
  readonly #reset = new St.Label({style_class: 'claude-usage-dim'})

  constructor(title: string) {
    const top = new St.BoxLayout()
    top.add_child(new St.Label({text: title, x_expand: true, style_class: 'claude-usage-bright'}))
    top.add_child(this.#percent)
    const track = new St.Widget({style_class: 'claude-usage-track', width: BAR_WIDTH})
    track.add_child(this.#bar)
    for (const part of [top, track, this.#reset]) this.actor.add_child(part)
  }

  /** As shown, such as `23%`. */
  get percent(): string {
    return this.#percent.text ?? ''
  }

  show(limit: Limit | null | undefined, now: number): void {
    const percent = limit ? used(limit, now) : null
    const reset = resetsAt(limit, now)
    this.#percent.text = percent === null ? '–' : `${percent}%`
    this.#bar.width = Math.round(BAR_WIDTH * Math.min(percent ?? 0, 100) / 100)
    this.#reset.text = reset ? `Resets in ${duration(reset - now)} (${clock(reset, now)})` : 'Not started yet'
  }
}
