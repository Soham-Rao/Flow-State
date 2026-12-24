import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ProfileSettingsPage } from "@/pages/settings/profile-page";
import { AdvancedSettingsPage } from "@/pages/settings/advanced-page";
import { RoleAssignmentEditor } from "@/pages/settings/general-page.role-assignment-editor";
import type { UserRoleAssignment, RoleSummary } from "@/types/roles";

const state = vi.hoisted(() => ({
  user: {id:"u1",role:"admin",name:"Jane",dateOfBirth:"2000-02-29T00:00:00.000Z"},
  active: {id:"w1",name:"Studio",role:"admin"},
  updateProfile:vi.fn(), createBugReport:vi.fn(), listAdminBugReports:vi.fn()
}));
vi.mock("@/stores/auth-store",()=>({useAuthStore:(select:(s:typeof state)=>unknown)=>select(state)}));
vi.mock("@/stores/workspace-store",()=>({useWorkspaceStore:(select:(s:typeof state)=>unknown)=>select(state)}));
vi.mock("@/components/users/user-hover-card",()=>({UserHoverCard:({children}:{children:React.ReactNode})=>children}));
vi.mock("@/lib/bug-reports-api",()=>({
  createBugReport:state.createBugReport, listAdminBugReports:state.listAdminBugReports,
  listMyBugReports:async()=>[], getBugReportSummary:async()=>({openCount:0}), updateBugReportStatus:vi.fn()
}));
beforeEach(()=>{
  vi.clearAllMocks();
  state.active={id:"w1",name:"Studio",role:"admin"};
  state.listAdminBugReports.mockResolvedValue({items:[],openCount:0});
});
const button=(name:string)=>screen.getByRole("button",{name});
const fill=(el:HTMLElement,value:string)=>fireEvent.change(el,{target:{value}});
const support=()=><MemoryRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}} initialEntries={["/settings/advanced?debug=on"]}><AdvancedSettingsPage/></MemoryRouter>;

it("keeps leap days date-only, discards invalid edits and sends null on clear",async()=>{
  render(<ProfileSettingsPage/>);
  const date=()=>screen.getByPlaceholderText("YYYY-MM-DD") as HTMLInputElement;
  expect(date().value).toBe("2000-02-29");
  fill(date(),"2001-02-29");
  fireEvent.click(button("Discard changes"));
  expect(date().value).toBe("2000-02-29");
  expect(state.updateProfile).not.toHaveBeenCalled();
  fill(date(),"2024-02-29");
  fireEvent.click(button("Save profile"));
  await screen.findByText("Profile updated.");
  expect(state.updateProfile).toHaveBeenCalledWith(expect.objectContaining({dateOfBirth:"2024-02-29"}));
  fireEvent.click(button("Clear Date of birth"));
  fireEvent.click(button("Save profile"));
  await waitFor(()=>expect(state.updateProfile).toHaveBeenLastCalledWith(expect.objectContaining({dateOfBirth:null})));
});
it("retains the profile draft after a rejected save",async()=>{
  state.updateProfile.mockRejectedValueOnce(new Error("Name rejected"));
  render(<ProfileSettingsPage/>);
  fill(screen.getByLabelText("Full name"),"Updated");
  fireEvent.click(button("Save profile"));
  await screen.findByText("Name rejected");
  expect(screen.getByDisplayValue("Updated")).toBeTruthy();
});
it("validates, retains a refused report, retries without query parameters",async()=>{
  state.createBugReport.mockRejectedValueOnce(new Error("Try again")).mockResolvedValueOnce({});
  render(support());
  fireEvent.click(button("Send report"));
  expect(state.createBugReport).not.toHaveBeenCalled();
  fill(screen.getByLabelText("Title"),"Lost filter");
  fill(screen.getByLabelText("Details"),"Steps to reproduce");
  fireEvent.click(button("Send report"));
  await screen.findByText("Try again");
  expect(screen.getByDisplayValue("Steps to reproduce")).toBeTruthy();
  fireEvent.click(button("Send report"));
  await screen.findByText("Bug report sent");
  expect(state.createBugReport).toHaveBeenLastCalledWith(expect.objectContaining({pagePath:"/settings/advanced"}));
});
it("drops team reports immediately when switching into a restricted workspace",async()=>{
  state.listAdminBugReports.mockResolvedValueOnce({items:[{id:"r",title:"Team only",reporter:state.user}],openCount:1});
  const view=render(support());
  await screen.findByText("Team only");
  state.active={id:"w2",name:"Other",role:"member"};
  view.rerender(support());
  await screen.findByText("No reports yet");
  expect(screen.queryByText("Team only")).toBeNull();
  expect(screen.queryByText("Team bug inbox")).toBeNull();
  expect(state.listAdminBugReports).toHaveBeenCalledTimes(1);
});
it("does not submit unchanged assignments and preserves the last required role",()=>{
  const save=vi.fn();
  const member={id:"a",name:"Sam",roleIds:["r"]} as UserRoleAssignment;
  const editor=(ids:string[])=><RoleAssignmentEditor member={member} roles={[{id:"r",name:"Reader"} as RoleSummary]}
    getRoleIdsForUser={()=>ids} savingUsers={new Set()} onChangeUserRoles={vi.fn()} onSaveUserRoles={save}/>;
  const view=render(editor(["r"]));
  fireEvent.click(button("Save roles"));
  expect(save).not.toHaveBeenCalled();
  expect((screen.getByRole("button",{name:/Reader/}) as HTMLButtonElement).disabled).toBe(true);
  view.rerender(editor(["r","s"]));
  fireEvent.click(button("Save roles"));
  expect(save).toHaveBeenCalledWith("a");
});
