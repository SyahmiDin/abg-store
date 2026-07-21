import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";

export default function LoginPage() {
  return <div className="auth-page"><Suspense fallback={<div className="auth-card">Memuatkan...</div>}><LoginForm /></Suspense></div>;
}
