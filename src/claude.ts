import Gio from 'gi://Gio'
import GLib from 'gi://GLib'
import type {Limit} from './limits.js'

const HOME = GLib.get_home_dir()
const SAVED = `${HOME}/.claude.json`
/** Where Claude Code installs itself, which the desktop does not always search. */
const USUAL_PLACE = `${HOME}/.local/bin/claude`
const LONGEST_SECONDS = 30

/** What Claude Code last heard about its limits. */
export interface Usage {
  readonly fetchedAt: number
  readonly session: Limit | null
  readonly week: Limit | null
}

/** A limit, spelled as in Claude Code's file. */
interface SavedLimit {
  readonly utilization: number | null
  readonly resets_at: string | null
}

/** The part of Claude Code's file that is used here. */
interface Saved {
  readonly cachedUsageUtilization?: {
    readonly fetchedAtMs: number
    readonly utilization: {readonly five_hour?: SavedLimit | null, readonly seven_day?: SavedLimit | null}
  }
}

const toLimit = (saved: SavedLimit | null | undefined): Limit | null =>
  saved ? {percent: saved.utilization ?? 0, resetsAt: saved.resets_at ? Date.parse(saved.resets_at) : null} : null

/** Claude Code's program, or null when it is not installed. */
export const claudeProgram = (): string | null =>
  GLib.find_program_in_path('claude') ?? (GLib.file_test(USUAL_PLACE, GLib.FileTest.IS_EXECUTABLE) ? USUAL_PLACE : null)

/** Reads the numbers that Claude Code saved, or null when it has none yet. Nothing else in the file is used. */
export async function savedUsage(cancel: Gio.Cancellable): Promise<Usage | null> {
  const [bytes] = await new Promise<[Uint8Array, string]>((done, failed) => {
    Gio.File.new_for_path(SAVED).load_contents_async(cancel, (file, result) => {
      try {
        const [, contents, etag] = file!.load_contents_finish(result)
        done([contents, etag])
      } catch (error) {
        failed(error)
      }
    })
  })
  const {cachedUsageUtilization: saved} = JSON.parse(new TextDecoder().decode(bytes)) as Saved
  if (!saved) return null
  const {five_hour: session, seven_day: week} = saved.utilization
  return {fetchedAt: saved.fetchedAtMs, session: toLimit(session), week: toLimit(week)}
}

/** Has Claude Code ask for new numbers and save them. This uses none of the limit. */
export async function refreshUsage(program: string, cancel: Gio.Cancellable): Promise<void> {
  const launcher = new Gio.SubprocessLauncher({flags: Gio.SubprocessFlags.STDOUT_SILENCE | Gio.SubprocessFlags.STDERR_SILENCE})
  launcher.set_cwd(GLib.get_tmp_dir())
  const command = ['timeout', `${LONGEST_SECONDS}`, program, '-p', '/usage', '--no-session-persistence', '--strict-mcp-config']
  const running = launcher.spawnv(command)
  await new Promise<void>((done, failed) => {
    running.wait_async(cancel, (_running, result) => {
      try {
        running.wait_finish(result)
        done()
      } catch (error) {
        failed(error)
      }
    })
  })
}
