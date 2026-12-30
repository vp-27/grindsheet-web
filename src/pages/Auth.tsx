import { useBrowserColor } from "@/hooks/useBrowserColor";
import SlidingPill from "@/components/ui/sliding-pill";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  At,
  CheckCircle as CheckCircle2,
  CircleNotch as Loader2,
  Envelope,
  Eye,
  EyeSlash as EyeOff,
  Lock,
  Play,
  User,
  WarningCircle,
  type Icon,
} from "@phosphor-icons/react";
import { useAuth } from "@/context/AuthContext";

type Mode = "login" | "signup" | "forgot";

export default function Auth() {
  const {
    signIn,
    signUp,
    user,
    loading,
    resetPasswordForEmail,
    updatePassword,
    startDemo,
    signOut,
    isDemo,
  } = useAuth();
  const navigate = useNavigate();
  useBrowserColor();
  const { pathname, search } = useLocation();
  const recovery = pathname === "/reset-password";
  const [mode, setMode] = useState<Mode>(() =>
    new URLSearchParams(search).get("view") === "forgot" ? "forgot" : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (user && !recovery) navigate("/", { replace: true });
  }, [user, recovery, navigate]);
  useEffect(() => {
    setError("");
    setNotice("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }, [mode, recovery]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (recovery) {
        if (password !== confirmPassword) {
          setError("Your passwords do not match.");
          return;
        }
        const result = await updatePassword(password);
        if (result.error) setError(result.error.message);
        else navigate("/", { replace: true });
      } else if (mode === "forgot") {
        const result = await resetPasswordForEmail(email.trim());
        if (result.error) setError(result.error.message);
        else
          setNotice(
            "If an account exists for this email, a reset link is on its way. Check your inbox.",
          );
      } else if (mode === "signup") {
        const result = await signUp(email.trim(), password, {
          name: name.trim(),
          username: username.trim(),
        });
        if (result.error) setError(result.error.message);
        else if (result.needsConfirmation)
          setNotice(
            "Check your email to confirm your account, then come back to sign in.",
          );
        else navigate("/", { replace: true });
      } else {
        const result = await signIn(email.trim(), password);
        if (result.error) setError(result.error.message);
        else navigate("/", { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const tryDemo = () => {
    try {
      startDemo();
    } catch {
      setError("Allow browser storage to try the demo on this device.");
    }
  };
  const title = recovery
    ? "Choose a new password"
    : mode === "signup"
      ? "Start your next chapter"
      : mode === "forgot"
        ? "Back in your corner"
        : "Welcome back";
  const subtitle = recovery
    ? "Make it one you haven’t used before."
    : mode === "signup"
      ? "A little stronger, one workout at a time."
      : mode === "forgot"
        ? "We’ll email you a link to reset your password."
        : "Your next personal best starts here.";
  const signingUp = mode === "signup" && !recovery;
  const passwordField = (confirmation = false) => {
    const id = confirmation ? "confirm-password" : "password";
    const label = confirmation ? "Confirm password" : recovery ? "New password" : "Password";
    return (
      <Field id={id} label={label} icon={Lock}>
        <input
          id={id}
          name={id}
          type={showPassword ? "text" : "password"}
          autoComplete={mode === "signup" || recovery ? "new-password" : "current-password"}
          value={confirmation ? confirmPassword : password}
          onChange={(e) => (confirmation ? setConfirmPassword : setPassword)(e.target.value)}
          minLength={mode === "signup" || recovery ? 8 : undefined}
          placeholder={(mode === "signup" || recovery) && !confirmation ? "Password, 8+ characters" : label}
          required
        />
        {!confirmation && (
          <button
            type="button"
            className="auth-reveal"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? <EyeOff size={20} weight="fill" /> : <Eye size={20} weight="fill" />}
          </button>
        )}
      </Field>
    );
  };
  return (
    <main className="auth-page">
      <div className="auth-shell">
        {/* the mark and name sit straight on the page, as on iOS */}
        <Link to="/auth" className="auth-brand" aria-label="GrindSheet home">
          <img src="/brand-mark.png" width={128} height={128} alt="" />
          <span>GrindSheet</span>
        </Link>
        <header key={title} className="auth-heading swap">
          <h1 id="auth-title">{title}</h1>
          <p>{subtitle}</p>
        </header>
        {!recovery && mode !== "forgot" && (
          <div className="auth-switch glass-control" role="group" aria-label="Account access">
            <SlidingPill id="auth" className="sliding-pill--glass" />
            {(
              [
                ["login", "Sign in"],
                ["signup", "Create account"],
              ] as const
            ).map(([option, label]) => (
              <button key={option} type="button" aria-pressed={mode === option} disabled={busy} onClick={() => setMode(option)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {recovery && !loading && (!user || isDemo) ? (
          <div className="auth-message" role="status">
            <span>
              Open the password reset link from your email to continue. If it has expired,{" "}
              <Link to="/auth?view=forgot">request a new link</Link>.
            </span>
          </div>
        ) : (
          <form onSubmit={submit} aria-labelledby="auth-title">
            <fieldset disabled={busy || loading} className="auth-form">
              {signingUp && (
                <div className="unroll">
                  <div className="auth-group">
                    <Field id="name" label="Name" icon={User}>
                      <input
                        id="name"
                        name="name"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full name"
                        maxLength={60}
                        pattern={".*\\S.*"}
                        required
                      />
                    </Field>
                    <Field id="username" label="Username" icon={At}>
                      <input
                        id="username"
                        name="username"
                        autoComplete="username"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username"
                        pattern="[a-zA-Z0-9_]{3,24}"
                        title="3–24 letters, numbers, or underscores"
                        required
                      />
                    </Field>
                  </div>
                </div>
              )}
              {!recovery && (
                <Field id="email" label="Email address" icon={Envelope}>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    autoCapitalize="none"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email"
                    required
                  />
                </Field>
              )}
              {(recovery || mode !== "forgot") && passwordField()}
              {recovery && passwordField(true)}
              {mode === "login" && !recovery && (
                <button type="button" className="auth-forgot" onClick={() => setMode("forgot")}>
                  Forgot password?
                </button>
              )}
              {error && (
                <p className="auth-message auth-error swap" role="alert">
                  <WarningCircle size={18} weight="fill" aria-hidden="true" />
                  {error}
                </p>
              )}
              {notice && (
                <p className="auth-message swap" role="status">
                  <CheckCircle2 size={18} weight="fill" aria-hidden="true" />
                  {notice}
                </p>
              )}
              <button type="submit" className="auth-primary ember" disabled={busy || loading || !!notice}>
                {busy ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    Please wait…
                  </>
                ) : (
                  <>
                    {recovery ? "Save new password" : mode === "forgot" ? "Send reset link" : mode === "signup" ? "Create account" : "Sign in"}
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </fieldset>
          </form>
        )}
        {!recovery && mode !== "forgot" && (
          <button type="button" className="auth-demo glass-control" onClick={tryDemo} disabled={busy || loading}>
            <Play size={18} weight="fill" aria-hidden="true" />
            Try demo
            <span>No account needed</span>
          </button>
        )}
        {(mode === "forgot" || recovery) && (
          <Link
            className="auth-back"
            to="/auth"
            onClick={async (event) => {
              if (recovery && user) {
                event.preventDefault();
                const result = await signOut();
                if (result.error) setError(result.error.message);
                else navigate("/auth", { replace: true });
              } else setMode("login");
            }}
          >
            <ArrowLeft size={18} />
            Back to sign in
          </Link>
        )}
      </div>
    </main>
  );
}

function Field({ id, label, icon: Icon, children }: { id: string; label: string; icon: Icon; children: ReactNode }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Icon size={20} weight="fill" aria-hidden="true" />
      {children}
    </div>
  );
}
