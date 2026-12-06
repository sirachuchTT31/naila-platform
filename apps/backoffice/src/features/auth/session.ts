"use client";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { authApi, subscribeAuthEvents } from "./api";
import { toast } from "@naila/ui";
import { useEffect } from "react";
import { createElement } from "react";

export function AuthSessionFeedback() {
  const router = useRouter();
  const client = useQueryClient();
  useEffect(
    () =>
      subscribeAuthEvents((event) => {
        client.clear();
        if (event === "session-expired") {
          toast.error("เซสชันหมดอายุ", { description: "กรุณาเข้าสู่ระบบอีกครั้ง" });
          router.replace("/login");
        }
      }),
    [client, router],
  );
  return null;
}

export function useCurrentUser() {
  return useQuery({ queryKey: ["current-user"], queryFn: authApi.me, retry: false });
}
export function AuthenticatedRoute({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const user = useCurrentUser();
  useEffect(() => {
    if (user.isError) router.replace("/login");
  }, [router, user.isError]);
  if (user.isPending)
    return createElement(
      "main",
      { className: "content" },
      createElement("p", { role: "status" }, "กำลังตรวจสอบเซสชัน…"),
    );
  if (user.isError || !user.data) return null;
  return children;
}
export function useLogout() {
  const router = useRouter();
  const client = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => {
      client.clear();
      toast.success("ออกจากระบบสำเร็จ");
      router.replace("/login");
    },
  });
}
