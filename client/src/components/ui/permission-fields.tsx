import { ChoiceField } from "./choice-controls";

type Access = "none" | "allow" | "deny";

export function PermissionFields<Key extends string>({ name, options, overrides, onChange }: {
  name: string;
  options: { key: Key; label: string; fallback: boolean }[];
  overrides: Pick<ReadonlyMap<Key, string>, "get">;
  onChange: (key: Key, access: Access) => void;
}) {
  return <div className="permission-fields">
    {options.map(option => {
      const value = overrides.get(option.key) ?? "none";
      return <div key={option.key}>
        <span>{option.label}</span>
        <ChoiceField label={name + " · " + option.label} value={value}
          options={[
            { value: "none", label: value === "none" ? (option.fallback ? "Inherit (Allow)" : "Inherit (Deny)") : "Inherit" },
            { value: "allow", label: "Allow" }, { value: "deny", label: "Deny" }
          ]}
          onChange={next => onChange(option.key, next as Access)} />
      </div>;
    })}
  </div>;
}
