import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Loader2, MapPin, UserRound } from "lucide-react";
import Link from "@/components/ui/Link";
import { useParams } from "@/app/hooks";
import { authApi } from "@/features/auth/authApi";

interface PublicProfile {
  id: string;
  fullName: string;
  avatarUrl?: string;
  role?: string;
  city?: string;
  bio?: string;
  isVerified?: boolean;
  createdAt?: string;
}

export default function PublicProfilePage() {
  const { id = "" } = useParams<{ id: string }>();
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void authApi
      .getPublicProfile<PublicProfile>(id)
      .then((response) => {
        if (active) setProfile(response.data ?? null);
      })
      .catch(() => {
        if (active) setProfile(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (loading)
    return (
      <main className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang tải hồ sơ...
      </main>
    );
  if (!profile)
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">
        Không tìm thấy hồ sơ người dùng.
      </main>
    );

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link
        href="/chat"
        className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-cyan-700"
      >
        <ArrowLeft className="h-4 w-4" />
        Quay lại tin nhắn
      </Link>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-cyan-50 text-2xl font-semibold text-cyan-700">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.fullName}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound className="h-10 w-10" />
            )}
          </div>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">
            {profile.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {profile.role === "SELLER" || profile.role === "ADMIN"
              ? "Người bán"
              : "Thành viên"}
          </p>
        </div>
        <div className="mt-6 grid gap-3 border-t border-slate-100 pt-5 text-sm text-slate-600 sm:grid-cols-2">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-slate-400" />
            {profile.city || "Chưa cập nhật khu vực"}
          </p>
          {profile.createdAt && (
            <p className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              Tham gia {new Date(profile.createdAt).toLocaleDateString("vi-VN")}
            </p>
          )}
        </div>
        {profile.bio && (
          <p className="mt-5 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600">
            {profile.bio}
          </p>
        )}
      </section>
    </main>
  );
}
