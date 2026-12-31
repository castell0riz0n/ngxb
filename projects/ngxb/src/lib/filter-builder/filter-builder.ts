import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  Directive,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  signal,
  TemplateRef,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import {
  ɵBsInnerField,
  ɵinjectBsConfig,
  ɵinjectFrame,
  ɵinjectStatus,
  ɵonFormReset,
} from '@whiteink/ngxb';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';
import { BsNumberInput } from '@whiteink/ngxb/number-input';
import { BsSelect } from '@whiteink/ngxb/select';
import {
  bsFilterIsComplete,
  BsFilterField,
  BsFilterGroup,
  BsFilterOperator,
  BsFilterOption,
  BsFilterRule,
  changeGroup,
  hasNoValue,
  isCompleteRule,
  isBlank,
  isGroup,
  OPERATORS,
  withOperator,
} from './filter';
import { DEFAULT_LABELS } from './labels';

export interface BsFilterValueContext {
  $implicit: BsFilterRule;
  field: BsFilterField;
  /** Writes the value of the rule. */
  set: (value: unknown) => void;
  disabled: boolean;
  /** Whether to show that the value is missing. */
  invalid: boolean;
}

/** An editor of your own for the values of a field. */
@Directive({ selector: 'ng-template[bsFilterValue]' })
export class BsFilterValue {
  /** The name of the field. */
  readonly field = input.required<string>({ alias: 'bsFilterValue' });
  readonly template = inject<TemplateRef<BsFilterValueContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsFilterValue,
    context: unknown,
  ): context is BsFilterValueContext {
    return true;
  }
}

const EMPTY: BsFilterGroup = { logic: 'and', rules: [] };
let count = 0;

/** One group of the filter, and those in it. */
@Component({
  selector: 'bs-filter-group',
  imports: [
    BsInputDatepicker,
    BsMultiselect,
    BsNumberInput,
    BsSelect,
    NgTemplateOutlet,
    ɵBsInnerField,
  ],
  templateUrl: './filter-group.html',
  styleUrl: './filter-group.css',
})
export class FilterGroup {
  protected readonly logics = ['and', 'or'] as const;
  readonly group = input.required<BsFilterGroup>();
  /** Which rule it is of which, from the whole filter down to this one. */
  readonly path = input.required<readonly number[]>();

  protected readonly builder = inject(BsFilterBuilder);
  protected readonly labels = this.builder.labels;
  protected readonly name = `bs-filter-${count++}`;
  protected readonly yesNo: BsFilterOption[] = [
    { value: true, label: this.labels.yes },
    { value: false, label: this.labels.no },
  ];
  protected readonly labelOf = ({ label }: BsFilterOption) => label;
  protected readonly valueOf = ({ value }: BsFilterOption) => value;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly canNest = computed(() => this.path().length + 1 < this.builder.maxDepth());
  protected readonly items = computed(() =>
    this.group().rules.map((rule, index) => {
      if (isGroup(rule)) return { group: rule, path: [...this.path(), index] };
      const field = this.builder.fields().find(({ name }) => name === rule.field);
      const [from, to] = Array.isArray(rule.value) ? rule.value : [];
      const set = (value: unknown) => this.replace(index, { ...rule, value });
      return {
        rule,
        field,
        from,
        to,
        set,
        setFrom: (value: unknown) => set([value, to ?? null]),
        setTo: (value: unknown) => set([from ?? null, value]),
        editor: field && this.editorOf(rule, field),
        template: this.builder.templates().find((one) => one.field() === rule.field)?.template,
        operators: field ? this.operatorsOf(field, rule.op) : [],
        isWrong: this.builder.isWrong() && !isCompleteRule(rule),
        /** Each end of `between` by itself. */
        areWrong: [from, to].map((end) => this.builder.isWrong() && isBlank(end)),
      };
    }),
  );

  protected setLogic(logic: BsFilterGroup['logic']): void {
    this.change((group) => ({ ...group, logic }));
  }

  protected setField(index: number, { op, value }: BsFilterRule, { target }: Event): void {
    const field = this.builder.fields()[(target as HTMLSelectElement).selectedIndex];
    const before = this.items()[index].field;
    // Options are others in another field.
    const keeps = !field.options && field.type === before?.type && allowed(field).includes(op);
    this.replace(index, keeps ? { field: field.name, op, value } : newRule(field));
  }

  protected setOperator(index: number, rule: BsFilterRule, field: BsFilterField, op: string) {
    this.replace(index, withOperator(rule, op as BsFilterOperator, field.type));
  }

  protected addRule(): void {
    this.add(newRule(this.builder.fields()[0]));
  }

  protected addGroup(): void {
    const logic = this.group().logic === 'and' ? 'or' : 'and';
    this.add({ logic, rules: [newRule(this.builder.fields()[0])] });
  }

  protected remove(index: number): void {
    this.change((group) => ({ ...group, rules: group.rules.filter((_, i) => i !== index) }));
    this.builder.say(this.labels.removed);
    this.focus(index - 1);
  }

  private add(rule: BsFilterGroup | BsFilterRule): void {
    const { length } = this.group().rules;
    this.change((group) => ({ ...group, rules: [...group.rules, rule] }));
    this.focus(length);
  }

  private replace(index: number, rule: BsFilterRule): void {
    this.change((group) => ({
      ...group,
      rules: group.rules.map((one, i) => (i === index ? rule : one)),
    }));
  }

  private change(change: (group: BsFilterGroup) => BsFilterGroup): void {
    this.builder.write(changeGroup(this.builder.root(), this.path(), change));
  }

  /** Goes to a rule or a group, or to the button that adds one. */
  private focus(index: number): void {
    afterNextRender(
      () => {
        const items = this.host.querySelectorAll(':scope > .items > *');
        const control = items[index]?.querySelector<HTMLElement>('select, input:checked, button');
        (control ?? this.host.querySelector<HTMLElement>(':scope > .add > button'))?.focus();
      },
      { injector: this.injector },
    );
  }

  /** Also one that the field does not have any more, so that a filter that was kept can be read. */
  private operatorsOf(field: BsFilterField, current: BsFilterOperator) {
    const { operators, dateOperators } = this.labels;
    return [...new Set([...allowed(field), current])].map((op) => ({
      op,
      text: (field.type === 'date' && dateOperators[op]) || operators[op],
    }));
  }

  private editorOf({ op }: BsFilterRule, { type }: BsFilterField) {
    if (hasNoValue(op)) return 'none';
    if (type === 'select' && (op === 'in' || op === 'notIn')) return 'multiselect';
    return op === 'between' ? (`${type}s` as 'numbers' | 'dates') : type;
  }
}

/** The ways to compare that a field has. */
function allowed({ type, operators }: BsFilterField): readonly BsFilterOperator[] {
  const own = operators?.filter((op) => OPERATORS[type].includes(op));
  return own?.length ? own : OPERATORS[type];
}

const newRule = (field: BsFilterField): BsFilterRule =>
  withOperator({ field: field.name, op: 'eq' }, allowed(field)[0], field.type);

/** Lets people put a filter together from rules and groups of rules. */
@Component({
  selector: 'bs-filter-builder',
  exportAs: 'bsFilterBuilder',
  imports: [FilterGroup],
  template: `
    @for (draw of [draws()]; track draw) {
      <bs-filter-group [group]="root()" [path]="[]" />
    }
  `,
  styles: `
    :host {
      display: block;
      /* Holds the hidden texts, which would stick out of an app's scrolling part. */
      position: relative;
    }
  `,
  host: { role: 'group', '(focusout)': 'onBlur($event)' },
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsFilterBuilder), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsFilterBuilder), multi: true },
  ],
})
export class BsFilterBuilder implements ControlValueAccessor, Validator {
  readonly fields = input.required<readonly BsFilterField[]>();
  readonly value = model<BsFilterGroup>(EMPTY);
  /** How many groups may be in each other, with the outer one. */
  readonly maxDepth = input(3, { transform: numberAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Draws a red border around what is missing. */
  readonly showInvalid = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly labels = { ...DEFAULT_LABELS, ...ɵinjectBsConfig().filterBuilder?.labels };
  /** @internal */
  readonly say = ɵinjectStatus();
  /** @internal */
  readonly templates = contentChildren(BsFilterValue);
  private readonly frame = ɵinjectFrame();
  private readonly disabledByForm = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  /** @internal */
  readonly isWrong = computed(() => this.showInvalid() || !!this.frame()?.isWrong());
  /** A form that is reset writes `null`. @internal */
  readonly root = computed(() => (isGroup(this.value()) ? this.value() : EMPTY));
  /** All of it is drawn anew with the next number. */
  protected readonly draws = signal(0);
  private isResetting = false;
  private readonly document = inject(DOCUMENT);
  private onChange: (value: BsFilterGroup) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    ɵonFormReset(() => {
      // The browser has emptied the editors, and those of dates tell that right after this. The
      // value is what the form has written, or what it was.
      this.isResetting = true;
      setTimeout(() => {
        this.isResetting = false;
        this.draws.update((draws) => draws + 1);
      });
    });
  }

  writeValue(value: BsFilterGroup | null): void {
    this.value.set(value ?? EMPTY);
  }

  registerOnChange(fn: (value: BsFilterGroup) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  validate({ value }: AbstractControl<BsFilterGroup | null>): ValidationErrors | null {
    return bsFilterIsComplete(value ?? EMPTY) ? null : { bsFilterIncomplete: true };
  }

  /** @internal */
  write(value: BsFilterGroup): void {
    // An editor of the app may not know that it is off.
    if (this.isResetting || this.isDisabled()) return;
    this.value.set(value);
    this.onChange(value);
  }

  protected onBlur({ currentTarget, relatedTarget }: FocusEvent): void {
    // Switching to another window also takes focus away, but the page still remembers it.
    const target = (relatedTarget as Node | null) ?? this.document.activeElement;
    if (!(currentTarget as Element).contains(target)) this.onTouched();
  }
}
