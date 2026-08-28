import { Suspense } from "react";

import { LoginForm } from "@/components/auth/login-form";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";

export default function LoginPage() {
  return (
    <div className="auth-page">
      <Suspense
        fallback={
          <div className="auth-card">
            Memuatkan...
          </div>
        }
      >
        <div className="auth-card">
          <LoginForm />

          <div className="auth-divider">
            <span>atau</span>
          </div>

          <GoogleAuthButton />
        </div>
      </Suspense>
    </div>
  );
}