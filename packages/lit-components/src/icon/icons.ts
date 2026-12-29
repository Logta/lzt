// Lucide の図形のうち、アプリが使うもの。足すときは、名前と図形の両方に書く。
// 名前は公開した名前なので、Lucide が変えても、ここでは変えない
import {
  Activity, ArrowLeft, ArrowLeftToLine, ArrowUpDown, Bird, Bookmark, ChartColumn, Check, ChevronDown,
  ChevronRight, ChevronUp, Copy, CornerDownRight, Disc3, Divide, ExternalLink, House, Magnet, Mic, MicOff,
  Minus, Moon, MousePointer, Pause, PenLine, Play, Plus, RefreshCw, RotateCcw, RotateCw, Save, Search,
  Settings, Square, StepForward, Sun, Trash, User, UserPlus, Users, Volume2, VolumeX, Vote, X, Zap
} from 'lucide'

export const iconNames = [
  'activity', 'arrow-left', 'arrow-left-to-line', 'arrow-up-down', 'bird', 'bookmark', 'chart-column',
  'check', 'chevron-down', 'chevron-right', 'chevron-up', 'copy', 'corner-down-right', 'disc-3', 'divide',
  'external-link', 'house', 'magnet', 'mic', 'mic-off', 'minus', 'moon', 'mouse-pointer', 'pause',
  'pen-line', 'play', 'plus', 'refresh-cw', 'rotate-ccw', 'rotate-cw', 'save', 'search', 'settings',
  'square', 'step-forward', 'sun', 'trash', 'user', 'user-plus', 'users', 'volume-2', 'volume-x', 'vote',
  'x', 'zap'
] as const

export type IconName = typeof iconNames[number]

type Shape = [tag: string, attributes: Record<string, string | number | undefined>]

export const shapes: Record<IconName, Shape[]> = {
  activity: Activity, 'arrow-left': ArrowLeft, 'arrow-left-to-line': ArrowLeftToLine,
  'arrow-up-down': ArrowUpDown, bird: Bird, bookmark: Bookmark, 'chart-column': ChartColumn, check: Check,
  'chevron-down': ChevronDown, 'chevron-right': ChevronRight, 'chevron-up': ChevronUp, copy: Copy,
  'corner-down-right': CornerDownRight, 'disc-3': Disc3, divide: Divide, 'external-link': ExternalLink,
  house: House, magnet: Magnet, mic: Mic, 'mic-off': MicOff, minus: Minus, moon: Moon,
  'mouse-pointer': MousePointer, pause: Pause, 'pen-line': PenLine, play: Play, plus: Plus,
  'refresh-cw': RefreshCw, 'rotate-ccw': RotateCcw, 'rotate-cw': RotateCw, save: Save, search: Search,
  settings: Settings, square: Square, 'step-forward': StepForward, sun: Sun, trash: Trash, user: User,
  'user-plus': UserPlus, users: Users, 'volume-2': Volume2, 'volume-x': VolumeX, vote: Vote, x: X, zap: Zap
}
