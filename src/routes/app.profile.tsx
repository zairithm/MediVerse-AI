import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Card, errorText } from "@/components/app/bits";
import { updateProfile } from "@/lib/auth.functions";

export const Route = createFileRoute("/app/profile")({
  component: Profile,
});

function Profile() {
  const { user } = Route.useRouteContext();
  const [name, setName] = useState(user.name);
  const [birthYear, setBirthYear] = useState(user.birthYear ? String(user.birthYear) : "");
  const [sex, setSex] = useState(user.sex ?? "");
  const [city, setCity] = useState(user.city ?? "");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(updateProfile);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await save({
        data: {
          name,
          birthYear: birthYear ? Number(birthYear) : null,
          sex: (sex || null) as "female" | "male" | "other" | null,
          city: city || null,
        },
      });
      await router.invalidate();
      toast.success("Profile saved.");
    } catch (err) {
      toast.error(errorText(err, "Couldn't save your profile."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeader title="Profile" description="Used to make symptom checks more relevant. Only you can see it." />
      <Card>
        <form onSubmit={submit} className="space-y-5 p-5 sm:p-6">
          <div>
            <label className="label" htmlFor="p-name">Full name</label>
            <input id="p-name" className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="p-email">Email</label>
            <input id="p-email" className="field bg-muted" value={user.email} disabled />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="p-year">Year of birth</label>
              <input id="p-year" inputMode="numeric" className="field num" value={birthYear} onChange={(e) => setBirthYear(e.target.value)} placeholder="1990" />
            </div>
            <div>
              <label className="label" htmlFor="p-sex">Sex</label>
              <select id="p-sex" className="field" value={sex} onChange={(e) => setSex(e.target.value)}>
                <option value="">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="p-city">City</label>
              <input id="p-city" className="field" value={city} onChange={(e) => setCity(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Save profile
          </button>
        </form>
      </Card>
    </div>
  );
}
