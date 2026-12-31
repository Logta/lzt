import * as combobox from '@zag-js/combobox'
import { VanillaMachine, normalizeProps, spreadProps } from '@zag-js/vanilla'
import { css, html, nothing, unsafeCSS, type PropertyValues } from 'lit'
import { customElement, property } from 'lit/decorators.js'
import { ListControlElement, type OptionData } from '../utils/list-control.js'
import styles from './combobox.css?inline'

export type { OptionData } from '../utils/list-control.js'

const machineId = 'lzt'

/** Makes texts equal that differ in width, case or kana only. */
const fold = (text: string) =>
  text
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, kana => String.fromCharCode(kana.charCodeAt(0) - 0x60))

const createCollection = (items: OptionData[]) =>
  combobox.collection({
    items,
    itemToValue: item => item.value,
    itemToString: item => item.label,
    isItemDisabled: item => !!item.disabled
  })

const createMachine = (props: () => Partial<combobox.Props>) => new VanillaMachine(combobox.machine, props)

/**
 * Zag.js decides what keys and pointers do, and which attributes the elements get. The value, the
 * form and the texts stay with the element. Nothing of Zag.js is part of the public API.
 */
@customElement('lzt-combobox')
export class Combobox extends ListControlElement {
  static override styles = [
    ...ListControlElement.styles,
    css`
      ${unsafeCSS(styles)}
    `
  ]

  @property({ type: Boolean, attribute: 'readonly' })
  readOnly = false

  private machine?: ReturnType<typeof createMachine>

  /** What the user has typed since the list opened, or null while the text is the selected option. */
  private typed: string | null = null

  /** The options that match what was typed. */
  private collection = createCollection([])
  private collectionKey = ''

  // What the machine has last been told about
  private told: unknown[] = []

  constructor() {
    super()
    this.addEventListener('keydown', this.submitOnEnter)
    this.addEventListener('focusout', this.handleLeave)
  }

  override connectedCallback() {
    super.connectedCallback()
    // A stopped machine cannot start again, so that updated() makes a new one
    if (this.hasUpdated) this.requestUpdate()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watchEscape(false)
    this.machine?.stop()
    this.machine = undefined
    this.typed = null
  }

  private get popup() {
    return this.renderRoot.querySelector<HTMLElement>('[popover]')!
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.updateCollection()
  }

  private updateCollection() {
    const text = fold(this.typed ?? '')
    // Without a text there is no value either, so an option for that would never show
    const items = this.items.filter(item => item.value !== '' && fold(item.label).includes(text))
    const key = JSON.stringify(items.map(({ value, label, disabled }) => [value, label, !!disabled]))
    if (key === this.collectionKey) return
    this.collectionKey = key
    this.collection = createCollection(items)
  }

  private startMachine() {
    const machine = createMachine(() => ({
      id: machineId,
      ids: { control: 'box', input: 'control', label: 'label', content: 'list', positioner: 'popup' },
      getRootNode: () => this.renderRoot,
      collection: this.collection,
      value: this.value ? [this.value] : [],
      defaultInputValue: this.selectedItem?.label ?? '',
      placeholder: this.placeholder,
      disabled: this.isDisabled,
      readOnly: this.readOnly,
      required: this.required,
      invalid: this.isInvalid,
      loopFocus: false,
      // Enter takes the first match, but nothing right after the text was cleared
      inputBehavior: this.typed ? 'autohighlight' : 'none',
      positioning: { placement: 'bottom-start', strategy: 'fixed', sameWidth: true, gutter: 4, overflowPadding: 0 },
      translations: {
        triggerLabel: '選択肢',
        resultsCount: count => `${count}件あります`,
        noResults: '該当する選択肢がありません',
        highlightedItem: ({ label, selected }) => (selected ? `${label}、選択中` : label)
      },
      onInputValueChange: this.handleText,
      onValueChange: ({ value: [value = ''] }) => {
        this.typed = null
        this.setByUser(value)
        this.handleChange()
      },
      onOpenChange: this.handleOpen
    }))
    machine.subscribe(() => this.requestUpdate())
    machine.start()
    return machine
  }

  private get api() {
    return combobox.connect(this.machine!.service, normalizeProps)
  }

  private handleText = ({ inputValue, reason }: combobox.InputValueChangeDetails) => {
    if (reason !== 'input-change') return
    this.typed = inputValue
    this.updateCollection()
    if (inputValue) return
    this.api.clearHighlightValue()
    this.setByUser('')
  }

  private handleOpen = ({ open, reason }: combobox.OpenChangeDetails) => {
    if (!open) this.typed = null
    this.open = open
    this.watchEscape(open)
    this.syncPopup()
    if (reason !== 'script') this.sendOpenChange()
  }

  // Zag.js looks for the new focus only in the next frame, when the path out of a shadow root is gone
  private handleLeave = () => {
    this.machine?.send({ type: 'LAYER.INTERACT_OUTSIDE', src: 'interact-outside', restoreFocus: false })
    this.handleChange()
  }

  // Zag.js closes the list from a listener on the document, which knows isComposing only.
  // Safari has it false for the key that ends a conversion, but keyCode 229.
  private watchEscape(watch: boolean) {
    removeEventListener('keydown', this.markComposing, true)
    if (watch) addEventListener('keydown', this.markComposing, true)
  }

  private markComposing = (event: KeyboardEvent) => {
    if (event.keyCode === 229 && !event.isComposing) Object.defineProperty(event, 'isComposing', { value: true })
  }

  private syncPopup() {
    if (this.isConnected && this.popup.matches(':popover-open') !== this.open) this.popup.togglePopover?.(this.open)
  }

  protected override updated(changed: PropertyValues<this>) {
    if (!this.isConnected) return
    this.machine ??= this.startMachine()
    // The machine reads its props when asked to, so it has to hear of a change
    const news = [this.value, this.collection]
    if (news.some((item, index) => item !== this.told[index])) {
      this.told = news
      this.machine.updateProps({})
    }
    const { api } = this
    if (api.open !== this.open) api.setOpen(this.open)
    const text = this.selectedItem?.label ?? ''
    if (this.typed === null && api.inputValue !== text) api.setInputValue(text)
    this.spread(api)
    this.syncPopup()
    super.updated(changed)
  }

  /** Writes the attributes and listeners of Zag.js, with the names and texts of this element. */
  private spread(api: combobox.Api) {
    const { label, describedBy } = this.controlState
    const { labelledBy } = this.listName
    const write = (selector: string, attributes: object) => {
      const element = this.renderRoot.querySelector(selector)
      if (element) spreadProps(element, attributes, machineId)
    }
    const given = (value: unknown) => (value === nothing ? undefined : value)
    const input = api.getInputProps() as Record<string, unknown>

    write('.root', api.getRootProps())
    write('.box', api.getControlProps())
    write('#control', {
      ...input,
      'aria-label': given(label),
      'aria-describedby': given(describedBy),
      onkeydown: (event: KeyboardEvent) => {
        if (event.isComposing || event.keyCode === 229) return
        // While closed, Escape belongs to a dialog around the element
        if (event.key === 'Escape' && !api.open) return
        if (typeof input.onkeydown === 'function') input.onkeydown(event)
        // Enter closes the open list, and only the next one submits the form
        if (event.key === 'Enter' && api.open) event.preventDefault()
      }
    })
    write('.box > button', api.getTriggerProps())
    write('[popover]', api.getPositionerProps())
    write('[role=listbox]', {
      ...api.getContentProps(),
      hidden: !api.open || this.collection.size === 0,
      'aria-label': given(label),
      'aria-labelledby': given(labelledBy)
    })
    this.renderRoot.querySelectorAll('[role=option]').forEach((element, index) => {
      spreadProps(element, api.getItemProps({ item: this.collection.items[index] }), machineId)
    })
  }

  // What the user types is not the value yet
  private stopInput = (event: Event) => event.stopPropagation()

  protected renderControl() {
    return html`
      <div class="root">
        <div class="box ${this.sizeClass} ${this.isInvalid ? 'invalid' : ''}" @input="${this.stopInput}">
          <input id="control" />
          <button type="button">${this.renderArrow()}</button>
        </div>
        <div class="${this.sizeClass}" popover="manual">
          <div role="listbox">
            ${this.collection.items.map(item => html`<div role="option">${this.renderItem(item)}</div>`)}
          </div>
          <div class="empty" ?hidden="${this.collection.size > 0}">該当する選択肢がありません</div>
        </div>
      </div>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'lzt-combobox': Combobox
  }
}
