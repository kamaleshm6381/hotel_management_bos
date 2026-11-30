import type { Metadata } from "next";
import { LoginView } from "@/components/auth/login-view";

export const metadata: Metadata = {
  title: "Login | EveryKadai",
  description:
    "Sign in to EveryKadai - Every Shop. One Smart Platform. Counter terminal and inventory management.",
};

export default function LoginPage() {
  return <LoginView />;
}
