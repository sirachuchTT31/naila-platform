"use client";
import { useQuery } from "@tanstack/react-query";
import { organizationApi } from "@/features/auth/api";
export function useOrganizationList() {
  return useQuery({ queryKey: ["organizations"], queryFn: organizationApi.list });
}
