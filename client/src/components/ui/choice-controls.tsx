import * as Menu from "@radix-ui/react-dropdown-menu";
import * as Select from "@radix-ui/react-select";
import * as Tooltip from "@radix-ui/react-tooltip";
import { Check, ChevronDown } from "lucide-react";
import type { ReactElement } from "react";

const popup = "z-[80] max-h-[min(18rem,var(--radix-popper-available-height))] overflow-y-auto rounded-fs-card border border-fs-divider p-1 text-sm";
const item = "flex min-h-11 cursor-pointer items-center gap-2 rounded-fs-control px-3 outline-none data-[highlighted]:bg-fs-action data-[highlighted]:text-fs-on-action data-[disabled]:pointer-events-none data-[disabled]:text-fs-muted";

interface Choice {
  label: string;
  value: string;
  disabled?: boolean;
}

interface ChoiceFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Choice[];
  disabled?: boolean;
  placeholder?: string;
}

export function ChoiceField({ label, value, onChange, options, disabled, placeholder }: ChoiceFieldProps) {
  return (
    <Select.Root value={value} onValueChange={onChange} disabled={disabled}>
      <Select.Trigger aria-label={label}
        className="fs-focus flex min-h-11 w-full items-center justify-between gap-2 rounded-fs-control border border-fs-edge bg-fs-reading px-3 text-sm">
        <Select.Value placeholder={placeholder} />
        <Select.Icon><ChevronDown size={16} /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content data-fs-surface="floating" position="popper" sideOffset={4} collisionPadding={8}
          className={popup + " min-w-[var(--radix-select-trigger-width)]"}>
          <Select.Viewport>
            {options.map((option) => (
              <Select.Item key={option.value} value={option.value} disabled={option.disabled} className={item}>
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator className="ml-auto"><Check size={16} /></Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}

interface ActionMenuProps {
  trigger: ReactElement;
  actions: Array<{ label: string; trailing?: ReactElement; onSelect: () => void; disabled?: boolean }>;
}

export function ActionMenu({ trigger, actions }: ActionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger asChild>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Content data-fs-surface="floating" className={popup} align="end" sideOffset={4} collisionPadding={8}>
          {actions.map(({ label, onSelect, disabled, trailing }) => (
            <Menu.Item key={label} className={item} disabled={disabled} onSelect={onSelect}>{label}{trailing}</Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function Hint({ children, text }: { children: ReactElement; text: string }) {
  return (
    <Tooltip.Provider delayDuration={400}>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content data-fs-surface="floating" sideOffset={6} collisionPadding={8}
            className="z-[90] max-w-xs rounded-fs-control border border-fs-divider px-3 py-2 text-sm">
            {text}
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
