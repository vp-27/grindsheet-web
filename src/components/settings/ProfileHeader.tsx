import { useLast } from "@/hooks/useLast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { PencilSimple as Pencil } from "@phosphor-icons/react";
import { useState } from "react";

const FIELDS = [
  ["name", "Name", "Your name"],
  ["username", "Username", "How friends find you"],
  ["avatar_url", "Picture URL", "https://…"],
] as const;

/** Who you are, set straight into the page. */
export default function ProfileHeader() {
  const { profile, updateProfile } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState<Record<(typeof FIELDS)[number][0], string> | null>(null);
  const shown = useLast(form);
  if (!profile) return null;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await updateProfile(form!);
    if (error) toast({ title: "Couldn't update profile", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Profile updated" });
      setForm(null);
    }
  };

  return (
    <div className="flex flex-col items-center text-center gap-2 pb-2">
      <Avatar className="h-24 w-24 ring-4 ring-primary/25">
        <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
        <AvatarFallback className="bg-primary/15 text-primary text-2xl font-extrabold">
          {profile.name?.substring(0, 2).toUpperCase() || "U"}
        </AvatarFallback>
      </Avatar>
      <div>
        <p className="text-2xl font-extrabold">{profile.name}</p>
        <p className="text-sm text-muted-foreground">@{profile.username}</p>
      </div>
      <button
        type="button"
        className="header-pill text-sm"
        onClick={() =>
          setForm({ name: profile.name ?? "", username: profile.username ?? "", avatar_url: profile.avatar_url ?? "" })
        }
      >
        <Pencil className="h-4 w-4" aria-hidden /> Edit profile
      </button>
      <Dialog open={!!form} onOpenChange={(open) => !open && setForm(null)}>
        <DialogContent className="app-dialog text-left">
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription>Friends see this on Compete.</DialogDescription>
          {shown && (
            <form onSubmit={save} className="space-y-3">
              {FIELDS.map(([key, label, hint]) => (
                <label key={key} className="block space-y-1.5 text-sm font-semibold">
                  {label}
                  <Input
                    value={shown[key]}
                    placeholder={hint}
                    onChange={(e) => setForm({ ...shown, [key]: e.target.value })}
                    className="h-12 rounded-2xl text-base font-normal"
                  />
                </label>
              ))}
              <button type="submit" className="ember w-full h-14 rounded-2xl text-lg">Save changes</button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
