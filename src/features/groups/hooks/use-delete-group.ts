import { useMutation, useQueryClient } from "@tanstack/react-query";
import { refreshAccount } from "@/features/account/use-account";
import { deleteGroupAction } from "@/features/groups/actions";

export function useDeleteGroup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (groupId: string) => {
      return await deleteGroupAction(groupId);
    },
    onSuccess: () => refreshAccount(queryClient),
  });
}
