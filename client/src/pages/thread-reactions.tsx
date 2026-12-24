import * as Menu from "@radix-ui/react-dropdown-menu";
import { SmilePlus } from "lucide-react";
import { THREAD_REACTION_CHOICES } from "./threads-page.constants";

export function ThreadReactions({ onPick }: { onPick: (emoji:string) => void }) {
  return <Menu.Root>
    <Menu.Trigger type="button" aria-label="Add reaction"><SmilePlus size={16}/></Menu.Trigger>
    <Menu.Portal>
      <Menu.Content data-fs-surface="floating" className="z-[90] flex max-w-[95vw] flex-wrap rounded-xl border border-fs-divider p-1"
        sideOffset={4} collisionPadding={8}>
        {THREAD_REACTION_CHOICES.map(emoji => <Menu.Item key={emoji} onSelect={() => onPick(emoji)}
          className="grid h-10 w-10 cursor-pointer place-items-center rounded-lg text-lg outline-none data-[highlighted]:bg-fs-canvas">
          {emoji}
        </Menu.Item>)}
      </Menu.Content>
    </Menu.Portal>
  </Menu.Root>;
}
