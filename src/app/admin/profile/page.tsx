export const dynamic = "force-dynamic";

import { getMyProfile } from "@/app/actions/users";
import { ProfileView } from "@/components/dashboard/profile-view";
import { redirect } from "next/navigation";

export default async function ProfilePage() {
    const result = await getMyProfile();
    if (!result.success || !result.data) {
        redirect("/auth/login");
    }

    return <ProfileView initialProfile={result.data} />;
}
