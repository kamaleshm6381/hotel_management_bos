import type { Metadata } from "next";
import { RestaurantUsersPage } from "@/components/users/restaurant-users-page";

export const metadata: Metadata = {
  title: "User Management | EveryKadai",
  description:
    "Manage restaurant staff accounts, roles, and access in EveryKadai.",
};

export default function UsersPage() {
  return <RestaurantUsersPage />;
}
