import { acceptInvite, lookupInvite } from "@/lib/invites-api";
import { AuthGate } from "@/routes/auth-gate";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { LoginPage } from "@/pages/login-page";
import { RegisterPage } from "@/pages/register-page";
import { WorkspacePickerPage } from "@/pages/workspace-picker-page";
import { WorkspaceCreatePage } from "@/pages/workspace-create-page";
import { useAuthStore } from "@/stores/auth-store";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { setActiveWorkspaceId } from "@/lib/session";
import * as api from "@/lib/workspaces-api";

vi.mock("@/lib/invites-api", () => ({acceptInvite:vi.fn(),lookupInvite:vi.fn()}));
vi.mock("@/lib/workspaces-api", () => ({
  createWorkspace: vi.fn(), joinWorkspace: vi.fn(), listWorkspaces: vi.fn(), getWorkspaceCapabilities: vi.fn()
}));
const auth = useAuthStore.getState();
const spaces = useWorkspaceStore.getState();
const space = {id:"ws", name:"Studio", slug:"studio", status:"active" as const,
  role:"member" as const, joinedAt:"2026-03-12",lastAccessedAt:null};
const fill = (label:string, value:string) => fireEvent.change(screen.getByLabelText(label),{target:{value}});
const submit = () => fireEvent.submit(document.querySelector("form")!);
const sample = () => crypto.randomUUID();
afterEach(() => {
  cleanup();
  useAuthStore.setState(auth);
  useWorkspaceStore.setState(spaces);
  localStorage.clear();
  vi.resetAllMocks();
});

it("blocks invalid login, focuses refusal, then retries once and opens the picker",async () => {
  const login = vi.fn().mockImplementationOnce(async () => {
    useAuthStore.setState({error:"Refused"});
    throw new Error("Refused");
  }).mockResolvedValue(undefined);
  useAuthStore.setState({status:"idle",login});
  render(<MemoryRouter initialEntries={["/login"]}><Routes>
    <Route path="/login" element={<LoginPage/>}/><Route path="/workspaces" element={<p>Picker</p>}/>
  </Routes></MemoryRouter>);
  submit();
  expect(screen.getByRole("alert")).toHaveFocus();
  fill("Work email","invalid");
  fill("Password",sample());
  submit();
  expect(login).not.toHaveBeenCalled();
  fill("Work email","sam@example.org");
  submit();
  expect(await screen.findByText("Refused")).toHaveFocus();
  fill("Password",sample());
  submit(); submit();
  expect(await screen.findByText("Picker")).toBeInTheDocument();
  expect(login).toHaveBeenCalledTimes(2);
});

it("sends one registration only after matching confirmation and consent",async () => {
  const register = vi.fn().mockResolvedValue(undefined);
  useAuthStore.setState({status:"idle",register});
  render(<MemoryRouter><RegisterPage/></MemoryRouter>);
  submit();
  const value = sample();
  fill("Full name","Sam");
  fill("Work email","sam@example.org");
  fill("Password",value);
  fill("Confirm password",sample());
  submit();
  expect(screen.getByRole("alert")).toHaveFocus();
  fill("Confirm password",value);
  submit();
  expect(register).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox"));
  submit(); submit();
  await waitFor(()=>expect(register).toHaveBeenCalledTimes(1));
  expect(register.mock.calls[0][0].acceptedLegalTerms).toBe(true);
  expect(register.mock.calls[0][0].contactWebsite).toBe("");
});

it("selects an existing membership and restores only a current membership after reload",async () => {
  const switchWorkspace = vi.fn();
  useWorkspaceStore.setState({workspaces:[space],switchWorkspace,canCreateWorkspace:false});
  render(<MemoryRouter><WorkspacePickerPage/></MemoryRouter>);
  expect(screen.queryByText("Create a new workspace")).toBeNull();
  fireEvent.click(screen.getByText("Studio"));
  expect(switchWorkspace).toHaveBeenCalledWith("ws");
  setActiveWorkspaceId("ws");
  vi.mocked(api.listWorkspaces).mockResolvedValueOnce([space]).mockResolvedValueOnce([]);
  vi.mocked(api.getWorkspaceCapabilities).mockResolvedValue({canCreateWorkspace:false});
  await act(async () => { await spaces.hydrate(); });
  expect(useWorkspaceStore.getState().active?.id).toBe("ws");
  await act(async () => { await spaces.hydrate(); });
  expect(useWorkspaceStore.getState().active).toBeNull();
});

it.each(["create","join"])("guards %s and switches only after a successful retry",async mode => {
  const create = mode === "create";
  const request = vi.mocked(create ? api.createWorkspace : api.joinWorkspace);
  request.mockRejectedValueOnce(new Error("Refused")).mockResolvedValueOnce(space);
  const switchWorkspace = vi.fn(), refresh = vi.fn();
  useWorkspaceStore.setState({switchWorkspace,refresh,canCreateWorkspace:true,workspaces:[]});
  render(<MemoryRouter>{create ? <WorkspaceCreatePage/> : <WorkspacePickerPage/>}</MemoryRouter>);
  submit();
  expect(request).not.toHaveBeenCalled();
  fill("Workspace name","Studio");
  fill(create ? "Member join code" : "Join code",sample());
  if(create) fill("Creation password",sample());
  submit();
  expect(await screen.findByText("Refused")).toHaveFocus();
  expect(switchWorkspace).not.toHaveBeenCalled();
  submit();submit();
  await waitFor(()=>expect(switchWorkspace).toHaveBeenCalledWith("ws"));
  expect(request).toHaveBeenCalledTimes(2);
  if(!create) expect(refresh).toHaveBeenCalledOnce();
});
it("retains the mounted form through the real gate while a request is pending", async () => {
  let reject!: () => void;
  const login = vi.fn(() => new Promise<void>((_, fail) => {
    useAuthStore.setState({status:"loading"});
    reject = () => {
      useAuthStore.setState({status:"unauthenticated",error:"Try again"});
      fail(new Error("Rejected"));
    };
  }));
  useAuthStore.setState({hydrated:true,status:"unauthenticated",login});
  render(<MemoryRouter><AuthGate><LoginPage/></AuthGate></MemoryRouter>);
  fill("Work email","sam@example.org");
  fill("Password",sample());
  submit();
  expect(screen.getByRole("button",{name:/Signing in/})).toBeDisabled();
  await act(async () => reject());
  expect(screen.getByLabelText("Work email")).toHaveValue("sam@example.org");
  expect(screen.getByRole("alert")).toHaveFocus();
});
it("accepts a login invitation and refreshes before selecting its workspace",async () => {
  const refresh = vi.fn(), switchWorkspace = vi.fn();
  useWorkspaceStore.setState({refresh,switchWorkspace});
  useAuthStore.setState({status:"idle",login:vi.fn().mockResolvedValue(undefined)});
  vi.mocked(acceptInvite).mockResolvedValue({workspaceId:"ws"});
  render(<MemoryRouter initialEntries={["/login?invite=fixture"]}><LoginPage/></MemoryRouter>);
  expect(screen.getByText("Create an account")).toHaveAttribute("href","/register?invite=fixture");
  fill("Work email","sam@example.org");
  fill("Password",sample());
  submit();
  await waitFor(()=>expect(switchWorkspace).toHaveBeenCalledWith("ws"));
  expect(acceptInvite).toHaveBeenCalledWith("fixture");
  expect(refresh.mock.invocationCallOrder[0]).toBeLessThan(switchWorkspace.mock.invocationCallOrder[0]);
});

it("prefills the invite address and passes the pending invitation to registration",async () => {
  const register = vi.fn().mockResolvedValue(undefined);
  useAuthStore.setState({status:"idle",register});
  vi.mocked(lookupInvite).mockResolvedValue({workspaceId:"ws",workspaceName:"Studio",email:"sam@example.org",
    expiresAt:"2026-03-16",status:"pending"});
  render(<MemoryRouter initialEntries={["/register?invite=fixture"]}><RegisterPage/></MemoryRouter>);
  await screen.findByDisplayValue("sam@example.org");
  const value = sample();
  fill("Full name","Sam");
  fill("Password",value);
  fill("Confirm password",value);
  fireEvent.click(screen.getByRole("checkbox"));
  await act(async () => { submit(); });
  expect(register.mock.calls[0][0].inviteToken).toBe("fixture");
});
