import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { createBusiness, getMyBusinesses, deleteBusiness, getBusinessById, updateBusiness } from "../api/business.api";


export const useMyBusinesses = (accountId?: string) => {
    return useQuery({
        queryKey: ["my-businesses", accountId],
        queryFn: getMyBusinesses,
    });
};

export const useDeleteBusiness = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: deleteBusiness,

        onSuccess: (_, id) => {
            queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
            queryClient.invalidateQueries({ queryKey: ["business", id] });
        },
    });
};

export const useCreateBusiness = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: createBusiness,

        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["my-businesses"] });
        },
    });
};

export const useBusiness = (id?: string, accountId?: string) => {
  return useQuery({
    queryKey: accountId ? ["business", id, accountId] : ["business", id],
    queryFn: () => getBusinessById(id as string),
    enabled: !!id, // 🔥 evita ejecución si no hay id
  });
};

export const useUpdateBusiness = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: updateBusiness,

        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({
                queryKey: ["business", variables.id],
            });
            queryClient.invalidateQueries({
                queryKey: ["my-businesses"],
            });
            queryClient.invalidateQueries({ queryKey: ["public-business"] });
        },
    });
};
