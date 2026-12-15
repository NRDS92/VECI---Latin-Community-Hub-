import { useQuery } from "@tanstack/react-query";
import { Category } from "../types/discover.types";
import { fetchCategories } from "../services/discover.service";

export const useCategories = (type: string, enabled = true) => {
  return useQuery<Category[]>({
    queryKey: ["categories", type],
    queryFn: () => fetchCategories(type),
    enabled,
  });
};